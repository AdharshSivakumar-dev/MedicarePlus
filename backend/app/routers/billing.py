"""MediCare Plus – Billing Router"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.billing import Bill
from app.models.patient import Patient
from app.models.user import User
from app.schemas.billing import BillCreate, BillResponse, BillPayment, StripePaymentIntentResponse
from app.dependencies import require_admin, get_current_active_user
from app.services import notification_service, pdf_service, stripe_service
from app.utils.enums import BillingStatus, UserRole, PaymentMethod
from app.utils.pagination import paginate, PaginatedResponse
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/billing", tags=["Billing"])


@router.post("/webhook", include_in_schema=False)
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    """Stripe webhook handler – updates bill status on payment_intent.succeeded."""
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    try:
        event = stripe_service.verify_webhook(payload, sig_header)
    except Exception as e:
        logger.warning(f"Stripe webhook verification failed: {e}")
        raise HTTPException(status_code=400, detail="Webhook verification failed")

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        bill_id = session.get("metadata", {}).get("bill_id")
        if bill_id:
            bill = db.query(Bill).filter(Bill.id == int(bill_id)).first()
            if bill and bill.status != BillingStatus.PAID:
                bill.status = BillingStatus.PAID
                bill.payment_method = PaymentMethod.ONLINE
                bill.stripe_payment_intent_id = session.get("payment_intent")
                bill.paid_at = datetime.utcnow()
                db.commit()
                try:
                    notification_service.notify_payment_success(
                        db, bill.patient.user_id, bill.id, float(bill.total)
                    )
                except Exception as ne:
                    logger.error(f"Notification failed: {ne}")

    return {"status": "received"}


@router.post("/", response_model=BillResponse, status_code=status.HTTP_201_CREATED)
def create_bill(
    data: BillCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: generate a new bill."""
    bill = Bill(
        patient_id=data.patient_id,
        appointment_id=data.appointment_id,
        insurance_id=data.insurance_id,
        items=[item.model_dump() for item in data.items],
        subtotal=data.subtotal,
        tax=data.tax,
        discount=data.discount,
        total=data.total,
        notes=data.notes,
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill


@router.get("/", response_model=PaginatedResponse[BillResponse])
def list_bills(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Role-filtered bill list."""
    query = db.query(Bill)
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        query = query.filter(Bill.patient_id == patient.id)
    total = query.count()
    items = query.order_by(Bill.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return paginate(items, total, page, page_size)


@router.get("/{bill_id}", response_model=BillResponse)
def get_bill(
    bill_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if bill.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    return bill


@router.post("/{bill_id}/checkout")
def create_checkout_session(
    bill_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Create a Stripe Checkout Session for online bill payment."""
    import stripe
    from app.config import settings
    
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    if bill.status == BillingStatus.PAID:
        raise HTTPException(status_code=400, detail="Bill is already paid")

    stripe.api_key = settings.STRIPE_SECRET_KEY
    frontend_url = settings.FRONTEND_URL

    session = stripe.checkout.Session.create(
        payment_method_types=['card'],
        line_items=[{
            'price_data': {
                'currency': 'inr',
                'product_data': {
                    'name': f'Invoice #{bill.id}',
                    'description': f'MediCare Plus Payment for {bill.patient.user.full_name}'
                },
                'unit_amount': int(bill.total * 100),
            },
            'quantity': 1,
        }],
        mode='payment',
        success_url=f"{frontend_url}/patient/billing?success=true&bill_id={bill.id}",
        cancel_url=f"{frontend_url}/patient/billing?canceled=true",
        metadata={"bill_id": str(bill_id), "patient_id": str(bill.patient_id)}
    )
    
    return {"checkout_url": session.url}


@router.put("/{bill_id}/pay", response_model=BillResponse)
def mark_bill_paid(
    bill_id: int,
    data: BillPayment,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Mark bill as paid after Stripe payment confirmation."""
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    if bill.status == BillingStatus.PAID:
        raise HTTPException(status_code=400, detail="Bill is already paid")

    bill.status = BillingStatus.PAID
    bill.payment_method = data.payment_method
    bill.stripe_payment_intent_id = data.stripe_payment_intent_id
    bill.paid_at = datetime.utcnow()
    db.commit()
    db.refresh(bill)

    notification_service.notify_payment_success(
        db, bill.patient.user_id, bill.id, float(bill.total)
    )
    return bill


@router.get("/{bill_id}/verify", response_model=BillResponse)
def verify_payment_status(
    bill_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Frontend polling endpoint to verify bill status after Stripe redirect."""
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if bill.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    return bill


@router.get("/{bill_id}/download")
def download_bill_pdf(
    bill_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Download a bill as PDF."""
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if bill.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")

    pdf_bytes = pdf_service.generate_bill_pdf(
        bill_id=bill.id,
        patient_name=bill.patient.user.full_name,
        items=bill.items,
        subtotal=float(bill.subtotal),
        tax=float(bill.tax),
        discount=float(bill.discount),
        total=float(bill.total),
        status=bill.status.value,
        payment_method=bill.payment_method.value if bill.payment_method else "",
        created_at=str(bill.created_at)[:10],
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=invoice_{bill_id}.pdf"},
    )
