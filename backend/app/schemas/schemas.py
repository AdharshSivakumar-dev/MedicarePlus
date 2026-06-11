"""MediCare Plus – Remaining Schemas (Insurance, Notification, Review, EmergencyContact, DoctorSchedule, AuditLog, Telemedicine, HealthTracker, MedicineReminder, Bed, Admission, EmergencyRequest)"""
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import date, time, datetime
from decimal import Decimal
from app.utils.enums import (
    InsuranceStatus, NotificationType, DayOfWeek,
    TelemedicineStatus, BedType, BedStatus, AdmissionStatus,
    EmergencyPriority, EmergencyRequestStatus
)

# ── Insurance ─────────────────────────────────────────────────────────────────
class InsuranceCreate(BaseModel):
    provider_name: str
    policy_number: str
    coverage_amount: Decimal
    expiry_date: date

class InsuranceUpdate(BaseModel):
    provider_name: Optional[str] = None
    policy_number: Optional[str] = None
    coverage_amount: Optional[Decimal] = None
    expiry_date: Optional[date] = None
    status: Optional[InsuranceStatus] = None

class InsuranceResponse(BaseModel):
    id: int
    patient_id: int
    provider_name: str
    policy_number: str
    coverage_amount: Decimal
    expiry_date: date
    status: InsuranceStatus
    created_at: datetime
    model_config = {"from_attributes": True}

# ── Notification ──────────────────────────────────────────────────────────────
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: NotificationType
    is_read: bool
    created_at: datetime
    model_config = {"from_attributes": True}

# ── Review ────────────────────────────────────────────────────────────────────
class ReviewCreate(BaseModel):
    doctor_id: int
    appointment_id: int
    rating: int
    comment: Optional[str] = None

class ReviewResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    appointment_id: int
    rating: int
    comment: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}

# ── Emergency Contact ─────────────────────────────────────────────────────────
class EmergencyContactCreate(BaseModel):
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None
    is_primary: bool = False

class EmergencyContactUpdate(BaseModel):
    name: Optional[str] = None
    relationship: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_primary: Optional[bool] = None

class EmergencyContactResponse(BaseModel):
    id: int
    patient_id: int
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None
    is_primary: bool
    model_config = {"from_attributes": True}

# ── Doctor Schedule ───────────────────────────────────────────────────────────
class DoctorScheduleCreate(BaseModel):
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    slot_duration_minutes: int = 30
    is_available: bool = True

class DoctorScheduleUpdate(BaseModel):
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    slot_duration_minutes: Optional[int] = None
    is_available: Optional[bool] = None

class DoctorScheduleResponse(BaseModel):
    id: int
    doctor_id: int
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    slot_duration_minutes: int
    is_available: bool
    model_config = {"from_attributes": True}

class AvailableSlot(BaseModel):
    time: str
    is_available: bool

# ── Audit Log ─────────────────────────────────────────────────────────────────
class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    entity: str
    entity_id: Optional[int] = None
    details: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}

# ── Telemedicine ──────────────────────────────────────────────────────────────
class TelemedicineSessionResponse(BaseModel):
    id: int
    appointment_id: int
    daily_room_url: Optional[str] = None
    host_token: Optional[str] = None
    participant_token: Optional[str] = None
    status: TelemedicineStatus
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    model_config = {"from_attributes": True}

# ── Health Tracker ────────────────────────────────────────────────────────────
class HealthMetricCreate(BaseModel):
    weight_kg: Optional[Decimal] = None
    height_cm: Optional[Decimal] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    sugar_level_mg_dl: Optional[Decimal] = None
    heart_rate_bpm: Optional[int] = None
    temperature_celsius: Optional[Decimal] = None
    oxygen_saturation: Optional[Decimal] = None

class HealthMetricResponse(HealthMetricCreate):
    id: int
    patient_id: int
    recorded_at: datetime
    model_config = {"from_attributes": True}

# ── Medicine Reminder ─────────────────────────────────────────────────────────
class MedicineReminderCreate(BaseModel):
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    reminder_times: List[str]
    start_date: date
    end_date: Optional[date] = None
    notes: Optional[str] = None

class MedicineReminderUpdate(BaseModel):
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    reminder_times: Optional[List[str]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None

class MedicineReminderResponse(BaseModel):
    id: int
    patient_id: int
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    reminder_times: List[str]
    start_date: date
    end_date: Optional[date] = None
    is_active: bool
    notes: Optional[str] = None
    model_config = {"from_attributes": True}

# ── Bed ───────────────────────────────────────────────────────────────────────
class BedCreate(BaseModel):
    ward_name: str
    bed_number: str
    bed_type: BedType = BedType.GENERAL
    floor: Optional[int] = None
    notes: Optional[str] = None

class BedUpdate(BaseModel):
    ward_name: Optional[str] = None
    bed_type: Optional[BedType] = None
    status: Optional[BedStatus] = None
    floor: Optional[int] = None
    notes: Optional[str] = None

class BedResponse(BaseModel):
    id: int
    ward_name: str
    bed_number: str
    bed_type: BedType
    status: BedStatus
    floor: Optional[int] = None
    notes: Optional[str] = None
    model_config = {"from_attributes": True}

# ── Admission ─────────────────────────────────────────────────────────────────
class AdmissionCreate(BaseModel):
    patient_id: int
    doctor_id: Optional[int] = None
    bed_id: Optional[int] = None
    reason: str
    notes: Optional[str] = None

class AdmissionDischarge(BaseModel):
    discharge_notes: Optional[str] = None

class AdmissionResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: Optional[int] = None
    bed_id: Optional[int] = None
    reason: str
    notes: Optional[str] = None
    status: AdmissionStatus
    admission_date: datetime
    discharge_date: Optional[datetime] = None
    discharge_notes: Optional[str] = None
    model_config = {"from_attributes": True}

# ── Emergency Request ─────────────────────────────────────────────────────────
class EmergencyRequestCreate(BaseModel):
    requester_name: str
    requester_phone: str
    description: str
    location: Optional[str] = None
    priority: EmergencyPriority = EmergencyPriority.HIGH

class EmergencyRequestUpdate(BaseModel):
    priority: Optional[EmergencyPriority] = None
    status: Optional[EmergencyRequestStatus] = None
    handler_notes: Optional[str] = None

class EmergencyRequestResponse(BaseModel):
    id: int
    patient_id: Optional[int] = None
    requester_name: str
    requester_phone: str
    description: str
    location: Optional[str] = None
    priority: EmergencyPriority
    status: EmergencyRequestStatus
    handler_notes: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}

# ── AI Chat ───────────────────────────────────────────────────────────────────
class AIChatMessage(BaseModel):
    message: str

class AIChatResponse(BaseModel):
    response: str
    timestamp: datetime
