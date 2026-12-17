'use client'

import AppShell, { useMe } from '@/components/AppShell'
import { useCallback, useEffect, useState } from 'react'

interface QbSettings {
  wcUsername: string
  hasPassword: boolean
  incomeAccount: string
  itemSync: boolean
  lastSync: string | null
  lastError: string | null
  queue: { pendingCustomers: number; pendingItems: number; pendingSales: number }
}

export default function QuickBooksPage() {
  const { me } = useMe()
  const [s, setS] = useState<QbSettings | null>(null)
  const [f, setF] = useState({ wcUsername: '', wcPassword: '', incomeAccount: '' })
  const [itemSync, setItemSync] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        setS(d)
        setItemSync(d.itemSync)
        setF((p) => ({ ...p, wcUsername: d.wcUsername || '', incomeAccount: d.incomeAccount || '' }))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (me && me.role !== 'ADMIN') {
    return (
      <AppShell>
        <p className="text-slate-500 text-sm">Only admins manage the QuickBooks connection.</p>
      </AppShell>
    )
  }

  const save = async () => {
    setErr('')
    setMsg('')
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wcUsername: f.wcUsername,
          wcPassword: f.wcPassword || undefined,
          incomeAccount: f.incomeAccount,
          itemSync,
        }),
      })
      if (!res.ok) throw new Error('Save failed')
      setF((p) => ({ ...p, wcPassword: '' }))
      setMsg('Saved. Web Connector credentials updated.')
      load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    }
  }

  return (
    <AppShell>
      <h2 className="text-sm font-semibold text-slate-400 mb-3">QuickBooks Desktop sync</h2>

      {/* Status */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4">
        <div className="grid grid-cols-3 gap-2 text-center mb-3">
          <div>
            <p className="text-xl font-bold text-white">{s?.queue.pendingSales ?? '…'}</p>
            <p className="text-[11px] text-slate-500">sales queued</p>
          </div>
          <div>
            <p className="text-xl font-bold text-white">{s?.queue.pendingCustomers ?? '…'}</p>
            <p className="text-[11px] text-slate-500">customers queued</p>
          </div>
          <div>
            <p className="text-xl font-bold text-white">{s?.queue.pendingItems ?? '…'}</p>
            <p className="text-[11px] text-slate-500">items queued</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 text-center">
          {s?.lastSync ? `Last completed sync: ${new Date(s.lastSync).toLocaleString()}` : 'No sync completed yet'}
        </p>
        {s?.lastError && <p className="text-xs text-red-400 text-center mt-1.5">{s.lastError}</p>}
      </div>

      {/* Setup steps */}
      <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 mb-4 text-xs text-slate-300 space-y-2">
        <p className="font-semibold text-slate-200">One-time setup on the Windows PC with QuickBooks Desktop:</p>
        <p>
          <b>Step 1.</b> Set a connector username + password below and press Save.
        </p>
        <p>
          <b>Step 2.</b> Download the{' '}
          <a href="/api/qbwc/qwc-file" className="text-emerald-400 underline">
            PixelWire-Inventory-Sync.qwc
          </a>{' '}
          file on that PC.
        </p>
        <p>
          <b>Step 3.</b> Open <b>QuickBooks Web Connector</b> (comes free with QuickBooks Desktop) → Add an existing application
          → pick the .qwc file → enter the connector password from Step 1.
        </p>
        <p>
          <b>Step 4.</b> Tick the app in Web Connector and press <b>Update</b>. Leave &quot;Run every 10 minutes&quot; on for automatic
          syncing while QuickBooks is open.
        </p>
        <p className="text-slate-500">
          The connector talks to this app over HTTPS, so QuickBooks must be able to reach this site from that PC.
        </p>
      </div>

      {/* Connector credentials */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 mb-4">
        <h3 className="text-sm font-semibold text-slate-300">Web Connector credentials</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Connector username</label>
          <input
            value={f.wcUsername}
            onChange={(e) => setF((p) => ({ ...p, wcUsername: e.target.value }))}
            placeholder="e.g. qb-connector"
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Connector password {s?.hasPassword ? '(leave blank to keep current)' : '*'}
          </label>
          <input
            type="password"
            value={f.wcPassword}
            onChange={(e) => setF((p) => ({ ...p, wcPassword: e.target.value }))}
            placeholder="••••••••"
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">QuickBooks income account for items</label>
          <input
            value={f.incomeAccount}
            onChange={(e) => setF((p) => ({ ...p, incomeAccount: e.target.value }))}
            placeholder='Default "Sales" — must exist in your QuickBooks chart of accounts'
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input type="checkbox" checked={itemSync} onChange={(e) => setItemSync(e.target.checked)} className="accent-emerald-500" />
          Also create items in QuickBooks (turn off if you prefer matching existing items manually)
        </label>
        {msg && <p className="text-emerald-400 text-sm">{msg}</p>}
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button onClick={save} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg py-3 transition">
          Save QuickBooks settings
        </button>
      </div>

      <p className="text-xs text-slate-600">
        Sales, customers and items are pushed automatically whenever the Web Connector syncs — QuickBooks Desktop must be
        open on the PC for data to flow.
      </p>
    </AppShell>
  )
}
