"""MediCare Plus – Billing Schemas"""
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from decimal import Decimal
from datetime import datetime
from app.utils.enums import BillingStatus, PaymentMethod


class BillItem(BaseModel):
    description: str
    quantity: int = 1
    unit_price: Decimal
    amount: Decimal


class BillCreate(BaseModel):
    patient_id: int
    appointment_id: Optional[int] = None
    insurance_id: Optional[int] = None
    items: List[BillItem]
    subtotal: Decimal
    tax: Decimal = Decimal("0.00")
    discount: Decimal = Decimal("0.00")
    total: Decimal
    notes: Optional[str] = None


class BillPayment(BaseModel):
    payment_method: PaymentMethod
    stripe_payment_intent_id: Optional[str] = None


class BillUpdate(BaseModel):
    status: Optional[BillingStatus] = None
    payment_method: Optional[PaymentMethod] = None
    notes: Optional[str] = None


class BillResponse(BaseModel):
    id: int
    patient_id: int
    appointment_id: Optional[int] = None
    insurance_id: Optional[int] = None
    items: List[Dict[str, Any]]
    subtotal: Decimal
    tax: Decimal
    discount: Decimal
    total: Decimal
    status: BillingStatus
    payment_method: Optional[PaymentMethod] = None
    stripe_payment_intent_id: Optional[str] = None
    notes: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class StripePaymentIntentResponse(BaseModel):
    client_secret: str
    payment_intent_id: str
    amount: int  # in cents
