from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas
from ..database import get_db
from ..utils.email import send_payment_receipt

router = APIRouter(prefix="/payments", tags=["Payments"])

SERVICES_CATALOG = [
    {"name": "Tire Change (per tire)", "unit_price": 25.0},
    {"name": "Tire Rotation", "unit_price": 20.0},
    {"name": "Tire Balancing (per tire)", "unit_price": 15.0},
    {"name": "Flat Tire Repair", "unit_price": 20.0},
    {"name": "New Tire Installation (per tire)", "unit_price": 30.0},
    {"name": "Wheel Alignment", "unit_price": 50.0},
    {"name": "Tire Pressure Check", "unit_price": 5.0},
    {"name": "TPMS Sensor Replacement", "unit_price": 40.0},
]


@router.get("/catalog")
def get_services_catalog():
    return SERVICES_CATALOG


@router.get("/", response_model=List[schemas.PaymentOut])
def list_payments(db: Session = Depends(get_db)):
    return db.query(models.Payment).all()


@router.get("/{payment_id}", response_model=schemas.PaymentOut)
def get_payment(payment_id: int, db: Session = Depends(get_db)):
    payment = db.query(models.Payment).filter(models.Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.post("/", response_model=schemas.PaymentOut, status_code=201)
def create_payment(payment: schemas.PaymentCreate, db: Session = Depends(get_db)):
    appt = db.query(models.Appointment).filter(models.Appointment.id == payment.appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    services_data = [s.model_dump() for s in payment.services]
    parts_total = sum(s["quantity"] * s["unit_price"] for s in services_data)
    total = max(0, parts_total + payment.labor_cost - payment.discount)

    db_payment = models.Payment(
        appointment_id=payment.appointment_id,
        services=services_data,
        labor_cost=payment.labor_cost,
        discount=payment.discount,
        parts_total=parts_total,
        total=total,
    )
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)

    if appt.client.email:
        send_payment_receipt(appt.client.name, appt.client.email, total, services_data)

    return db_payment


@router.patch("/{payment_id}/mark-paid", response_model=schemas.PaymentOut)
def mark_paid(payment_id: int, db: Session = Depends(get_db)):
    payment = db.query(models.Payment).filter(models.Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    payment.paid = True
    db.commit()
    db.refresh(payment)
    return payment
