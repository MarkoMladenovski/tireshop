import { useEffect, useState } from 'react'
import { getClients, getAppointments, getPayments, sendReminders } from '../services/api'
import type { Client, Appointment, Payment } from '../types'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function Dashboard() {
  const [clients, setClients] = useState<Client[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getClients(), getAppointments(), getPayments()])
      .then(([c, a, p]) => { setClients(c); setAppointments(a); setPayments(p) })
      .catch(() => toast.error('Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const todayAppts = appointments.filter(a => a.date === todayStr && a.status === 'scheduled')
  const totalRevenue = payments.filter(p => p.paid).reduce((sum, p) => sum + p.total, 0)
  const unpaidCount = payments.filter(p => !p.paid).length

  const handleSendReminders = async () => {
    try {
      const res = await sendReminders()
      toast.success(`Sent ${res.reminders_sent} reminder(s) for tomorrow`)
    } catch {
      toast.error('Failed to send reminders')
    }
  }

  if (loading) return <div className="flex justify-center py-20 text-gray-500">Loading...</div>

  const stats = [
    { label: 'Total Clients', value: clients.length, color: 'bg-blue-500' },
    { label: "Today's Appointments", value: todayAppts.length, color: 'bg-indigo-500' },
    { label: 'Total Revenue', value: `$${totalRevenue.toFixed(2)}`, color: 'bg-green-500' },
    { label: 'Unpaid Invoices', value: unpaidCount, color: 'bg-yellow-500' },
  ]

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <button onClick={handleSendReminders} className="btn-primary">
          Send Tomorrow's Reminders
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map(s => (
          <div key={s.label} className="card flex items-center gap-4">
            <div className={`${s.color} w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl font-bold shrink-0`}>
              {typeof s.value === 'number' ? s.value : ''}
            </div>
            <div>
              <p className="text-sm text-gray-500">{s.label}</p>
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Today's Schedule</h2>
        {todayAppts.length === 0 ? (
          <p className="text-gray-400 text-sm">No appointments scheduled for today.</p>
        ) : (
          <div className="space-y-3">
            {todayAppts.map(a => (
              <div key={a.id} className="flex items-center justify-between py-3 border-b last:border-0">
                <div>
                  <p className="font-medium text-gray-900">{a.client.name}</p>
                  <p className="text-sm text-gray-500">{a.client.car_year} {a.client.car_make} {a.client.car_model}</p>
                </div>
                <span className="text-blue-600 font-semibold">{a.time_slot}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Recent Appointments</h2>
        {appointments.length === 0 ? (
          <p className="text-gray-400 text-sm">No appointments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Client</th>
                  <th className="pb-2 font-medium">Car</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Time</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.slice(0, 8).map(a => (
                  <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-3 font-medium">{a.client.name}</td>
                    <td className="py-3 text-gray-500">{a.client.car_year} {a.client.car_make} {a.client.car_model}</td>
                    <td className="py-3">{a.date}</td>
                    <td className="py-3">{a.time_slot}</td>
                    <td className="py-3">
                      <span className={`badge-${a.status}`}>{a.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
