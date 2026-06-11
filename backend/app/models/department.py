"""MediCare Plus – Department Model"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    name = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text)
    head_doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="SET NULL", use_alter=True, name="fk_dept_head_doctor"), nullable=True)
    icon_name = Column(String(100), default="stethoscope")  # Lucide icon name
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    head_doctor = relationship("Doctor", foreign_keys=[head_doctor_id])
    doctors = relationship("Doctor", back_populates="department", foreign_keys="Doctor.department_id")
    appointments = relationship("Appointment", back_populates="department")

    def __repr__(self) -> str:
        return f"<Department id={self.id} name={self.name}>"
