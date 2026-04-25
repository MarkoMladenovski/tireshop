import { useEffect, useState } from 'react'
import { getAppointments, getClients, createAppointment, updateAppointment, getCalendar, getAvailableSlots } from '../services/api'
import type { Appointment, Client, DayStatus, AppointmentCreate } from '../types'
import toast from 'react-hot-toast'
import { format, addMonths, subMonths, getDaysInMonth, startOfMonth, getDay } from 'date-fns'

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [calendar, setCalendar] = useState<DayStatus[]>([])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [slots, setSlots] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<AppointmentCreate>({ client_id: 0, date: '', time_slot: '', notes: '' })

  const loadAll = () => {
    getAppointments().then(setAppointments).catch(() => toast.error('Failed to load appointments'))
    getClients().then(setClients)
  }

  const loadCalendar = (d: Date) => {
    getCalendar(d.getFullYear(), d.getMonth() + 1).then(setCalendar)
  }

  useEffect(() => { loadAll(); loadCalendar(currentMonth) }, [])

  const handleMonthChange = (dir: 1 | -1) => {
    const next = dir === 1 ? addMonths(currentMonth, 1) : subMonths(currentMonth, 1)
    setCurrentMonth(next)
    loadCalendar(next)
  }

  const handleDayClick = async (dateStr: string, isFullyBooked: boolean) => {
    if (isFullyBooked) return
    setSelectedDate(dateStr)
    const res = await getAvailableSlots(dateStr)
    setSlots(res.available)
    setForm(f => ({ ...f, date: dateStr, time_slot: '' }))
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createAppointment(form)
      toast.success('Appointment booked! Confirmation email sent.')
      setShowForm(false)
      loadAll()
      loadCalendar(currentMonth)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || 'Failed to book appointment')
    }
  }

  const handleStatus = async (id: number, status: string) => {
    try {
      await updateAppointment(id, { status })
      toast.success('Status updated')
      loadAll()
      loadCalendar(currentMonth)
    } catch {
      toast.error('Failed to update status')
    }
  }

  // Build calendar grid
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const daysInMonth = getDaysInMonth(currentMonth)
  const firstWeekday = getDay(startOfMonth(currentMonth))
  const calMap = Object.fromEntries(calendar.map(d => [d.date, d]))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <button className="btn-primary" onClick={() => { setSelectedDate(''); setSlots([]); setForm({ client_id: 0, date: '', time_slot: '', notes: '' }); setShowForm(true) }}>
          + New Appointment
        </button>
      </div>

      {/* Calendar */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <button className="btn-secondary px-3 py-1" onClick={() => handleMonthChange(-1)}>‹</button>
          <h2 className="text-lg font-semibold">{format(currentMonth, 'MMMM yyyy')}</h2>
          <button className="btn-secondary px-3 py-1" onClick={() => handleMonthChange(1)}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500 mb-2">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const info = calMap[dateStr]
            const isToday = dateStr === format(new Date(), 'yyyy-MM-dd')
            return (
              <div
                key={day}
                onClick={() => info && handleDayClick(dateStr, info.is_fully_booked)}
                className={`
                  aspect-square rounded-lg flex flex-col items-center justify-center text-sm cursor-pointer transition
                  ${!info ? 'text-gray-300 cursor-default' : ''}
                  ${info?.is_fully_booked ? 'bg-red-100 text-red-600 cursor-not-allowed' : ''}
                  ${info && !info.is_fully_booked && info.booked_slots > 0 ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100' : ''}
                  ${info && info.booked_slots === 0 ? 'bg-green-50 text-green-700 hover:bg-green-100' : ''}
                  ${isToday ? 'ring-2 ring-blue-400' : ''}
                `}
              >
                <span className="font-medium">{day}</span>
                {info && <span className="text-xs opacity-70">{info.free_slots}f</span>}
              </div>
            )
          })}
        </div>
        <div className="flex gap-4 mt-4 text-xs text-gray-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 inline-block" /> Free</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-100 inline-block" /> Partially booked</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 inline-block" /> Fully booked</span>
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">Book Appointment {selectedDate && `— ${selectedDate}`}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="label">Client *</label>
                <select className="input" required value={form.client_id || ''} onChange={e => setForm(f => ({ ...f, client_id: +e.target.value }))}>
                  <option value="">Select client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name} — {c.car_year} {c.car_make} {c.car_model}</option>)}
                </select>
              </div>
              {!selectedDate && (
                <div>
                  <label className="label">Date *</label>
                  <input className="input" type="date" required value={form.date} onChange={async e => {
                    setForm(f => ({ ...f, date: e.target.value, time_slot: '' }))
                    const res = await getAvailableSlots(e.target.value)
                    setSlots(res.available)
                  }} />
                </div>
              )}
              <div>
                <label className="label">Time Slot *</label>
                <select className="input" required value={form.time_slot} onChange={e => setForm(f => ({ ...f, time_slot: e.target.value }))}>
                  <option value="">Select time</option>
                  {slots.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* List */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-gray-500">
              <th className="px-6 py-3 font-medium">Client</th>
              <th className="px-6 py-3 font-medium">Car</th>
              <th className="px-6 py-3 font-medium">Date</th>
              <th className="px-6 py-3 font-medium">Time</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No appointments yet.</td></tr>
            ) : appointments.map(a => (
              <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{a.client.name}</td>
                <td className="px-6 py-4 text-gray-500">{a.client.car_year} {a.client.car_make} {a.client.car_model}</td>
                <td className="px-6 py-4">{a.date}</td>
                <td className="px-6 py-4">{a.time_slot}</td>
                <td className="px-6 py-4"><span className={`badge-${a.status}`}>{a.status}</span></td>
                <td className="px-6 py-4">
                  <div className="flex gap-1">
                    {a.status === 'scheduled' && (
                      <>
                        <button className="btn-success text-xs py-1" onClick={() => handleStatus(a.id, 'completed')}>Done</button>
                        <button className="btn-danger text-xs py-1" onClick={() => handleStatus(a.id, 'cancelled')}>Cancel</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
