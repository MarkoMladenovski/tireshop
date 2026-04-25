from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routers import clients, appointments, payments, notifications

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TireShop API",
    description="Tire shop client and appointment management system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(clients.router)
app.include_router(appointments.router)
app.include_router(payments.router)
app.include_router(notifications.router)


@app.get("/")
def root():
    return {"message": "TireShop API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}
