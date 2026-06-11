"""MediCare Plus – Patients Router"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.patient import Patient
from app.models.user import User
from app.schemas.patient import PatientResponse, PatientUpdate, PatientSummary
from app.dependencies import get_current_active_user, require_patient, require_admin, require_doctor_or_admin
from app.services import file_service, audit_service
from app.utils.pagination import paginate, PaginatedResponse

router = APIRouter(prefix="/api/v1/patients", tags=["Patients"])


@router.get("/profile", response_model=PatientResponse)
def get_my_profile(
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Patient: get own profile."""
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return patient


@router.put("/profile", response_model=PatientResponse)
def update_my_profile(
    data: PatientUpdate,
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
    request: Request = None,
):
    """Patient: update own profile."""
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(patient, field, value)

    db.commit()
    db.refresh(patient)
    audit_service.log_action(db, "UPDATE_PATIENT_PROFILE", "patient", patient.id, current_user.id,
                             ip_address=request.client.host if request else None)
    return patient


@router.post("/profile/picture", response_model=PatientResponse)
def upload_profile_picture(
    file: UploadFile = File(...),
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Patient: upload profile picture."""
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    url = file_service.save_profile_picture(file)
    patient.profile_picture = url
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/", response_model=PaginatedResponse[PatientSummary])
def list_patients(
    page: int = 1,
    page_size: int = 20,
    search: str = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: list all patients with optional name search."""
    query = db.query(Patient)
    if search:
        query = query.filter(Patient.full_name.ilike(f"%{search}%"))
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return paginate(items, total, page, page_size)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: int,
    current_user: User = Depends(require_doctor_or_admin),
    db: Session = Depends(get_db),
):
    """Doctor/Admin: view a specific patient profile."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient
