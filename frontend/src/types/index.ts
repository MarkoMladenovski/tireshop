export interface Client {
  id: number
  name: string
  phone: string
  email?: string
  car_make: string
  car_model: string
  car_year: number
  notes?: string
  created_at: string
}

export interface ClientCreate {
  name: string
  phone: string
  email?: string
  car_make: string
  car_model: string
  car_year: number
  notes?: string
}

export interface Appointment {
  id: number
  client_id: number
  date: string
  time_slot: string
  status: 'scheduled' | 'completed' | 'cancelled'
  notes?: string
  created_at: string
  client: Client
}

export interface AppointmentCreate {
  client_id: number
  date: string
  time_slot: string
  notes?: string
}

export interface ServiceItem {
  name: string
  quantity: number
  unit_price: number
}

export interface Payment {
  id: number
  appointment_id: number
  services: ServiceItem[]
  labor_cost: number
  discount: number
  parts_total: number
  total: number
  paid: boolean
  created_at: string
}

export interface PaymentCreate {
  appointment_id: number
  services: ServiceItem[]
  labor_cost: number
  discount: number
}

export interface DayStatus {
  date: string
  total_slots: number
  booked_slots: number
  free_slots: number
  is_fully_booked: boolean
}

export interface CatalogService {
  name: string
  unit_price: number
}
