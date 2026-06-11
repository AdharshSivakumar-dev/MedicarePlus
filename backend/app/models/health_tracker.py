"""MediCare Plus – Health Metric Model"""
from sqlalchemy import Column, Integer, ForeignKey, DateTime, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class HealthMetric(Base):
    __tablename__ = "health_metrics"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    weight_kg = Column(Numeric(5, 2), nullable=True)
    height_cm = Column(Numeric(5, 2), nullable=True)
    blood_pressure_systolic = Column(Integer, nullable=True)
    blood_pressure_diastolic = Column(Integer, nullable=True)
    sugar_level_mg_dl = Column(Numeric(6, 2), nullable=True)
    heart_rate_bpm = Column(Integer, nullable=True)
    temperature_celsius = Column(Numeric(4, 1), nullable=True)
    oxygen_saturation = Column(Numeric(5, 2), nullable=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="health_metrics")

    def __repr__(self) -> str:
        return f"<HealthMetric id={self.id} patient_id={self.patient_id} recorded={self.recorded_at}>"
