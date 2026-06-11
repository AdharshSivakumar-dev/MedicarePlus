"""MediCare Plus – Appointments Router"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.appointment import (
    AppointmentCreate, AppointmentResponse, AppointmentDetailResponse,
    AppointmentReschedule, AppointmentCancel, AppointmentUpdate
)
from app.dependencies import (
    get_current_active_user, require_patient, require_doctor,
    require_admin, require_doctor_or_admin
)
from app.services import notification_service, audit_service
from app.utils.enums import AppointmentStatus, UserRole
from app.utils.pagination import paginate, PaginatedResponse

router = APIRouter(prefix="/api/v1/appointments", tags=["Appointments"])


def _get_patient(db: Session, user_id: int) -> Patient:
    patient = db.query(Patient).filter(Patient.user_id == user_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return patient


def _get_doctor(db: Session, user_id: int) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.user_id == user_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return doctor


@router.post("/", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    data: AppointmentCreate,
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
    request: Request = None,
):
    """Patient: book a new appointment."""
    patient = _get_patient(db, current_user.id)
    doctor = db.query(Doctor).filter(Doctor.id == data.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Check for double-booking
    conflict = db.query(Appointment).filter(
        Appointment.doctor_id == data.doctor_id,
        Appointment.appointment_date == data.appointment_date,
        Appointment.appointment_time == data.appointment_time,
        Appointment.status.notin_([AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW]),
    ).first()
    if conflict:
        raise HTTPException(status_code=409, detail="This time slot is already booked")

    appt = Appointment(
        patient_id=patient.id,
        doctor_id=data.doctor_id,
        department_id=data.department_id,
        appointment_date=data.appointment_date,
        appointment_time=data.appointment_time,
        appointment_type=data.appointment_type,
        reason=data.reason,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)

    # Notify the doctor
    notification_service.notify_new_appointment_request(db, doctor.user_id, appt.id)
    audit_service.log_action(db, "BOOK_APPOINTMENT", "appointment", appt.id, current_user.id,
                             ip_address=request.client.host if request else None)
    return appt


@router.get("/me", response_model=list[AppointmentDetailResponse])
def get_my_appointments(
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Patient: get all own appointments."""
    patient = _get_patient(db, current_user.id)
    appts = db.query(Appointment).filter(Appointment.patient_id == patient.id).order_by(Appointment.appointment_date.desc(), Appointment.appointment_time.desc()).all()
    
    response_items = []
    for appt in appts:
        detail = AppointmentDetailResponse.model_validate(appt)
        if appt.patient:
            from app.schemas.patient import PatientSummary
            detail.patient = PatientSummary.model_validate(appt.patient)
        if appt.doctor:
            from app.schemas.doctor import DoctorSummary
            detail.doctor = DoctorSummary.model_validate(appt.doctor)
        if appt.department:
            detail.department_name = appt.department.name
        response_items.append(detail)
    return response_items


