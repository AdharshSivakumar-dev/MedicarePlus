"""MediCare Plus – Emergency Request Model"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import EmergencyPriority, EmergencyRequestStatus


class EmergencyRequest(Base):
    __tablename__ = "emergency_requests"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)
    requester_name = Column(String(255), nullable=False)
    requester_phone = Column(String(20), nullable=False)
    description = Column(Text, nullable=False)
    location = Column(Text, nullable=True)
    priority = Column(SAEnum(EmergencyPriority), default=EmergencyPriority.HIGH, index=True)
    status = Column(SAEnum(EmergencyRequestStatus), default=EmergencyRequestStatus.PENDING, index=True)
    handler_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient")

    def __repr__(self) -> str:
        return f"<EmergencyRequest id={self.id} priority={self.priority} status={self.status}>"
