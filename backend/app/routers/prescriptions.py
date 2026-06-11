"""MediCare Plus – Prescriptions Router"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response, FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.prescription import Prescription
from app.models.consultation import Consultation
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.user import User
from app.schemas.prescription import PrescriptionCreate, PrescriptionResponse
from app.dependencies import require_doctor, get_current_active_user
from app.services import notification_service, pdf_service
from app.utils.enums import UserRole
from app.utils.pagination import paginate, PaginatedResponse
import os

router = APIRouter(prefix="/api/v1/prescriptions", tags=["Prescriptions"])


# ... other routes (let's keep the existing ones unchanged, but since we are modifying lines from 176 to 208, let's keep the target matching correct)
# Wait, let's just target line 176 onwards first to keep it simple and clean.



@router.post("/", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
def issue_prescription(
    data: PrescriptionCreate,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: issue a prescription for a consultation."""
    consultation = db.query(Consultation).filter(Consultation.id == data.consultation_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")

    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if consultation.doctor_id != doctor.id:
        raise HTTPException(status_code=403, detail="Access denied")

    prescription = Prescription(
        consultation_id=data.consultation_id,
        patient_id=consultation.patient_id,
        doctor_id=doctor.id,
        medications=[m.model_dump() for m in data.medications],
        instructions=data.instructions,
        issued_date=data.issued_date,
        valid_until=data.valid_until,
    )
    db.add(prescription)
    db.commit()
    db.refresh(prescription)

    # Notify patient
    notification_service.notify_prescription_issued(
        db, consultation.patient.user_id, prescription.id
    )
    return prescription


@router.get("/me", response_model=list[PrescriptionResponse])
def get_my_prescriptions(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Patient: get all own prescriptions."""
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can access this endpoint")
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        return []
    return db.query(Prescription).filter(Prescription.patient_id == patient.id).order_by(Prescription.issued_date.desc()).all()


@router.get("/doctor", response_model=list[PrescriptionResponse])
def get_doctor_prescriptions(
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: get all own prescriptions."""
    from sqlalchemy.orm import joinedload
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        return []
    return (
        db.query(Prescription)
        .options(joinedload(Prescription.patient), joinedload(Prescription.doctor))
        .filter(Prescription.doctor_id == doctor.id)
        .order_by(Prescription.issued_date.desc())
        .all()
    )


@router.post("/direct", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
def create_direct_prescription(
    data: PrescriptionCreate,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: issue a prescription directly without a consultation."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    if data.consultation_id:
        consultation = db.query(Consultation).filter(Consultation.id == data.consultation_id).first()
        if not consultation:
            raise HTTPException(status_code=404, detail="Consultation not found")
        patient_id = consultation.patient_id
    elif data.patient_id:
        patient_id = data.patient_id
    else:
        raise HTTPException(status_code=400, detail="Either patient_id or consultation_id must be provided")

    # Map medications to include both key names for flexibility:
    mapped_medications = []
    for m in data.medications:
        name = m.name or m.medicine_name
        duration = m.duration or (f"{m.duration_days} days" if m.duration_days else None)
        mapped_medications.append({
            "medicine_name": name,
            "name": name,
            "dosage": m.dosage,
            "frequency": m.frequency,
            "duration_days": m.duration_days or 0,
            "duration": duration,
            "instructions": m.instructions
        })

    prescription = Prescription(
        consultation_id=data.consultation_id,
        patient_id=patient_id,
        doctor_id=doctor.id,
        medications=mapped_medications,
        instructions=data.instructions,
        issued_date=data.issued_date,
        valid_until=data.valid_until,
    )
    db.add(prescription)
    db.commit()
    db.refresh(prescription)

    # Notify patient
    patient_user = db.query(Patient).filter(Patient.id == patient_id).first()
    if patient_user:
        notification_service.notify_prescription_issued(db, patient_user.user_id, prescription.id)

    return prescription


@router.get("/", response_model=PaginatedResponse[PrescriptionResponse])
def list_prescriptions(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Role-filtered list of prescriptions."""
    from sqlalchemy.orm import joinedload
    query = db.query(Prescription).options(joinedload(Prescription.patient), joinedload(Prescription.doctor))
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        query = query.filter(Prescription.patient_id == patient.id)
    elif current_user.role == UserRole.DOCTOR:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        query = query.filter(Prescription.doctor_id == doctor.id)

    total = query.count()
    items = query.order_by(Prescription.issued_date.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return paginate(items, total, page, page_size)


@router.get("/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(
    prescription_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get a specific prescription."""
    prescription = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if prescription.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    return prescription


@router.get("/{prescription_id}/download")
async def download_prescription_pdf(
    prescription_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Generate and download a PDF prescription."""
    prescription = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")

    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if prescription.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")

    prescription_data = {
        "notes": prescription.instructions or "",
        "medications": prescription.medications
    }

    pdf_url = await pdf_service.generate_prescription_pdf(
        prescription_data,
        prescription.patient.full_name,
        prescription.doctor.full_name
    )

    # pdf_url is "/media/pdfs/prescription_xxx.pdf"
    filename = pdf_url.split("/")[-1]
    file_path = os.path.join("uploads", "pdfs", filename)

    if not os.path.exists(file_path):
        # Fallback if uploads directory path is slightly different
        file_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "pdfs", filename)

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=f"prescription_{prescription_id}.pdf"
    )

