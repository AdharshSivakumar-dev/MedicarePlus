"""MediCare Plus – Appointment Model"""
from sqlalchemy import Column, Integer, String, Text, Date, Time, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import AppointmentType, AppointmentStatus


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    appointment_date = Column(Date, nullable=False)
    appointment_time = Column(Time, nullable=False)
    appointment_type = Column(SAEnum(AppointmentType), default=AppointmentType.IN_PERSON)
    status = Column(SAEnum(AppointmentStatus), default=AppointmentStatus.PENDING, index=True)
    reason = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    department = relationship("Department", back_populates="appointments")
    consultation = relationship("Consultation", back_populates="appointment", uselist=False)
    bill = relationship("Bill", back_populates="appointment", uselist=False)
    review = relationship("Review", back_populates="appointment", uselist=False)
    telemedicine_session = relationship("TelemedicineSession", back_populates="appointment", uselist=False)

    def __repr__(self) -> str:
        return f"<Appointment id={self.id} date={self.appointment_date} status={self.status}>"
