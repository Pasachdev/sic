from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from app.schemas.user import UserResponse


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class RefreshTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class PasswordResetRequest(BaseModel):
    contact: str = Field(..., min_length=3, max_length=255)


class PasswordResetChallengeResponse(BaseModel):
    challenge_id: str
    message: str


class PasswordResetVerifyRequest(BaseModel):
    challenge_id: str
    otp: str = Field(..., pattern=r"^\d{6}$")


class PasswordResetCompleteRequest(BaseModel):
    challenge_id: str
    new_password: str = Field(..., min_length=8, max_length=128)


class TokenPayload(BaseModel):
    sub: str
    role: Optional[str] = None
    type: Optional[str] = "access"
    exp: Optional[int] = None
