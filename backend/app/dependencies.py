"""
MediCare Plus – FastAPI Dependencies
Shared dependencies for authentication, authorization, and database access.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.utils.security import verify_access_token
from app.utils.enums import UserRole

# ── Security Scheme ───────────────────────────────────────────────────────────
bearer_scheme = HTTPBearer()


# ── Current User ──────────────────────────────────────────────────────────────
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    """Decode JWT and return the authenticated User model instance."""
    from app.models.user import User  # local import to avoid circular deps

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = verify_access_token(credentials.credentials)
    if payload is None:
        raise credentials_exception

    user_id: int = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id), User.is_active == True).first()
    if user is None:
        raise credentials_exception

    return user


def get_current_active_user(current_user=Depends(get_current_user)):
    """Ensure user account is active."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )
    return current_user


# ── Role-Based Access Control ─────────────────────────────────────────────────
def require_roles(*roles: UserRole):
    """
    Dependency factory that restricts access to users with any of the given roles.

    Usage:
        @router.get("/admin-only")
        def admin_endpoint(user = Depends(require_roles(UserRole.ADMIN))):
            ...
    """
    def _check_role(current_user=Depends(get_current_active_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role(s): {[r.value for r in roles]}",
            )
        return current_user

    return _check_role


# ── Convenience Role Dependencies ─────────────────────────────────────────────
require_patient = require_roles(UserRole.PATIENT)
require_doctor = require_roles(UserRole.DOCTOR)
require_admin = require_roles(UserRole.ADMIN)
require_doctor_or_admin = require_roles(UserRole.DOCTOR, UserRole.ADMIN)
require_patient_or_admin = require_roles(UserRole.PATIENT, UserRole.ADMIN)
require_any_role = require_roles(UserRole.PATIENT, UserRole.DOCTOR, UserRole.ADMIN)
