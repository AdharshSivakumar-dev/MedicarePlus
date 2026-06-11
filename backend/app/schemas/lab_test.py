"""MediCare Plus – Lab Test Schemas"""
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from app.utils.enums import LabTestStatus
from app.schemas.patient import PatientSummary
from app.schemas.doctor import DoctorSummary


class LabTestCreate(BaseModel):
    patient_id: int
    test_name: str
    test_type: Optional[str] = None
    requested_date: date
    notes: Optional[str] = None


class LabTestResultUpdate(BaseModel):
    result: Optional[str] = None
    result_date: Optional[date] = None
    status: LabTestStatus


class LabTestUpdate(BaseModel):
    test_name: Optional[str] = None
    test_type: Optional[str] = None
    status: Optional[LabTestStatus] = None
    result: Optional[str] = None
    result_file_url: Optional[str] = None
    result_date: Optional[date] = None
    notes: Optional[str] = None


class LabTestResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: Optional[int] = None
    test_name: str
    test_type: Optional[str] = None
    status: LabTestStatus
    result: Optional[str] = None
    result_file_url: Optional[str] = None
    requested_date: date
    result_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime
    patient: Optional[PatientSummary] = None
    doctor: Optional[DoctorSummary] = None

    model_config = {"from_attributes": True}
