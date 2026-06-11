"""MediCare Plus – Admin Dashboard Router (Extended with full CRUD)"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.user import User
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.billing import Bill
from app.models.department import Department
from app.dependencies import require_admin
from app.utils.enums import AppointmentStatus, BillingStatus, UserRole
from app.utils.security import hash_password
from app.services import audit_service

router = APIRouter(prefix="/api/v1/admin", tags=["Admin"])


# ── Dashboard ──────────────────────────────────────────────────────────────────
@router.get("/dashboard")
def get_dashboard_stats(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: get KPI stats for the dashboard."""
    from app.models.bed import Bed
    from app.models.admission import Admission
    from app.utils.enums import BedStatus, AdmissionStatus

    total_patients = db.query(Patient).count()
    total_doctors = db.query(Doctor).count()
    total_appointments = db.query(Appointment).count()
    total_departments = db.query(Department).count()

    appointments_today = db.query(Appointment).filter(
        func.date(Appointment.appointment_date) == func.curdate()
    ).count()

    pending_appointments = db.query(Appointment).filter(
        Appointment.status == AppointmentStatus.PENDING
    ).count()

    total_revenue = db.query(func.sum(Bill.total)).filter(
        Bill.status == BillingStatus.PAID
    ).scalar() or 0

    pending_revenue = db.query(func.sum(Bill.total)).filter(
        Bill.status == BillingStatus.PENDING
    ).scalar() or 0

    available_beds = db.query(Bed).filter(Bed.status == BedStatus.AVAILABLE).count()
    occupied_beds = db.query(Bed).filter(Bed.status == BedStatus.OCCUPIED).count()
    total_beds = db.query(Bed).count()

    active_admissions = db.query(Admission).filter(
        Admission.status == AdmissionStatus.ADMITTED
    ).count()

    # Appointment status breakdown
    status_breakdown = {}
    for s in AppointmentStatus:
        count = db.query(Appointment).filter(Appointment.status == s).count()
        status_breakdown[s.value] = count

    return {
        "total_patients": total_patients,
        "total_doctors": total_doctors,
        "total_appointments": total_appointments,
        "total_departments": total_departments,
        "appointments_today": appointments_today,
        "pending_appointments": pending_appointments,
        "total_revenue": float(total_revenue),
        "pending_revenue": float(pending_revenue),
        "available_beds": available_beds,
        "occupied_beds": occupied_beds,
        "total_beds": total_beds,
        "active_admissions": active_admissions,
        "appointment_status_breakdown": status_breakdown,
    }


