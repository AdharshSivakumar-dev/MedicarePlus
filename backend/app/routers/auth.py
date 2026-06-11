"""MediCare Plus – Auth Router"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.password_reset import PasswordResetRequest, PasswordResetStatus
from app.schemas.auth import UserRegister, UserLogin, TokenResponse, UserResponse
from app.utils.security import hash_password, verify_password, create_access_token, create_refresh_token
from app.utils.enums import UserRole
from app.dependencies import get_current_active_user
from app import services
from app.services import audit_service
from pydantic import BaseModel
import secrets
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(data: UserRegister, request: Request, db: Session = Depends(get_db)):
    """Register a new patient or doctor account."""
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    db.flush()  # get user.id before committing

    # Create corresponding profile
    if data.role == UserRole.PATIENT:
        profile = Patient(user_id=user.id, full_name=data.email.split("@")[0])
        db.add(profile)
    elif data.role == UserRole.DOCTOR:
        profile = Doctor(user_id=user.id, full_name=data.email.split("@")[0])
        db.add(profile)

    db.commit()
    db.refresh(user)

    # Audit log
    ip = request.client.host if request.client else None
    audit_service.log_action(db, "USER_REGISTER", "user", user.id, user.id,
                             details={"email": user.email, "role": user.role.value},
                             ip_address=ip)
    return user


@router.post("/login", response_model=TokenResponse)
def login(data: UserLogin, request: Request, db: Session = Depends(get_db)):
    """Authenticate and return JWT tokens."""
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    token_data = {"sub": str(user.id), "role": user.role.value}

    # Audit log successful login
    ip = request.client.host if request.client else None
    audit_service.log_action(db, "USER_LOGIN", "user", user.id, user.id,
                             details={"email": user.email, "role": user.role.value},
                             ip_address=ip)

    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        role=user.role,
        user_id=user.id,
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_active_user)):
    """Return the authenticated user's profile."""
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(current_user: User = Depends(get_current_active_user)):
    """Logout endpoint (client should discard tokens)."""
    return


@router.post("/forgot-password", status_code=status.HTTP_201_CREATED)
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Submit a forgot-password request.
    Creates a PENDING reset request in the DB. Admin must approve it.
    Returns the request id so the user knows it's been submitted.
    """
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        # Don't reveal whether email exists — just return success
        return {"message": "If this email exists, your reset request has been submitted to admin."}

    # Cancel any existing pending request for this user
    db.query(PasswordResetRequest).filter(
        PasswordResetRequest.user_id == user.id,
        PasswordResetRequest.status == PasswordResetStatus.PENDING
    ).update({"status": PasswordResetStatus.DENIED})

    token = secrets.token_urlsafe(48)
    expires = datetime.utcnow() + timedelta(hours=24)
    reset_req = PasswordResetRequest(
        user_id=user.id,
        token=token,
        status=PasswordResetStatus.PENDING,
        expires_at=expires,
    )
    db.add(reset_req)
    db.commit()
    db.refresh(reset_req)

    return {
        "message": "Your password reset request has been submitted. Please contact admin to get your reset token.",
        "request_id": reset_req.id,
    }


@router.post("/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Reset password using an APPROVED token from admin.
    """
    reset_req = db.query(PasswordResetRequest).filter(
        PasswordResetRequest.token == data.token
    ).first()

    if not reset_req:
        raise HTTPException(status_code=404, detail="Invalid reset token")

    if reset_req.status == PasswordResetStatus.DENIED:
        raise HTTPException(status_code=403, detail="This reset request was denied by admin")

    if reset_req.status == PasswordResetStatus.USED:
        raise HTTPException(status_code=400, detail="This reset token has already been used")

    if reset_req.status != PasswordResetStatus.APPROVED:
        raise HTTPException(status_code=400, detail="This reset request has not been approved by admin yet")

    if datetime.utcnow() > reset_req.expires_at:
        raise HTTPException(status_code=400, detail="This reset token has expired. Please submit a new request.")

    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    # Update password
    user = db.query(User).filter(User.id == reset_req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.hashed_password = hash_password(data.new_password)
    reset_req.status = PasswordResetStatus.USED
    db.commit()

    return {"message": "Password has been reset successfully. You can now log in with your new password."}
