"""MediCare Plus – Consultation Schemas"""
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from app.utils.enums import ConsultationStatus
from app.schemas.doctor import DoctorSummary
from app.schemas.patient import PatientSummary


class ConsultationCreate(BaseModel):
    appointment_id: int
    diagnosis: Optional[str] = None
    symptoms: Optional[str] = None
    doctor_notes: Optional[str] = None
    follow_up_date: Optional[date] = None


class ConsultationUpdate(BaseModel):
    diagnosis: Optional[str] = None
    symptoms: Optional[str] = None
    doctor_notes: Optional[str] = None
    follow_up_date: Optional[date] = None
    status: Optional[ConsultationStatus] = None


class ConsultationResponse(BaseModel):
    id: int
    appointment_id: int
    doctor_id: int
    patient_id: int
    diagnosis: Optional[str] = None
    symptoms: Optional[str] = None
    doctor_notes: Optional[str] = None
    follow_up_date: Optional[date] = None
    status: ConsultationStatus
    created_at: datetime
    patient: Optional[PatientSummary] = None
    doctor: Optional[DoctorSummary] = None

    model_config = {"from_attributes": True}

