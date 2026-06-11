"""MediCare Plus – Prescription Model"""
from sqlalchemy import Column, Integer, Text, Date, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    consultation_id = Column(Integer, ForeignKey("consultations.id", ondelete="CASCADE"), nullable=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    # JSON: [{"name": str, "dosage": str, "frequency": str, "duration": str, "instructions": str}]
    medications = Column(JSON, nullable=False, default=list)
    instructions = Column(Text, nullable=True)
    issued_date = Column(Date, nullable=False)
    valid_until = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    consultation = relationship("Consultation", back_populates="prescriptions")
    patient = relationship("Patient", back_populates="prescriptions")
    doctor = relationship("Doctor", back_populates="prescriptions")

    def __repr__(self) -> str:
        return f"<Prescription id={self.id} patient_id={self.patient_id} issued={self.issued_date}>"
