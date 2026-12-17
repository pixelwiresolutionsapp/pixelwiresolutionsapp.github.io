'use client'

import AppShell from '@/components/AppShell'
import { useCallback, useEffect, useState } from 'react'

interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  country: string
  shipTo: string | null
  qbStatus: string
}

const emptyForm = { name: '', email: '', phone: '', address: '', city: '', country: 'Jamaica', shipTo: '' }

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    fetch(`/api/customers?q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {})
  }, [q])

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [load])

  return (
    <AppShell>
      <div className="flex gap-2 mb-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search customers…"
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button
          onClick={() => setAdding(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-xl px-4 transition"
        >
          + Customer
        </button>
      </div>
      {msg && <p className="text-emerald-400 text-sm mb-3">{msg}</p>}

      {customers.length === 0 ? (
        <p className="text-slate-600 text-sm">No customers yet — create one to bill QuickBooks invoices to.</p>
      ) : (
        <ul className="space-y-2">
          {customers.map((c) => (
            <li key={c.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium truncate">{c.name}</p>
                <p className="text-xs text-slate-500 truncate">
                  {[c.phone, c.email, c.city].filter(Boolean).join(' · ') || 'No contact details'}
                </p>
                {c.shipTo && <p className="text-xs text-slate-600 truncate">Ship to: {c.shipTo}</p>}
              </div>
              <span
                className={`text-[10px] rounded-full px-2 py-0.5 border ${
                  c.qbStatus === 'SYNCED'
                    ? 'text-emerald-400 border-emerald-500/30'
                    : c.qbStatus === 'FAILED'
                      ? 'text-red-400 border-red-500/30'
                      : 'text-amber-400 border-amber-500/30'
                }`}
              >
                {c.qbStatus === 'SYNCED' ? 'In QB' : c.qbStatus === 'FAILED' ? 'QB failed' : 'Queued'}
              </span>
              <button onClick={() => setEditing(c)} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 transition">
                Edit
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding && <CustomerDialog onClose={() => setAdding(false)} onDone={(m) => { setAdding(false); setMsg(m); load(); }} />}
      {editing && (
        <CustomerDialog
          customer={editing}
          onClose={() => setEditing(null)}
          onDone={(m) => { setEditing(null); setMsg(m); load(); }}
        />
      )}
    </AppShell>
  )
}

function CustomerDialog({
  customer,
  onClose,
  onDone,
}: {
  customer?: Customer
  onClose: () => void
  onDone: (msg: string) => void
}) {
  const [f, setF] = useState(
    customer
      ? {
          name: customer.name,
          email: customer.email || '',
          phone: customer.phone || '',
          address: customer.address || '',
          city: customer.city || '',
          country: customer.country || 'Jamaica',
          shipTo: customer.shipTo || '',
        }
      : { ...emptyForm }
  )
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }))

  const submit = async () => {
    setErr('')
    setBusy(true)
    try {
      const res = await fetch(customer ? `/api/customers/${customer.id}` : '/api/customers', {
        method: customer ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed')
      onDone(customer ? `${f.name} updated` : `${f.name} added — will sync to QuickBooks`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  const field = (k: keyof typeof f, label: string, placeholder: string) => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        value={f[k]}
        onChange={(e) => set(k, e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-md max-h-[90dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold text-white mb-4">{customer ? 'Edit customer' : 'New customer'}</h3>
        <div className="space-y-3">
          {field('name', 'Name *', 'Full name or company')}
          <div className="grid grid-cols-2 gap-3">
            {field('phone', 'Phone', '876-…')}
            {field('email', 'Email', 'optional')}
          </div>
          {field('address', 'Address', 'Street address')}
          <div className="grid grid-cols-2 gap-3">
            {field('city', 'City', 'Kingston…')}
            {field('country', 'Country', 'Jamaica')}
          </div>
          {field('shipTo', 'Ship to (delivery address)', 'Leave blank to use the address above')}
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <button
            onClick={submit}
            disabled={busy || !f.name}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
          >
            {busy ? 'Saving…' : customer ? 'Save changes' : 'Create customer'}
          </button>
        </div>
      </div>
    </div>
  )
}
