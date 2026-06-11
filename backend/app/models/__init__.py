"""
MediCare Plus – Models Package
Import all models here so SQLAlchemy can discover them when creating tables.
Order matters for FK dependency resolution.
"""
from app.models.user import User
from app.models.department import Department
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.consultation import Consultation
from app.models.medical_record import MedicalRecord
from app.models.prescription import Prescription
from app.models.lab_test import LabTest
from app.models.billing import Bill
from app.models.insurance import Insurance
from app.models.notification import Notification
from app.models.review import Review
from app.models.emergency_contact import EmergencyContact
from app.models.doctor_schedule import DoctorSchedule
from app.models.audit_log import AuditLog
from app.models.telemedicine import TelemedicineSession
from app.models.health_tracker import HealthMetric
from app.models.medicine_reminder import MedicineReminder
from app.models.bed import Bed
from app.models.admission import Admission
from app.models.emergency_request import EmergencyRequest
from app.models.password_reset import PasswordResetRequest

__all__ = [
    "User", "Department", "Patient", "Doctor", "Appointment",
    "Consultation", "MedicalRecord", "Prescription", "LabTest",
    "Bill", "Insurance", "Notification", "Review", "EmergencyContact",
    "DoctorSchedule", "AuditLog", "TelemedicineSession", "HealthMetric",
    "MedicineReminder", "Bed", "Admission", "EmergencyRequest",
    "PasswordResetRequest",
]
