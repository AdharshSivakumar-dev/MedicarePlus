"""MediCare Plus – Consultations Router"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.consultation import Consultation
from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.consultation import ConsultationCreate, ConsultationUpdate, ConsultationResponse
from app.dependencies import require_doctor, get_current_active_user
from app.utils.enums import AppointmentStatus, UserRole

router = APIRouter(prefix="/api/v1/consultations", tags=["Consultations"])


@router.post("/", response_model=ConsultationResponse, status_code=status.HTTP_201_CREATED)
def create_consultation(
    data: ConsultationCreate,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: start a consultation for a confirmed appointment."""
    appt = db.query(Appointment).filter(Appointment.id == data.appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status != AppointmentStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Appointment must be confirmed before consultation")

    # Ensure doctor owns this appointment
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if appt.doctor_id != doctor.id:
        raise HTTPException(status_code=403, detail="Access denied")

    # Check not already consulted
    existing = db.query(Consultation).filter(Consultation.appointment_id == data.appointment_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Consultation already exists for this appointment")

    consult = Consultation(
        appointment_id=data.appointment_id,
        doctor_id=appt.doctor_id,
        patient_id=appt.patient_id,
        diagnosis=data.diagnosis,
        symptoms=data.symptoms,
        doctor_notes=data.doctor_notes,
        follow_up_date=data.follow_up_date,
    )
    db.add(consult)
    db.commit()
    db.refresh(consult)
    return consult


@router.get("/doctor", response_model=list[ConsultationResponse])
def get_doctor_consultations(
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: list all own consultations."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        return []
    from sqlalchemy.orm import joinedload
    return db.query(Consultation).options(joinedload(Consultation.patient), joinedload(Consultation.doctor)).filter(Consultation.doctor_id == doctor.id).order_by(Consultation.created_at.desc()).all()


@router.get("/me", response_model=list[ConsultationResponse])
def get_my_consultations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Patient: list all own consultations."""
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Access denied")
    from app.models.patient import Patient
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        return []
    from sqlalchemy.orm import joinedload
    return db.query(Consultation).options(joinedload(Consultation.patient), joinedload(Consultation.doctor)).filter(Consultation.patient_id == patient.id).order_by(Consultation.created_at.desc()).all()


@router.get("/{consult_id}", response_model=ConsultationResponse)

def get_consultation(
    consult_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Doctor/Patient/Admin: view a consultation."""
    consult = db.query(Consultation).filter(Consultation.id == consult_id).first()
    if not consult:
        raise HTTPException(status_code=404, detail="Consultation not found")

    if current_user.role == UserRole.PATIENT:
        from app.models.patient import Patient
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if consult.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    elif current_user.role == UserRole.DOCTOR:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if consult.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Access denied")

    return consult


@router.put("/{consult_id}", response_model=ConsultationResponse)
def update_consultation(
    consult_id: int,
    data: ConsultationUpdate,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: update consultation notes."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    consult = db.query(Consultation).filter(
        Consultation.id == consult_id, Consultation.doctor_id == doctor.id
    ).first()
    if not consult:
        raise HTTPException(status_code=404, detail="Consultation not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(consult, field, value)

    db.commit()
    db.refresh(consult)
    return consult
