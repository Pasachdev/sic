from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.user import User, UserRole
from app.models.department import Department
from app.schemas.user import UserCreate, UserUpdate, UserResponse
from app.services.auth_service import get_password_hash
from app.services.complaint_service import log_audit
from app.dependencies import require_role

router = APIRouter(
    prefix="/users",
    tags=["Users"],
    dependencies=[Depends(require_role(UserRole.admin))],
)


@router.get("", response_model=List[UserResponse])
def list_users(
    role: Optional[UserRole] = None,
    department_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> List[User]:
    """Admin lists all users with role, department, and search filters."""
    query = db.query(User)

    if role is not None:
        query = query.filter(User.role == role)
    if department_id is not None:
        query = query.filter(User.department_id == department_id)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_pattern),
                User.email.ilike(search_pattern),
                User.phone.ilike(search_pattern),
            )
        )

    return query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    req: UserCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> User:
    """Admin creates a new user (officer or admin)."""
    existing_user = db.query(User).filter(User.email == req.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists",
        )

    if req.department_id and not db.query(Department).filter(Department.id == req.department_id).first():
        raise HTTPException(status_code=422, detail="Department does not exist")

    user = User(
        email=req.email.lower(),
        full_name=req.full_name,
        phone=req.phone,
        password_hash=get_password_hash(req.password),
        role=req.role or UserRole.officer,
        department_id=req.department_id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_audit(
        db=db,
        action="CREATE_USER",
        entity_type="User",
        entity_id=user.id,
        user_id=admin_user.id,
        details={"email": user.email, "role": user.role.value},
    )

    return user


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
) -> User:
    """Admin gets details of a specific user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    req: UserUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> User:
    """Admin updates user role, department, status, or credentials."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if req.email is not None and req.email.lower() != user.email:
        conflict = db.query(User).filter(User.email == req.email.lower()).first()
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address already in use by another account",
            )
        user.email = req.email.lower()

    if req.full_name is not None:
        user.full_name = req.full_name
    if req.phone is not None:
        user.phone = req.phone
    if req.role is not None:
        user.role = req.role
    if req.department_id is not None:
        if req.department_id and not db.query(Department).filter(Department.id == req.department_id).first():
            raise HTTPException(status_code=422, detail="Department does not exist")
        user.department_id = req.department_id
    if req.is_active is not None:
        user.is_active = req.is_active
    if req.password is not None:
        user.password_hash = get_password_hash(req.password)

    db.commit()
    db.refresh(user)

    log_audit(
        db=db,
        action="UPDATE_USER",
        entity_type="User",
        entity_id=user.id,
        user_id=admin_user.id,
        details={"role": user.role.value, "is_active": user.is_active},
    )

    return user


@router.delete("/{user_id}")
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> dict:
    """Soft delete user by setting is_active=False."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own administrator account",
        )

    user.is_active = False
    db.commit()

    log_audit(
        db=db,
        action="DEACTIVATE_USER",
        entity_type="User",
        entity_id=user.id,
        user_id=admin_user.id,
    )

    return {"message": "User deactivated successfully"}
