"""
MediCare Plus – Notification Service
Creates and dispatches in-app notifications.
"""
from sqlalchemy.orm import Session
from app.models.notification import Notification
from app.utils.enums import NotificationType


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    ntype: NotificationType = NotificationType.SYSTEM,
) -> Notification:
    """Persist a new notification for a user."""
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=ntype,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif


# ── Pre-built trigger helpers ─────────────────────────────────────────────────

def notify_appointment_confirmed(db: Session, patient_user_id: int, appointment_id: int) -> None:
    create_notification(
        db, patient_user_id,
        "Appointment Confirmed",
        f"Your appointment #{appointment_id} has been confirmed by the doctor.",
        NotificationType.APPOINTMENT,
    )


def notify_appointment_cancelled(db: Session, patient_user_id: int, appointment_id: int) -> None:
    create_notification(
        db, patient_user_id,
        "Appointment Cancelled",
        f"Your appointment #{appointment_id} has been cancelled.",
        NotificationType.APPOINTMENT,
    )


def notify_appointment_completed(db: Session, patient_user_id: int, appointment_id: int) -> None:
    create_notification(
        db, patient_user_id,
        "Consultation Completed",
        f"Your appointment #{appointment_id} has been completed. Please check your prescription.",
        NotificationType.APPOINTMENT,
    )


def notify_prescription_issued(db: Session, patient_user_id: int, prescription_id: int) -> None:
    create_notification(
        db, patient_user_id,
        "New Prescription",
        f"A new prescription #{prescription_id} has been issued for you.",
        NotificationType.PRESCRIPTION,
    )


def notify_lab_result_ready(db: Session, patient_user_id: int, lab_test_id: int) -> None:
    create_notification(
        db, patient_user_id,
        "Lab Results Ready",
        f"Results for your lab test #{lab_test_id} are now available.",
        NotificationType.LAB,
    )


def notify_payment_success(db: Session, patient_user_id: int, bill_id: int, amount: float) -> None:
    create_notification(
        db, patient_user_id,
        "Payment Successful",
        f"Payment of ₹{amount:.2f} for bill #{bill_id} was successful.",
        NotificationType.PAYMENT,
    )


def notify_new_appointment_request(db: Session, doctor_user_id: int, appointment_id: int) -> None:
    create_notification(
        db, doctor_user_id,
        "New Appointment Request",
        f"You have a new appointment request #{appointment_id}. Please review.",
        NotificationType.APPOINTMENT,
    )
