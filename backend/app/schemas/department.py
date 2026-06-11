"""MediCare Plus – Department Schemas"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DepartmentCreate(BaseModel):
    name: str
    description: Optional[str] = None
    icon_name: Optional[str] = "stethoscope"
    head_doctor_id: Optional[int] = None


class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon_name: Optional[str] = None
    head_doctor_id: Optional[int] = None


class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    icon_name: Optional[str] = None
    head_doctor_id: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DepartmentWithStats(DepartmentResponse):
    total_doctors: int = 0
    total_appointments: int = 0
