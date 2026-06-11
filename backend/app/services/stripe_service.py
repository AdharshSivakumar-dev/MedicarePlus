"""
MediCare Plus – Stripe Payment Service
Handles payment intent creation and webhook verification.
"""
import stripe
from decimal import Decimal
from app.config import settings

if settings.STRIPE_SECRET_KEY:
    stripe.api_key = settings.STRIPE_SECRET_KEY


def create_payment_intent(amount_decimal: Decimal, currency: str = "usd", metadata: dict = None) -> dict:
    """
    Create a Stripe PaymentIntent.

    Args:
        amount_decimal: Amount in major currency unit (e.g., 99.99)
        currency: ISO 4217 currency code
        metadata: Optional metadata to attach to the payment intent

    Returns:
        dict with 'client_secret' and 'payment_intent_id'
    """
    if not settings.STRIPE_SECRET_KEY:
        raise ValueError("Stripe is not configured. Set STRIPE_SECRET_KEY in .env")

    # Stripe requires amount in smallest currency unit (cents)
    amount_cents = int(amount_decimal * 100)

    intent = stripe.PaymentIntent.create(
        amount=amount_cents,
        currency=currency,
        metadata=metadata or {},
        automatic_payment_methods={"enabled": True},
    )

    return {
        "client_secret": intent.client_secret,
        "payment_intent_id": intent.id,
        "amount": amount_cents,
    }


def verify_webhook(payload: bytes, sig_header: str) -> stripe.Event:
    """
    Verify and parse a Stripe webhook event.

    Args:
        payload: Raw request body bytes
        sig_header: Stripe-Signature header value

    Returns:
        Parsed Stripe Event object

    Raises:
        stripe.error.SignatureVerificationError on invalid signature
        ValueError if webhook secret is not configured
    """
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise ValueError("STRIPE_WEBHOOK_SECRET is not configured")

    return stripe.Webhook.construct_event(
        payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
    )


def retrieve_payment_intent(payment_intent_id: str) -> stripe.PaymentIntent:
    """Retrieve a PaymentIntent by ID to verify payment status."""
    return stripe.PaymentIntent.retrieve(payment_intent_id)