@router.get("/doctor", response_model=list[AppointmentDetailResponse])
def get_doctor_appointments(
    date: str = None,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: get all own appointments (with optional date filter)."""
    doctor = _get_doctor(db, current_user.id)
    query = db.query(Appointment).filter(Appointment.doctor_id == doctor.id)
    if date:
        from datetime import date as dt_date
        try:
            parsed_date = dt_date.fromisoformat(date)
            query = query.filter(Appointment.appointment_date == parsed_date)
        except ValueError:
            pass
    appts = query.order_by(Appointment.appointment_time.asc()).all()
    
    response_items = []
    for appt in appts:
        detail = AppointmentDetailResponse.model_validate(appt)
        if appt.patient:
            from app.schemas.patient import PatientSummary
            detail.patient = PatientSummary.model_validate(appt.patient)
        if appt.doctor:
            from app.schemas.doctor import DoctorSummary
            detail.doctor = DoctorSummary.model_validate(appt.doctor)
        if appt.department:
            detail.department_name = appt.department.name
        response_items.append(detail)
    return response_items


@router.get("/", response_model=PaginatedResponse[AppointmentDetailResponse])
def list_appointments(
    page: int = 1,
    page_size: int = 20,
    status_filter: AppointmentStatus = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Role-filtered: patients see own, doctors see own, admin sees all."""
    query = db.query(Appointment)

    if current_user.role == UserRole.PATIENT:
        patient = _get_patient(db, current_user.id)
        query = query.filter(Appointment.patient_id == patient.id)
    elif current_user.role == UserRole.DOCTOR:
        doctor = _get_doctor(db, current_user.id)
        query = query.filter(Appointment.doctor_id == doctor.id)

    if status_filter:
        query = query.filter(Appointment.status == status_filter)

    query = query.order_by(Appointment.appointment_date.desc(), Appointment.appointment_time.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    response_items = []
    for appt in items:
        detail = AppointmentDetailResponse.model_validate(appt)
        if appt.patient:
            from app.schemas.patient import PatientSummary
            detail.patient = PatientSummary.model_validate(appt.patient)
        if appt.doctor:
            from app.schemas.doctor import DoctorSummary
            detail.doctor = DoctorSummary.model_validate(appt.doctor)
        if appt.department:
            detail.department_name = appt.department.name
        response_items.append(detail)

    return paginate(response_items, total, page, page_size)


@router.get("/{appt_id}", response_model=AppointmentDetailResponse)
def get_appointment(
    appt_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get specific appointment (owner, their doctor, or admin)."""
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Access control
    if current_user.role == UserRole.PATIENT:
        patient = _get_patient(db, current_user.id)
        if appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    elif current_user.role == UserRole.DOCTOR:
        doctor = _get_doctor(db, current_user.id)
        if appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Access denied")

    detail = AppointmentDetailResponse.model_validate(appt)
    if appt.patient:
        from app.schemas.patient import PatientSummary
        detail.patient = PatientSummary.model_validate(appt.patient)
    if appt.doctor:
        from app.schemas.doctor import DoctorSummary
        detail.doctor = DoctorSummary.model_validate(appt.doctor)
    if appt.department:
        detail.department_name = appt.department.name
    return detail


@router.put("/{appt_id}/reschedule", response_model=AppointmentResponse)
def reschedule_appointment(
    appt_id: int,
    data: AppointmentReschedule,
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Patient: reschedule a pending/confirmed appointment."""
    patient = _get_patient(db, current_user.id)
    appt = db.query(Appointment).filter(
        Appointment.id == appt_id, Appointment.patient_id == patient.id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status not in [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]:
        raise HTTPException(status_code=400, detail="Only pending or confirmed appointments can be rescheduled")

    appt.appointment_date = data.appointment_date
    appt.appointment_time = data.appointment_time
    appt.status = AppointmentStatus.RESCHEDULED
    db.commit()
    db.refresh(appt)
    return appt


@router.put("/{appt_id}/cancel", response_model=AppointmentResponse)
def cancel_appointment(
    appt_id: int,
    data: AppointmentCancel,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Patient/Admin: cancel an appointment."""
    query = db.query(Appointment).filter(Appointment.id == appt_id)
    if current_user.role == UserRole.PATIENT:
        patient = _get_patient(db, current_user.id)
        query = query.filter(Appointment.patient_id == patient.id)

    appt = query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status in [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED]:
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {appt.status.value} appointment")

    appt.status = AppointmentStatus.CANCELLED
    appt.cancellation_reason = data.cancellation_reason
    db.commit()
    db.refresh(appt)

    # Notify patient if cancelled by admin
    if current_user.role == UserRole.ADMIN:
        notification_service.notify_appointment_cancelled(db, appt.patient.user_id, appt.id)
    return appt


@router.put("/{appt_id}/confirm", response_model=AppointmentResponse)
def confirm_appointment(
    appt_id: int,
    current_user: User = Depends(require_doctor_or_admin),
    db: Session = Depends(get_db),
):
    """Doctor/Admin: confirm an appointment."""
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status != AppointmentStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending appointments can be confirmed")

    appt.status = AppointmentStatus.CONFIRMED
    db.commit()
    db.refresh(appt)
    notification_service.notify_appointment_confirmed(db, appt.patient.user_id, appt.id)
    return appt


@router.put("/{appt_id}/complete", response_model=AppointmentResponse)
def complete_appointment(
    appt_id: int,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: mark an appointment as completed."""
    doctor = _get_doctor(db, current_user.id)
    appt = db.query(Appointment).filter(
        Appointment.id == appt_id, Appointment.doctor_id == doctor.id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status != AppointmentStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Only confirmed appointments can be completed")

    appt.status = AppointmentStatus.COMPLETED
    db.commit()
    db.refresh(appt)
    notification_service.notify_appointment_completed(db, appt.patient.user_id, appt.id)
    return appt
