from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime


class ClientBase(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    car_make: str
    car_model: str
    car_year: int
    notes: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    car_make: Optional[str] = None
    car_model: Optional[str] = None
    car_year: Optional[int] = None
    notes: Optional[str] = None


class ClientOut(ClientBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- Appointments ---

class AppointmentBase(BaseModel):
    client_id: int
    date: date
    time_slot: str
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    date: Optional[date] = None
    time_slot: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class AppointmentOut(AppointmentBase):
    id: int
    status: str
    created_at: datetime
    client: ClientOut

    class Config:
        from_attributes = True


# --- Payments ---

class ServiceItem(BaseModel):
    name: str
    quantity: int
    unit_price: float


class PaymentCreate(BaseModel):
    appointment_id: int
    services: List[ServiceItem]
    labor_cost: float = 0.0
    discount: float = 0.0


class PaymentOut(BaseModel):
    id: int
    appointment_id: int
    services: List[ServiceItem]
    labor_cost: float
    discount: float
    parts_total: float
    total: float
    paid: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Notifications ---

class NotificationRequest(BaseModel):
    client_id: int
    subject: str
    message: str


# --- Calendar ---

class DayStatus(BaseModel):
    date: str
    total_slots: int
    booked_slots: int
    free_slots: int
    is_fully_booked: bool
