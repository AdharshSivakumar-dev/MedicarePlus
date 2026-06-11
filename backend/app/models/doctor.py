"""MediCare Plus – Doctor Model"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Numeric, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import AvailabilityStatus


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    full_name = Column(String(255), nullable=False)
    specialization = Column(String(255), nullable=True)
    qualification = Column(String(255), nullable=True)
    experience_years = Column(Integer, default=0)
    consultation_fee = Column(Numeric(10, 2), default=0.00)
    availability_status = Column(SAEnum(AvailabilityStatus), default=AvailabilityStatus.AVAILABLE)
    profile_picture = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    rating = Column(Numeric(3, 2), default=0.00)
    total_reviews = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="doctor_profile")
    department = relationship("Department", back_populates="doctors", foreign_keys=[department_id])
    appointments = relationship("Appointment", back_populates="doctor")
    consultations = relationship("Consultation", back_populates="doctor")
    prescriptions = relationship("Prescription", back_populates="doctor")
    lab_tests = relationship("LabTest", back_populates="doctor")
    medical_records = relationship("MedicalRecord", back_populates="doctor")
    reviews = relationship("Review", back_populates="doctor")
    schedules = relationship("DoctorSchedule", back_populates="doctor", cascade="all, delete-orphan")
    admissions = relationship("Admission", back_populates="doctor")

    @property
    def department_name(self) -> str:
        return self.department.name if self.department else "General"

    def __repr__(self) -> str:
        return f"<Doctor id={self.id} name={self.full_name} specialization={self.specialization}>"