# ── Analytics ──────────────────────────────────────────────────────────────────
@router.get("/analytics/appointments-by-month")
def appointments_by_month(
    year: int = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from datetime import datetime
    year = year or datetime.now().year
    results = db.query(
        func.month(Appointment.appointment_date).label("month"),
        func.count(Appointment.id).label("count"),
    ).filter(
        func.year(Appointment.appointment_date) == year
    ).group_by("month").order_by("month").all()
    return {"year": year, "data": [{"month": r.month, "count": r.count} for r in results]}


@router.get("/analytics/revenue-by-month")
def revenue_by_month(
    year: int = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from datetime import datetime
    year = year or datetime.now().year
    results = db.query(
        func.month(Bill.paid_at).label("month"),
        func.sum(Bill.total).label("total"),
    ).filter(
        func.year(Bill.paid_at) == year,
        Bill.status == BillingStatus.PAID,
    ).group_by("month").order_by("month").all()
    return {"year": year, "data": [{"month": r.month, "total": float(r.total or 0)} for r in results]}


@router.get("/analytics/department-stats")
def department_stats(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    results = db.query(
        Department.name,
        func.count(Appointment.id).label("count"),
    ).outerjoin(Appointment, Appointment.department_id == Department.id
    ).group_by(Department.id, Department.name).all()
    return [{"department": r.name, "count": r.count} for r in results]


@router.get("/analytics/demographics")
def get_demographics(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    results = db.query(
        Patient.gender,
        func.count(Patient.id).label("count")
    ).group_by(Patient.gender).all()
    data = []
    for r in results:
        gender_str = r.gender.value if hasattr(r.gender, 'value') else str(r.gender)
        data.append({"name": gender_str.capitalize() if gender_str else "Unknown", "value": r.count})
    return data


# ── Admin: User Management ─────────────────────────────────────────────────────
@router.get("/users")
def list_users(
    page: int = 1, page_size: int = 20, role: UserRole = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    total = query.count()
    users = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [{"id": u.id, "email": u.email, "role": u.role, "is_active": u.is_active} for u in users],
        "total": total, "page": page, "page_size": page_size,
    }


@router.put("/users/{user_id}/status")
def toggle_user_status(
    user_id: int, is_active: bool,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


# ── Admin: Patient CRUD ────────────────────────────────────────────────────────
@router.post("/patients/", status_code=status.HTTP_201_CREATED)
def admin_create_patient(
    email: str,
    password: str,
    full_name: str,
    gender: str = None,
    blood_group: str = None,
    phone: str = None,
    address: str = None,
    date_of_birth: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: create a patient user + profile."""
    from app.utils.enums import Gender, BloodGroup
    from datetime import date as ddate

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(email=email, hashed_password=hash_password(password), role=UserRole.PATIENT)
    db.add(user)
    db.flush()

    gender_val = None
    if gender:
        try:
            gender_val = Gender(gender.upper())
        except ValueError:
            pass

    blood_group_val = None
    if blood_group:
        try:
            blood_group_val = BloodGroup(blood_group.upper())
        except ValueError:
            pass

    dob = None
    if date_of_birth:
        try:
            dob = ddate.fromisoformat(date_of_birth)
        except ValueError:
            pass

    patient = Patient(
        user_id=user.id,
        full_name=full_name,
        gender=gender_val,
        blood_group=blood_group_val,
        phone=phone,
        address=address,
        date_of_birth=dob,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)

    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_CREATE_PATIENT", "patient", patient.id, current_user.id, ip_address=ip)

    return {
        "id": patient.id, "user_id": user.id, "email": user.email,
        "full_name": patient.full_name, "gender": gender, "blood_group": blood_group,
        "phone": phone, "address": address,
    }


@router.put("/patients/{patient_id}")
def admin_update_patient(
    patient_id: int,
    full_name: str = None,
    gender: str = None,
    blood_group: str = None,
    phone: str = None,
    address: str = None,
    date_of_birth: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: update patient profile."""
    from app.utils.enums import Gender, BloodGroup
    from datetime import date as ddate

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    if full_name:
        patient.full_name = full_name
    if gender:
        try:
            patient.gender = Gender(gender.upper())
        except ValueError:
            pass
    if blood_group:
        try:
            patient.blood_group = BloodGroup(blood_group.upper())
        except ValueError:
            pass
    if phone:
        patient.phone = phone
    if address:
        patient.address = address
    if date_of_birth:
        try:
            patient.date_of_birth = ddate.fromisoformat(date_of_birth)
        except ValueError:
            pass

    db.commit()
    db.refresh(patient)

    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_UPDATE_PATIENT", "patient", patient.id, current_user.id, ip_address=ip)
    return patient


@router.delete("/patients/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_patient(
    patient_id: int,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: deactivate patient account."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    user = db.query(User).filter(User.id == patient.user_id).first()
    if user:
        user.is_active = False
        db.commit()
    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_DELETE_PATIENT", "patient", patient_id, current_user.id, ip_address=ip)


# ── Admin: Doctor CRUD ─────────────────────────────────────────────────────────
@router.post("/doctors/", status_code=status.HTTP_201_CREATED)
def admin_create_doctor(
    email: str,
    password: str,
    full_name: str,
    specialization: str = None,
    qualification: str = None,
    experience_years: int = 0,
    consultation_fee: float = 0.0,
    department_id: int = None,
    bio: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: create a doctor user + profile."""
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(email=email, hashed_password=hash_password(password), role=UserRole.DOCTOR)
    db.add(user)
    db.flush()

    doctor = Doctor(
        user_id=user.id,
        full_name=full_name,
        specialization=specialization,
        qualification=qualification,
        experience_years=experience_years,
        consultation_fee=consultation_fee,
        department_id=department_id,
        bio=bio,
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)

    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_CREATE_DOCTOR", "doctor", doctor.id, current_user.id, ip_address=ip)

    return {
        "id": doctor.id, "user_id": user.id, "email": user.email,
        "full_name": doctor.full_name, "specialization": specialization,
        "qualification": qualification, "experience_years": experience_years,
        "consultation_fee": consultation_fee, "department_id": department_id,
    }


@router.put("/doctors/{doctor_id}")
def admin_update_doctor(
    doctor_id: int,
    full_name: str = None,
    specialization: str = None,
    qualification: str = None,
    experience_years: int = None,
    consultation_fee: float = None,
    department_id: int = None,
    bio: str = None,
    availability_status: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: update doctor profile."""
    from app.utils.enums import AvailabilityStatus

    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    if full_name is not None:
        doctor.full_name = full_name
    if specialization is not None:
        doctor.specialization = specialization
    if qualification is not None:
        doctor.qualification = qualification
    if experience_years is not None:
        doctor.experience_years = experience_years
    if consultation_fee is not None:
        doctor.consultation_fee = consultation_fee
    if department_id is not None:
        doctor.department_id = department_id
    if bio is not None:
        doctor.bio = bio
    if availability_status is not None:
        try:
            doctor.availability_status = AvailabilityStatus(availability_status.upper())
        except ValueError:
            pass

    db.commit()
    db.refresh(doctor)

    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_UPDATE_DOCTOR", "doctor", doctor.id, current_user.id, ip_address=ip)
    return doctor


@router.delete("/doctors/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_doctor(
    doctor_id: int,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: deactivate doctor account."""
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    user = db.query(User).filter(User.id == doctor.user_id).first()
    if user:
        user.is_active = False
        db.commit()
    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_DELETE_DOCTOR", "doctor", doctor_id, current_user.id, ip_address=ip)


# ── Admin: Department CRUD ─────────────────────────────────────────────────────
@router.put("/departments/{dept_id}")
def admin_update_department(
    dept_id: int,
    name: str = None,
    description: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: update a department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    if name:
        dept.name = name
    if description is not None:
        dept.description = description
    db.commit()
    db.refresh(dept)
    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_UPDATE_DEPARTMENT", "department", dept_id, current_user.id, ip_address=ip)
    return dept


@router.delete("/departments/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_department(
    dept_id: int,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: delete a department (unlinks doctors first)."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    # Unlink doctors
    db.query(Doctor).filter(Doctor.department_id == dept_id).update({"department_id": None})
    db.delete(dept)
    db.commit()
    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, "ADMIN_DELETE_DEPARTMENT", "department", dept_id, current_user.id, ip_address=ip)


# ── Admin: Appointment Status Management ──────────────────────────────────────
@router.put("/appointments/{appt_id}/status")
def admin_update_appointment_status(
    appt_id: int,
    new_status: str,
    notes: str = None,
    request: Request = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: update appointment status."""
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    try:
        appt.status = AppointmentStatus(new_status.upper())
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {new_status}")
    if notes:
        appt.notes = notes
    db.commit()
    db.refresh(appt)
    ip = request.client.host if request and request.client else None
    audit_service.log_action(db, f"ADMIN_APPOINTMENT_{new_status.upper()}", "appointment", appt_id, current_user.id, ip_address=ip)
    return appt


# ── Admin: Password Reset Request Management ───────────────────────────────────
@router.get("/password-requests")
def list_password_reset_requests(
    page: int = 1,
    page_size: int = 20,
    status_filter: str = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: list all password reset requests."""
    from app.models.password_reset import PasswordResetRequest, PasswordResetStatus

    query = db.query(PasswordResetRequest)
    if status_filter:
        try:
            query = query.filter(PasswordResetRequest.status == PasswordResetStatus(status_filter.upper()))
        except ValueError:
            pass

    total = query.count()
    items = query.order_by(PasswordResetRequest.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    result = []
    for req in items:
        user = db.query(User).filter(User.id == req.user_id).first()
        result.append({
            "id": req.id,
            "user_id": req.user_id,
            "email": user.email if user else "Unknown",
            "role": user.role.value if user else "Unknown",
            "token": req.token,
            "status": req.status.value,
            "expires_at": req.expires_at.isoformat() if req.expires_at else None,
            "created_at": req.created_at.isoformat() if req.created_at else None,
        })

    return {"items": result, "total": total, "page": page, "page_size": page_size}


@router.put("/password-requests/{request_id}/approve")
def approve_password_reset(
    request_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: approve a password reset request. Returns the token for the admin to share with user."""
    from app.models.password_reset import PasswordResetRequest, PasswordResetStatus
    from datetime import datetime

    req = db.query(PasswordResetRequest).filter(PasswordResetRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Reset request not found")

    if req.status != PasswordResetStatus.PENDING:
        raise HTTPException(status_code=400, detail=f"Request is already {req.status.value}")

    # Extend expiry by 48 hours from now when approved
    req.status = PasswordResetStatus.APPROVED
    req.expires_at = datetime.utcnow() + __import__('datetime').timedelta(hours=48)
    db.commit()

    user = db.query(User).filter(User.id == req.user_id).first()
    return {
        "message": "Password reset request approved.",
        "token": req.token,
        "user_email": user.email if user else "Unknown",
        "expires_at": req.expires_at.isoformat(),
        "instructions": f"Share this token with {user.email if user else 'the user'}. They should visit the Reset Password page and enter this token to set their new password.",
    }


@router.put("/password-requests/{request_id}/deny")
def deny_password_reset(
    request_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: deny a password reset request."""
    from app.models.password_reset import PasswordResetRequest, PasswordResetStatus

    req = db.query(PasswordResetRequest).filter(PasswordResetRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Reset request not found")

    if req.status != PasswordResetStatus.PENDING:
        raise HTTPException(status_code=400, detail=f"Request is already {req.status.value}")

    req.status = PasswordResetStatus.DENIED
    db.commit()

    return {"message": "Password reset request denied.", "id": request_id}

