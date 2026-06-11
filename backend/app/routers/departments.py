"""MediCare Plus – Departments Router"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.department import Department
from app.models.doctor import Doctor
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentResponse, DepartmentWithStats
from app.dependencies import require_admin, get_current_active_user
from app.services import audit_service

router = APIRouter(prefix="/api/v1/departments", tags=["Departments"])


@router.get("/", response_model=List[DepartmentWithStats])
def list_departments(db: Session = Depends(get_db)):
    """Public: list all departments with doctor count."""
    departments = db.query(Department).all()
    result = []
    for dept in departments:
        total_doctors = db.query(Doctor).filter(Doctor.department_id == dept.id).count()
        result.append(DepartmentWithStats(
            **DepartmentResponse.model_validate(dept).model_dump(),
            total_doctors=total_doctors,
        ))
    return result


@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_department(
    data: DepartmentCreate,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db),
    request: Request = None,
):
    """Admin: create a new department."""
    existing = db.query(Department).filter(Department.name == data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Department with this name already exists")

    dept = Department(**data.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    audit_service.log_action(db, "CREATE_DEPARTMENT", "department", dept.id, current_user.id,
                             ip_address=request.client.host if request else None)
    return dept


@router.get("/{dept_id}", response_model=DepartmentWithStats)
def get_department(dept_id: int, db: Session = Depends(get_db)):
    """Public: get a specific department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    total_doctors = db.query(Doctor).filter(Doctor.department_id == dept_id).count()
    return DepartmentWithStats(
        **DepartmentResponse.model_validate(dept).model_dump(),
        total_doctors=total_doctors,
    )


@router.put("/{dept_id}", response_model=DepartmentResponse)
def update_department(
    dept_id: int,
    data: DepartmentUpdate,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: update department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(dept, field, value)
    db.commit()
    db.refresh(dept)
    return dept


@router.delete("/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    dept_id: int,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: delete a department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    db.delete(dept)
    db.commit()
