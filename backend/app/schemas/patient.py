"""MediCare Plus – Patient Schemas"""
from pydantic import BaseModel, computed_field
from typing import Optional
from datetime import date, datetime
from app.utils.enums import Gender, BloodGroup


class PatientBase(BaseModel):
    full_name: str
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[BloodGroup] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[BloodGroup] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    profile_picture: Optional[str] = None


class PatientResponse(PatientBase):
    id: int
    user_id: int
    profile_picture: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PatientSummary(BaseModel):
    """Compact patient representation used in doctor/admin views."""
    id: int
    full_name: str
    gender: Optional[Gender] = None
    blood_group: Optional[BloodGroup] = None
    phone: Optional[str] = None
    profile_picture: Optional[str] = None

    @computed_field
    @property
    def user(self) -> dict:
        return {"full_name": self.full_name}

    model_config = {"from_attributes": True}

