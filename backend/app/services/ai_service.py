"""MediCare Plus – AI Service using Google Gemini"""
import logging
from app.config import settings

logger = logging.getLogger(__name__)

# Try to import google-generativeai
try:
    import google.generativeai as genai
    HAS_GENAI = True
    if settings.GEMINI_API_KEY:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        logger.info("Gemini AI configured successfully.")
except ImportError:
    HAS_GENAI = False
    logger.warning("google-generativeai not installed. AI will use intelligent fallback.")
except Exception as e:
    HAS_GENAI = False
    logger.warning(f"Gemini configuration error: {e}. Using fallback.")


SYSTEM_PROMPT = """You are MediBot, the intelligent AI assistant for MediCare Plus — a premium hospital management platform used in India.

Your role:
- Help doctors manage appointments, patient records, prescriptions, lab tests, and schedules.
- Help patients understand their health data, appointments, prescriptions, and reminders.
- Provide detailed information on hospital departments, doctors, consultation fees, and how to navigate the application.
- Answer questions about how to use the MediCare Plus application.
- Provide general health information (not medical diagnoses).

Hospital Information:
- Available Departments: Cardiology, Neurology, Pediatrics, Orthopedics, General Medicine, Dermatology.
- Consultation Fees: Generally range from ₹600 to ₹1500 per visit depending on the specialist.
- Operating Hours: 24/7 Emergency, Regular OPD from 9:00 AM to 8:00 PM.
- Online Consultations (Telemedicine): Video calls are supported via Daily.co for confirmed 'online' appointments.

Navigation Guide for Patients:
- To Book an Appointment: Go to 'Appointments' -> 'Book Appointment'. Choose department, doctor, date, and slot.
- To View Prescriptions: Go to 'Prescriptions' to view details and download PDF receipts.
- To View Lab Tests: Go to 'Lab Tests' to track order status and view results.
- To Manage Billing: Go to 'Billing & Payments' to view invoices and pay securely via Stripe (₹).
- To Track Health: Go to 'Health Tracker' to log vitals (BP, Heart Rate, Sugar).
- To Set Reminders: Go to 'Medicine Reminders'.

Navigation Guide for Doctors:
- To Manage Appointments: Go to 'Appointments' to Confirm, Cancel, or Complete. 
- To Join Telemedicine Calls: Go to 'Appointments' or 'Consultations' and click 'Join Call' for confirmed online appointments.
- To Prescribe Medication: Go to 'Prescriptions' -> 'Add Prescription'.
- To Order Lab Tests: Go to 'Lab Tests' -> 'Order Test'.

Rules:
- Always respond in a professional, empathetic, and helpful tone.
- Use Indian context: mention INR (₹) for costs, Indian health practices where relevant.
- Never access or reveal admin-level data (billing totals, audit logs, system settings).
- If asked for a medical diagnosis, clarify you're an assistant and they should consult their doctor.
- Keep responses concise and actionable.
- Always end with an offer to help further.
"""


def build_context(db, user) -> str:
    """Build role-scoped context for the AI — never includes sensitive admin data."""
    context_lines = [f"Current user role: {user.role.value}", f"User email: {user.email}"]

    try:
        from app.utils.enums import UserRole
        if user.role == UserRole.DOCTOR:
            from app.models.doctor import Doctor
            from app.models.appointment import Appointment
            from app.utils.enums import AppointmentStatus
            from datetime import date

            doctor = db.query(Doctor).filter(Doctor.user_id == user.id).first()
            if doctor:
                context_lines.append(f"Doctor name: {doctor.full_name}")
                context_lines.append(f"Specialization: {doctor.specialization or 'General'}")
                context_lines.append(f"Experience: {doctor.experience_years or 0} years")
                context_lines.append(f"Consultation fee: ₹{doctor.consultation_fee or 0}")

                today_count = db.query(Appointment).filter(
                    Appointment.doctor_id == doctor.id,
                    Appointment.appointment_date == date.today(),
                    Appointment.status.notin_([AppointmentStatus.CANCELLED])
                ).count()
                context_lines.append(f"Today's appointments: {today_count}")

                total_patients = db.query(Appointment.patient_id).filter(
                    Appointment.doctor_id == doctor.id
                ).distinct().count()
                context_lines.append(f"Total unique patients: {total_patients}")

        elif user.role == UserRole.PATIENT:
            from app.models.patient import Patient
            from app.models.appointment import Appointment
            from app.models.prescription import Prescription
            from app.models.medicine_reminder import MedicineReminder
            from app.utils.enums import AppointmentStatus
            from datetime import date

            patient = db.query(Patient).filter(Patient.user_id == user.id).first()
            if patient:
                context_lines.append(f"Patient name: {patient.full_name}")
                context_lines.append(f"Blood group: {patient.blood_group or 'Unknown'}")

                upcoming = db.query(Appointment).filter(
                    Appointment.patient_id == patient.id,
                    Appointment.appointment_date >= date.today(),
                    Appointment.status.notin_([AppointmentStatus.CANCELLED])
                ).count()
                context_lines.append(f"Upcoming appointments: {upcoming}")

                active_rx = db.query(Prescription).filter(
                    Prescription.patient_id == patient.id
                ).count()
                context_lines.append(f"Total prescriptions: {active_rx}")

                active_reminders = db.query(MedicineReminder).filter(
                    MedicineReminder.patient_id == patient.id,
                    MedicineReminder.is_active == True
                ).count()
                context_lines.append(f"Active medicine reminders: {active_reminders}")

    except Exception as e:
        logger.warning(f"Context build error (non-critical): {e}")

    return "\n".join(context_lines)


