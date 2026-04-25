import axios from 'axios'
import type {
  Client, ClientCreate, Appointment, AppointmentCreate,
  Payment, PaymentCreate, DayStatus, CatalogService
} from '../types'

const api = axios.create({ baseURL: '/api' })

// Clients
export const getClients = () => api.get<Client[]>('/clients/').then(r => r.data)
export const getClient = (id: number) => api.get<Client>(`/clients/${id}`).then(r => r.data)
export const createClient = (data: ClientCreate) => api.post<Client>('/clients/', data).then(r => r.data)
export const updateClient = (id: number, data: Partial<ClientCreate>) =>
  api.put<Client>(`/clients/${id}`, data).then(r => r.data)
export const deleteClient = (id: number) => api.delete(`/clients/${id}`)

// Appointments
export const getAppointments = (params?: { status?: string; from_date?: string; to_date?: string }) =>
  api.get<Appointment[]>('/appointments/', { params }).then(r => r.data)
export const getAppointment = (id: number) => api.get<Appointment>(`/appointments/${id}`).then(r => r.data)
export const createAppointment = (data: AppointmentCreate) =>
  api.post<Appointment>('/appointments/', data).then(r => r.data)
export const updateAppointment = (id: number, data: Partial<AppointmentCreate & { status: string }>) =>
  api.put<Appointment>(`/appointments/${id}`, data).then(r => r.data)
export const deleteAppointment = (id: number) => api.delete(`/appointments/${id}`)
export const getCalendar = (year: number, month: number) =>
  api.get<DayStatus[]>('/appointments/calendar', { params: { year, month } }).then(r => r.data)
export const getAvailableSlots = (date: string) =>
  api.get<{ available: string[] }>(`/appointments/slots/${date}`).then(r => r.data)

// Payments
export const getPayments = () => api.get<Payment[]>('/payments/').then(r => r.data)
export const createPayment = (data: PaymentCreate) => api.post<Payment>('/payments/', data).then(r => r.data)
export const markPaid = (id: number) => api.patch<Payment>(`/payments/${id}/mark-paid`).then(r => r.data)
export const getCatalog = () => api.get<CatalogService[]>('/payments/catalog').then(r => r.data)

// Notifications
export const sendReminders = () => api.post('/notifications/reminders/tomorrow').then(r => r.data)
export const sendCustomNotification = (client_id: number, subject: string, message: string) =>
  api.post('/notifications/send', { client_id, subject, message }).then(r => r.data)
