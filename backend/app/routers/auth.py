import hashlib
import hmac
import logging
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User, UserRole
from app.models.notification import NotificationType
from app.models.password_reset import PasswordResetChallenge
from app.schemas.auth import (
    RegisterRequest,
    TokenResponse,
    RefreshTokenRequest,
    RefreshTokenResponse,
    PasswordResetRequest,
    PasswordResetChallengeResponse,
    PasswordResetVerifyRequest,
    PasswordResetCompleteRequest,
)
from app.schemas.user import (
    UserResponse,
    UserProfileUpdate,
    PasswordChangeRequest,
)
from app.services.auth_service import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.services.notification_service import create_notification
from app.services.password_reset_service import send_password_reset_otp
from app.dependencies import get_current_active_user

router = APIRouter(prefix="/auth", tags=["Authentication"])
logger = logging.getLogger("grievease.auth")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _digest(value: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), value.encode(), hashlib.sha256).hexdigest()


def _invalid_reset_code() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid or expired password reset code",
    )


def _find_reset_user(db: Session, contact: str, channel: str) -> User | None:
    active_users = db.query(User).filter(User.is_active.is_(True))
    if channel == "email":
        return active_users.filter(User.email == contact).first()

    if channel == "phone":
        digits = re.sub(r"\D", "", contact)
        matches = [
            user
            for user in active_users.filter(User.phone.is_not(None)).all()
            if re.sub(r"\D", "", user.phone or "") == digits
        ]
    else:
        normalized_name = " ".join(contact.casefold().split())
        matches = [
            user
            for user in active_users.all()
            if (
                " ".join(user.full_name.casefold().split()) == normalized_name
                or user.email.split("@", 1)[0].casefold() == normalized_name
            )
        ]
    # Do not choose arbitrarily if multiple accounts share a phone number or username.
    return matches[0] if len(matches) == 1 else None


@router.post("/password-reset/request", response_model=PasswordResetChallengeResponse)
def request_password_reset(
    req: PasswordResetRequest,
    db: Session = Depends(get_db),
) -> PasswordResetChallengeResponse:
    """Send an OTP only after matching a registered account contact."""
    contact = req.contact.strip()
    if "@" in contact:
        lookup_channel = "email"
        normalized_contact = contact.lower()
    else:
        digits = re.sub(r"\D", "", contact)
        looks_like_phone = re.fullmatch(r"[+\d\s().-]+", contact) is not None
        if looks_like_phone:
            if not 7 <= len(digits) <= 15:
                raise HTTPException(status_code=422, detail="Enter a valid account name, email, or phone number")
            lookup_channel = "phone"
            normalized_contact = ("+" if contact.lstrip().startswith("+") else "") + digits
        else:
            lookup_channel = "name"
            normalized_contact = " ".join(contact.casefold().split())

    now = _utcnow()
    contact_hash = _digest(f"{lookup_channel}:{normalized_contact}")
    user = _find_reset_user(db, normalized_contact, lookup_channel)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active account matches the provided name, email, or phone number.",
        )

    delivery_channel = lookup_channel
    if lookup_channel == "name":
        # Usernames are lookup identifiers only; deliver the code to the
        # account's registered email so an identifier alone cannot reset it.
        delivery_channel = "email" if user.email else "phone"

    window_start = now - timedelta(minutes=settings.PASSWORD_RESET_REQUEST_WINDOW_MINUTES)
    recent_requests = (
        db.query(PasswordResetChallenge)
        .filter(
            PasswordResetChallenge.contact_hash == contact_hash,
            PasswordResetChallenge.created_at >= window_start,
        )
        .count()
    )
    if recent_requests >= settings.PASSWORD_RESET_MAX_REQUESTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many reset requests. Please wait before trying again.",
        )

    db.query(PasswordResetChallenge).filter(
        PasswordResetChallenge.contact_hash == contact_hash,
        PasswordResetChallenge.consumed_at.is_(None),
    ).update({PasswordResetChallenge.consumed_at: now}, synchronize_session=False)

    challenge_id = str(uuid.uuid4())
    otp = f"{secrets.randbelow(1_000_000):06d}"
    challenge = PasswordResetChallenge(
        id=challenge_id,
        user_id=user.id,
        contact_hash=contact_hash,
        channel=delivery_channel,
        otp_hash=_digest(f"{challenge_id}:{otp}"),
        attempts=0,
        created_at=now,
        expires_at=now + timedelta(minutes=settings.PASSWORD_RESET_OTP_TTL_MINUTES),
    )
    db.add(challenge)
    db.commit()

    recipient = user.email if delivery_channel == "email" else normalized_contact
    try:
        send_password_reset_otp(delivery_channel, recipient, otp, challenge_id)
    except Exception as exc:
        logger.warning("Password reset delivery failed for channel %s: %s", delivery_channel, type(exc).__name__)
        challenge.consumed_at = _utcnow()
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset delivery is temporarily unavailable. Please try again later.",
        ) from exc

    return PasswordResetChallengeResponse(
        challenge_id=challenge_id,
        message="If an active account matches, a code has been sent to its registered contact.",
    )


