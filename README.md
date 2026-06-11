<div align="center">
  <img src="MedicarePlusLogo.png" alt="MediCare Plus Logo" width="120" />

  # MediCare Plus

  **A fully-featured, AI-powered Hospital Management System** — built for modern healthcare.

  [![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
  [![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
  [![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38BDF8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
  [![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql)](https://www.mysql.com/)
  [![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?style=for-the-badge&logo=stripe)](https://stripe.com/)
  [![Gemini AI](https://img.shields.io/badge/Gemini-AI-4285F4?style=for-the-badge&logo=google)](https://deepmind.google/technologies/gemini/)
</div>

---

##  Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Setup & Installation](#-setup--installation)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
  - [4. Stripe Setup](#4-stripe-setup)
- [Running the Application](#-running-the-application)
- [Default Credentials](#-default-credentials)
- [API Documentation](#-api-documentation)
- [User Roles](#-user-roles)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

##  Overview

**MediCare Plus** is a comprehensive, production-grade Hospital Management System that handles every aspect of modern healthcare administration — from patient intake and doctor scheduling to AI-powered medical assistance, real-time telemedicine video calls, and Stripe-powered billing.

It features a beautiful glassmorphism UI with full dark mode support, smooth animations, and a responsive layout that works across all screen sizes.

---

##  Key Features

### Doctor Panel
- **Dashboard** — Daily appointment overview with live statistics
- **Patient Records** — Create and manage full medical records with vitals
- **Consultations** — Log consultations with diagnosis, symptoms & recommendations
- **Prescriptions** — Issue and track digital prescriptions per patient
- **Lab Tests** — Order and track lab tests with status updates
- **Telemedicine** — Launch secure, real-time video calls via Daily.co
- **Schedule Management** — Full weekly schedule with slot control

###  Admin Panel
- **Dashboard** — Hospital-wide analytics (appointments, revenue, occupancy)
- **Patient Management** — Register, search, and manage all patients
- **Doctor Management** — Add doctors, assign departments & qualifications
- **Appointment Management** — Full CRUD for all appointments
- **Admissions & Beds** — Manage inpatient admissions, bed assignments & discharges
- **Department Management** — Create and configure hospital departments
- **Billing & Payments** — Create bills, track payment status, view invoices
- **Revenue Analytics** — Visual charts for financial reporting

###  Patient Portal
- **Health Dashboard** — View upcoming appointments, prescriptions & reports
- **Book Appointments** — Search doctors by specialty and book slots
- **Medical History** — Access personal medical records, consultations, lab tests
- **Prescriptions** — View and download active prescriptions
- **Health Tracker** — Log vitals (BP, glucose, weight) with trend charts
- **Insurance Management** — Add and manage insurance policies
- **Emergency Contacts** — Manage emergency contact information
- **Billing** — View bills and complete payments securely via Stripe

###  AI Assistant
- Context-aware AI medical assistant powered by **Google Gemini**
- Available on every page with patient-specific context
- Answers medical queries, explains prescriptions, summarizes records

###  Stripe Integration
- Full Stripe Checkout redirect flow for secure payments
- Webhook-based payment confirmation for real-time status updates
- PDF invoice generation with ReportLab

---

##  Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, TailwindCSS 3, Framer Motion |
| **Backend** | FastAPI, SQLAlchemy 2, Alembic |
| **Database** | MySQL 8.0 |
| **Auth** | JWT (python-jose) + Bcrypt |
| **Payments** | Stripe Checkout + Webhooks |
| **AI** | Google Gemini (`gemini-1.5-flash`) |
| **Telemedicine** | Daily.co |
| **PDF** | ReportLab |
| **State Management** | TanStack Query (React Query v5) |
| **UI Icons** | Lucide React |
| **Charts** | Recharts |
| **Forms** | React Hook Form + Zod |

---

##  Project Structure

```
MediCare Plus/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── main.py             # App entry point, CORS, router registration
│   │   ├── database.py         # SQLAlchemy session & engine
│   │   ├── models/             # ORM models (User, Patient, Doctor, etc.)
│   │   ├── routers/
│   │   │   ├── auth.py         # JWT authentication endpoints
│   │   │   ├── billing.py      # Stripe billing & webhook handler
│   │   │   ├── appointments.py
│   │   │   ├── consultations.py
│   │   │   ├── prescriptions.py
│   │   │   ├── admin.py        # Admin-specific dashboard endpoints
│   │   │   └── all_routers.py  # Remaining feature routers
│   │   ├── services/
│   │   │   ├── ai_service.py   # Gemini AI integration
│   │   │   └── pdf_service.py  # PDF invoice generation
│   │   └── utils/
│   │       └── enums.py        # Shared enumerations
│   ├── alembic/                # Database migrations
│   ├── uploads/                # User-uploaded files
│   ├── seed_db.py              # Database seeder with sample data
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                   # React + Vite frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/          # Admin portal pages
│   │   │   ├── doctor/         # Doctor portal pages
│   │   │   └── patient/        # Patient portal pages
│   │   ├── components/
│   │   │   ├── ui/             # Reusable UI components (Button, Card, Modal, Table…)
│   │   │   ├── layout/         # MainLayout, Sidebar, Header
│   │   │   └── shared/         # AIChat, TelemedicineRoom, etc.
│   │   ├── context/            # Auth, Theme React contexts
│   │   ├── lib/                # Axios instance & helpers
│   │   └── index.css           # Global design system (glassmorphism, tokens)
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
│
├── MedicarePlusLogo.png
├── .gitignore
└── README.md
```

---

## Prerequisites

Before you begin, make sure you have installed:

- **Node.js** ≥ 18.x and **npm** ≥ 9.x
- **Python** ≥ 3.10
- **MySQL** ≥ 8.0 (running locally or via Docker)
- **Stripe CLI** (for webhook forwarding in development)
- API keys for: **Google Gemini**, **Stripe**, **Daily.co**

---

##  Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/medicare-plus.git
cd medicare-plus
```

### 2. Backend Setup

```bash
# Navigate to backend
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and fill in your values (see env reference below)
```

**Environment Variables (`backend/.env`):**

```env
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/medicare_plus
SECRET_KEY=your-super-secret-jwt-key-min-32-chars
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=your-gemini-api-key
DAILY_API_KEY=your-daily-co-api-key
DAILY_DOMAIN=your-subdomain.daily.co
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
UPLOAD_DIR=uploads
DEBUG=True
```

**Create the Database:**

```bash
# In MySQL, create the database
mysql -u root -p -e "CREATE DATABASE medicare_plus;"

# Run Alembic migrations to create all tables
alembic upgrade head

# Seed the database with sample data
python seed_db.py
```

### 3. Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env:
```

**Environment Variables (`frontend/.env`):**

```env
VITE_API_URL=http://localhost:8000
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key
VITE_APP_NAME=MediCare Plus
```

### 4. Stripe Setup

For local development, use the Stripe CLI to forward webhooks:

```bash
# Install Stripe CLI (https://stripe.com/docs/stripe-cli)

# Log in
stripe login

# Forward webhooks to your local backend
stripe listen --forward-to localhost:8000/api/v1/billing/webhook
```

> **Note:** Copy the `whsec_...` secret printed by the CLI and set it as `STRIPE_WEBHOOK_SECRET` in your `backend/.env`.

---

##  Running the Application

Open **three terminal windows** and run:

**Terminal 1 — Backend:**
```bash
cd backend
venv\Scripts\activate   # or: source venv/bin/activate
uvicorn app.main:app --reload
# → API available at http://localhost:8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# → App available at http://localhost:5173
```

**Terminal 3 — Stripe Webhooks (development only):**
```bash
stripe listen --forward-to localhost:8000/api/v1/billing/webhook
```

---

##  Default Credentials (For Testing)

After running `seed_db.py`, the following accounts are ready to use:

| Role | Email | Password | Character |
|---|---|---|---|
| **Admin** | `admin@medicare.com` | `Admin@123` | Hospital Administrator |
| **Doctor** | `dr.house@medicare.com` | `Doctor@123` | Dr. Gregory House — Cardiology |
| **Doctor** | `dr.strange@medicare.com` | `Doctor@123` | Dr. Stephen Strange — Neurology |
| **Doctor** | `dr.cullen@medicare.com` | `Doctor@123` | Dr. Carlisle Cullen — Oncology |
| **Doctor** | `dr.yang@medicare.com` | `Doctor@123` | Dr. Cristina Yang — Orthopedics |
| **Doctor** | `dr.grey@medicare.com` | `Doctor@123` | Dr. Meredith Grey — Gastroenterology |
| **Patient** | `walter.white@gmail.com` | `Patient@123` | Walter White (Heisenberg) |
| **Patient** | `jon.snow@gmail.com` | `Patient@123` | Jon Snow |
| **Patient** | `tony.stark@gmail.com` | `Patient@123` | Tony Stark |
| **Patient** | `cersei.lannister@gmail.com` | `Patient@123` | Cersei Lannister |
| **Patient** | `jack.sparrow@gmail.com` | `Patient@123` | Jack Sparrow |

---

##  API Documentation

Once the backend is running, interactive API documentation is available at:

- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)


Key API route groups:

| Prefix | Description |
|---|---|
| `/api/v1/auth` | Login, register, token refresh |
| `/api/v1/patients` | Patient CRUD |
| `/api/v1/doctors` | Doctor CRUD |
| `/api/v1/appointments` | Appointment scheduling |
| `/api/v1/consultations` | Consultation logs |
| `/api/v1/prescriptions` | Prescription management |
| `/api/v1/billing` | Billing, Stripe checkout, webhooks |
| `/api/v1/admissions` | Inpatient admission management |
| `/api/v1/beds` | Bed inventory |
| `/api/v1/departments` | Hospital departments |
| `/api/v1/ai-assistant` | Gemini AI chat |
| `/api/v1/telemedicine` | Daily.co room management |

---

##  User Roles

| Role | Access |
|---|---|
| `admin` | Full system access — all patients, doctors, billing, reports |
| `doctor` | Own schedule, assigned patients, consultations, prescriptions |
| `patient` | Own profile, appointments, records, billing |

---


