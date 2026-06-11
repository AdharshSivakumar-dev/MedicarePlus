"""MediCare Plus – Insurance Model"""
from sqlalchemy import Column, Integer, String, Date, ForeignKey, DateTime, Numeric, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import InsuranceStatus


class Insurance(Base):
    __tablename__ = "insurance"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    provider_name = Column(String(255), nullable=False)
    policy_number = Column(String(100), unique=True, nullable=False)
    coverage_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    expiry_date = Column(Date, nullable=False)
    status = Column(SAEnum(InsuranceStatus), default=InsuranceStatus.ACTIVE, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="insurance")
    bills = relationship("Bill", back_populates="insurance")

    def __repr__(self) -> str:
        return f"<Insurance id={self.id} provider={self.provider_name} status={self.status}>"
