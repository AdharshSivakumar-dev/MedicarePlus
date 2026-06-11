"""MediCare Plus – Doctors Router"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.doctor import DoctorResponse, DoctorUpdate, DoctorSummary
from app.schemas.schemas import DoctorScheduleResponse, AvailableSlot
from app.dependencies import get_current_active_user, require_doctor, require_admin, require_any_role
from app.services import file_service, audit_service
from app.utils.pagination import paginate, PaginatedResponse
from app.utils.enums import AvailabilityStatus

router = APIRouter(prefix="/api/v1/doctors", tags=["Doctors"])


@router.get("/", response_model=PaginatedResponse[DoctorSummary])
def list_doctors(
    page: int = 1,
    page_size: int = 20,
    department_id: int = None,
    specialization: str = None,
    availability: AvailabilityStatus = None,
    db: Session = Depends(get_db),
):
    """Public: list all doctors with filters."""
    query = db.query(Doctor)
    if department_id:
        query = query.filter(Doctor.department_id == department_id)
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))
    if availability:
        query = query.filter(Doctor.availability_status == availability)
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return paginate(items, total, page, page_size)


@router.get("/profile", response_model=DoctorResponse)
def get_my_profile(
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: get own profile."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return doctor


@router.put("/profile", response_model=DoctorResponse)
def update_my_profile(
    data: DoctorUpdate,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
    request: Request = None,
):
    """Doctor: update own profile."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(doctor, field, value)

    db.commit()
    db.refresh(doctor)
    audit_service.log_action(db, "UPDATE_DOCTOR_PROFILE", "doctor", doctor.id, current_user.id,
                             ip_address=request.client.host if request else None)
    return doctor


@router.post("/profile/picture", response_model=DoctorResponse)
def upload_profile_picture(
    file: UploadFile = File(...),
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: upload profile picture."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    url = file_service.save_profile_picture(file)
    doctor.profile_picture = url
    db.commit()
    db.refresh(doctor)
    return doctor


@router.put("/availability", response_model=DoctorResponse)
def update_availability(
    status: AvailabilityStatus,
    current_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    """Doctor: update availability status."""
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    doctor.availability_status = status
    db.commit()
    db.refresh(doctor)
    return doctor


@router.get("/{doctor_id}", response_model=DoctorResponse)
def get_doctor(doctor_id: int, db: Session = Depends(get_db)):
    """Public: get a specific doctor's profile."""
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor
