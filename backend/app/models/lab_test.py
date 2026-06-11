"""MediCare Plus – Lab Test Model"""
from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import LabTestStatus


class LabTest(Base):
    __tablename__ = "lab_tests"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True)
    test_name = Column(String(255), nullable=False)
    test_type = Column(String(100), nullable=True)
    status = Column(SAEnum(LabTestStatus), default=LabTestStatus.REQUESTED, index=True)
    result = Column(Text, nullable=True)
    result_file_url = Column(String(500), nullable=True)
    requested_date = Column(Date, nullable=False)
    result_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="lab_tests")
    doctor = relationship("Doctor", back_populates="lab_tests")

    def __repr__(self) -> str:
        return f"<LabTest id={self.id} name={self.test_name} status={self.status}>"
