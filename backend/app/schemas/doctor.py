"""MediCare Plus – Doctor Schemas"""
from pydantic import BaseModel, computed_field
from typing import Optional
from decimal import Decimal
from datetime import datetime
from app.utils.enums import AvailabilityStatus


class DoctorBase(BaseModel):
    full_name: str
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = 0
    consultation_fee: Optional[Decimal] = Decimal("0.00")
    bio: Optional[str] = None


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    full_name: Optional[str] = None
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    consultation_fee: Optional[Decimal] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None
    department_id: Optional[int] = None
    availability_status: Optional[AvailabilityStatus] = None


class DoctorResponse(DoctorBase):
    id: int
    user_id: int
    department_id: Optional[int] = None
    availability_status: AvailabilityStatus
    profile_picture: Optional[str] = None
    rating: Optional[Decimal] = Decimal("0.00")
    total_reviews: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class DoctorWithDepartment(DoctorResponse):
    department_name: Optional[str] = None

    model_config = {"from_attributes": True}


class DoctorSummary(BaseModel):
    """Compact doctor representation for listings."""
    id: int
    full_name: str
    specialization: Optional[str] = None
    consultation_fee: Optional[Decimal] = None
    availability_status: AvailabilityStatus
    profile_picture: Optional[str] = None
    rating: Optional[Decimal] = None
    total_reviews: int = 0
    experience_years: Optional[int] = 0
    department_name: Optional[str] = None

    @computed_field
    @property
    def user(self) -> dict:
        return {"full_name": self.full_name}

    model_config = {"from_attributes": True}

