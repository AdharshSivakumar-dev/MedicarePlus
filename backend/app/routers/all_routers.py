"""MediCare Plus – Remaining Routers (Medical Records, Lab Tests, Insurance, Reviews, Search, Emergency Contacts, Doctor Schedules, Audit Logs, Telemedicine, Health Tracker, Medicine Reminders, Beds, Admissions, Emergency Requests)"""

# ── Medical Records ────────────────────────────────────────────────────────────
from fastapi import APIRouter as _APIRouter, Depends as _Depends, HTTPException as _HTTPException, UploadFile as _UploadFile, File as _File, status as _status
from pydantic import BaseModel as _BaseModel
from sqlalchemy.orm import Session as _Session
from app.database import get_db as _get_db
from app.dependencies import (
    get_current_active_user as _active_user,
    require_doctor as _req_doctor,
    require_admin as _req_admin,
    require_doctor_or_admin as _req_doc_admin,
    require_patient as _req_patient,
    require_any_role as _req_any,
)
from app.utils.enums import UserRole as _UserRole
from app.utils.pagination import paginate as _paginate, PaginatedResponse as _PR
from app.services import file_service as _fs, audit_service as _audit
from app.models.user import User as _User
from app.schemas.medical_record import MedicalRecordResponse as _MedicalRecordResponse
from app.schemas.lab_test import LabTestResponse as _LabTestResponse
from app.schemas.schemas import HealthMetricResponse as _HealthMetricResponse, TelemedicineSessionResponse as _TelemedicineSessionResponse

# ═══════════════════════════════════════════════════════════════════════════════
# Medical Records
# ═══════════════════════════════════════════════════════════════════════════════
medical_records_router = _APIRouter(prefix="/api/v1/medical-records", tags=["Medical Records"])