def get_ai_response(message: str, context: str = "") -> str:
    """
    Get a response from Google Gemini AI (synchronous).
    Gracefully falls back to an intelligent context-aware response if Gemini is unavailable.
    """
    if not HAS_GENAI or not settings.GEMINI_API_KEY:
        return _smart_fallback(message)

    try:
        model = genai.GenerativeModel('gemini-pro')
        full_prompt = f"{SYSTEM_PROMPT}\n\n--- User Context ---\n{context}\n\n--- User Message ---\n{message}"
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return _smart_fallback(message)


def _smart_fallback(message: str) -> str:
    """Intelligent keyword-based fallback when Gemini is unavailable."""
    msg = message.lower()

    if any(w in msg for w in ["appointment", "book", "schedule", "slot"]):
        return ("**Appointments** 📅\n\nYou can manage your appointments from the **Appointments** section in the sidebar.\n\n"
                "- **Patients**: Click *Book Appointment* to schedule with a doctor\n"
                "- **Doctors**: Use *Complete* or *Cancel* buttons to manage appointments\n\n"
                "Is there anything specific about appointments I can help you with?")

    if any(w in msg for w in ["prescription", "medicine", "medication", "drug"]):
        return ("**Prescriptions** 💊\n\nPrescriptions are available in the **Prescriptions** section.\n\n"
                "- Patients can view and download PDF prescriptions\n"
                "- Doctors can issue new prescriptions with full medication details\n\n"
                "Would you like to know how to download your prescription PDF?")

    if any(w in msg for w in ["lab", "test", "blood", "report", "result"]):
        return ("**Lab Tests** 🔬\n\nFind your lab test orders and results in the **Lab Tests** section.\n\n"
                "- Doctors can order new tests for patients\n"
                "- Results are updated by the lab team\n"
                "- You'll be notified when results are ready\n\n"
                "Anything else about lab tests?")

    if any(w in msg for w in ["bill", "payment", "invoice", "rupee", "₹", "pay"]):
        return ("**Billing & Payments** 💳\n\nAll billing information is in the **Billing** section.\n\n"
                "- View all your invoices in Indian Rupees (₹)\n"
                "- Pay pending bills online via Stripe\n"
                "- Download PDF receipts for paid bills\n\n"
                "Need help with a specific payment?")

    if any(w in msg for w in ["health", "tracker", "bp", "blood pressure", "sugar", "heart rate", "weight"]):
        return ("**Health Tracker** 📊\n\nMonitor your vitals in the **Health Tracker** section.\n\n"
                "You can log: Heart Rate, Blood Pressure, Blood Sugar, Temperature, Weight, Oxygen Saturation\n\n"
                "Click *Log Metric* to add a new reading. Trends are shown in charts.\n\n"
                "What health metric would you like to track?")

    if any(w in msg for w in ["reminder", "medicine reminder", "alarm"]):
        return ("**Medicine Reminders** ⏰\n\nSet up reminders in the **Reminders** section.\n\n"
                "- Add a new reminder with medicine name, dosage, and times\n"
                "- Delete reminders you no longer need\n\n"
                "Would you like help setting up a reminder?")

    if any(w in msg for w in ["insurance", "policy", "coverage"]):
        return ("**Insurance** 🛡️\n\nManage your insurance details in the **Insurance** section.\n\n"
                "- Add your insurance provider and policy number\n"
                "- Update coverage details anytime\n\n"
                "Do you need help adding your insurance information?")

    if any(w in msg for w in ["emergency", "contact", "family"]):
        return ("**Emergency Contacts** 🚨\n\nManage contacts in the **Emergency Contacts** section.\n\n"
                "- Add family members or friends as emergency contacts\n"
                "- Mark one as primary\n"
                "- Delete contacts you no longer need\n\n"
                "Would you like help adding an emergency contact?")

    if any(w in msg for w in ["profile", "edit", "update", "personal", "info"]):
        return ("**Profile** 👤\n\nUpdate your information in the **Profile** section.\n\n"
                "Click *Edit Profile* to update your name, phone, address, and other details.\n\n"
                "Is there something specific in your profile you want to update?")

    if any(w in msg for w in ["hello", "hi", "hey", "help", "start", "what can you do"]):
        return ("**Welcome to MediBot!** 👋\n\nI'm your MediCare Plus assistant. I can help you with:\n\n"
                "- 📅 Managing **appointments**\n"
                "- 💊 Understanding **prescriptions**\n"
                "- 🔬 Tracking **lab tests**\n"
                "- 📊 **Health metrics** and tracking\n"
                "- 💳 **Billing** and payments in ₹\n"
                "- 🛡️ **Insurance** management\n"
                "- ⏰ **Medicine reminders**\n\n"
                "What would you like help with today?")

    return ("I'm MediBot, your MediCare Plus assistant! 🏥\n\n"
            "I can help you navigate the application, manage your healthcare data, "
            "and answer questions about the platform.\n\n"
            "Try asking about: appointments, prescriptions, lab tests, billing, health tracker, "
            "medicine reminders, insurance, or your profile.\n\n"
            "How can I assist you?")
