from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, timedelta
from .. import models, schemas
from ..database import get_db
from ..utils.email import send_email, send_appointment_reminder

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.post("/send")
def send_custom_notification(req: schemas.NotificationRequest, db: Session = Depends(get_db)):
    client = db.query(models.Client).filter(models.Client.id == req.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if not client.email:
        raise HTTPException(status_code=400, detail="Client has no email address")

    success = send_email(client.email, req.subject, req.message)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to send email. Check SMTP configuration.")
    return {"status": "sent", "to": client.email}


@router.post("/reminders/tomorrow")
def send_tomorrow_reminders(db: Session = Depends(get_db)):
    tomorrow = date.today() + timedelta(days=1)
    appointments = (
        db.query(models.Appointment)
        .filter(
            models.Appointment.date == tomorrow,
            models.Appointment.status == "scheduled"
        )
        .all()
    )

    sent, skipped = 0, 0
    for appt in appointments:
        if appt.client.email:
            send_appointment_reminder(
                appt.client.name,
                appt.client.email,
                str(appt.date),
                appt.time_slot
            )
            sent += 1
        else:
            skipped += 1

    return {"reminders_sent": sent, "skipped_no_email": skipped, "date": str(tomorrow)}
