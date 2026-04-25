from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date, timedelta
from .. import models, schemas
from ..database import get_db
from ..utils.email import send_appointment_confirmation

router = APIRouter(prefix="/appointments", tags=["Appointments"])

TIME_SLOTS = [
    "08:00", "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"
]


@router.get("/", response_model=List[schemas.AppointmentOut])
def list_appointments(
    status: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Appointment)
    if status:
        query = query.filter(models.Appointment.status == status)
    if from_date:
        query = query.filter(models.Appointment.date >= from_date)
    if to_date:
        query = query.filter(models.Appointment.date <= to_date)
    return query.order_by(models.Appointment.date, models.Appointment.time_slot).all()


@router.get("/calendar", response_model=List[schemas.DayStatus])
def get_calendar(year: int, month: int, db: Session = Depends(get_db)):
    first_day = date(year, month, 1)
    if month == 12:
        last_day = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        last_day = date(year, month + 1, 1) - timedelta(days=1)

    appointments = (
        db.query(models.Appointment)
        .filter(
            models.Appointment.date >= first_day,
            models.Appointment.date <= last_day,
            models.Appointment.status != "cancelled"
        )
        .all()
    )

    bookings_by_date: dict = {}
    for appt in appointments:
        key = str(appt.date)
        bookings_by_date[key] = bookings_by_date.get(key, 0) + 1

    result = []
    current = first_day
    while current <= last_day:
        if current.weekday() < 6:  # Mon–Sat open
            key = str(current)
            booked = bookings_by_date.get(key, 0)
            total = len(TIME_SLOTS)
            result.append(schemas.DayStatus(
                date=key,
                total_slots=total,
                booked_slots=booked,
                free_slots=max(0, total - booked),
                is_fully_booked=booked >= total
            ))
        current += timedelta(days=1)

    return result


@router.get("/slots/{appt_date}")
def get_available_slots(appt_date: date, db: Session = Depends(get_db)):
    booked = (
        db.query(models.Appointment.time_slot)
        .filter(
            models.Appointment.date == appt_date,
            models.Appointment.status != "cancelled"
        )
        .all()
    )
    booked_slots = {row[0] for row in booked}
    return {"available": [s for s in TIME_SLOTS if s not in booked_slots]}


@router.get("/{appointment_id}", response_model=schemas.AppointmentOut)
def get_appointment(appointment_id: int, db: Session = Depends(get_db)):
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appt


@router.post("/", response_model=schemas.AppointmentOut, status_code=201)
def create_appointment(appt: schemas.AppointmentCreate, db: Session = Depends(get_db)):
    conflict = (
        db.query(models.Appointment)
        .filter(
            models.Appointment.date == appt.date,
            models.Appointment.time_slot == appt.time_slot,
            models.Appointment.status != "cancelled"
        )
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail="Time slot already booked")

    db_appt = models.Appointment(**appt.model_dump())
    db.add(db_appt)
    db.commit()
    db.refresh(db_appt)

    if db_appt.client.email:
        send_appointment_confirmation(
            db_appt.client.name,
            db_appt.client.email,
            str(db_appt.date),
            db_appt.time_slot
        )

    return db_appt


@router.put("/{appointment_id}", response_model=schemas.AppointmentOut)
def update_appointment(appointment_id: int, updates: schemas.AppointmentUpdate, db: Session = Depends(get_db)):
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    for field, value in updates.model_dump(exclude_none=True).items():
        setattr(appt, field, value)
    db.commit()
    db.refresh(appt)
    return appt


@router.delete("/{appointment_id}", status_code=204)
def delete_appointment(appointment_id: int, db: Session = Depends(get_db)):
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    db.delete(appt)
    db.commit()