@medical_records_router.post("/", response_model=_MedicalRecordResponse, status_code=_status.HTTP_201_CREATED)
def create_medical_record(
    title: str,
    patient_id: int,
    record_type: str = "OTHER",
    description: str = None,
    file: _UploadFile = _File(None),
    current_user: _User = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.medical_record import MedicalRecord
    from app.utils.enums import MedicalRecordType
    from app.models.doctor import Doctor
    file_url = None
    if file:
        file_url = _fs.save_medical_document(file)
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first() if current_user.role == _UserRole.DOCTOR else None
    
    # Ensure record_type is a valid enum value, otherwise default to OTHER
    try:
        MedicalRecordType(record_type)
    except ValueError:
        record_type = MedicalRecordType.OTHER.value

    record = MedicalRecord(
        patient_id=patient_id,
        doctor_id=doctor.id if doctor else None,
        title=title,
        description=description,
        record_type=record_type,
        file_url=file_url,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record

@medical_records_router.get("/", response_model=_PR[_MedicalRecordResponse])
def list_medical_records(
    page: int = 1, page_size: int = 20,
    current_user: _User = _Depends(_active_user),
    db: _Session = _Depends(_get_db),
):
    from app.models.medical_record import MedicalRecord
    from app.models.patient import Patient
    from app.models.doctor import Doctor
    from app.models.appointment import Appointment
    from sqlalchemy.orm import joinedload
    query = db.query(MedicalRecord).options(joinedload(MedicalRecord.patient), joinedload(MedicalRecord.doctor))
    if current_user.role == _UserRole.PATIENT:
        # Patients only see their own records
        pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not pat:
            return _paginate([], 0, page, page_size)
        query = query.filter(MedicalRecord.patient_id == pat.id)
    elif current_user.role == _UserRole.DOCTOR:
        # Doctors see ALL records for ALL patients without restrictions (as requested)
        doc = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doc:
            return _paginate([], 0, page, page_size)
        # No filter applied, query remains unmodified
    # ADMIN role: no filter — sees all records
    total = query.count()
    items = query.order_by(MedicalRecord.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)


@medical_records_router.put("/{record_id}", response_model=_MedicalRecordResponse)
def update_medical_record(
    record_id: int,
    title: str = None, description: str = None, record_type: str = None,
    current_user: _User = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.medical_record import MedicalRecord
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise _HTTPException(status_code=404, detail="Record not found")
    if title is not None:
        record.title = title
    if description is not None:
        record.description = description
    if record_type is not None:
        record.record_type = record_type
    db.commit()
    db.refresh(record)
    return record

@medical_records_router.delete("/{record_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_medical_record(record_id: int, current_user = _Depends(_req_doc_admin), db: _Session = _Depends(_get_db)):
    from app.models.medical_record import MedicalRecord
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise _HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# Lab Tests
# ═══════════════════════════════════════════════════════════════════════════════
lab_tests_router = _APIRouter(prefix="/api/v1/lab-tests", tags=["Lab Tests"])

@lab_tests_router.post("/", response_model=_LabTestResponse, status_code=_status.HTTP_201_CREATED)
def create_lab_test(
    patient_id: int, test_name: str, test_type: str = None, notes: str = None,
    current_user: _User = _Depends(_req_doctor),
    db: _Session = _Depends(_get_db),
):
    from app.models.lab_test import LabTest
    from app.models.doctor import Doctor
    from datetime import date
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    test = LabTest(patient_id=patient_id, doctor_id=doctor.id, test_name=test_name,
                   test_type=test_type, requested_date=date.today(), notes=notes)
    db.add(test)
    db.commit()
    db.refresh(test)
    return test

@lab_tests_router.get("/", response_model=_PR[_LabTestResponse])
def list_lab_tests(
    page: int = 1, page_size: int = 20,
    current_user: _User = _Depends(_active_user),
    db: _Session = _Depends(_get_db),
):
    from app.models.lab_test import LabTest
    from app.models.patient import Patient
    from app.models.doctor import Doctor
    from sqlalchemy.orm import joinedload
    query = db.query(LabTest).options(joinedload(LabTest.patient), joinedload(LabTest.doctor))
    if current_user.role == _UserRole.PATIENT:
        pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        query = query.filter(LabTest.patient_id == pat.id)
    elif current_user.role == _UserRole.DOCTOR:
        doc = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        query = query.filter(LabTest.doctor_id == doc.id)
    total = query.count()
    items = query.order_by(LabTest.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)

@lab_tests_router.put("/{test_id}/result", response_model=_LabTestResponse)
def update_lab_result(
    test_id: int, result: str, result_file: _UploadFile = _File(None),
    current_user = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.lab_test import LabTest
    from app.utils.enums import LabTestStatus
    from datetime import date
    from app.services import notification_service
    test = db.query(LabTest).filter(LabTest.id == test_id).first()
    if not test:
        raise _HTTPException(status_code=404, detail="Lab test not found")
    test.result = result
    test.status = LabTestStatus.COMPLETED
    test.result_date = date.today()
    if result_file:
        test.result_file_url = _fs.save_lab_result(result_file)
    db.commit()
    db.refresh(test)
    notification_service.notify_lab_result_ready(db, test.patient.user_id, test.id)
    return test

# ═══════════════════════════════════════════════════════════════════════════════
# Insurance
# ═══════════════════════════════════════════════════════════════════════════════
insurance_router = _APIRouter(prefix="/api/v1/insurance", tags=["Insurance"])

class _InsuranceBody(_BaseModel):
    provider_name: str
    policy_number: str
    coverage_amount: float
    expiry_date: str

class _InsuranceUpdate(_BaseModel):
    provider_name: str = None
    policy_number: str = None
    coverage_amount: float = None
    expiry_date: str = None

@insurance_router.post("/", status_code=_status.HTTP_201_CREATED)
def add_insurance(
    data: _InsuranceBody,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.insurance import Insurance
    from app.models.patient import Patient
    from datetime import date
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    ins = Insurance(patient_id=pat.id, provider_name=data.provider_name, policy_number=data.policy_number,
                    coverage_amount=data.coverage_amount, expiry_date=date.fromisoformat(data.expiry_date))
    db.add(ins)
    db.commit()
    db.refresh(ins)
    return ins

@insurance_router.get("/")
def list_insurance(current_user: _User = _Depends(_active_user), db: _Session = _Depends(_get_db)):
    from app.models.insurance import Insurance
    from app.models.patient import Patient
    if current_user.role == _UserRole.PATIENT:
        pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        return db.query(Insurance).filter(Insurance.patient_id == pat.id).all()
    return db.query(Insurance).all()

@insurance_router.put("/{ins_id}")
def update_insurance(
    ins_id: int, data: _InsuranceUpdate,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.insurance import Insurance
    from app.models.patient import Patient
    from datetime import date
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    ins = db.query(Insurance).filter(Insurance.id == ins_id, Insurance.patient_id == pat.id).first()
    if not ins:
        raise _HTTPException(status_code=404, detail="Insurance not found")
    if data.provider_name is not None:
        ins.provider_name = data.provider_name
    if data.policy_number is not None:
        ins.policy_number = data.policy_number
    if data.coverage_amount is not None:
        ins.coverage_amount = data.coverage_amount
    if data.expiry_date is not None:
        ins.expiry_date = date.fromisoformat(data.expiry_date)
    db.commit()
    db.refresh(ins)
    return ins

@insurance_router.delete("/{ins_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_insurance(
    ins_id: int,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.insurance import Insurance
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    ins = db.query(Insurance).filter(Insurance.id == ins_id, Insurance.patient_id == pat.id).first()
    if not ins:
        raise _HTTPException(status_code=404, detail="Insurance not found")
    db.delete(ins)
    db.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# Reviews
# ═══════════════════════════════════════════════════════════════════════════════
reviews_router = _APIRouter(prefix="/api/v1/reviews", tags=["Reviews"])

@reviews_router.post("/", status_code=_status.HTTP_201_CREATED)
def submit_review(
    doctor_id: int, appointment_id: int, rating: int, comment: str = None,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.review import Review
    from app.models.appointment import Appointment
    from app.models.patient import Patient
    from app.models.doctor import Doctor
    from sqlalchemy import func
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    appt = db.query(Appointment).filter(Appointment.id == appointment_id, Appointment.patient_id == pat.id).first()
    if not appt or appt.status.value != "COMPLETED":
        raise _HTTPException(status_code=400, detail="Can only review completed appointments")
    existing = db.query(Review).filter(Review.appointment_id == appointment_id).first()
    if existing:
        raise _HTTPException(status_code=409, detail="Review already submitted")
    if not (1 <= rating <= 5):
        raise _HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    review = Review(patient_id=pat.id, doctor_id=doctor_id, appointment_id=appointment_id, rating=rating, comment=comment)
    db.add(review)
    # Update doctor aggregate rating
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if doctor:
        all_ratings = db.query(func.avg(Review.rating)).filter(Review.doctor_id == doctor_id).scalar()
        doctor.rating = all_ratings or 0
        doctor.total_reviews = db.query(Review).filter(Review.doctor_id == doctor_id).count() + 1
    db.commit()
    db.refresh(review)
    return review

@reviews_router.get("/doctor/{doctor_id}")
def get_doctor_reviews(doctor_id: int, page: int = 1, page_size: int = 10, db: _Session = _Depends(_get_db)):
    from app.models.review import Review
    query = db.query(Review).filter(Review.doctor_id == doctor_id)
    total = query.count()
    items = query.order_by(Review.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)

# ═══════════════════════════════════════════════════════════════════════════════
# Emergency Contacts
# ═══════════════════════════════════════════════════════════════════════════════
emergency_contacts_router = _APIRouter(prefix="/api/v1/emergency-contacts", tags=["Emergency Contacts"])

@emergency_contacts_router.get("/")
def list_emergency_contacts(current_user: _User = _Depends(_req_patient), db: _Session = _Depends(_get_db)):
    from app.models.emergency_contact import EmergencyContact
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    return db.query(EmergencyContact).filter(EmergencyContact.patient_id == pat.id).all()

class _EmergencyContactBody(_BaseModel):
    name: str
    relationship: str
    phone: str
    email: str = None
    is_primary: bool = False

@emergency_contacts_router.post("/", status_code=_status.HTTP_201_CREATED)
def add_emergency_contact(
    data: _EmergencyContactBody,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.emergency_contact import EmergencyContact
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    contact = EmergencyContact(patient_id=pat.id, name=data.name, relationship=data.relationship,
                               phone=data.phone, email=data.email, is_primary=data.is_primary)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact

@emergency_contacts_router.delete("/{contact_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_emergency_contact(contact_id: int, current_user: _User = _Depends(_req_patient), db: _Session = _Depends(_get_db)):
    from app.models.emergency_contact import EmergencyContact
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    contact = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id, EmergencyContact.patient_id == pat.id).first()
    if not contact:
        raise _HTTPException(status_code=404, detail="Contact not found")
    db.delete(contact)
    db.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# Doctor Schedules
# ═══════════════════════════════════════════════════════════════════════════════
doctor_schedules_router = _APIRouter(prefix="/api/v1/schedules", tags=["Doctor Schedules"])

@doctor_schedules_router.get("/me")
def get_my_schedule(current_user: _User = _Depends(_req_doctor), db: _Session = _Depends(_get_db)):
    """Doctor: get own schedule."""
    from app.models.doctor_schedule import DoctorSchedule
    from app.models.doctor import Doctor
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        return []
    return db.query(DoctorSchedule).filter(DoctorSchedule.doctor_id == doctor.id).all()

@doctor_schedules_router.get("/doctor/{doctor_id}")
def get_doctor_schedule(doctor_id: int, db: _Session = _Depends(_get_db)):
    from app.models.doctor_schedule import DoctorSchedule
    return db.query(DoctorSchedule).filter(DoctorSchedule.doctor_id == doctor_id).all()

class _ScheduleBody(_BaseModel):
    day_of_week: str
    start_time: str
    end_time: str
    slot_duration_minutes: int = 30
    is_available: bool = True

class _ScheduleUpdate(_BaseModel):
    start_time: str = None
    end_time: str = None
    slot_duration_minutes: int = None
    is_available: bool = None

@doctor_schedules_router.post("/", status_code=_status.HTTP_201_CREATED)
def create_schedule(
    data: _ScheduleBody,
    current_user: _User = _Depends(_req_doctor),
    db: _Session = _Depends(_get_db),
):
    from app.models.doctor_schedule import DoctorSchedule
    from app.models.doctor import Doctor
    from app.utils.enums import DayOfWeek
    from datetime import time
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    st = time.fromisoformat(data.start_time)
    et = time.fromisoformat(data.end_time)
    # Check if slot for this day already exists — update instead of creating duplicate
    existing = db.query(DoctorSchedule).filter(
        DoctorSchedule.doctor_id == doctor.id,
        DoctorSchedule.day_of_week == DayOfWeek(data.day_of_week)
    ).first()
    if existing:
        existing.start_time = st
        existing.end_time = et
        existing.slot_duration_minutes = data.slot_duration_minutes
        existing.is_available = data.is_available
        db.commit()
        db.refresh(existing)
        return existing
    schedule = DoctorSchedule(doctor_id=doctor.id, day_of_week=DayOfWeek(data.day_of_week),
                              start_time=st, end_time=et, slot_duration_minutes=data.slot_duration_minutes,
                              is_available=data.is_available)
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule

@doctor_schedules_router.put("/{schedule_id}")
def update_schedule(
    schedule_id: int,
    data: _ScheduleUpdate,
    current_user: _User = _Depends(_req_doctor),
    db: _Session = _Depends(_get_db),
):
    from app.models.doctor_schedule import DoctorSchedule
    from app.models.doctor import Doctor
    from datetime import time
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    schedule = db.query(DoctorSchedule).filter(
        DoctorSchedule.id == schedule_id, DoctorSchedule.doctor_id == doctor.id
    ).first()
    if not schedule:
        raise _HTTPException(status_code=404, detail="Schedule not found")
    if data.start_time is not None:
        schedule.start_time = time.fromisoformat(data.start_time)
    if data.end_time is not None:
        schedule.end_time = time.fromisoformat(data.end_time)
    if data.slot_duration_minutes is not None:
        schedule.slot_duration_minutes = data.slot_duration_minutes
    if data.is_available is not None:
        schedule.is_available = data.is_available
    db.commit()
    db.refresh(schedule)
    return schedule

@doctor_schedules_router.delete("/{schedule_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_schedule(
    schedule_id: int,
    current_user: _User = _Depends(_req_doctor),
    db: _Session = _Depends(_get_db),
):
    from app.models.doctor_schedule import DoctorSchedule
    from app.models.doctor import Doctor
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    schedule = db.query(DoctorSchedule).filter(
        DoctorSchedule.id == schedule_id, DoctorSchedule.doctor_id == doctor.id
    ).first()
    if not schedule:
        raise _HTTPException(status_code=404, detail="Schedule not found")
    db.delete(schedule)
    db.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# Audit Logs
# ═══════════════════════════════════════════════════════════════════════════════
audit_logs_router = _APIRouter(prefix="/api/v1/audit-logs", tags=["Audit Logs"])

@audit_logs_router.get("/")
def list_audit_logs(
    page: int = 1, page_size: int = 50,
    action: str = None,
    current_user = _Depends(_req_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.audit_log import AuditLog
    query = db.query(AuditLog)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    total = query.count()
    items = query.order_by(AuditLog.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)

# ═══════════════════════════════════════════════════════════════════════════════
# Telemedicine
# ═══════════════════════════════════════════════════════════════════════════════
telemedicine_router = _APIRouter(prefix="/api/v1/telemedicine", tags=["Telemedicine"])

@telemedicine_router.post("/session", response_model=_TelemedicineSessionResponse)
def create_telemedicine_session(
    appointment_id: int,
    current_user: _User = _Depends(_req_doctor),
    db: _Session = _Depends(_get_db),
):
    from app.models.telemedicine import TelemedicineSession
    from app.models.appointment import Appointment
    from app.models.doctor import Doctor
    from app.services import daily_service
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise _HTTPException(status_code=404, detail="Appointment not found")
    room_name = f"medicare-appt-{appointment_id}"
    try:
        room = daily_service.create_room(room_name)
        host_token = daily_service.create_meeting_token(room_name, is_owner=True)
        participant_token = daily_service.create_meeting_token(room_name, is_owner=False)
        room_url = room.get("url", f"https://{room_name}.daily.co/{room_name}")
    except Exception:
        room_url = f"https://medicare-placeholder.daily.co/{room_name}"
        host_token = ""
        participant_token = ""
    session = TelemedicineSession(
        appointment_id=appointment_id,
        daily_room_name=room_name,
        daily_room_url=room_url,
        host_token=host_token,
        participant_token=participant_token,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session

@telemedicine_router.get("/session/{appointment_id}", response_model=_TelemedicineSessionResponse)
def get_telemedicine_session(
    appointment_id: int,
    current_user: _User = _Depends(_active_user),
    db: _Session = _Depends(_get_db),
):
    from app.models.telemedicine import TelemedicineSession
    session = db.query(TelemedicineSession).filter(TelemedicineSession.appointment_id == appointment_id).first()
    if not session:
        raise _HTTPException(status_code=404, detail="Telemedicine session not found")
    return session

# ═══════════════════════════════════════════════════════════════════════════════
# Health Tracker
# ═══════════════════════════════════════════════════════════════════════════════
health_tracker_router = _APIRouter(prefix="/api/v1/health-tracker", tags=["Health Tracker"])

class _HealthMetricBody(_BaseModel):
    weight_kg: float = None
    height_cm: float = None
    blood_pressure_systolic: int = None
    blood_pressure_diastolic: int = None
    sugar_level_mg_dl: float = None
    heart_rate_bpm: int = None
    temperature_celsius: float = None
    oxygen_saturation: float = None

@health_tracker_router.post("/", response_model=_HealthMetricResponse, status_code=_status.HTTP_201_CREATED)
def log_health_metric(
    data: _HealthMetricBody,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.health_tracker import HealthMetric
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    metric = HealthMetric(
        patient_id=pat.id,
        weight_kg=data.weight_kg,
        height_cm=data.height_cm,
        blood_pressure_systolic=data.blood_pressure_systolic,
        blood_pressure_diastolic=data.blood_pressure_diastolic,
        sugar_level_mg_dl=data.sugar_level_mg_dl,
        heart_rate_bpm=data.heart_rate_bpm,
        temperature_celsius=data.temperature_celsius,
        oxygen_saturation=data.oxygen_saturation,
    )
    db.add(metric)
    db.commit()
    db.refresh(metric)
    return metric

@health_tracker_router.delete("/{metric_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_health_metric(
    metric_id: int,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.health_tracker import HealthMetric
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    metric = db.query(HealthMetric).filter(HealthMetric.id == metric_id, HealthMetric.patient_id == pat.id).first()
    if not metric:
        raise _HTTPException(status_code=404, detail="Metric not found")
    db.delete(metric)
    db.commit()

@health_tracker_router.get("/", response_model=_PR[_HealthMetricResponse])
def list_health_metrics(
    page: int = 1, page_size: int = 30,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.health_tracker import HealthMetric
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    query = db.query(HealthMetric).filter(HealthMetric.patient_id == pat.id)
    total = query.count()
    items = query.order_by(HealthMetric.recorded_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)

# ═══════════════════════════════════════════════════════════════════════════════
# Medicine Reminders
# ═══════════════════════════════════════════════════════════════════════════════
medicine_reminders_router = _APIRouter(prefix="/api/v1/reminders", tags=["Medicine Reminders"])

@medicine_reminders_router.get("/")
def list_reminders(current_user: _User = _Depends(_req_patient), db: _Session = _Depends(_get_db)):
    from app.models.medicine_reminder import MedicineReminder
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    return db.query(MedicineReminder).filter(MedicineReminder.patient_id == pat.id).all()

class _ReminderBody(_BaseModel):
    medicine_name: str
    dosage: str = None
    frequency: str = None
    reminder_times: list = ["08:00", "20:00"]
    start_date: str = None
    end_date: str = None
    notes: str = None

@medicine_reminders_router.post("/", status_code=_status.HTTP_201_CREATED)
def create_reminder(
    data: _ReminderBody,
    current_user: _User = _Depends(_req_patient),
    db: _Session = _Depends(_get_db),
):
    from app.models.medicine_reminder import MedicineReminder
    from app.models.patient import Patient
    from datetime import date
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    reminder = MedicineReminder(
        patient_id=pat.id, medicine_name=data.medicine_name, dosage=data.dosage,
        frequency=data.frequency, reminder_times=data.reminder_times,
        start_date=date.fromisoformat(data.start_date) if data.start_date else date.today(),
        end_date=date.fromisoformat(data.end_date) if data.end_date else None,
        notes=data.notes,
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    return reminder

@medicine_reminders_router.delete("/{reminder_id}", status_code=_status.HTTP_204_NO_CONTENT)
def delete_reminder(reminder_id: int, current_user: _User = _Depends(_req_patient), db: _Session = _Depends(_get_db)):
    from app.models.medicine_reminder import MedicineReminder
    from app.models.patient import Patient
    pat = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    reminder = db.query(MedicineReminder).filter(MedicineReminder.id == reminder_id, MedicineReminder.patient_id == pat.id).first()
    if not reminder:
        raise _HTTPException(status_code=404, detail="Reminder not found")
    db.delete(reminder)
    db.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# Beds
# ═══════════════════════════════════════════════════════════════════════════════
beds_router = _APIRouter(prefix="/api/v1/beds", tags=["Bed Management"])

@beds_router.get("/")
def list_beds(
    ward: str = None, status_filter: str = None,
    current_user = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.bed import Bed
    query = db.query(Bed)
    if ward:
        query = query.filter(Bed.ward_name.ilike(f"%{ward}%"))
    if status_filter:
        from app.utils.enums import BedStatus
        query = query.filter(Bed.status == BedStatus(status_filter))
    return query.all()

@beds_router.post("/", status_code=_status.HTTP_201_CREATED)
def create_bed(
    ward_name: str, bed_number: str, bed_type: str = "GENERAL", floor: int = None,
    current_user = _Depends(_req_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.bed import Bed
    from app.utils.enums import BedType
    bed = Bed(ward_name=ward_name, bed_number=bed_number, bed_type=BedType(bed_type), floor=floor)
    db.add(bed)
    db.commit()
    db.refresh(bed)
    return bed

@beds_router.put("/{bed_id}/status")
def update_bed_status(
    bed_id: int, status: str,
    current_user = _Depends(_req_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.bed import Bed
    from app.utils.enums import BedStatus
    bed = db.query(Bed).filter(Bed.id == bed_id).first()
    if not bed:
        raise _HTTPException(status_code=404, detail="Bed not found")
    bed.status = BedStatus(status)
    db.commit()
    db.refresh(bed)
    return bed

# ═══════════════════════════════════════════════════════════════════════════════
# Admissions
# ═══════════════════════════════════════════════════════════════════════════════
admissions_router = _APIRouter(prefix="/api/v1/admissions", tags=["Admissions"])

@admissions_router.post("/", status_code=_status.HTTP_201_CREATED)
def admit_patient(
    patient_id: int, reason: str, bed_id: int = None, doctor_id: int = None, notes: str = None,
    current_user = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.admission import Admission
    from app.models.bed import Bed
    from app.utils.enums import BedStatus
    if bed_id:
        bed = db.query(Bed).filter(Bed.id == bed_id).first()
        if bed and bed.status == BedStatus.AVAILABLE:
            bed.status = BedStatus.OCCUPIED
    admission = Admission(patient_id=patient_id, doctor_id=doctor_id, bed_id=bed_id,
                          reason=reason, notes=notes)
    db.add(admission)
    db.commit()
    db.refresh(admission)
    return admission

@admissions_router.get("/")
def list_admissions(
    page: int = 1, page_size: int = 20,
    current_user = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.admission import Admission
    total = db.query(Admission).count()
    items = db.query(Admission).order_by(Admission.admission_date.desc()).offset((page-1)*page_size).limit(page_size).all()
    
    response_items = []
    for adm in items:
        response_items.append({
            "id": adm.id,
            "patient_id": adm.patient_id,
            "patient_name": adm.patient.full_name if adm.patient else "Unknown",
            "doctor_id": adm.doctor_id,
            "doctor_name": adm.doctor.full_name if adm.doctor else "None",
            "bed_id": adm.bed_id,
            "bed_number": adm.bed.bed_number if adm.bed else "N/A",
            "reason": adm.reason,
            "notes": adm.notes,
            "status": adm.status.value if hasattr(adm.status, 'value') else adm.status,
            "admission_date": adm.admission_date,
            "discharge_date": adm.discharge_date,
            "discharge_notes": adm.discharge_notes
        })
    return _paginate(response_items, total, page, page_size)


@admissions_router.put("/{admission_id}/discharge")
def discharge_patient(
    admission_id: int, discharge_notes: str = None,
    current_user = _Depends(_req_doc_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.admission import Admission
    from app.models.bed import Bed
    from app.utils.enums import AdmissionStatus, BedStatus
    from datetime import datetime
    admission = db.query(Admission).filter(Admission.id == admission_id).first()
    if not admission:
        raise _HTTPException(status_code=404, detail="Admission not found")
    admission.status = AdmissionStatus.DISCHARGED
    admission.discharge_date = datetime.utcnow()
    admission.discharge_notes = discharge_notes
    if admission.bed_id:
        bed = db.query(Bed).filter(Bed.id == admission.bed_id).first()
        if bed:
            bed.status = BedStatus.AVAILABLE
    db.commit()
    db.refresh(admission)
    return admission

# ═══════════════════════════════════════════════════════════════════════════════
# Emergency Requests
# ═══════════════════════════════════════════════════════════════════════════════
emergency_requests_router = _APIRouter(prefix="/api/v1/emergency-requests", tags=["Emergency Requests"])

@emergency_requests_router.post("/", status_code=_status.HTTP_201_CREATED)
def submit_emergency_request(
    requester_name: str, requester_phone: str, description: str,
    location: str = None, priority: str = "HIGH",
    db: _Session = _Depends(_get_db),
):
    """Public: submit an emergency request (no auth required)."""
    from app.models.emergency_request import EmergencyRequest
    from app.utils.enums import EmergencyPriority
    req = EmergencyRequest(
        requester_name=requester_name, requester_phone=requester_phone,
        description=description, location=location, priority=EmergencyPriority(priority),
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req

@emergency_requests_router.get("/")
def list_emergency_requests(
    page: int = 1, page_size: int = 20,
    priority: str = None, status_filter: str = None,
    current_user = _Depends(_req_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.emergency_request import EmergencyRequest
    from app.utils.enums import EmergencyPriority, EmergencyRequestStatus
    query = db.query(EmergencyRequest)
    if priority:
        query = query.filter(EmergencyRequest.priority == EmergencyPriority(priority))
    if status_filter:
        query = query.filter(EmergencyRequest.status == EmergencyRequestStatus(status_filter))
    total = query.count()
    items = query.order_by(EmergencyRequest.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)

@emergency_requests_router.put("/{req_id}/status")
def update_emergency_status(
    req_id: int, status: str, handler_notes: str = None,
    current_user = _Depends(_req_admin),
    db: _Session = _Depends(_get_db),
):
    from app.models.emergency_request import EmergencyRequest
    from app.utils.enums import EmergencyRequestStatus
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == req_id).first()
    if not req:
        raise _HTTPException(status_code=404, detail="Emergency request not found")
    req.status = EmergencyRequestStatus(status)
    if handler_notes:
        req.handler_notes = handler_notes
    db.commit()
    db.refresh(req)
    return req

# ═══════════════════════════════════════════════════════════════════════════════
# Search
# ═══════════════════════════════════════════════════════════════════════════════
search_router = _APIRouter(prefix="/api/v1/search", tags=["Search"])

@search_router.get("/doctors")
def search_doctors(
    q: str = None,
    specialization: str = None,
    department_id: int = None,
    min_rating: float = None,
    max_fee: float = None,
    available_only: bool = False,
    page: int = 1,
    page_size: int = 20,
    db: _Session = _Depends(_get_db),
):
    """Public: search and filter doctors."""
    from app.models.doctor import Doctor
    from app.utils.enums import AvailabilityStatus
    query = db.query(Doctor)
    if q:
        query = query.filter(Doctor.full_name.ilike(f"%{q}%"))
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))
    if department_id:
        query = query.filter(Doctor.department_id == department_id)
    if min_rating:
        query = query.filter(Doctor.rating >= min_rating)
    if max_fee:
        query = query.filter(Doctor.consultation_fee <= max_fee)
    if available_only:
        query = query.filter(Doctor.availability_status == AvailabilityStatus.AVAILABLE)
    total = query.count()
    items = query.order_by(Doctor.rating.desc()).offset((page-1)*page_size).limit(page_size).all()
    return _paginate(items, total, page, page_size)
