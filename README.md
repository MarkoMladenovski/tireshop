# TireShop Manager

A lightweight tire shop management system with client tracking, appointment scheduling, payment calculation, and email notifications.

**Stack:** Python (FastAPI + SQLite) · TypeScript (React + Vite + Tailwind CSS)

---

## Features

- **Client Management** — add, search, and manage clients with car details
- **Appointment Calendar** — visual monthly calendar showing free/busy days; book time slots
- **Payment Calculator** — build invoices from a service catalog with labor costs and discounts
- **Email Notifications** — automatic confirmation on booking, receipt on invoice creation, and bulk reminders for next-day appointments

---

## Getting Started

### Backend (Python)

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure email (optional — copy and fill in)
cp .env.example .env

# Start the API server
uvicorn app.main:app --reload
```

API runs at `http://localhost:8000` · Interactive docs at `http://localhost:8000/docs`

---

### Frontend (TypeScript)

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

App runs at `http://localhost:5173`

---

## Email Setup (Gmail)

1. Go to your Google Account → Security → App Passwords
2. Generate an App Password for "Mail"
3. Fill in `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SHOP_NAME=My Tire Shop
```

---

## Project Structure

```
TireShop/
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI app entry point
│   │   ├── models.py           # SQLAlchemy database models
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   ├── database.py         # SQLite connection
│   │   ├── routers/
│   │   │   ├── clients.py
│   │   │   ├── appointments.py
│   │   │   ├── payments.py
│   │   │   └── notifications.py
│   │   └── utils/
│   │       └── email.py        # SMTP email sender
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    └── src/
        ├── pages/              # Dashboard, Clients, Appointments, Payments
        ├── components/         # Navbar
        ├── services/api.ts     # Axios API client
        └── types/index.ts      # TypeScript types
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/clients/` | List / create clients |
| GET/PUT/DELETE | `/clients/{id}` | Get / update / delete client |
| GET/POST | `/appointments/` | List / create appointments |
| GET | `/appointments/calendar` | Monthly calendar with slot availability |
| GET | `/appointments/slots/{date}` | Available time slots for a date |
| GET/POST | `/payments/` | List / create invoices |
| PATCH | `/payments/{id}/mark-paid` | Mark invoice as paid |
| GET | `/payments/catalog` | List available services and prices |
| POST | `/notifications/send` | Send custom email to a client |
| POST | `/notifications/reminders/tomorrow` | Send reminders for next-day appointments |
