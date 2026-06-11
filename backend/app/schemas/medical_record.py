"""MediCare Plus – Medical Record Schemas"""
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from app.utils.enums import MedicalRecordType
from app.schemas.patient import PatientSummary
from app.schemas.doctor import DoctorSummary


class MedicalRecordCreate(BaseModel):
    patient_id: int
    title: str
    description: Optional[str] = None
    record_type: MedicalRecordType = MedicalRecordType.OTHER
    record_date: Optional[date] = None


class MedicalRecordUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    record_type: Optional[MedicalRecordType] = None
    file_url: Optional[str] = None
    record_date: Optional[date] = None


class MedicalRecordResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    record_type: MedicalRecordType
    file_url: Optional[str] = None
    record_date: Optional[date] = None
    created_at: datetime
    patient: Optional[PatientSummary] = None
    doctor: Optional[DoctorSummary] = None

    model_config = {"from_attributes": True}
