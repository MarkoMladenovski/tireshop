import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SHOP_NAME = os.getenv("SHOP_NAME", "TireShop")


def send_email(to_email: str, subject: str, body: str) -> bool:
    if not SMTP_USER or not SMTP_PASSWORD:
        print(f"[EMAIL] SMTP not configured. Would send to {to_email}: {subject}")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{SHOP_NAME} <{SMTP_USER}>"
    msg["To"] = to_email

    html = f"""
    <html><body>
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #e0e0e0;border-radius:8px;">
        <h2 style="color:#1a1a2e;">{SHOP_NAME}</h2>
        <hr style="border:none;border-top:1px solid #e0e0e0;">
        <p style="font-size:15px;color:#333;">{body.replace(chr(10), '<br>')}</p>
        <hr style="border:none;border-top:1px solid #e0e0e0;">
        <p style="font-size:12px;color:#999;">This is an automated message from {SHOP_NAME}. Please do not reply.</p>
      </div>
    </body></html>
    """

    msg.attach(MIMEText(body, "plain"))
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_USER, to_email, msg.as_string())
        print(f"[EMAIL] Sent to {to_email}: {subject}")
        return True
    except Exception as e:
        print(f"[EMAIL] Failed to send to {to_email}: {e}")
        return False


def send_appointment_confirmation(client_name: str, client_email: str, date: str, time_slot: str):
    subject = f"Appointment Confirmed — {date} at {time_slot}"
    body = (
        f"Dear {client_name},\n\n"
        f"Your appointment has been confirmed.\n\n"
        f"Date: {date}\n"
        f"Time: {time_slot}\n\n"
        f"Please arrive 5 minutes early. If you need to reschedule, contact us as soon as possible.\n\n"
        f"Best regards,\n{SHOP_NAME}"
    )
    send_email(client_email, subject, body)


def send_appointment_reminder(client_name: str, client_email: str, date: str, time_slot: str):
    subject = f"Reminder: Your Appointment Tomorrow at {time_slot}"
    body = (
        f"Dear {client_name},\n\n"
        f"This is a reminder that you have an appointment tomorrow.\n\n"
        f"Date: {date}\n"
        f"Time: {time_slot}\n\n"
        f"We look forward to seeing you!\n\n"
        f"Best regards,\n{SHOP_NAME}"
    )
    send_email(client_email, subject, body)


def send_payment_receipt(client_name: str, client_email: str, total: float, services: list):
    subject = "Payment Receipt — Thank You!"
    services_text = "\n".join(
        f"  - {s['name']} x{s['quantity']}: ${s['unit_price'] * s['quantity']:.2f}"
        for s in services
    )
    body = (
        f"Dear {client_name},\n\n"
        f"Thank you for your visit! Here is your receipt:\n\n"
        f"{services_text}\n\n"
        f"Total: ${total:.2f}\n\n"
        f"We appreciate your business!\n\n"
        f"Best regards,\n{SHOP_NAME}"
    )
    send_email(client_email, subject, body)