@router.post("/password-reset/verify")
def verify_password_reset_code(
    req: PasswordResetVerifyRequest,
    db: Session = Depends(get_db),
) -> dict:
    challenge = db.query(PasswordResetChallenge).filter(
        PasswordResetChallenge.id == req.challenge_id
    ).first()
    now = _utcnow()
    if (
        not challenge
        or not challenge.user_id
        or challenge.consumed_at is not None
        or challenge.expires_at <= now
        or challenge.attempts >= settings.PASSWORD_RESET_MAX_ATTEMPTS
    ):
        raise _invalid_reset_code()

    expected_hash = _digest(f"{challenge.id}:{req.otp}")
    if not hmac.compare_digest(challenge.otp_hash, expected_hash):
        challenge.attempts += 1
        if challenge.attempts >= settings.PASSWORD_RESET_MAX_ATTEMPTS:
            challenge.consumed_at = now
        db.commit()
        raise _invalid_reset_code()

    challenge.verified_at = now
    db.commit()
    return {"message": "Code verified. You may now choose a new password."}


@router.post("/password-reset/complete")
def complete_password_reset(
    req: PasswordResetCompleteRequest,
    db: Session = Depends(get_db),
) -> dict:
    challenge = db.query(PasswordResetChallenge).filter(
        PasswordResetChallenge.id == req.challenge_id
    ).first()
    now = _utcnow()
    if (
        not challenge
        or not challenge.user_id
        or challenge.consumed_at is not None
        or challenge.verified_at is None
        or challenge.expires_at <= now
    ):
        raise _invalid_reset_code()

    user = db.query(User).filter(User.id == challenge.user_id, User.is_active.is_(True)).first()
    if not user:
        raise _invalid_reset_code()

    user.password_hash = get_password_hash(req.new_password)
    challenge.consumed_at = now
    db.query(PasswordResetChallenge).filter(
        PasswordResetChallenge.user_id == user.id,
        PasswordResetChallenge.id != challenge.id,
        PasswordResetChallenge.consumed_at.is_(None),
    ).update({PasswordResetChallenge.consumed_at: now}, synchronize_session=False)
    db.commit()
    return {"message": "Password reset successfully. You can now sign in with your new password."}


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    req: RegisterRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Citizen self-registration endpoint."""
    existing_user = db.query(User).filter(User.email == req.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists",
        )

    hashed_pw = get_password_hash(req.password)
    user = User(
        email=req.email.lower(),
        full_name=req.full_name,
        phone=req.phone,
        password_hash=hashed_pw,
        role=UserRole.citizen,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Create welcome notification
    create_notification(
        db=db,
        user_id=user.id,
        title="Welcome to GrievEase",
        message="Your civic grievance account has been successfully created. You can now submit and track complaints.",
        type=NotificationType.success,
    )

    # Issue access and refresh tokens
    access_token = create_access_token({"sub": user.id, "role": user.role.value})
    refresh_token = create_refresh_token({"sub": user.id, "role": user.role.value})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
) -> TokenResponse:
    """OAuth2 password login granting JWT access & refresh tokens."""
    user = db.query(User).filter(User.email == form_data.username.lower()).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is deactivated. Please contact support.",
        )

    access_token = create_access_token({"sub": user.id, "role": user.role.value})
    refresh_token = create_refresh_token({"sub": user.id, "role": user.role.value})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post("/refresh", response_model=RefreshTokenResponse)
def refresh_token(
    req: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> RefreshTokenResponse:
    """Validate refresh token and issue a new access token."""
    try:
        payload = decode_token(req.refresh_token)
        user_id = payload.get("sub")
        token_type = payload.get("type")
        if not user_id or token_type != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
            )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    new_access_token = create_access_token({"sub": user.id, "role": user.role.value})
    return RefreshTokenResponse(
        access_token=new_access_token,
        token_type="bearer",
    )


@router.get("/me", response_model=UserResponse)
def get_current_user_profile(
    current_user: User = Depends(get_current_active_user),
) -> UserResponse:
    """Return profile of the authenticated user."""
    return UserResponse.model_validate(current_user)


@router.put("/me", response_model=UserResponse)
def update_current_user_profile(
    req: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> UserResponse:
    """Update profile fields (full name, phone) of the current user."""
    if req.full_name is not None:
        current_user.full_name = req.full_name
    if req.phone is not None:
        current_user.phone = req.phone

    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.put("/me/password")
def change_password(
    req: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    """Change current user password after verifying existing password."""
    if not verify_password(req.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    current_user.password_hash = get_password_hash(req.new_password)
    db.commit()

    return {"message": "Password changed successfully"}
