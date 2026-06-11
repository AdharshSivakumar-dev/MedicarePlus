"""MediCare Plus – Hospital Bed Model"""
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import BedType, BedStatus


class Bed(Base):
    __tablename__ = "beds"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    ward_name = Column(String(255), nullable=False, index=True)
    bed_number = Column(String(50), nullable=False, unique=True)
    bed_type = Column(SAEnum(BedType), default=BedType.GENERAL)
    status = Column(SAEnum(BedStatus), default=BedStatus.AVAILABLE, index=True)
    floor = Column(Integer, nullable=True)
    notes = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    admissions = relationship("Admission", back_populates="bed")

    def __repr__(self) -> str:
        return f"<Bed id={self.id} number={self.bed_number} status={self.status}>"
