import os
import sys
import io
from datetime import datetime, timedelta, time, date
from decimal import Decimal

# Force UTF-8 encoding for stdout/stderr to prevent logging crashes on Windows
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal
from app.utils.security import hash_password
from app.utils.enums import (
    UserRole, BedType, BedStatus, AdmissionStatus, AppointmentStatus,
    BillingStatus, PaymentMethod, DayOfWeek, AvailabilityStatus,
    AppointmentType, ConsultationStatus, LabTestStatus, InsuranceStatus,
    NotificationType, Gender, BloodGroup, MedicalRecordType
)

# Import all models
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


def seed_database():
    print("=" * 60)
    print("  MediCare Plus — Professional Database Seed v3.0")
    print("=" * 60)
    print("Dropping and recreating all tables...")
    from sqlalchemy import text
    with engine.connect() as conn:
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 0;"))
        res = conn.execute(text("SHOW TABLES;"))
        tables = [row[0] for row in res]
        for table in tables:
            conn.execute(text(f"DROP TABLE IF EXISTS `{table}`;"))
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
        conn.commit()
        Base.metadata.create_all(bind=conn)
        conn.commit()

    db = SessionLocal()
    try:
        # ══════════════════════════════════════════════════════════
        # 1. DEPARTMENTS
        # ══════════════════════════════════════════════════════════
        print("\n[1/18] Seeding departments...")
        deps = [
            Department(name="Cardiology",        description="Heart, vascular, and circulatory systems — ECG, echo, stenting, bypass surgery."),
            Department(name="Neurology",          description="Brain, spinal cord, and neurological disorders — MRI, EEG, nerve conduction studies."),
            Department(name="Oncology",           description="Cancer diagnosis and treatment — chemotherapy, radiation therapy, immunotherapy."),
            Department(name="Pediatrics",         description="Infant, child, and adolescent healthcare — immunizations, developmental care, neonatal ICU."),
            Department(name="Orthopedics",        description="Bone, joint, and musculoskeletal conditions — fractures, joint replacements, sports injuries."),
            Department(name="Pulmonology",        description="Lung and respiratory system — asthma, COPD, sleep apnea, bronchoscopy, spirometry."),
            Department(name="Gastroenterology",   description="Digestive system disorders — endoscopy, colonoscopy, liver disease, inflammatory bowel disease."),
            Department(name="Emergency",          description="24/7 immediate trauma and acute urgent care — triage, resuscitation, critical care stabilization."),
        ]
        db.add_all(deps)
        db.commit()
        for d in deps:
            db.refresh(d)

        # ══════════════════════════════════════════════════════════
        # 2. USERS
        # ══════════════════════════════════════════════════════════
        print("[2/18] Seeding users...")
        pw_admin   = hash_password("Admin@123")
        pw_doctor  = hash_password("Doctor@123")
        pw_patient = hash_password("Patient@123")

        u_admin = User(email="admin@medicare.com", hashed_password=pw_admin,
                       role=UserRole.ADMIN,
                       is_active=True, is_verified=True)

        u_doc_house   = User(email="dr.house@medicare.com",   hashed_password=pw_doctor,
                             role=UserRole.DOCTOR, is_active=True, is_verified=True)
        u_doc_strange = User(email="dr.strange@medicare.com", hashed_password=pw_doctor,
                             role=UserRole.DOCTOR, is_active=True, is_verified=True)
        u_doc_cullen  = User(email="dr.cullen@medicare.com",  hashed_password=pw_doctor,
                             role=UserRole.DOCTOR, is_active=True, is_verified=True)
        u_doc_yang    = User(email="dr.yang@medicare.com",    hashed_password=pw_doctor,
                             role=UserRole.DOCTOR, is_active=True, is_verified=True)
        u_doc_grey    = User(email="dr.grey@medicare.com",    hashed_password=pw_doctor,
                             role=UserRole.DOCTOR, is_active=True, is_verified=True)

        u_pat_heisenberg = User(email="walter.white@gmail.com",    hashed_password=pw_patient,
                                role=UserRole.PATIENT, is_active=True, is_verified=True)
        u_pat_snow       = User(email="jon.snow@gmail.com",         hashed_password=pw_patient,
                                role=UserRole.PATIENT, is_active=True, is_verified=True)
        u_pat_stark      = User(email="tony.stark@gmail.com",       hashed_password=pw_patient,
                                role=UserRole.PATIENT, is_active=True, is_verified=True)
        u_pat_lannister  = User(email="cersei.lannister@gmail.com", hashed_password=pw_patient,
                                role=UserRole.PATIENT, is_active=True, is_verified=True)
        u_pat_sparrow    = User(email="jack.sparrow@gmail.com",     hashed_password=pw_patient,
                                role=UserRole.PATIENT, is_active=True, is_verified=True)

        all_users = [
            u_admin,
            u_doc_house, u_doc_strange, u_doc_cullen, u_doc_yang, u_doc_grey,
            u_pat_heisenberg, u_pat_snow, u_pat_stark, u_pat_lannister, u_pat_sparrow,
        ]
        db.add_all(all_users)
        db.commit()
        for u in all_users:
            db.refresh(u)

        # ══════════════════════════════════════════════════════════
        # 3. DOCTORS
        # ══════════════════════════════════════════════════════════
        print("[3/18] Seeding doctors...")
        doc_house = Doctor(
            user_id=u_doc_house.id, department_id=deps[0].id,
            full_name="Dr. Gregory House",
            specialization="Diagnostic Cardiology",
            qualification="MD (Internal Medicine), Fellowship in Diagnostic Medicine — Johns Hopkins University",
            experience_years=25,
            consultation_fee=Decimal("1500.00"),
            availability_status=AvailabilityStatus.AVAILABLE,
            bio="World-renowned diagnostician specialising in rare cardiac and autoimmune conditions. Known for unconventional but consistently accurate methods that crack impossible cases.",
            rating=Decimal("4.90"), total_reviews=42
        )
        doc_strange = Doctor(
            user_id=u_doc_strange.id, department_id=deps[1].id,
            full_name="Dr. Stephen Strange",
            specialization="Neurosurgery & Neuroradiology",
            qualification="MD, MCh (Neurosurgery), Board Certified Neuroradiologist — Columbia University",
            experience_years=18,
            consultation_fee=Decimal("2000.00"),
            availability_status=AvailabilityStatus.AVAILABLE,
            bio="Former chief of neurosurgery with unmatched precision in cranial and spinal interventions. Expertise in complex AVMs, deep brain stimulation, and precision neuroradiology.",
            rating=Decimal("4.95"), total_reviews=38
        )
        doc_cullen = Doctor(
            user_id=u_doc_cullen.id, department_id=deps[2].id,
            full_name="Dr. Carlisle Cullen",
            specialization="Oncology & Haematology",
            qualification="MD, DM (Medical Oncology), MRCP (UK) — Oxford University",
            experience_years=30,
            consultation_fee=Decimal("1200.00"),
            availability_status=AvailabilityStatus.AVAILABLE,
            bio="Exceptionally calm and thorough oncologist with three decades of experience in haematological cancers, targeted therapies, and cutting-edge immunotherapy protocols.",
            rating=Decimal("4.88"), total_reviews=55
        )
        doc_yang = Doctor(
            user_id=u_doc_yang.id, department_id=deps[4].id,
            full_name="Dr. Cristina Yang",
            specialization="Cardiothoracic Surgery & Orthopedics",
            qualification="MD, MCh (Cardiothoracic Surgery), Fellowship in Orthopedic Surgery — Stanford University",
            experience_years=14,
            consultation_fee=Decimal("1800.00"),
            availability_status=AvailabilityStatus.AVAILABLE,
            bio="Highly competitive and brilliant cardiothoracic surgeon specialising in valve replacements, aortic aneurysm repairs, and complex fracture reconstructions.",
            rating=Decimal("4.92"), total_reviews=29
        )
        doc_grey = Doctor(
            user_id=u_doc_grey.id, department_id=deps[6].id,
            full_name="Dr. Meredith Grey",
            specialization="General Surgery & Gastroenterology",
            qualification="MD (General Surgery), Fellowship in GI Surgery — Harvard Medical School",
            experience_years=16,
            consultation_fee=Decimal("1000.00"),
            availability_status=AvailabilityStatus.AVAILABLE,
            bio="Resilient and skilled surgeon specialising in complex GI surgeries, liver resections, and laparoscopic procedures. Champion of innovative surgical techniques.",
            rating=Decimal("4.82"), total_reviews=34
        )

        all_docs = [doc_house, doc_strange, doc_cullen, doc_yang, doc_grey]
        db.add_all(all_docs)
        db.commit()
        for d in all_docs:
            db.refresh(d)

        # ══════════════════════════════════════════════════════════
        # 4. PATIENTS (5 with full medical profiles)
        # ══════════════════════════════════════════════════════════
        print("[4/18] Seeding patients...")
        pat_heisenberg = Patient(
            user_id=u_pat_heisenberg.id,
            full_name="Walter White",
            date_of_birth=date(1958, 9, 7),
            gender=Gender.MALE,
            phone="9123456780",
            address="308 Negra Arroyo Lane, Sector 12, Dwarka, New Delhi — 110078",
            blood_group=BloodGroup.A_POS
        )
        pat_snow = Patient(
            user_id=u_pat_snow.id,
            full_name="Jon Snow",
            date_of_birth=date(1989, 3, 15),
            gender=Gender.MALE,
            phone="9876543211",
            address="Castle Black Residences, Vasant Kunj, New Delhi — 110070",
            blood_group=BloodGroup.O_NEG
        )
        pat_stark = Patient(
            user_id=u_pat_stark.id,
            full_name="Tony Stark",
            date_of_birth=date(1970, 5, 29),
            gender=Gender.MALE,
            phone="9988776655",
            address="Stark Tower, Bandra Kurla Complex, Mumbai — 400051",
            blood_group=BloodGroup.B_POS
        )
        pat_lannister = Patient(
            user_id=u_pat_lannister.id,
            full_name="Cersei Lannister",
            date_of_birth=date(1973, 10, 2),
            gender=Gender.FEMALE,
            phone="8765432100",
            address="Lannister Mansion, Jubilee Hills, Hyderabad — 500033",
            blood_group=BloodGroup.AB_NEG
        )
        pat_sparrow = Patient(
            user_id=u_pat_sparrow.id,
            full_name="Jack Sparrow",
            date_of_birth=date(1969, 6, 9),
            gender=Gender.MALE,
            phone="7001234567",
            address="Black Pearl Cove, Fort Kochi, Kerala — 682001",
            blood_group=BloodGroup.O_POS
        )

        all_patients = [pat_heisenberg, pat_snow, pat_stark, pat_lannister, pat_sparrow]
        db.add_all(all_patients)
        db.commit()
        for p in all_patients:
            db.refresh(p)

        # ══════════════════════════════════════════════════════════
        # 5. DOCTOR SCHEDULES (Mon–Fri, 09:00–17:00, 30-min slots)
        # ══════════════════════════════════════════════════════════
        print("[5/18] Seeding doctor schedules...")
        schedules = []
        work_days = [DayOfWeek.MON, DayOfWeek.TUE, DayOfWeek.WED, DayOfWeek.THU, DayOfWeek.FRI]
        for doc in all_docs:
            for day in work_days:
                schedules.append(DoctorSchedule(
                    doctor_id=doc.id, day_of_week=day,
                    start_time=time(9, 0), end_time=time(17, 0),
                    slot_duration_minutes=30, is_available=True
                ))
            # Saturday: half-day for House & Strange
            if doc in [doc_house, doc_strange]:
                schedules.append(DoctorSchedule(
                    doctor_id=doc.id, day_of_week=DayOfWeek.SAT,
                    start_time=time(9, 0), end_time=time(13, 0),
                    slot_duration_minutes=30, is_available=True
                ))
        db.add_all(schedules)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 6. BEDS (12 beds across all wards)
        # ══════════════════════════════════════════════════════════
        print("[6/18] Seeding beds...")
        beds = [
            Bed(ward_name="Cardiac ICU",    bed_number="CICU-01", bed_type=BedType.ICU,       status=BedStatus.OCCUPIED,   floor=3, notes="Continuous cardiac monitoring"),
            Bed(ward_name="Cardiac ICU",    bed_number="CICU-02", bed_type=BedType.ICU,       status=BedStatus.AVAILABLE,  floor=3),
            Bed(ward_name="Neuro ICU",      bed_number="NICU-01", bed_type=BedType.ICU,       status=BedStatus.OCCUPIED,   floor=3, notes="Post-operative neurosurgery"),
            Bed(ward_name="Neuro ICU",      bed_number="NICU-02", bed_type=BedType.ICU,       status=BedStatus.AVAILABLE,  floor=3),
            Bed(ward_name="General Ward A", bed_number="GWA-101", bed_type=BedType.GENERAL,   status=BedStatus.OCCUPIED,   floor=2),
            Bed(ward_name="General Ward A", bed_number="GWA-102", bed_type=BedType.GENERAL,   status=BedStatus.AVAILABLE,  floor=2),
            Bed(ward_name="General Ward B", bed_number="GWB-101", bed_type=BedType.GENERAL,   status=BedStatus.AVAILABLE,  floor=2),
            Bed(ward_name="Private Suite",  bed_number="PVT-501", bed_type=BedType.PRIVATE,   status=BedStatus.OCCUPIED,   floor=5, notes="VIP suite with attendant room"),
            Bed(ward_name="Private Suite",  bed_number="PVT-502", bed_type=BedType.PRIVATE,   status=BedStatus.AVAILABLE,  floor=5),
            Bed(ward_name="Oncology Ward",  bed_number="ONC-201", bed_type=BedType.GENERAL,   status=BedStatus.OCCUPIED,   floor=2, notes="Chemotherapy infusion area"),
            Bed(ward_name="Emergency Bay",  bed_number="EMG-01",  bed_type=BedType.EMERGENCY, status=BedStatus.AVAILABLE,  floor=1),
            Bed(ward_name="Emergency Bay",  bed_number="EMG-02",  bed_type=BedType.EMERGENCY, status=BedStatus.AVAILABLE,  floor=1),
        ]
        db.add_all(beds)
        db.commit()
        for b in beds:
            db.refresh(b)

        # ══════════════════════════════════════════════════════════
        # 7. ADMISSIONS
        # ══════════════════════════════════════════════════════════
        print("[7/18] Seeding admissions...")
        now = datetime.utcnow()
        admissions = [
            Admission(
                patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id, bed_id=beds[9].id,
                reason="Stage 3A Non-Small Cell Lung Cancer — Chemotherapy Cycle 4",
                notes="Patient admitted for IV chemotherapy infusion. Monitor CBC, renal function, and vitals q4h. Anti-emetics pre-administered.",
                status=AdmissionStatus.ADMITTED, admission_date=now - timedelta(days=2)
            ),
            Admission(
                patient_id=pat_snow.id, doctor_id=doc_house.id, bed_id=beds[0].id,
                reason="Acute ST-Elevation Myocardial Infarction (STEMI) — Post primary PCI",
                notes="Successfully revascularized with drug-eluting stent in LAD. Continue dual antiplatelet, anticoagulation, and continuous ECG monitoring.",
                status=AdmissionStatus.ADMITTED, admission_date=now - timedelta(days=4)
            ),
            Admission(
                patient_id=pat_stark.id, doctor_id=doc_yang.id, bed_id=beds[7].id,
                reason="Left Knee Total Replacement Surgery — Post-operative Recovery",
                notes="TKR completed without complications. Physiotherapy initiated D+1. Monitor drain output and wound healing.",
                status=AdmissionStatus.ADMITTED, admission_date=now - timedelta(days=1)
            ),
            Admission(
                patient_id=pat_lannister.id, doctor_id=doc_strange.id, bed_id=beds[2].id,
                reason="Transient Ischaemic Attack (TIA) — Neurological evaluation and observation",
                notes="MRI brain and carotid doppler completed. No infarct. Started on aspirin and statin.",
                status=AdmissionStatus.DISCHARGED,
                admission_date=now - timedelta(days=15),
                discharge_date=now - timedelta(days=12),
                discharge_notes="Patient discharged in stable condition. Antiplatelet therapy initiated. Follow-up in 4 weeks with carotid duplex scan."
            ),
            Admission(
                patient_id=pat_sparrow.id, doctor_id=doc_grey.id, bed_id=beds[10].id,
                reason="Acute Alcohol Intoxication with Aspiration Risk",
                notes="Patient brought in via ambulance. Airway secured. IV fluids and thiamine administered. Monitored overnight.",
                status=AdmissionStatus.DISCHARGED,
                admission_date=now - timedelta(days=20),
                discharge_date=now - timedelta(days=19),
                discharge_notes="Patient stable, alert and oriented on discharge. Advised strict abstinence and referred to de-addiction counsellor."
            ),
        ]
        db.add_all(admissions)
        db.commit()
        for a in admissions:
            db.refresh(a)

        # ══════════════════════════════════════════════════════════
        # 8. APPOINTMENTS (15 across various statuses)
        # ══════════════════════════════════════════════════════════
        print("[8/18] Seeding appointments...")
        today = date.today()
        appts = [
            # PENDING — today
            Appointment(patient_id=pat_snow.id, doctor_id=doc_house.id, department_id=deps[0].id,
                appointment_date=today, appointment_time=time(9, 30), status=AppointmentStatus.PENDING,
                appointment_type=AppointmentType.IN_PERSON, reason="Chest pain and exertional dyspnoea since 3 days"),
            Appointment(patient_id=pat_lannister.id, doctor_id=doc_strange.id, department_id=deps[1].id,
                appointment_date=today, appointment_time=time(11, 0), status=AppointmentStatus.PENDING,
                appointment_type=AppointmentType.IN_PERSON, reason="Severe migraine with visual disturbances and aura"),
            Appointment(patient_id=pat_sparrow.id, doctor_id=doc_grey.id, department_id=deps[6].id,
                appointment_date=today, appointment_time=time(12, 30), status=AppointmentStatus.PENDING,
                appointment_type=AppointmentType.IN_PERSON, reason="Epigastric pain and acid reflux for 2 weeks"),

            # CONFIRMED — today (online/telemedicine)
            Appointment(patient_id=pat_stark.id, doctor_id=doc_yang.id, department_id=deps[4].id,
                appointment_date=today, appointment_time=time(14, 0), status=AppointmentStatus.CONFIRMED,
                appointment_type=AppointmentType.ONLINE, reason="Post-operative follow-up, knee rehabilitation progress"),
            Appointment(patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id, department_id=deps[2].id,
                appointment_date=today, appointment_time=time(15, 30), status=AppointmentStatus.CONFIRMED,
                appointment_type=AppointmentType.ONLINE, reason="Oncology telemedicine: cycle 4 side-effects review"),

            # CONFIRMED — future
            Appointment(patient_id=pat_snow.id, doctor_id=doc_house.id, department_id=deps[0].id,
                appointment_date=today + timedelta(days=1), appointment_time=time(10, 0),
                status=AppointmentStatus.CONFIRMED, appointment_type=AppointmentType.IN_PERSON,
                reason="Cardiology post-PCI follow-up and ECG review"),
            Appointment(patient_id=pat_lannister.id, doctor_id=doc_cullen.id, department_id=deps[2].id,
                appointment_date=today + timedelta(days=2), appointment_time=time(9, 30),
                status=AppointmentStatus.CONFIRMED, appointment_type=AppointmentType.IN_PERSON,
                reason="Tumour marker review and haematology labs"),
            Appointment(patient_id=pat_heisenberg.id, doctor_id=doc_house.id, department_id=deps[0].id,
                appointment_date=today + timedelta(days=5), appointment_time=time(10, 30),
                status=AppointmentStatus.CONFIRMED, appointment_type=AppointmentType.IN_PERSON,
                reason="Cardiology review — arrhythmia post-chemotherapy"),

            # COMPLETED (historical — these link to consultations)
            Appointment(patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id, department_id=deps[2].id,
                appointment_date=today - timedelta(days=7), appointment_time=time(10, 0),
                status=AppointmentStatus.COMPLETED, appointment_type=AppointmentType.IN_PERSON,
                reason="Chemo cycle 3 pre-treatment assessment", notes="CBC acceptable. Chemo proceeded. Anti-nausea protocol initiated."),
            Appointment(patient_id=pat_snow.id, doctor_id=doc_house.id, department_id=deps[0].id,
                appointment_date=today - timedelta(days=10), appointment_time=time(9, 0),
                status=AppointmentStatus.COMPLETED, appointment_type=AppointmentType.IN_PERSON,
                reason="Initial evaluation for chest heaviness and palpitations", notes="Troponin elevated. Admitted immediately to CICU."),
            Appointment(patient_id=pat_stark.id, doctor_id=doc_yang.id, department_id=deps[4].id,
                appointment_date=today - timedelta(days=5), appointment_time=time(11, 0),
                status=AppointmentStatus.COMPLETED, appointment_type=AppointmentType.IN_PERSON,
                reason="Pre-operative assessment for total knee replacement", notes="All panels clear. Surgery scheduled."),
            Appointment(patient_id=pat_lannister.id, doctor_id=doc_strange.id, department_id=deps[1].id,
                appointment_date=today - timedelta(days=3), appointment_time=time(14, 0),
                status=AppointmentStatus.COMPLETED, appointment_type=AppointmentType.IN_PERSON,
                reason="Follow-up for TIA — carotid doppler results", notes="Right ICA 40% stenosis. Conservative management continued."),
            Appointment(patient_id=pat_sparrow.id, doctor_id=doc_grey.id, department_id=deps[6].id,
                appointment_date=today - timedelta(days=8), appointment_time=time(15, 0),
                status=AppointmentStatus.COMPLETED, appointment_type=AppointmentType.IN_PERSON,
                reason="Upper GI endoscopy for haematemesis", notes="Grade II oesophageal varices identified. Banding performed."),

            # CANCELLED
            Appointment(patient_id=pat_stark.id, doctor_id=doc_house.id, department_id=deps[0].id,
                appointment_date=today - timedelta(days=2), appointment_time=time(16, 0),
                status=AppointmentStatus.CANCELLED, appointment_type=AppointmentType.ONLINE,
                reason="Arrhythmia consultation", cancellation_reason="Patient was recovering from surgery, rescheduling next week."),
            Appointment(patient_id=pat_sparrow.id, doctor_id=doc_cullen.id, department_id=deps[2].id,
                appointment_date=today - timedelta(days=6), appointment_time=time(10, 30),
                status=AppointmentStatus.CANCELLED, appointment_type=AppointmentType.IN_PERSON,
                reason="Suspected GI bleeding — oncology consult", cancellation_reason="Patient missed appointment. Endoscopy already confirmed diagnosis."),
        ]
        db.add_all(appts)
        db.commit()
        for ap in appts:
            db.refresh(ap)

        # Index the completed appointments for linking
        appt_heisenberg_completed = appts[8]   # Cullen's completed
        appt_snow_completed       = appts[9]   # House's completed
        appt_stark_completed      = appts[10]  # Yang's completed
        appt_lannister_completed  = appts[11]  # Strange's completed
        appt_sparrow_completed    = appts[12]  # Grey's completed

        # ══════════════════════════════════════════════════════════
        # 9. CONSULTATIONS (Linked to completed appointments)
        # ══════════════════════════════════════════════════════════
        print("[9/18] Seeding consultations...")
        consults = [
            Consultation(
                appointment_id=appt_heisenberg_completed.id, doctor_id=doc_cullen.id, patient_id=pat_heisenberg.id,
                diagnosis="Non-Small Cell Lung Carcinoma (NSCLC), Stage IIIA — Cycle 3 Pre-treatment",
                symptoms="Fatigue, weight loss 4 kg over 3 weeks, mild haemoptysis, reduced appetite, peripheral neuropathy (Grade 1)",
                doctor_notes="CBC acceptable for cycle 3. ANC 1.8 x10^9/L — minimal risk. Carboplatin AUC-5 + Paclitaxel 175mg/m2 administered IV. Anti-emetic cover with Ondansetron 8mg + Dexamethasone 8mg. Hydration 2L NS over 4h. Zofran PRN for breakthrough nausea. G-CSF support with Filgrastim from Day 3.",
                follow_up_date=today + timedelta(days=7), status=ConsultationStatus.COMPLETED
            ),
            Consultation(
                appointment_id=appt_snow_completed.id, doctor_id=doc_house.id, patient_id=pat_snow.id,
                diagnosis="Acute STEMI — Left Anterior Descending (LAD) Artery Occlusion",
                symptoms="Crushing central chest pain radiating to jaw and left arm, diaphoresis, nausea, severe exertional dyspnoea, syncope episode",
                doctor_notes="Troponin T: 5.8 ng/mL (critically elevated). ECG: ST elevation V1-V4 with reciprocal changes in II, III, aVF. Emergency primary PCI performed within 60 minutes of door-to-balloon time. Drug-eluting stent (3.5mm x 28mm) deployed in proximal LAD with TIMI-3 flow restored. Post-PCI EF: 45%. Initiated DAPT (Aspirin 75mg + Ticagrelor 90mg BD), Atorvastatin 80mg, Ramipril 5mg, IV UFH 5000u bolus then infusion.",
                follow_up_date=today + timedelta(days=14), status=ConsultationStatus.COMPLETED
            ),
            Consultation(
                appointment_id=appt_stark_completed.id, doctor_id=doc_yang.id, patient_id=pat_stark.id,
                diagnosis="Severe Left Knee Osteoarthritis Grade IV — Pre-operative Clearance for TKR",
                symptoms="Severe left knee pain 8/10 VAS, significant crepitus on movement, varus deformity, inability to walk >50 metres, morning stiffness >30 minutes",
                doctor_notes="X-ray: complete obliteration of medial joint space, subchondral sclerosis, large osteophytes, varus angulation 8 degrees. Pre-op blood work (CBC, PT/INR, metabolic panel, ECG) all within acceptable limits. Anaesthesia fit confirmed for spinal block. Cemented TKR with cruciate-retaining implant planned. DVT prophylaxis: Enoxaparin 40mg SC from evening before surgery. Anticipated blood loss 250-300ml; 2 units PRC cross-matched.",
                follow_up_date=today - timedelta(days=1), status=ConsultationStatus.COMPLETED
            ),
            Consultation(
                appointment_id=appt_lannister_completed.id, doctor_id=doc_strange.id, patient_id=pat_lannister.id,
                diagnosis="Recurrent TIA with Right ICA Stenosis (40%) — Conservative Management",
                symptoms="Sudden right arm weakness lasting 15 minutes, speech slurring, transient visual blackout — all fully resolved within 24h",
                doctor_notes="MRI DWI: no acute restricted diffusion, no infarct. MRA Neck: 40% right ICA stenosis — below surgical threshold. Echo: no intracardiac thrombus, EF 60%. 24h Holter: occasional PACs, no AF. ABCD2 score: 5 (high risk for early stroke). Initiated Aspirin 150mg OD + Atorvastatin 40mg ON + Amlodipine 5mg AM for BP control. Lifestyle counselling: strict low-salt diet, stop alcohol, regular aerobic walking.",
                follow_up_date=today + timedelta(days=42), status=ConsultationStatus.COMPLETED
            ),
            Consultation(
                appointment_id=appt_sparrow_completed.id, doctor_id=doc_grey.id, patient_id=pat_sparrow.id,
                diagnosis="Portal Hypertension with Grade II Oesophageal Varices — Post Endoscopic Band Ligation",
                symptoms="Two episodes of coffee-ground haematemesis, haemorrhoids, abdominal distension, jaundice, palmar erythema, spider naevi",
                doctor_notes="Upper GI endoscopy: Grade II oesophageal varices at 30-35cm from incisors on 3 columns. Endoscopic band ligation (EBL) performed successfully — no active bleeding. Child-Pugh Score: 8 (Class B). MELD: 14. Initiated Propranolol 40mg BD for secondary prophylaxis. Spironolactone 100mg OD for ascites. Lactulose 15ml BD to prevent hepatic encephalopathy. ABSOLUTE alcohol abstinence — further use is immediately life-threatening. Liver biopsy to be scheduled next visit.",
                follow_up_date=today + timedelta(days=28), status=ConsultationStatus.COMPLETED
            ),
        ]
        db.add_all(consults)
        db.commit()
        for c in consults:
            db.refresh(c)

        # ══════════════════════════════════════════════════════════
        # 10. MEDICAL RECORDS (2 per patient = 10 total, all with
        #     proper doctor_id so they show in doctor's view)
        # ══════════════════════════════════════════════════════════
        print("[10/18] Seeding medical records...")
        records = [
            # Walter White — 2 records (Dr. Cullen)
            MedicalRecord(
                patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                record_type=MedicalRecordType.OTHER,
                title="NSCLC Diagnosis & Treatment Timeline",
                description="55-year-old male, diagnosed Stage IIIA NSCLC (adenocarcinoma) 4 months ago. Previously a chemistry teacher with significant occupational chemical exposure. EGFR mutation negative. ALK rearrangement negative. PD-L1 expression 35%. Treatment: Carboplatin AUC-5 + Paclitaxel 175mg/m2 every 21 days. Currently on Cycle 4. Performance Status: ECOG 1. BP: 132/85 mmHg, HR: 78 bpm, SpO2: 96%, Weight: 68.5 kg (down 4.5 kg from baseline). Plan: Response assessment PET-CT after Cycle 4. Consider immunotherapy maintenance if partial response.",
                record_date=(now - timedelta(days=30)).date()
            ),
            MedicalRecord(
                patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                record_type=MedicalRecordType.LAB,
                title="Cycle 3 CBC & Metabolic Panel — Pre-treatment Clearance",
                description="Pre-cycle 3 blood results: WBC 4.2 x10^9/L, ANC 1.8 x10^9/L (acceptable), Hb 10.2 g/dL (mild anaemia), Platelets 186 x10^9/L. Creatinine 0.9 mg/dL (renal safe for carboplatin). ALT 38 U/L, AST 42 U/L (borderline — monitor). Magnesium 0.7 mmol/L (supplement ordered). Assessment: Haematological parameters within acceptable range for cycle 3 administration. Dose reduction not required. Iron supplementation added for anaemia support.",
                record_date=(now - timedelta(days=7)).date()
            ),

            # Jon Snow — 2 records (Dr. House)
            MedicalRecord(
                patient_id=pat_snow.id, doctor_id=doc_house.id,
                record_type=MedicalRecordType.OTHER,
                title="STEMI — Cardiac Catheterisation & PCI Report",
                description="35-year-old male presenting with classical STEMI. Risk factors: strong family history (father died of MI at 48), high-stress occupation, irregular sleep. Coronary angiogram: single vessel disease with 95% proximal LAD occlusion with TIMI-0 flow. PCI with drug-eluting stent (3.5mm x 28mm, Resolute Onyx) successful. Post-PCI TIMI-3 flow achieved. Intra-aortic balloon pump not required. EF post-procedure: 45% (mildly reduced). Echo: anterior wall hypokinesia. BP: 105/70 mmHg, HR: 92 bpm, SpO2: 97%.",
                record_date=(now - timedelta(days=10)).date()
            ),
            MedicalRecord(
                patient_id=pat_snow.id, doctor_id=doc_house.id,
                record_type=MedicalRecordType.DISCHARGE,
                title="Cardiac ICU Discharge Summary — Post-STEMI",
                description="Patient Jon Snow, 35M. Admitted with STEMI, underwent emergency PCI. CICU stay: 4 days. Clinical progress: hemodynamically stable by Day 2. Echocardiogram Day 3: EF improved to 48%, anterior hypokinesia persisting. Dual antiplatelet therapy (DAPT) initiated. Cardiac rehabilitation counselling done. Discharge medications: Aspirin 75mg + Ticagrelor 90mg BD + Atorvastatin 80mg ON + Ramipril 5mg OD + Bisoprolol 2.5mg OD. Discharge BP: 118/75 mmHg. Follow-up: Cardiology OPD in 1 week for ECG and echo review. Target: LDL <70 mg/dL.",
                record_date=(now - timedelta(days=6)).date()
            ),

            # Tony Stark — 2 records (Dr. Yang)
            MedicalRecord(
                patient_id=pat_stark.id, doctor_id=doc_yang.id,
                record_type=MedicalRecordType.DISCHARGE,
                title="Total Left Knee Replacement — Operative & Discharge Notes",
                description="50-year-old male, engineer, active lifestyle. Bilateral knee pain for 7 years, left > right. BMI 28. Underwent cemented total knee arthroplasty under spinal anaesthesia. Tourniquet used at 300 mmHg. Anatomic implant (Zimmer Biomet CR) placed. Drain inserted, 180ml collected over 24h, removed Day 1. Wound closed in layers — no infection signs at discharge. Estimated blood loss 250ml — no transfusion required. Post-op analgesics: Paracetamol 1g q6h + Ketorolac 30mg q8h x 3 days. Physiotherapy initiated Day 1: active ankle pumps, quad sets, SLR. Discharge Day 3: ambulating with walker. BP: 128/82, HR: 74, SpO2: 99%.",
                record_date=(now - timedelta(days=1)).date()
            ),
            MedicalRecord(
                patient_id=pat_stark.id, doctor_id=doc_yang.id,
                record_type=MedicalRecordType.IMAGING,
                title="Left Knee X-Ray — Pre-operative OA Assessment",
                description="X-ray findings (AP & Lateral views): Grade IV osteoarthritis with complete obliteration of medial joint space. Lateral compartment: minimal joint space remaining (~1mm). Varus deformity: 8 degrees angulation. Subchondral sclerosis involving medial femoral condyle and medial tibial plateau. Large osteophytes at medial and lateral margins. No evidence of avascular necrosis or fracture. Surgical recommendation: Total knee arthroplasty with anatomic cemented implant. Templating: Femur size 5, Tibia size 4, insert 10mm.",
                record_date=(now - timedelta(days=5)).date()
            ),

            # Cersei Lannister — 2 records (Dr. Strange)
            MedicalRecord(
                patient_id=pat_lannister.id, doctor_id=doc_strange.id,
                record_type=MedicalRecordType.IMAGING,
                title="TIA Work-up — MRI Brain + MRA Neck Report",
                description="50-year-old female, high-stress lifestyle, history of hypertension and irregular alcohol use. Two prior TIA episodes in last 6 months. MRI Brain (DWI + FLAIR): No acute restricted diffusion — no infarct confirmed. Mild periventricular white matter hyperintensities (Fazekas Grade 2) consistent with chronic small vessel disease. MRA Neck: 40% atherosclerotic plaque at right carotid bifurcation — mild-moderate stenosis (NASCET criteria). Echo: Normal LV function (EF 62%), no intracardiac thrombus, no PFO on bubble study. 24h Holter: occasional PACs, no paroxysmal AF. BP: 148/94 mmHg on admission.",
                record_date=(now - timedelta(days=15)).date()
            ),
            MedicalRecord(
                patient_id=pat_lannister.id, doctor_id=doc_strange.id,
                record_type=MedicalRecordType.OTHER,
                title="TIA Discharge Summary & Secondary Prevention Plan",
                description="Patient Cersei Lannister, 50F. Admitted for TIA evaluation. ABCD2 score: 5 (high risk stratum). Full neurovascular workup completed — no acute infarct, no cardiac source, no high-grade stenosis requiring intervention. Risk stratified: moderate-to-high for future stroke. Comprehensive secondary prevention initiated: Aspirin 150mg OD + Atorvastatin 40mg ON (target LDL <70 mg/dL) + Amlodipine 5mg AM (target BP <130/80). Lifestyle modifications: low-sodium Mediterranean diet, alcohol abstinence, 30-min aerobic walking daily, stress reduction. Return precautions explained: any sudden weakness, speech difficulty, or vision loss = immediate ER. Follow-up: Neurology OPD at 6 weeks + repeat carotid duplex.",
                record_date=(now - timedelta(days=12)).date()
            ),

            # Jack Sparrow — 2 records (Dr. Grey)
            MedicalRecord(
                patient_id=pat_sparrow.id, doctor_id=doc_grey.id,
                record_type=MedicalRecordType.OTHER,
                title="Upper GI Endoscopy — Variceal Banding Report",
                description="57-year-old male, chronic alcohol use for 25+ years, known liver cirrhosis (Child-Pugh B, Score 8). Presented with 2 episodes of haematemesis (approximately 400ml total). Resuscitated with 1L crystalloid + 1 unit PRC. OGD performed under sedation: Grade II oesophageal varices at lower 1/3 (30-35cm from incisors) on 3 columns — no active spurting, but high-risk stigmata (red wale signs). Endoscopic band ligation performed on all 3 columns — 6 bands placed total. Haemostasis achieved. Stomach: portal hypertensive gastropathy (mild). No peptic ulcers. Post-procedure: Octreotide infusion 50mcg/h x 5 days, IV PPI, IV antibiotics (Ceftriaxone 1g OD) x 5 days. BP: 100/65 mmHg, HR: 108 bpm, SpO2: 95%.",
                record_date=(now - timedelta(days=8)).date()
            ),
            MedicalRecord(
                patient_id=pat_sparrow.id, doctor_id=doc_grey.id,
                record_type=MedicalRecordType.DISCHARGE,
                title="Portal Hypertension — Discharge Summary & Hepatology Plan",
                description="Patient Jack Sparrow, 57M. Admitted for variceal bleeding. Successfully managed with EBL + vasoactive therapy. Discharge Day 5. Liver profile at discharge: Bilirubin 3.2 mg/dL, ALT 68 U/L, AST 82 U/L, Albumin 2.8 g/dL, PT-INR 1.8. Child-Pugh B, MELD 14 — intermediate mortality risk. Discharge plan: Propranolol 40mg BD (titrate to HR 55-60 bpm or max tolerated dose) for variceal rebleed prophylaxis. Spironolactone 100mg OD + Furosemide 40mg OD for ascites. Repeat endoscopy in 6 weeks for re-banding if residual varices. Liver biopsy next visit. Hepatology referral for transplant workup if MELD >15. ABSOLUTE alcohol abstinence — further use guarantees rebleed and death. Low-protein diet during encephalopathy episodes.",
                record_date=(now - timedelta(days=3)).date()
            ),
        ]
        db.add_all(records)
        db.commit()
        for r in records:
            db.refresh(r)

        # ══════════════════════════════════════════════════════════
        # 11. PRESCRIPTIONS (8 — all properly linked with doctor_id)
        # ══════════════════════════════════════════════════════════
        print("[11/18] Seeding prescriptions...")
        prescs = [
            # Linked to consultations
            Prescription(
                consultation_id=consults[0].id, patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                issued_date=today - timedelta(days=7), valid_until=today + timedelta(days=90),
                medications=[
                    {"medicine_name": "Ondansetron (Emeset)", "name": "Ondansetron (Emeset)", "dosage": "4 mg", "frequency": "Every 8 hours for 7 days", "duration_days": 7, "instructions": "For chemotherapy-induced nausea. Dissolve under tongue if vomiting."},
                    {"medicine_name": "Dexamethasone (Dexona)", "name": "Dexamethasone (Dexona)", "dosage": "8 mg IV", "frequency": "Pre-chemo infusion only", "duration_days": 1, "instructions": "Given IV before carboplatin infusion by nursing staff."},
                    {"medicine_name": "Filgrastim (Neupogen)", "name": "Filgrastim (Neupogen)", "dosage": "300 mcg SC", "frequency": "Once daily from Day 3-7", "duration_days": 5, "instructions": "G-CSF to prevent febrile neutropenia. Refrigerate vials. Inject into abdomen or thigh."},
                ],
                instructions="Increase fluid intake to 2.5L/day. Avoid crowded public places and sick contacts. Report fever >38°C immediately to the Emergency department — do NOT wait."
            ),
            Prescription(
                consultation_id=consults[1].id, patient_id=pat_snow.id, doctor_id=doc_house.id,
                issued_date=today - timedelta(days=10), valid_until=today + timedelta(days=365),
                medications=[
                    {"medicine_name": "Aspirin (Ecosprin)", "name": "Aspirin (Ecosprin)", "dosage": "75 mg", "frequency": "Once daily after breakfast", "duration_days": 365, "instructions": "Antiplatelet — NEVER skip. Lifelong therapy for stent protection."},
                    {"medicine_name": "Ticagrelor (Brilinta)", "name": "Ticagrelor (Brilinta)", "dosage": "90 mg", "frequency": "Twice daily", "duration_days": 365, "instructions": "Dual antiplatelet with Aspirin for minimum 12 months post-stent."},
                    {"medicine_name": "Atorvastatin (Lipitor)", "name": "Atorvastatin (Lipitor)", "dosage": "80 mg", "frequency": "Once daily at bedtime", "duration_days": 365, "instructions": "High-dose statin for plaque stabilisation. Target LDL <70 mg/dL."},
                    {"medicine_name": "Ramipril (Cardace)", "name": "Ramipril (Cardace)", "dosage": "5 mg", "frequency": "Once daily morning", "duration_days": 365, "instructions": "ACE inhibitor for post-MI cardiac protection and BP control."},
                    {"medicine_name": "Bisoprolol (Concor)", "name": "Bisoprolol (Concor)", "dosage": "2.5 mg", "frequency": "Once daily morning", "duration_days": 365, "instructions": "Beta-blocker — rate control and post-MI cardioprotection."},
                ],
                instructions="CRITICAL: Do NOT stop antiplatelet medications without consulting your cardiologist. Stopping Aspirin or Ticagrelor risks stent thrombosis — a potentially fatal event."
            ),
            Prescription(
                consultation_id=consults[2].id, patient_id=pat_stark.id, doctor_id=doc_yang.id,
                issued_date=today - timedelta(days=5), valid_until=today + timedelta(days=60),
                medications=[
                    {"medicine_name": "Paracetamol (Calpol 500)", "name": "Paracetamol (Calpol 500)", "dosage": "500 mg", "frequency": "Every 6 hours as needed", "duration_days": 14, "instructions": "Post-operative pain management. Do not exceed 4 doses per day."},
                    {"medicine_name": "Ketorolac (Toradol)", "name": "Ketorolac (Toradol)", "dosage": "30 mg IM", "frequency": "Every 8 hours", "duration_days": 3, "instructions": "Strong analgesic. Short-term use only — do not exceed 3 days."},
                    {"medicine_name": "Enoxaparin (Clexane)", "name": "Enoxaparin (Clexane)", "dosage": "40 mg SC", "frequency": "Once daily at 8:00 PM", "duration_days": 14, "instructions": "DVT prophylaxis post knee surgery. Inject into abdomen fat. Rotate injection sites."},
                    {"medicine_name": "Omeprazole (Omez)", "name": "Omeprazole (Omez)", "dosage": "20 mg", "frequency": "Once daily before breakfast", "duration_days": 14, "instructions": "Gastroprotection while on NSAIDs and analgesics."},
                    {"medicine_name": "Calcium + Vitamin D3 (CalciMax)", "name": "Calcium + Vitamin D3 (CalciMax)", "dosage": "500 mg + 250 IU", "frequency": "Twice daily after meals", "duration_days": 60, "instructions": "Bone health post arthroplasty."},
                ],
                instructions="Physiotherapy twice daily — knee bending exercises and quad strengthening. Elevate leg when resting to reduce swelling. Wound check in 7 days. Pool physiotherapy may begin week 3."
            ),
            Prescription(
                consultation_id=consults[3].id, patient_id=pat_lannister.id, doctor_id=doc_strange.id,
                issued_date=today - timedelta(days=3), valid_until=today + timedelta(days=180),
                medications=[
                    {"medicine_name": "Aspirin (Loprin)", "name": "Aspirin (Loprin)", "dosage": "150 mg", "frequency": "Once daily after lunch", "duration_days": 180, "instructions": "Secondary TIA prevention. Take consistently — never skip."},
                    {"medicine_name": "Atorvastatin (Storvas)", "name": "Atorvastatin (Storvas)", "dosage": "40 mg", "frequency": "Once daily at bedtime", "duration_days": 180, "instructions": "Plaque stabilisation. Target LDL <70 mg/dL. Monitor LFTs at 6 weeks."},
                    {"medicine_name": "Amlodipine (Amlopin)", "name": "Amlodipine (Amlopin)", "dosage": "5 mg", "frequency": "Once daily in morning", "duration_days": 90, "instructions": "Blood pressure control. Target <130/80 mmHg. Monitor for ankle swelling."},
                ],
                instructions="Target BP <130/80 mmHg — monitor at home daily. Low-sodium Mediterranean diet. Complete alcohol abstinence. Stress reduction — yoga or meditation recommended. Immediate ER if sudden weakness, speech or vision change."
            ),
            Prescription(
                consultation_id=consults[4].id, patient_id=pat_sparrow.id, doctor_id=doc_grey.id,
                issued_date=today - timedelta(days=8), valid_until=today + timedelta(days=180),
                medications=[
                    {"medicine_name": "Propranolol (Inderal)", "name": "Propranolol (Inderal)", "dosage": "40 mg", "frequency": "Twice daily", "duration_days": 180, "instructions": "Non-selective beta-blocker for portal hypertension prophylaxis. Reduces variceal rebleed risk by 30%."},
                    {"medicine_name": "Spironolactone (Aldactone)", "name": "Spironolactone (Aldactone)", "dosage": "100 mg", "frequency": "Once daily morning", "duration_days": 90, "instructions": "For ascites management. Monitor potassium and renal function weekly initially."},
                    {"medicine_name": "Furosemide (Lasix)", "name": "Furosemide (Lasix)", "dosage": "40 mg", "frequency": "Once daily morning", "duration_days": 90, "instructions": "Diuretic for ascites. Take with spironolactone. Monitor electrolytes."},
                    {"medicine_name": "Lactulose (Duphalac)", "name": "Lactulose (Duphalac)", "dosage": "15 ml", "frequency": "Twice daily", "duration_days": 30, "instructions": "Prevents hepatic encephalopathy. Titrate to 2-3 soft stools per day."},
                    {"medicine_name": "Vitamin B Complex (Becosules)", "name": "Vitamin B Complex (Becosules)", "dosage": "1 tablet", "frequency": "Once daily after meals", "duration_days": 60, "instructions": "Nutritional supplementation for alcoholic liver disease."},
                ],
                instructions="ABSOLUTE alcohol abstinence — any further alcohol intake risks immediate fatal rebleed. High-calorie, moderate-protein, low-salt diet. Weigh yourself daily — gain >2kg in 2 days = call us immediately."
            ),
            # Standalone refill prescriptions
            Prescription(
                consultation_id=None, patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                issued_date=today - timedelta(days=2), valid_until=today + timedelta(days=120),
                medications=[
                    {"medicine_name": "Methylcobalamin (Methycobal)", "name": "Methylcobalamin (Methycobal)", "dosage": "1500 mcg", "frequency": "Once daily after lunch", "duration_days": 60, "instructions": "Nerve support for chemo-induced peripheral neuropathy."},
                    {"medicine_name": "Iron + Folic Acid (Autrin)", "name": "Iron + Folic Acid (Autrin)", "dosage": "1 tablet", "frequency": "Once daily after dinner", "duration_days": 60, "instructions": "Correct chemotherapy-induced anaemia. Take with orange juice for better absorption."},
                ],
                instructions="Routine supportive oncology care refill. Next CBC check in 2 weeks."
            ),
            Prescription(
                consultation_id=None, patient_id=pat_snow.id, doctor_id=doc_house.id,
                issued_date=today - timedelta(days=3), valid_until=today + timedelta(days=30),
                medications=[
                    {"medicine_name": "Bisoprolol (Concor)", "name": "Bisoprolol (Concor)", "dosage": "2.5 mg", "frequency": "Once daily morning", "duration_days": 30, "instructions": "Rate control for sinus tachycardia post-MI. Target HR <70 bpm at rest."},
                ],
                instructions="Self-monitor pulse daily — aim for resting HR 55-70 bpm. Do not stop without cardiology advice."
            ),
            Prescription(
                consultation_id=None, patient_id=pat_stark.id, doctor_id=doc_yang.id,
                issued_date=today - timedelta(days=1), valid_until=today + timedelta(days=60),
                medications=[
                    {"medicine_name": "Celecoxib (Celebrex)", "name": "Celecoxib (Celebrex)", "dosage": "200 mg", "frequency": "Once daily with food", "duration_days": 30, "instructions": "Selective COX-2 inhibitor — knee pain and inflammation. Take with meals."},
                ],
                instructions="Avoid high-impact activities for 6 weeks. Continue physiotherapy daily."
            ),
        ]
        db.add_all(prescs)
        db.commit()
        for p in prescs:
            db.refresh(p)

        # ══════════════════════════════════════════════════════════
        # 12. LAB TESTS (12 in all statuses, all with doctor_id)
        # ══════════════════════════════════════════════════════════
        print("[12/18] Seeding lab tests...")
        labs = [
            # REQUESTED
            LabTest(patient_id=pat_snow.id, doctor_id=doc_house.id,
                test_name="Echocardiogram (2D Echo with Doppler)",
                test_type="CARDIOLOGY", requested_date=today,
                notes="Assess LV EF and wall motion post-MI. Compare with Day 3 echo.", status=LabTestStatus.REQUESTED),
            LabTest(patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                test_name="PET-CT Scan (Whole Body FDG)",
                test_type="NUCLEAR IMAGING", requested_date=today,
                notes="Staging and treatment response post Cycle 4 chemotherapy.", status=LabTestStatus.REQUESTED),

            # SAMPLE_COLLECTED
            LabTest(patient_id=pat_lannister.id, doctor_id=doc_strange.id,
                test_name="Lipid Profile (Fasting) + HbA1c",
                test_type="BIOCHEMISTRY", requested_date=today - timedelta(days=1),
                notes="Baseline cholesterol and glycaemic control for atherosclerosis risk.", status=LabTestStatus.SAMPLE_COLLECTED),
            LabTest(patient_id=pat_stark.id, doctor_id=doc_yang.id,
                test_name="Post-Operative D-Dimer Level",
                test_type="HAEMATOLOGY", requested_date=today - timedelta(days=1),
                notes="DVT screening post TKR. If elevated >2000 mcg/L, proceed to bilateral lower limb Doppler.", status=LabTestStatus.SAMPLE_COLLECTED),

            # IN_PROGRESS
            LabTest(patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                test_name="Complete Blood Count with Differential",
                test_type="HAEMATOLOGY", requested_date=today - timedelta(days=2),
                notes="Pre-cycle 4 CBC. Minimum ANC 1.5 x10^9/L required to proceed.", status=LabTestStatus.IN_PROGRESS),
            LabTest(patient_id=pat_sparrow.id, doctor_id=doc_grey.id,
                test_name="Liver Function Tests + PT-INR",
                test_type="BIOCHEMISTRY", requested_date=today - timedelta(days=2),
                notes="Monitor bilirubin, ALT, AST, albumin, PT-INR for cirrhosis severity and coagulopathy.", status=LabTestStatus.IN_PROGRESS),

            # COMPLETED
            LabTest(patient_id=pat_snow.id, doctor_id=doc_house.id,
                test_name="Cardiac Troponin T (High Sensitivity)",
                test_type="CARDIOLOGY", requested_date=today - timedelta(days=10),
                notes="Confirm myocardial injury in acute chest pain presentation.",
                status=LabTestStatus.COMPLETED,
                result="hsTnT: 5.8 ng/mL (Reference: <14 ng/mL) — CRITICALLY ELEVATED. Confirms acute myocardial injury consistent with STEMI. Serial troponins at 3h and 6h both rising.",
                result_date=today - timedelta(days=10)),
            LabTest(patient_id=pat_snow.id, doctor_id=doc_house.id,
                test_name="12-Lead ECG with Rhythm Strip",
                test_type="CARDIOLOGY", requested_date=today - timedelta(days=10),
                notes="Evaluate rhythm, axis, and ST changes in acute chest pain.",
                status=LabTestStatus.COMPLETED,
                result="Sinus tachycardia at 104 bpm. Acute ST elevation 2-3mm in leads V1-V4 with reciprocal ST depression in II, III, aVF. Developing Q waves in V2-V3. Findings confirm anteroseptal STEMI — primary PCI activated immediately.",
                result_date=today - timedelta(days=10)),
            LabTest(patient_id=pat_heisenberg.id, doctor_id=doc_cullen.id,
                test_name="CT Chest with IV Contrast",
                test_type="CT IMAGING", requested_date=today - timedelta(days=25),
                notes="Staging CT for NSCLC — assess tumour size, mediastinal nodes, and pleural involvement.",
                status=LabTestStatus.COMPLETED,
                result="Right upper lobe mass: 4.2 x 3.8 x 3.5 cm, spiculated margins, pleural tethering. Ipsilateral hilar and subcarinal lymphadenopathy (largest node 2.1cm). No contralateral mediastinal involvement. No pleural effusion. No distant metastases. Staging: T2bN2M0 = Stage IIIA. Recommend multidisciplinary tumour board discussion.",
                result_date=today - timedelta(days=24)),
            LabTest(patient_id=pat_stark.id, doctor_id=doc_yang.id,
                test_name="Left Knee X-Ray (AP, Lateral, Skyline Views)",
                test_type="RADIOLOGY", requested_date=today - timedelta(days=5),
                notes="Assess OA grading, alignment, and component planning for TKR.",
                status=LabTestStatus.COMPLETED,
                result="Grade IV osteoarthritis — complete obliteration of medial joint space. Lateral compartment: 1mm residual space. Varus deformity: 8 degrees. Subchondral sclerosis and large osteophytes at medial femoral condyle, medial and lateral tibial plateaus. Templating: Femur size 5, Tibia size 4, PE insert 10mm posterior-stabilized.",
                result_date=today - timedelta(days=5)),
            LabTest(patient_id=pat_lannister.id, doctor_id=doc_strange.id,
                test_name="MRI Brain with DWI + FLAIR + MRA Neck",
                test_type="NEURORADIOLOGY", requested_date=today - timedelta(days=15),
                notes="Rule out acute infarct vs TIA. Assess carotid stenosis.",
                status=LabTestStatus.COMPLETED,
                result="DWI: No restricted diffusion — no acute infarct. FLAIR: Periventricular and subcortical white matter hyperintensities — Fazekas Grade 2 (moderate chronic small vessel disease). MRA Neck: Right ICA — focal 40% stenosis at bifurcation (NASCET method). Left ICA and vertebrobasilar arteries normal. Conclusion: TIA confirmed. Moderate atherosclerotic risk. Conservative management appropriate.",
                result_date=today - timedelta(days=15)),
            LabTest(patient_id=pat_sparrow.id, doctor_id=doc_grey.id,
                test_name="Upper GI Endoscopy (OGD) + Banding",
                test_type="ENDOSCOPY", requested_date=today - timedelta(days=8),
                notes="Identify source of haematemesis and variceal status. Therapeutic intervention as required.",
                status=LabTestStatus.COMPLETED,
                result="Grade II oesophageal varices at 30-35cm from incisors on 3 columns — red wale signs present (high bleeding risk). 6 endoscopic bands placed across all 3 columns. Haemostasis achieved. Stomach: mild portal hypertensive gastropathy, no peptic ulceration. Findings: consistent with hepatic portal hypertension from underlying cirrhosis. Recommendation: Repeat endoscopy at 6 weeks for re-banding. Primary prophylaxis with Propranolol initiated.",
                result_date=today - timedelta(days=8)),
        ]
        db.add_all(labs)
        db.commit()
        for l in labs:
            db.refresh(l)

        # ══════════════════════════════════════════════════════════
        # 13. BILLING (8 detailed bills)
        # ══════════════════════════════════════════════════════════
        print("[13/18] Seeding billing...")
        bills = [
            Bill(
                patient_id=pat_snow.id, appointment_id=appt_snow_completed.id,
                items=[
                    {"description": "Emergency Cardiology Consultation (STEMI Protocol)", "quantity": 1, "unit_price": 2000.00, "amount": 2000.00},
                    {"description": "Primary PCI + Drug-Eluting Stent Procedure", "quantity": 1, "unit_price": 45000.00, "amount": 45000.00},
                    {"description": "Cardiac ICU Bed Charges (4 nights)", "quantity": 4, "unit_price": 5000.00, "amount": 20000.00},
                    {"description": "IV Medications + Anticoagulation + Consumables", "quantity": 1, "unit_price": 8000.00, "amount": 8000.00},
                    {"description": "Troponin & ECG Monitoring (48h)", "quantity": 1, "unit_price": 3000.00, "amount": 3000.00},
                ],
                subtotal=Decimal("78000.00"), tax=Decimal("14040.00"), discount=Decimal("12040.00"), total=Decimal("80000.00"),
                status=BillingStatus.PAID, payment_method=PaymentMethod.ONLINE, paid_at=now - timedelta(days=6),
                notes="Insurance claim pre-approved by Star Health. Balance paid via Stripe."
            ),
            Bill(
                patient_id=pat_heisenberg.id, appointment_id=appt_heisenberg_completed.id,
                items=[
                    {"description": "Oncology Consultation (Cycle 3 Pre-treatment)", "quantity": 1, "unit_price": 1200.00, "amount": 1200.00},
                    {"description": "Carboplatin AUC-5 (Chemo Drug)", "quantity": 1, "unit_price": 18000.00, "amount": 18000.00},
                    {"description": "Paclitaxel 175 mg/m2 (Chemo Drug)", "quantity": 1, "unit_price": 12000.00, "amount": 12000.00},
                    {"description": "IV Infusion Setup + Nursing Care (Day Care)", "quantity": 1, "unit_price": 2500.00, "amount": 2500.00},
                    {"description": "Anti-emetic Protocol (Ondansetron + Dexamethasone)", "quantity": 1, "unit_price": 800.00, "amount": 800.00},
                    {"description": "Pre-chemo CBC + Metabolic Panel", "quantity": 1, "unit_price": 1500.00, "amount": 1500.00},
                ],
                subtotal=Decimal("36000.00"), tax=Decimal("6480.00"), discount=Decimal("2480.00"), total=Decimal("40000.00"),
                status=BillingStatus.PENDING,
                notes="Pending insurance claim approval. HDFC Ergo Critical Illness claim: HD-2026-44821."
            ),
            Bill(
                patient_id=pat_stark.id, appointment_id=appt_stark_completed.id,
                items=[
                    {"description": "Orthopaedic Pre-operative Consultation", "quantity": 1, "unit_price": 1800.00, "amount": 1800.00},
                    {"description": "Total Knee Arthroplasty — Zimmer Biomet CR Implant", "quantity": 1, "unit_price": 85000.00, "amount": 85000.00},
                    {"description": "Surgical Fee (Surgeon + Assistants)", "quantity": 1, "unit_price": 25000.00, "amount": 25000.00},
                    {"description": "Spinal Anaesthesia Fees", "quantity": 1, "unit_price": 8000.00, "amount": 8000.00},
                    {"description": "Private Suite — Post-op Recovery (3 nights)", "quantity": 3, "unit_price": 8000.00, "amount": 24000.00},
                    {"description": "Physiotherapy Sessions (6 sessions)", "quantity": 6, "unit_price": 800.00, "amount": 4800.00},
                    {"description": "OT Consumables + Drain + Dressings", "quantity": 1, "unit_price": 5000.00, "amount": 5000.00},
                    {"description": "Post-op Medications (Analgesics + DVT Prophylaxis)", "quantity": 1, "unit_price": 3200.00, "amount": 3200.00},
                ],
                subtotal=Decimal("156800.00"), tax=Decimal("28224.00"), discount=Decimal("25024.00"), total=Decimal("160000.00"),
                status=BillingStatus.PAID, payment_method=PaymentMethod.ONLINE, paid_at=now - timedelta(days=1),
                notes="Full payment via Stripe Checkout. Tax invoice generated. Niva Bupa pre-authorisation obtained."
            ),
            Bill(
                patient_id=pat_lannister.id, appointment_id=appt_lannister_completed.id,
                items=[
                    {"description": "Neurology Consultation (TIA Work-up)", "quantity": 1, "unit_price": 2000.00, "amount": 2000.00},
                    {"description": "MRI Brain (DWI + FLAIR + T1/T2)", "quantity": 1, "unit_price": 8500.00, "amount": 8500.00},
                    {"description": "MRA Neck (Carotid Doppler)", "quantity": 1, "unit_price": 5000.00, "amount": 5000.00},
                    {"description": "24-Hour Holter ECG Monitoring", "quantity": 1, "unit_price": 3000.00, "amount": 3000.00},
                    {"description": "Transthoracic Echocardiogram", "quantity": 1, "unit_price": 3500.00, "amount": 3500.00},
                    {"description": "Neuro Observation Ward (3 nights)", "quantity": 3, "unit_price": 4000.00, "amount": 12000.00},
                ],
                subtotal=Decimal("34000.00"), tax=Decimal("6120.00"), discount=Decimal("5120.00"), total=Decimal("35000.00"),
                status=BillingStatus.PARTIAL, payment_method=PaymentMethod.CASH,
                notes="Partial payment of Rs 15,000 received at billing counter. Balance Rs 20,000 outstanding."
            ),
            Bill(
                patient_id=pat_sparrow.id, appointment_id=appt_sparrow_completed.id,
                items=[
                    {"description": "Emergency Gastroenterology Consultation", "quantity": 1, "unit_price": 1000.00, "amount": 1000.00},
                    {"description": "Emergency Upper GI Endoscopy (OGD)", "quantity": 1, "unit_price": 6500.00, "amount": 6500.00},
                    {"description": "Endoscopic Band Ligation (6 bands, 3 columns)", "quantity": 1, "unit_price": 4500.00, "amount": 4500.00},
                    {"description": "Emergency Bay + Resuscitation Monitoring", "quantity": 1, "unit_price": 3000.00, "amount": 3000.00},
                    {"description": "IV Octreotide Infusion (5 days)", "quantity": 5, "unit_price": 500.00, "amount": 2500.00},
                    {"description": "Ceftriaxone IV (5 days) + IV Fluids", "quantity": 1, "unit_price": 1500.00, "amount": 1500.00},
                ],
                subtotal=Decimal("19000.00"), tax=Decimal("3420.00"), discount=Decimal("3420.00"), total=Decimal("19000.00"),
                status=BillingStatus.PAID, payment_method=PaymentMethod.CASH, paid_at=now - timedelta(days=7),
                notes="Cash payment collected at discharge. Tata AIG insurance claim filed for reimbursement."
            ),
            Bill(
                patient_id=pat_snow.id, appointment_id=None,
                items=[
                    {"description": "Cardiology Follow-up Consultation", "quantity": 1, "unit_price": 1500.00, "amount": 1500.00},
                    {"description": "Lipid Profile + HbA1c", "quantity": 1, "unit_price": 700.00, "amount": 700.00},
                    {"description": "Echocardiogram (Follow-up)", "quantity": 1, "unit_price": 2500.00, "amount": 2500.00},
                ],
                subtotal=Decimal("4700.00"), tax=Decimal("846.00"), discount=Decimal("546.00"), total=Decimal("5000.00"),
                status=BillingStatus.PENDING,
                notes="Post-discharge 2-week follow-up visit bill."
            ),
            Bill(
                patient_id=pat_lannister.id, appointment_id=None,
                items=[
                    {"description": "Neurology Follow-up Consultation", "quantity": 1, "unit_price": 2000.00, "amount": 2000.00},
                    {"description": "Carotid Duplex Ultrasound (6-week repeat)", "quantity": 1, "unit_price": 3500.00, "amount": 3500.00},
                ],
                subtotal=Decimal("5500.00"), tax=Decimal("990.00"), discount=Decimal("490.00"), total=Decimal("6000.00"),
                status=BillingStatus.PENDING,
                notes="Upcoming 6-week TIA follow-up. Payment due on visit day."
            ),
            Bill(
                patient_id=pat_heisenberg.id, appointment_id=None,
                items=[
                    {"description": "PET-CT Scan (Whole Body FDG)", "quantity": 1, "unit_price": 22000.00, "amount": 22000.00},
                    {"description": "Radiology Specialist Report + MDT Review", "quantity": 1, "unit_price": 2500.00, "amount": 2500.00},
                    {"description": "Cycle 4 Chemotherapy Administration", "quantity": 1, "unit_price": 32000.00, "amount": 32000.00},
                ],
                subtotal=Decimal("56500.00"), tax=Decimal("10170.00"), discount=Decimal("2670.00"), total=Decimal("64000.00"),
                status=BillingStatus.PENDING,
                notes="Cycle 4 pre-authorisation sent to HDFC Ergo. PET-CT to be done at radiology centre."
            ),
        ]
        db.add_all(bills)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 14. INSURANCE POLICIES
        # ══════════════════════════════════════════════════════════
        print("[14/18] Seeding insurance policies...")
        insurances = [
            Insurance(patient_id=pat_snow.id, provider_name="Star Health Comprehensive",
                policy_number="SH-JNS-2024-CARD", coverage_amount=Decimal("500000.00"),
                expiry_date=today + timedelta(days=285), status=InsuranceStatus.ACTIVE),
            Insurance(patient_id=pat_heisenberg.id, provider_name="HDFC Ergo Critical Illness",
                policy_number="HE-WW-2023-ONC", coverage_amount=Decimal("2000000.00"),
                expiry_date=today + timedelta(days=120), status=InsuranceStatus.ACTIVE),
            Insurance(patient_id=pat_stark.id, provider_name="Niva Bupa Health Assurance",
                policy_number="NB-TS-2024-PREM", coverage_amount=Decimal("1000000.00"),
                expiry_date=today + timedelta(days=310), status=InsuranceStatus.ACTIVE),
            Insurance(patient_id=pat_lannister.id, provider_name="ICICI Lombard iHealth",
                policy_number="ICL-CL-2022-NEURO", coverage_amount=Decimal("750000.00"),
                expiry_date=today - timedelta(days=30), status=InsuranceStatus.EXPIRED),
            Insurance(patient_id=pat_sparrow.id, provider_name="Tata AIG Medicare Premier",
                policy_number="TATA-JS-2024-GEN", coverage_amount=Decimal("300000.00"),
                expiry_date=today + timedelta(days=60), status=InsuranceStatus.ACTIVE),
        ]
        db.add_all(insurances)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 15. HEALTH TRACKER METRICS (10 entries per patient)
        # ══════════════════════════════════════════════════════════
        print("[15/18] Seeding health metrics...")
        metrics = []
        for i in range(10):
            t = now - timedelta(days=10 - i)
            # Walter White — declining weight, elevated BP from chemo stress
            metrics.append(HealthMetric(
                patient_id=pat_heisenberg.id,
                weight_kg=Decimal(f"{68.0 - i * 0.3}"), height_cm=Decimal("180.0"),
                blood_pressure_systolic=140 + (i % 4) * 2, blood_pressure_diastolic=90 - (i % 3),
                sugar_level_mg_dl=Decimal(f"{150.0 - i * 2}"), heart_rate_bpm=82 + i % 4,
                temperature_celsius=Decimal("37.2"), oxygen_saturation=Decimal(f"{95.0 + i * 0.2}"),
                recorded_at=t
            ))
            # Jon Snow — recovering, BP improving post-PCI
            metrics.append(HealthMetric(
                patient_id=pat_snow.id,
                weight_kg=Decimal(f"{85.0 - i * 0.1}"), height_cm=Decimal("183.0"),
                blood_pressure_systolic=138 - i * 2, blood_pressure_diastolic=88 - i,
                sugar_level_mg_dl=Decimal(f"{102.0 - i}"), heart_rate_bpm=95 - i * 3,
                temperature_celsius=Decimal("36.5"), oxygen_saturation=Decimal(f"{96.0 + i * 0.3}"),
                recorded_at=t
            ))
            # Tony Stark — stable recovering post-op
            metrics.append(HealthMetric(
                patient_id=pat_stark.id,
                weight_kg=Decimal(f"{82.0 - i * 0.05}"), height_cm=Decimal("175.0"),
                blood_pressure_systolic=128 + i % 3, blood_pressure_diastolic=82 - i % 3,
                sugar_level_mg_dl=Decimal(f"{108.0 + i * 0.5}"), heart_rate_bpm=72 + i % 4,
                temperature_celsius=Decimal("36.6"), oxygen_saturation=Decimal("98.5"),
                recorded_at=t
            ))
            # Cersei Lannister — hypertensive, slowly improving
            metrics.append(HealthMetric(
                patient_id=pat_lannister.id,
                weight_kg=Decimal(f"{72.0 - i * 0.1}"), height_cm=Decimal("165.0"),
                blood_pressure_systolic=152 - i * 2, blood_pressure_diastolic=96 - i,
                sugar_level_mg_dl=Decimal("98.0"), heart_rate_bpm=80 + i % 3,
                temperature_celsius=Decimal("36.7"), oxygen_saturation=Decimal("98.0"),
                recorded_at=t
            ))
            # Jack Sparrow — cirrhosis: low O2, elevated HR
            metrics.append(HealthMetric(
                patient_id=pat_sparrow.id,
                weight_kg=Decimal(f"{71.0 - i * 0.2}"), height_cm=Decimal("178.0"),
                blood_pressure_systolic=100 + i % 5, blood_pressure_diastolic=65 + i % 3,
                sugar_level_mg_dl=Decimal(f"{78.0 + i}"), heart_rate_bpm=105 - i * 2,
                temperature_celsius=Decimal("37.0"), oxygen_saturation=Decimal(f"{93.0 + i * 0.3}"),
                recorded_at=t
            ))
        db.add_all(metrics)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 16. MEDICINE REMINDERS
        # ══════════════════════════════════════════════════════════
        print("[16/18] Seeding medicine reminders...")
        reminders = [
            MedicineReminder(patient_id=pat_heisenberg.id, medicine_name="Ondansetron (Emeset 4mg)", dosage="4 mg",
                frequency="Every 8 hours for 7 days post-chemo", reminder_times=["08:00", "16:00", "00:00"],
                start_date=today - timedelta(days=6), end_date=today + timedelta(days=1), is_active=True,
                notes="Anti-nausea medication post chemotherapy. Dissolve under tongue if vomiting."),
            MedicineReminder(patient_id=pat_heisenberg.id, medicine_name="Methylcobalamin (Methycobal 1500mcg)", dosage="1500 mcg",
                frequency="Once daily after lunch", reminder_times=["13:00"],
                start_date=today - timedelta(days=2), end_date=today + timedelta(days=58), is_active=True,
                notes="Peripheral neuropathy from chemotherapy. Take consistently."),
            MedicineReminder(patient_id=pat_snow.id, medicine_name="Aspirin (Ecosprin 75mg)", dosage="75 mg",
                frequency="Once daily after breakfast", reminder_times=["09:00"],
                start_date=today - timedelta(days=10), end_date=today + timedelta(days=355), is_active=True,
                notes="NEVER SKIP — antiplatelet for stent protection. Lifelong."),
            MedicineReminder(patient_id=pat_snow.id, medicine_name="Ticagrelor (Brilinta 90mg)", dosage="90 mg",
                frequency="Twice daily", reminder_times=["09:00", "21:00"],
                start_date=today - timedelta(days=10), end_date=today + timedelta(days=355), is_active=True,
                notes="Critical dual antiplatelet — 12 months minimum. Do not miss."),
            MedicineReminder(patient_id=pat_snow.id, medicine_name="Atorvastatin (Lipitor 80mg)", dosage="80 mg",
                frequency="Once daily at bedtime", reminder_times=["22:00"],
                start_date=today - timedelta(days=10), end_date=today + timedelta(days=355), is_active=True,
                notes="High dose statin — take at night for best efficacy."),
            MedicineReminder(patient_id=pat_stark.id, medicine_name="Enoxaparin (Clexane 40mg SC)", dosage="40 mg",
                frequency="Once daily subcutaneous injection at 8 PM", reminder_times=["20:00"],
                start_date=today - timedelta(days=1), end_date=today + timedelta(days=13), is_active=True,
                notes="DVT prevention post knee surgery. Inject into abdomen fat — rotate sites."),
            MedicineReminder(patient_id=pat_lannister.id, medicine_name="Amlodipine (Amlopin 5mg)", dosage="5 mg",
                frequency="Once daily morning", reminder_times=["08:30"],
                start_date=today - timedelta(days=3), end_date=today + timedelta(days=87), is_active=True,
                notes="Blood pressure control. Target <130/80 mmHg."),
            MedicineReminder(patient_id=pat_lannister.id, medicine_name="Aspirin (Loprin 150mg)", dosage="150 mg",
                frequency="Once daily after lunch", reminder_times=["13:30"],
                start_date=today - timedelta(days=3), end_date=today + timedelta(days=177), is_active=True,
                notes="TIA secondary prevention — do not stop."),
            MedicineReminder(patient_id=pat_sparrow.id, medicine_name="Propranolol (Inderal 40mg)", dosage="40 mg",
                frequency="Twice daily", reminder_times=["08:00", "20:00"],
                start_date=today - timedelta(days=8), end_date=today + timedelta(days=172), is_active=True,
                notes="Portal hypertension. Reduces variceal rebleed risk. Do not miss."),
            MedicineReminder(patient_id=pat_sparrow.id, medicine_name="Lactulose (Duphalac 15ml)", dosage="15 ml",
                frequency="Twice daily", reminder_times=["09:00", "21:00"],
                start_date=today - timedelta(days=8), end_date=today + timedelta(days=22), is_active=True,
                notes="Prevents hepatic encephalopathy. Aim 2-3 soft stools/day."),
        ]
        db.add_all(reminders)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 17. EMERGENCY CONTACTS (2 per patient)
        # ══════════════════════════════════════════════════════════
        print("[17/18] Seeding emergency contacts...")
        contacts = [
            EmergencyContact(patient_id=pat_heisenberg.id, name="Skyler White", relationship="Spouse",
                phone="9500123456", email="skyler.white@gmail.com", is_primary=True),
            EmergencyContact(patient_id=pat_heisenberg.id, name="Hank Schrader", relationship="Brother-in-law",
                phone="9400123456", email="hank.schrader@dea.gov", is_primary=False),
            EmergencyContact(patient_id=pat_snow.id, name="Arya Stark", relationship="Close Friend",
                phone="9876001234", email="arya.stark@westeros.com", is_primary=True),
            EmergencyContact(patient_id=pat_snow.id, name="Samwell Tarly", relationship="Best Friend",
                phone="9876002345", email="sam.tarly@citadel.ac", is_primary=False),
            EmergencyContact(patient_id=pat_stark.id, name="Pepper Potts", relationship="Spouse",
                phone="9988001122", email="pepper.potts@starkindustries.com", is_primary=True),
            EmergencyContact(patient_id=pat_stark.id, name="Happy Hogan", relationship="Personal Assistant",
                phone="9988002233", email="happy.hogan@starkindustries.com", is_primary=False),
            EmergencyContact(patient_id=pat_lannister.id, name="Tyrion Lannister", relationship="Brother",
                phone="8765100123", email="tyrion.lannister@kingslanding.com", is_primary=True),
            EmergencyContact(patient_id=pat_lannister.id, name="Jamie Lannister", relationship="Brother",
                phone="8765100456", email="jamie.lannister@kingslanding.com", is_primary=False),
            EmergencyContact(patient_id=pat_sparrow.id, name="Joshamee Gibbs", relationship="First Mate",
                phone="7001123456", email="gibbs@blackpearl.ship", is_primary=True),
            EmergencyContact(patient_id=pat_sparrow.id, name="Will Turner", relationship="Friend",
                phone="7001234567", email="will.turner@portroyal.com", is_primary=False),
        ]
        db.add_all(contacts)
        db.commit()

        # ══════════════════════════════════════════════════════════
        # 18. NOTIFICATIONS, REVIEWS & AUDIT LOGS
        # ══════════════════════════════════════════════════════════
        print("[18/18] Seeding notifications, reviews & audit logs...")
        notifs = [
            Notification(user_id=u_pat_snow.id, title="Appointment Confirmed",
                message="Your in-person appointment with Dr. Gregory House tomorrow at 10:00 AM is confirmed. Please arrive 15 minutes early.",
                type=NotificationType.APPOINTMENT, is_read=False),
            Notification(user_id=u_pat_heisenberg.id, title="Lab Results Ready",
                message="Your CT Chest scan report is now available. Please review results with Dr. Carlisle Cullen at your next visit.",
                type=NotificationType.LAB, is_read=False),
            Notification(user_id=u_pat_stark.id, title="Surgery Scheduled",
                message="Your Total Knee Replacement surgery has been scheduled and pre-op clearance completed. Please follow the pre-op instructions.",
                type=NotificationType.APPOINTMENT, is_read=True),
            Notification(user_id=u_pat_lannister.id, title="Outstanding Balance",
                message="Your outstanding balance of Rs 20,000 for neurology admission is pending. Please settle at the billing desk before your next appointment.",
                type=NotificationType.PAYMENT, is_read=False),
            Notification(user_id=u_pat_sparrow.id, title="Prescription Issued",
                message="Dr. Meredith Grey has issued new prescriptions following your endoscopy. View them in your Prescriptions section.",
                type=NotificationType.PRESCRIPTION, is_read=True),
            Notification(user_id=u_pat_snow.id, title="Payment Successful",
                message="Payment of Rs 80,000 for your cardiac PCI procedure has been received. Invoice is available for download.",
                type=NotificationType.PAYMENT, is_read=True),
            Notification(user_id=u_pat_stark.id, title="Payment Successful",
                message="Payment of Rs 1,60,000 for Total Knee Replacement surgery processed via Stripe. Tax invoice available.",
                type=NotificationType.PAYMENT, is_read=True),
            Notification(user_id=u_pat_heisenberg.id, title="Upcoming Appointment",
                message="Reminder: You have an online consultation with Dr. Carlisle Cullen today at 3:30 PM for Cycle 4 side-effects review.",
                type=NotificationType.APPOINTMENT, is_read=False),
        ]
        db.add_all(notifs)
        db.commit()

        reviews = [
            Review(patient_id=pat_snow.id, doctor_id=doc_house.id, appointment_id=appt_snow_completed.id,
                rating=5, comment="Dr. House diagnosed my heart attack when I barely felt symptoms. His speed and precision saved my life. Brilliant diagnostician — without him I wouldn't be here."),
            Review(patient_id=pat_stark.id, doctor_id=doc_yang.id, appointment_id=appt_stark_completed.id,
                rating=5, comment="Dr. Cristina Yang is an exceptional surgeon. My knee replacement was flawless and recovery has been ahead of schedule. Back on my feet in 3 days. Incredible."),
            Review(patient_id=pat_lannister.id, doctor_id=doc_strange.id, appointment_id=appt_lannister_completed.id,
                rating=4, comment="Dr. Strange is thorough and extremely knowledgeable. The MRI and carotid workup were comprehensive. Slightly clinical in manner but medically superb."),
            Review(patient_id=pat_sparrow.id, doctor_id=doc_grey.id, appointment_id=appt_sparrow_completed.id,
                rating=5, comment="Dr. Meredith Grey handled my emergency endoscopy brilliantly. Calm under extreme pressure. She explained everything clearly even during a crisis. Outstanding doctor."),
        ]
        db.add_all(reviews)
        db.commit()

        logs = [
            AuditLog(user_id=u_admin.id, action="DB_SEED", entity="system", entity_id=0,
                details={"status": "success", "version": "3.0", "description": "Full professional database seed completed with all relations properly set"},
                ip_address="127.0.0.1"),
            AuditLog(user_id=u_doc_house.id, action="PATIENT_ADMITTED", entity="admission", entity_id=admissions[1].id,
                details={"patient_id": pat_snow.id, "diagnosis": "Acute STEMI — LAD occlusion"}, ip_address="127.0.0.1"),
            AuditLog(user_id=u_doc_cullen.id, action="ISSUE_PRESCRIPTION", entity="prescription", entity_id=prescs[0].id,
                details={"patient_id": pat_heisenberg.id, "drugs_count": 3, "cycle": 3}, ip_address="127.0.0.1"),
            AuditLog(user_id=u_doc_grey.id, action="LOG_CONSULTATION", entity="consultation", entity_id=consults[4].id,
                details={"patient_id": pat_sparrow.id, "diagnosis": "Portal Hypertension Grade II Varices"}, ip_address="127.0.0.1"),
            AuditLog(user_id=u_doc_yang.id, action="ORDER_LAB_TEST", entity="lab_test", entity_id=labs[3].id,
                details={"patient_id": pat_stark.id, "test": "D-Dimer Post-TKR"}, ip_address="127.0.0.1"),
        ]
        db.add_all(logs)
        db.commit()

        print("\n" + "=" * 60)
        print("  Database seeding completed successfully! (v3.0)")
        print("=" * 60)
        print("\nLogin Credentials:")
        print("  Admin   : admin@medicare.com         / Admin@123")
        print("  Doctor  : dr.house@medicare.com      / Doctor@123   (Cardiology)")
        print("  Doctor  : dr.strange@medicare.com    / Doctor@123   (Neurology)")
        print("  Doctor  : dr.cullen@medicare.com     / Doctor@123   (Oncology)")
        print("  Doctor  : dr.yang@medicare.com       / Doctor@123   (Orthopedics)")
        print("  Doctor  : dr.grey@medicare.com       / Doctor@123   (Gastroenterology)")
        print("  Patient : walter.white@gmail.com     / Patient@123  (Lung Cancer)")
        print("  Patient : jon.snow@gmail.com         / Patient@123  (Post-STEMI)")
        print("  Patient : tony.stark@gmail.com       / Patient@123  (Post-TKR Surgery)")
        print("  Patient : cersei.lannister@gmail.com / Patient@123  (TIA / Neurology)")
        print("  Patient : jack.sparrow@gmail.com     / Patient@123  (Liver Cirrhosis)")
        print("=" * 60)
        print("\nData Summary:")
        print("  5 Departments | 5 Doctors | 5 Patients | 1 Admin")
        print("  15 Appointments | 5 Consultations | 10 Medical Records")
        print("  8 Prescriptions | 12 Lab Tests | 8 Bills | 5 Insurance")
        print("  50 Health Metrics | 10 Medicine Reminders | 10 Emergency Contacts")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] Seeding failed: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
