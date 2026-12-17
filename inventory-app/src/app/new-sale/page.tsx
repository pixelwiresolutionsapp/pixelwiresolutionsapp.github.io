'use client'

import AppShell from '@/components/AppShell'
import BarcodeScanner from '@/components/BarcodeScanner'
import PrintReceipt from '@/components/PrintReceipt'
import type { ReceiptData } from '@/lib/receipt'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Item {
  id: string
  name: string
  price: number
  stock: number
  sku: string | null
  barcode: string | null
}
interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  shipTo: string | null
}
interface CartLine {
  itemId: string
  name: string
  qty: number
  unitPrice: number
  stock: number
}

const NEW_CUSTOMER = '__new__'
const emptyNewCustomer = { name: '', phone: '', email: '', address: '', city: '', shipTo: '' }

const money = (n: number) => `$${n.toFixed(2)}`
const inputCls =
  'w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40'

export default function NewSalePage() {
  const router = useRouter()
  const [items, setItems] = useState<Item[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [q, setQ] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [customerId, setCustomerId] = useState('')
  const [nc, setNc] = useState({ ...emptyNewCustomer }) // inline "new customer" details
  const [scanning, setScanning] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ number: number; total: number; customerName?: string } | null>(null)
  const [receipt, setReceipt] = useState<ReceiptData | null>(null)
  const [showPrint, setShowPrint] = useState(false)

  const loadCustomers = useCallback(() => {
    fetch('/api/customers')
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetch('/api/items')
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => {})
    loadCustomers()
  }, [loadCustomers])

  const results = items
    .filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q.toLowerCase()) ||
        (i.sku || '').toLowerCase().includes(q.toLowerCase()) ||
        (i.barcode || '') === q.trim()
    )
    .slice(0, 12)

  const addToCart = useCallback((item: Item, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.itemId === item.id)
      if (existing) {
        return prev.map((l) => (l.itemId === item.id ? { ...l, qty: l.qty + qty } : l))
      }
      return [...prev, { itemId: item.id, name: item.name, qty, unitPrice: item.price, stock: item.stock }]
    })
    setErr('')
  }, [])

  const onScan = async (code: string) => {
    setScanning(false)
    const local = items.find((i) => i.barcode === code || i.sku === code)
    if (local) {
      addToCart(local)
      return
    }
    // Not loaded locally — ask the server (barcode may exist but be filtered out)
    const res = await fetch(`/api/items/lookup?code=${encodeURIComponent(code)}`)
    const data = await res.json().catch(() => null)
    if (data?.item) {
      setItems((prev) => (prev.some((i) => i.id === data.item.id) ? prev : [data.item, ...prev]))
      addToCart(data.item)
    } else {
      setErr(`No item matches barcode ${code}. Add it in Stock first.`)
    }
  }

  const setLineQty = (itemId: string, qty: number) => {
    setCart((prev) => prev.map((l) => (l.itemId === itemId ? { ...l, qty: Math.max(1, qty) } : l)))
  }
  const removeLine = (itemId: string) => setCart((prev) => prev.filter((l) => l.itemId !== itemId))

  const total = cart.reduce((s, l) => s + l.qty * l.unitPrice, 0)
  const shortages = cart.filter((l) => l.qty > l.stock)

  const selectedCustomer = customers.find((c) => c.id === customerId) || null
  const needsCustomerName = customerId === NEW_CUSTOMER && !nc.name.trim()

  const setNcField = (k: keyof typeof emptyNewCustomer, v: string) => setNc((p) => ({ ...p, [k]: v }))

  const submit = async () => {
    setErr('')
    if (needsCustomerName) {
      setErr("Enter the customer's name (or pick Walk-in).")
      return
    }
    setBusy(true)
    try {
      const body =
        customerId === NEW_CUSTOMER
          ? { customer: { ...nc }, lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty, unitPrice: l.unitPrice })) }
          : {
              customerId: customerId || null,
              lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty, unitPrice: l.unitPrice })),
            }
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not record sale')
      const customerName = customerId === NEW_CUSTOMER ? nc.name.trim() : selectedCustomer?.name || undefined
      setDone({ number: data.sale.number, total: data.sale.total, customerName })
      // Snapshot for the receipt printer
      setReceipt({
        number: data.sale.number,
        createdAt: data.sale.createdAt || new Date().toISOString(),
        customer:
          customerId === NEW_CUSTOMER
            ? { ...nc }
            : selectedCustomer
              ? {
                  name: selectedCustomer.name,
                  phone: selectedCustomer.phone,
                  address: selectedCustomer.address,
                  city: selectedCustomer.city,
                  shipTo: selectedCustomer.shipTo,
                }
              : null,
        lines: cart.map((l) => ({ name: l.name, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.qty * l.unitPrice })),
        total,
      })
      setCart([])
      setCustomerId('')
      setNc({ ...emptyNewCustomer })
      setShowPrint(false)
      if (customerId === NEW_CUSTOMER) loadCustomers() // the new customer is saved — list it for next time
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell>
      {done ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">✓</div>
          <h2 className="text-xl font-bold text-white">Sale #{done.number} recorded</h2>
          {done.customerName && <p className="text-slate-400 text-sm mt-1">Customer: {done.customerName}</p>}
          <p className="text-emerald-400 font-semibold mt-1">{money(done.total)}</p>
          <p className="text-slate-500 text-sm mt-2">Stock updated · queued for QuickBooks Desktop</p>
          <div className="flex gap-2 justify-center mt-6">
            <button
              onClick={() => setShowPrint(true)}
              disabled={!receipt}
              className="bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-xl px-5 py-2.5 transition"
            >
              Print receipt
            </button>
            <button
              onClick={() => {
                setDone(null)
                setReceipt(null)
                setShowPrint(false)
                router.push('/sales')
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-xl px-5 py-2.5 transition"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Customer picker */}
          <label className="block text-xs text-slate-400 mb-1.5">Customer</label>
          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value)
              setErr('')
            }}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white mb-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="">Walk-in customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value={NEW_CUSTOMER}>＋ Add customer details…</option>
          </select>

          {/* Details of the saved customer on file */}
          {selectedCustomer && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 mb-3 text-xs text-slate-400 space-y-0.5">
              <p className="text-slate-200 text-sm font-medium">{selectedCustomer.name}</p>
              {selectedCustomer.phone && <p>Tel: {selectedCustomer.phone}</p>}
              {(selectedCustomer.address || selectedCustomer.city) && (
                <p>Address: {[selectedCustomer.address, selectedCustomer.city].filter(Boolean).join(', ')}</p>
              )}
              {selectedCustomer.shipTo && <p>Ship to: {selectedCustomer.shipTo}</p>}
            </div>
          )}

          {/* Inline customer details — typed straight into the sale */}
          {customerId === NEW_CUSTOMER && (
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 mb-3 space-y-3">
              <h3 className="text-sm font-semibold text-slate-300">Customer details</h3>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Name *</label>
                <input
                  value={nc.name}
                  onChange={(e) => setNcField('name', e.target.value)}
                  placeholder="Full name or company"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Phone number</label>
                  <input
                    value={nc.phone}
                    onChange={(e) => setNcField('phone', e.target.value)}
                    placeholder="876-…"
                    inputMode="tel"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Email</label>
                  <input
                    value={nc.email}
                    onChange={(e) => setNcField('email', e.target.value)}
                    placeholder="optional"
                    inputMode="email"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Address</label>
                <input
                  value={nc.address}
                  onChange={(e) => setNcField('address', e.target.value)}
                  placeholder="Street address"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">City / Parish</label>
                <input
                  value={nc.city}
                  onChange={(e) => setNcField('city', e.target.value)}
                  placeholder="Kingston…"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ship to</label>
                <input
                  value={nc.shipTo}
                  onChange={(e) => setNcField('shipTo', e.target.value)}
                  placeholder="Delivery address — leave blank to use the address above"
                  className={inputCls}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Saved with this sale and queued for QuickBooks. A customer with the same name is linked, not duplicated.
              </p>
            </div>
          )}

          {/* Item search + scan */}
          <div className="flex gap-2 mb-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search items to add…"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <button
              onClick={() => setScanning(true)}
              className="bg-slate-800 hover:bg-slate-700 text-white rounded-xl px-4 text-sm transition"
              title="Scan barcode"
            >
              ⌗ Scan
            </button>
          </div>

          {err && <p className="text-amber-400 text-sm mb-2">{err}</p>}

          {/* Results */}
          <ul className="space-y-1.5 mb-4">
            {results.map((it) => (
              <li key={it.id}>
                <button
                  onClick={() => addToCart(it)}
                  disabled={it.stock < 1}
                  className="w-full text-left bg-slate-900 border border-slate-800 hover:border-emerald-600/50 rounded-xl px-3 py-2.5 flex items-center justify-between disabled:opacity-40 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{it.name}</p>
                    <p className="text-xs text-slate-500">{money(it.price)} · {it.stock} in stock</p>
                  </div>
                  <span className="text-emerald-400 text-lg px-2">+</span>
                </button>
              </li>
            ))}
          </ul>

          {/* Cart */}
          {cart.length > 0 && (
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 mb-4">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Sale lines</h3>
              <ul className="space-y-3">
                {cart.map((l) => (
                  <li key={l.itemId} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{l.name}</p>
                      <p className={`text-xs ${l.qty > l.stock ? 'text-red-400' : 'text-slate-500'}`}>
                        {money(l.unitPrice)} · {l.stock} in stock{l.qty > l.stock ? ` — need ${l.qty}!` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setLineQty(l.itemId, l.qty - 1)} className="w-8 h-8 bg-slate-800 rounded-lg text-white">−</button>
                      <input
                        type="number"
                        value={l.qty}
                        onChange={(e) => setLineQty(l.itemId, Number(e.target.value) || 1)}
                        className="w-12 bg-slate-950 border border-slate-700 rounded-lg text-center text-sm text-white py-1.5"
                      />
                      <button onClick={() => setLineQty(l.itemId, l.qty + 1)} className="w-8 h-8 bg-slate-800 rounded-lg text-white">+</button>
                    </div>
                    <button onClick={() => removeLine(l.itemId)} className="text-slate-500 hover:text-red-400 px-1">×</button>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-slate-800 mt-3 pt-3">
                <span className="text-sm text-slate-400">Total</span>
                <span className="text-lg font-bold text-white">{money(total)}</span>
              </div>
            </div>
          )}

          {shortages.length > 0 && (
            <p className="text-red-400 text-xs mb-3">
              More than stock: {shortages.map((l) => l.name).join(', ')}. Fix quantity or adjust stock first.
            </p>
          )}

          <button
            onClick={submit}
            disabled={busy || cart.length === 0 || shortages.length > 0}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold rounded-2xl py-4 transition"
          >
            {busy ? 'Recording…' : needsCustomerName ? 'Enter customer name above' : `Record sale — ${money(total)}`}
          </button>
        </>
      )}

      {showPrint && receipt && <PrintReceipt receipt={receipt} onClose={() => setShowPrint(false)} />}

      {scanning && <BarcodeScanner onDetected={onScan} onClose={() => setScanning(false)} />}
    </AppShell>
  )
}
