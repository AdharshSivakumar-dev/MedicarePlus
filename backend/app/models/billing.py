"""MediCare Plus – Billing Model"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Numeric, Enum as SAEnum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from app.utils.enums import BillingStatus, PaymentMethod


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True)
    insurance_id = Column(Integer, ForeignKey("insurance.id", ondelete="SET NULL"), nullable=True)
    # JSON: [{"description": str, "quantity": int, "unit_price": float, "amount": float}]
    items = Column(JSON, nullable=False, default=list)
    subtotal = Column(Numeric(10, 2), nullable=False, default=0.00)
    tax = Column(Numeric(10, 2), nullable=False, default=0.00)
    discount = Column(Numeric(10, 2), nullable=False, default=0.00)
    total = Column(Numeric(10, 2), nullable=False, default=0.00)
    status = Column(SAEnum(BillingStatus), default=BillingStatus.PENDING, index=True)
    payment_method = Column(SAEnum(PaymentMethod), nullable=True)
    stripe_payment_intent_id = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="bills")
    appointment = relationship("Appointment", back_populates="bill")
    insurance = relationship("Insurance", back_populates="bills")

    def __repr__(self) -> str:
        return f"<Bill id={self.id} total={self.total} status={self.status}>"
