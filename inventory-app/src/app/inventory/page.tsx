'use client'

import AppShell from '@/components/AppShell'
import { useCallback, useEffect, useState } from 'react'

interface Item {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  price: number
  category: string | null
  stock: number
  lowStockThreshold: number
  source: string
  qbStatus: string
}

const money = (n: number) => `$${n.toFixed(2)}`

export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>([])
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adjusting, setAdjusting] = useState<Item | null>(null)
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (lowOnly) params.set('low', '1')
    const res = await fetch(`/api/items?${params}`)
    const data = await res.json().catch(() => null)
    setItems(data?.items || [])
    setLoading(false)
  }, [q, lowOnly])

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
          placeholder="Search name, SKU, barcode…"
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button
          onClick={() => setAdding(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-xl px-4 transition"
        >
          + Item
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-400 mb-3">
        <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="accent-emerald-500" />
        Show only low stock
      </label>
      {msg && <p className="text-emerald-400 text-sm mb-3">{msg}</p>}

      {loading ? (
        <p className="text-slate-600 text-sm">Loading…</p>
      ) : items.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-slate-500 text-sm mb-3">No items yet.</p>
          {q === '' && !lowOnly && (
            <button onClick={() => setAdding(true)} className="text-emerald-400 text-sm underline">
              Add your first item
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => {
            const low = it.stock <= it.lowStockThreshold
            return (
              <li key={it.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">{it.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {money(it.price)}
                    {it.category ? ` · ${it.category}` : ''}
                    {it.sku ? ` · ${it.sku}` : ''}
                    {it.barcode ? ` · ⌗${it.barcode}` : ''}
                  </p>
                </div>
                <div className={`text-right text-sm font-bold ${low ? 'text-amber-400' : 'text-white'}`}>
                  {it.stock}
                  <span className="block text-[10px] font-normal text-slate-500">in stock</span>
                </div>
                <button
                  onClick={() => setAdjusting(it)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 transition"
                >
                  Adjust
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {adjusting && (
        <AdjustDialog
          item={adjusting}
          onClose={() => setAdjusting(null)}
          onDone={(note) => {
            setAdjusting(null)
            setMsg(note)
            load()
            setTimeout(() => setMsg(''), 2500)
          }}
        />
      )}
      {adding && (
        <AddItemDialog
          onClose={() => setAdding(false)}
          onDone={(note) => {
            setAdding(false)
            setMsg(note)
            load()
            setTimeout(() => setMsg(''), 2500)
          }}
        />
      )}
    </AppShell>
  )
}

function AdjustDialog({
  item,
  onClose,
  onDone,
}: {
  item: Item
  onClose: () => void
  onDone: (msg: string) => void
}) {
  const [mode, setMode] = useState<'set' | 'add'>('set')
  const [qty, setQty] = useState(String(item.stock))
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setErr('')
    setBusy(true)
    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, quantity: Number(qty), note }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed')
      onDone(
        mode === 'set'
          ? `${item.name}: stock set to ${data.item.stock}`
          : `${item.name}: ${Number(qty) >= 0 ? '+' : ''}${Number(qty)} → now ${data.item.stock}`
      )
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold text-white mb-1">{item.name}</h3>
        <p className="text-xs text-slate-500 mb-4">
          Currently {item.stock} in stock
        </p>
        <div className="flex gap-2 mb-3">
          {(['set', 'add'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m)
                setQty(m === 'set' ? String(item.stock) : '')
              }}
              className={`flex-1 rounded-lg py-2 text-sm transition ${
                mode === m ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {m === 'set' ? 'Set remaining' : 'Add / remove'}
            </button>
          ))}
        </div>
        <input
          type="number"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder={mode === 'set' ? 'New quantity' : 'Negative to remove'}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-3 text-white mb-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional) — e.g. counted shelf 2"
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white mb-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        {err && <p className="text-red-400 text-sm mb-3">{err}</p>}
        <button
          onClick={submit}
          disabled={busy || qty === ''}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
        >
          {busy ? 'Saving…' : 'Save stock'}
        </button>
      </div>
    </div>
  )
}

function AddItemDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [f, setF] = useState({ name: '', sku: '', barcode: '', price: '', category: '', stock: '', lowStockThreshold: '3', description: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))

  const submit = async () => {
    setErr('')
    setBusy(true)
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name,
          sku: f.sku || null,
          barcode: f.barcode || null,
          price: Number(f.price) || 0,
          category: f.category || null,
          stock: Number(f.stock) || 0,
          lowStockThreshold: Number(f.lowStockThreshold) || 3,
          description: f.description || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed')
      onDone(`Added ${data.item.name} (stock ${data.item.stock})`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  const field = (k: keyof typeof f, label: string, placeholder: string, type = 'text') => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        type={type}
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
        <h3 className="font-semibold text-white mb-4">Add item</h3>
        <div className="space-y-3">
          {field('name', 'Name *', 'e.g. HP Charger 65W')}
          <div className="grid grid-cols-2 gap-3">
            {field('price', 'Price (USD)', '0.00', 'number')}
            {field('stock', 'Starting stock', '0', 'number')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field('sku', 'SKU / model', 'optional')}
            {field('barcode', 'Barcode', 'optional — scan-ready')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field('category', 'Category', 'e.g. Chargers')}
            {field('lowStockThreshold', 'Low-stock alert at', '3', 'number')}
          </div>
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <button
            onClick={submit}
            disabled={busy || !f.name}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
          >
            {busy ? 'Adding…' : 'Add item'}
          </button>
        </div>
      </div>
    </div>
  )
}
