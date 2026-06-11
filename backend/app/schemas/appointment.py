"""MediCare Plus – Appointment Schemas"""
from pydantic import BaseModel, computed_field
from typing import Optional
from datetime import date, time, datetime
from app.utils.enums import AppointmentType, AppointmentStatus
from app.schemas.patient import PatientSummary
from app.schemas.doctor import DoctorSummary


class AppointmentCreate(BaseModel):
    doctor_id: int
    department_id: Optional[int] = None
    appointment_date: date
    appointment_time: time
    appointment_type: AppointmentType = AppointmentType.IN_PERSON
    reason: Optional[str] = None


class AppointmentReschedule(BaseModel):
    appointment_date: date
    appointment_time: time


class AppointmentCancel(BaseModel):
    cancellation_reason: Optional[str] = None


class AppointmentUpdate(BaseModel):
    notes: Optional[str] = None
    status: Optional[AppointmentStatus] = None
    cancellation_reason: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    department_id: Optional[int] = None
    appointment_date: date
    appointment_time: time
    appointment_type: AppointmentType
    status: AppointmentStatus
    reason: Optional[str] = None
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime

    @computed_field
    @property
    def time_slot(self) -> str:
        return self.appointment_time.strftime("%H:%M")

    @computed_field
    @property
    def symptoms(self) -> Optional[str]:
        return self.reason

    model_config = {"from_attributes": True}


class AppointmentDetailResponse(AppointmentResponse):
    patient: Optional[PatientSummary] = None
    doctor: Optional[DoctorSummary] = None
    department_name: Optional[str] = None

    model_config = {"from_attributes": True}

