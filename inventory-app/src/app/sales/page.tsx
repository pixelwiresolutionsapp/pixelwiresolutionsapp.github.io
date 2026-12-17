'use client'

import AppShell from '@/components/AppShell'
import PrintReceipt from '@/components/PrintReceipt'
import type { ReceiptData } from '@/lib/receipt'
import { useEffect, useState } from 'react'

interface SaleCustomer {
  id: string
  name: string
  phone?: string | null
  address?: string | null
  city?: string | null
  shipTo?: string | null
}

interface Sale {
  id: string
  number: number
  total: number
  status: string
  qbError: string | null
  createdAt: string
  syncedAt: string | null
  customer: SaleCustomer | null
  user: { id: string; name: string }
  lines: { id: string; nameSnap: string; qty: number; unitPrice: number; lineTotal: number }[]
}

const money = (n: number) => `$${n.toFixed(2)}`

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    SYNCED: { label: 'In QuickBooks', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    PENDING: { label: 'Queued', cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
    FAILED: { label: 'Failed', cls: 'bg-red-500/10 text-red-400 border-red-500/30' },
  }
  const s = map[status] || map.PENDING
  return <span className={`text-[11px] border rounded-full px-2 py-0.5 ${s.cls}`}>{s.label}</span>
}

export default function SalesHistoryPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [printing, setPrinting] = useState<ReceiptData | null>(null)

  const load = () =>
    fetch('/api/sales')
      .then((r) => r.json())
      .then((d) => setSales(d.sales || []))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const retry = async (id: string) => {
    await fetch(`/api/sales/${id}/retry-sync`, { method: 'POST' })
    load()
  }

  const toReceipt = (s: Sale): ReceiptData => ({
    number: s.number,
    createdAt: s.createdAt,
    cashier: s.user?.name,
    customer: s.customer
      ? {
          name: s.customer.name,
          phone: s.customer.phone ?? null,
          address: s.customer.address ?? null,
          city: s.customer.city ?? null,
          shipTo: s.customer.shipTo ?? null,
        }
      : null,
    lines: s.lines.map((l) => ({ name: l.nameSnap, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal })),
    total: s.total,
  })

  return (
    <AppShell>
      <h2 className="text-sm font-semibold text-slate-400 mb-3">Sales history</h2>
      {loading ? (
        <p className="text-slate-600 text-sm">Loading…</p>
      ) : sales.length === 0 ? (
        <p className="text-slate-600 text-sm">No sales recorded yet.</p>
      ) : (
        <ul className="space-y-2">
          {sales.map((s) => (
            <li key={s.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-white text-sm">Sale #{s.number}</span>
                <span className="font-semibold text-white">{money(s.total)}</span>
              </div>
              <p className="text-xs text-slate-500">
                {new Date(s.createdAt).toLocaleString()} · {s.user.name}
                {s.customer ? ` · ${s.customer.name}` : ' · Walk-in'}
              </p>
              {s.customer && (s.customer.phone || s.customer.address || s.customer.city || s.customer.shipTo) && (
                <p className="text-xs text-slate-500">
                  {[
                    s.customer.phone ? `Tel: ${s.customer.phone}` : '',
                    s.customer.address || s.customer.city
                      ? `Addr: ${[s.customer.address, s.customer.city].filter(Boolean).join(', ')}`
                      : '',
                    s.customer.shipTo ? `Ship to: ${s.customer.shipTo}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              <p className="text-xs text-slate-400 mt-1.5">
                {s.lines.map((l) => `${l.qty}× ${l.nameSnap}`).join(', ')}
              </p>
              <div className="flex items-center justify-between mt-2">
                <StatusBadge status={s.status} />
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPrinting(toReceipt(s))}
                    className="text-xs text-emerald-400 hover:text-emerald-300 underline"
                  >
                    Print
                  </button>
                  {s.status === 'FAILED' && (
                    <button onClick={() => retry(s.id)} className="text-xs text-amber-400 hover:text-amber-300 underline">
                      Retry sync
                    </button>
                  )}
                </div>
              </div>
              {s.qbError && <p className="text-xs text-red-400 mt-1.5">{s.qbError}</p>}
            </li>
          ))}
        </ul>
      )}

      {printing && <PrintReceipt receipt={printing} onClose={() => setPrinting(null)} />}
    </AppShell>
  )
}
