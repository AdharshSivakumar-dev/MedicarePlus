"""MediCare Plus – Telemedicine Session Model"""
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import TelemedicineStatus


class TelemedicineSession(Base):
    __tablename__ = "telemedicine_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="CASCADE"), unique=True, nullable=False)
    daily_room_name = Column(String(255), nullable=True)   # Daily.co room name
    daily_room_url = Column(String(500), nullable=True)    # Daily.co room URL
    host_token = Column(String(1000), nullable=True)       # Doctor meeting token
    participant_token = Column(String(1000), nullable=True) # Patient meeting token
    status = Column(SAEnum(TelemedicineStatus), default=TelemedicineStatus.SCHEDULED)
    started_at = Column(DateTime(timezone=True), nullable=True)
    ended_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    appointment = relationship("Appointment", back_populates="telemedicine_session")

    def __repr__(self) -> str:
        return f"<TelemedicineSession id={self.id} status={self.status}>"
