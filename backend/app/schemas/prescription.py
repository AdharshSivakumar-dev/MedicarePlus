"""MediCare Plus – Prescription Schemas"""
from pydantic import BaseModel, computed_field
from typing import Optional, List, Dict, Any
from datetime import date, datetime
from app.schemas.doctor import DoctorSummary
from app.schemas.patient import PatientSummary


class MedicationItem(BaseModel):
    medicine_name: Optional[str] = None
    name: Optional[str] = None
    dosage: str
    frequency: str
    duration_days: Optional[int] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None


class PrescriptionCreate(BaseModel):
    consultation_id: Optional[int] = None
    patient_id: Optional[int] = None
    medications: List[MedicationItem]
    instructions: Optional[str] = None
    issued_date: date
    valid_until: Optional[date] = None



class PrescriptionUpdate(BaseModel):
    medications: Optional[List[MedicationItem]] = None
    instructions: Optional[str] = None
    valid_until: Optional[date] = None


class PrescriptionResponse(BaseModel):
    id: int
    consultation_id: Optional[int] = None
    patient_id: int
    doctor_id: int
    medications: List[Dict[str, Any]]
    instructions: Optional[str] = None
    issued_date: date
    valid_until: Optional[date] = None
    created_at: datetime
    doctor: Optional[DoctorSummary] = None
    patient: Optional[PatientSummary] = None

    @computed_field
    @property
    def pdf_url(self) -> str:
        return f"/api/v1/prescriptions/{self.id}/download"

    model_config = {"from_attributes": True}

