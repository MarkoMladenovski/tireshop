import { useEffect, useState } from 'react'
import { getClients, createClient, deleteClient, sendCustomNotification } from '../services/api'
import type { Client, ClientCreate } from '../types'
import toast from 'react-hot-toast'

const emptyForm: ClientCreate = {
  name: '', phone: '', email: '', car_make: '', car_model: '', car_year: new Date().getFullYear(), notes: ''
}

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ClientCreate>(emptyForm)
  const [search, setSearch] = useState('')
  const [notifyClient, setNotifyClient] = useState<Client | null>(null)
  const [notifyMsg, setNotifyMsg] = useState({ subject: '', message: '' })

  const load = () => getClients().then(setClients).catch(() => toast.error('Failed to load clients'))
  useEffect(() => { load() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createClient(form)
      toast.success('Client added!')
      setForm(emptyForm)
      setShowForm(false)
      load()
    } catch {
      toast.error('Failed to add client')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this client and all their appointments?')) return
    try {
      await deleteClient(id)
      toast.success('Client deleted')
      load()
    } catch {
      toast.error('Failed to delete client')
    }
  }

  const handleNotify = async () => {
    if (!notifyClient) return
    try {
      await sendCustomNotification(notifyClient.id, notifyMsg.subject, notifyMsg.message)
      toast.success(`Email sent to ${notifyClient.name}`)
      setNotifyClient(null)
      setNotifyMsg({ subject: '', message: '' })
    } catch {
      toast.error('Failed to send notification')
    }
  }

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    (c.email ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <button className="btn-primary" onClick={() => setShowForm(true)}>+ Add Client</button>
      </div>

      <input
        className="input max-w-sm"
        placeholder="Search by name, phone, or email..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold mb-4">New Client</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Full Name *</label>
                  <input className="input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input className="input" required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Car Make *</label>
                  <input className="input" required value={form.car_make} onChange={e => setForm(f => ({ ...f, car_make: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Car Model *</label>
                  <input className="input" required value={form.car_model} onChange={e => setForm(f => ({ ...f, car_model: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Car Year *</label>
                  <input className="input" type="number" required value={form.car_year} onChange={e => setForm(f => ({ ...f, car_year: +e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notifyClient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-1">Send Email to {notifyClient.name}</h2>
            <p className="text-sm text-gray-500 mb-4">{notifyClient.email}</p>
            <div className="space-y-3">
              <div>
                <label className="label">Subject</label>
                <input className="input" value={notifyMsg.subject} onChange={e => setNotifyMsg(m => ({ ...m, subject: e.target.value }))} />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea className="input" rows={4} value={notifyMsg.message} onChange={e => setNotifyMsg(m => ({ ...m, message: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn-secondary" onClick={() => setNotifyClient(null)}>Cancel</button>
                <button className="btn-primary" onClick={handleNotify}>Send Email</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-gray-500">
              <th className="px-6 py-3 font-medium">Name</th>
              <th className="px-6 py-3 font-medium">Phone</th>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Car</th>
              <th className="px-6 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">No clients found.</td></tr>
            ) : filtered.map(c => (
              <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{c.name}</td>
                <td className="px-6 py-4 text-gray-600">{c.phone}</td>
                <td className="px-6 py-4 text-gray-600">{c.email || '—'}</td>
                <td className="px-6 py-4 text-gray-600">{c.car_year} {c.car_make} {c.car_model}</td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    {c.email && (
                      <button className="btn-secondary text-xs py-1" onClick={() => setNotifyClient(c)}>
                        Email
                      </button>
                    )}
                    <button className="btn-danger text-xs py-1" onClick={() => handleDelete(c.id)}>
                      Delete
                    </button>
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
