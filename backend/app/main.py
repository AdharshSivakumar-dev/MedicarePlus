"""
MediCare Plus – FastAPI Application Entry Point
"""
import os
import sys
import io
from contextlib import asynccontextmanager
from fastapi import FastAPI

# Force UTF-8 encoding for stdout/stderr to prevent logging crashes with the ₹ symbol on Windows
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import create_tables

# ── Import all models so SQLAlchemy discovers them ────────────────────────────
import app.models  # noqa: F401

# ── Routers ───────────────────────────────────────────────────────────────────
from app.routers.auth import router as auth_router
from app.routers.patients import router as patients_router
from app.routers.doctors import router as doctors_router
from app.routers.departments import router as departments_router
from app.routers.appointments import router as appointments_router
from app.routers.consultations import router as consultations_router
from app.routers.prescriptions import router as prescriptions_router
from app.routers.notifications import router as notifications_router
from app.routers.ai_assistant import router as ai_router
from app.routers.billing import router as billing_router
from app.routers.admin import router as admin_router
from app.routers.all_routers import (
    medical_records_router,
    lab_tests_router,
    insurance_router,
    reviews_router,
    emergency_contacts_router,
    doctor_schedules_router,
    audit_logs_router,
    telemedicine_router,
    health_tracker_router,
    medicine_reminders_router,
    beds_router,
    admissions_router,
    emergency_requests_router,
    search_router,
)


# ── Lifespan ──────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create upload dirs and tables if needed."""
    # Ensure upload directories exist
    for subfolder in ["profiles", "medical", "lab_results"]:
        os.makedirs(os.path.join(settings.UPLOAD_DIR, subfolder), exist_ok=True)

    # Create tables (use Alembic in production; this is a convenience fallback)
    if settings.DEBUG:
        create_tables()

    yield  # Application runs here


# ── App Instance ──────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Hospital & Appointment Management Platform API",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static Files (uploaded media) ─────────────────────────────────────────────
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount(f"/{settings.UPLOAD_DIR}", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# ── Register Routers ──────────────────────────────────────────────────────────
routers = [
    auth_router,
    patients_router,
    doctors_router,
    departments_router,
    appointments_router,
    consultations_router,
    prescriptions_router,
    notifications_router,
    ai_router,
    billing_router,
    admin_router,
    medical_records_router,
    lab_tests_router,
    insurance_router,
    reviews_router,
    emergency_contacts_router,
    doctor_schedules_router,
    audit_logs_router,
    telemedicine_router,
    health_tracker_router,
    medicine_reminders_router,
    beds_router,
    admissions_router,
    emergency_requests_router,
    search_router,
]

for router in routers:
    app.include_router(router)


# ── Health Check ──────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "healthy", "app": settings.APP_NAME, "version": settings.APP_VERSION}


@app.get("/", tags=["Root"])
def root():
    return {
        "message": f"Welcome to {settings.APP_NAME} API",
        "docs": "/docs",
        "version": settings.APP_VERSION,
    }
