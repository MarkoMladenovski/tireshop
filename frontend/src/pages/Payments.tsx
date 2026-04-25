import { useEffect, useState } from 'react'
import { getPayments, getAppointments, getCatalog, createPayment, markPaid } from '../services/api'
import type { Payment, Appointment, CatalogService, ServiceItem } from '../types'
import toast from 'react-hot-toast'

export default function Payments() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [catalog, setCatalog] = useState<CatalogService[]>([])
  const [showForm, setShowForm] = useState(false)
  const [apptId, setApptId] = useState<number>(0)
  const [laborCost, setLaborCost] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [services, setServices] = useState<ServiceItem[]>([])

  const load = () => {
    getPayments().then(setPayments)
    getAppointments({ status: 'scheduled' }).then(setAppointments)
    getCatalog().then(setCatalog)
  }
  useEffect(() => { load() }, [])

  const addService = (svc: CatalogService) => {
    setServices(prev => {
      const existing = prev.find(s => s.name === svc.name)
      if (existing) return prev.map(s => s.name === svc.name ? { ...s, quantity: s.quantity + 1 } : s)
      return [...prev, { name: svc.name, quantity: 1, unit_price: svc.unit_price }]
    })
  }

  const removeService = (name: string) => setServices(prev => prev.filter(s => s.name !== name))

  const partsTotal = services.reduce((sum, s) => sum + s.quantity * s.unit_price, 0)
  const total = Math.max(0, partsTotal + laborCost - discount)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apptId) { toast.error('Select an appointment'); return }
    if (services.length === 0) { toast.error('Add at least one service'); return }
    try {
      await createPayment({ appointment_id: apptId, services, labor_cost: laborCost, discount })
      toast.success('Invoice created! Receipt email sent.')
      setShowForm(false)
      setServices([])
      setLaborCost(0)
      setDiscount(0)
      setApptId(0)
      load()
    } catch {
      toast.error('Failed to create invoice')
    }
  }

  const handleMarkPaid = async (id: number) => {
    try {
      await markPaid(id)
      toast.success('Marked as paid')
      load()
    } catch {
      toast.error('Failed to update payment')
    }
  }

  const totalRevenue = payments.filter(p => p.paid).reduce((s, p) => s + p.total, 0)
  const pendingRevenue = payments.filter(p => !p.paid).reduce((s, p) => s + p.total, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <button className="btn-primary" onClick={() => setShowForm(true)}>+ New Invoice</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <p className="text-sm text-gray-500">Total Revenue (Paid)</p>
          <p className="text-2xl font-bold text-green-600">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Pending Payments</p>
          <p className="text-2xl font-bold text-yellow-600">${pendingRevenue.toFixed(2)}</p>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4">New Invoice</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Appointment *</label>
                <select className="input" value={apptId || ''} onChange={e => setApptId(+e.target.value)}>
                  <option value="">Select appointment</option>
                  {appointments.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.client.name} — {a.date} {a.time_slot} ({a.client.car_year} {a.client.car_make} {a.client.car_model})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Services</label>
                <div className="grid grid-cols-2 gap-2">
                  {catalog.map(svc => (
                    <button key={svc.name} type="button" className="btn-secondary text-left text-xs py-2"
                      onClick={() => addService(svc)}>
                      <span className="font-medium">{svc.name}</span>
                      <span className="ml-1 text-gray-400">${svc.unit_price}</span>
                    </button>
                  ))}
                </div>
              </div>

              {services.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr className="text-left text-gray-500">
                        <th className="px-4 py-2 font-medium">Service</th>
                        <th className="px-4 py-2 font-medium">Qty</th>
                        <th className="px-4 py-2 font-medium">Price</th>
                        <th className="px-4 py-2 font-medium">Subtotal</th>
                        <th className="px-4 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {services.map(s => (
                        <tr key={s.name} className="border-t">
                          <td className="px-4 py-2">{s.name}</td>
                          <td className="px-4 py-2">
                            <input type="number" min={1} className="input w-16 text-center py-1"
                              value={s.quantity} onChange={e => setServices(prev => prev.map(x => x.name === s.name ? { ...x, quantity: +e.target.value } : x))} />
                          </td>
                          <td className="px-4 py-2">${s.unit_price}</td>
                          <td className="px-4 py-2 font-medium">${(s.quantity * s.unit_price).toFixed(2)}</td>
                          <td className="px-4 py-2"><button type="button" className="text-red-500 hover:text-red-700" onClick={() => removeService(s.name)}>✕</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Labor Cost ($)</label>
                  <input className="input" type="number" min={0} step={0.01} value={laborCost}
                    onChange={e => setLaborCost(+e.target.value)} />
                </div>
                <div>
                  <label className="label">Discount ($)</label>
                  <input className="input" type="number" min={0} step={0.01} value={discount}
                    onChange={e => setDiscount(+e.target.value)} />
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-gray-500">Parts</span><span>${partsTotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Labor</span><span>${laborCost.toFixed(2)}</span></div>
                {discount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-${discount.toFixed(2)}</span></div>}
                <div className="flex justify-between font-bold text-base pt-1 border-t"><span>Total</span><span>${total.toFixed(2)}</span></div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-gray-500">
              <th className="px-6 py-3 font-medium">ID</th>
              <th className="px-6 py-3 font-medium">Appointment</th>
              <th className="px-6 py-3 font-medium">Services</th>
              <th className="px-6 py-3 font-medium">Total</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No invoices yet.</td></tr>
            ) : payments.map(p => (
              <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-6 py-4 text-gray-400">#{p.id}</td>
                <td className="px-6 py-4">#{p.appointment_id}</td>
                <td className="px-6 py-4 text-gray-500 max-w-xs truncate">
                  {(p.services as ServiceItem[]).map(s => `${s.name} x${s.quantity}`).join(', ')}
                </td>
                <td className="px-6 py-4 font-semibold">${p.total.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={p.paid ? 'badge bg-green-100 text-green-700' : 'badge bg-yellow-100 text-yellow-700'}>
                    {p.paid ? 'Paid' : 'Unpaid'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {!p.paid && (
                    <button className="btn-success text-xs py-1" onClick={() => handleMarkPaid(p.id)}>Mark Paid</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
