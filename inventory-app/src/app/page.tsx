'use client'

import AppShell from '@/components/AppShell'
import Link from 'next/link'
import { useEffect, useState } from 'react'

interface Stats {
  todayTotal: number
  todayCount: number
  totalCustomers: number
  itemCount: number
  lowItems: number
  pendingSync: number
  lastSync: string | null
  recent: {
    id: string
    number: number
    total: number
    status: string
    createdAt: string
    user: { name: string }
    lines: { id: string; nameSnap: string; qty: number }[]
  }[]
}

const money = (n: number) => `$${n.toLocaleString('en-JM', { minimumFractionDigits: 2 })}`

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => {})
  }, [])

  return (
    <AppShell>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Sales today</p>
          <p className="text-2xl font-bold text-white mt-1">{stats ? money(stats.todayTotal) : '…'}</p>
          <p className="text-xs text-slate-500 mt-1">{stats ? `${stats.todayCount} sale${stats.todayCount === 1 ? '' : 's'}` : ''}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Waiting for QuickBooks</p>
          <p className={`text-2xl font-bold mt-1 ${(stats?.pendingSync || 0) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {stats?.pendingSync ?? '…'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats?.lastSync ? `Last sync ${new Date(stats.lastSync).toLocaleString()}` : 'Not synced yet'}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Items tracked</p>
          <p className="text-2xl font-bold text-white mt-1">{stats?.itemCount ?? '…'}</p>
          <p className="text-xs text-slate-500 mt-1">{stats?.totalCustomers ?? '…'} customers</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Low stock</p>
          <p className={`text-2xl font-bold mt-1 ${(stats?.lowItems || 0) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {stats?.lowItems ?? '…'}
          </p>
          <p className="text-xs text-slate-500 mt-1">items at or under 3</p>
        </div>
      </div>

      <Link
        href="/new-sale"
        className="block w-full bg-emerald-600 hover:bg-emerald-500 text-white text-center font-semibold rounded-2xl py-4 mb-6 transition"
      >
        + Record a sale
      </Link>

      <h2 className="text-sm font-semibold text-slate-400 mb-2">Today&apos;s activity</h2>
      {!stats || stats.recent.length === 0 ? (
        <p className="text-slate-600 text-sm">No sales recorded yet today.</p>
      ) : (
        <ul className="space-y-2">
          {stats.recent.map((s) => (
            <li key={s.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-white">#{s.number} · {s.user.name}</span>
                <span className="text-white font-semibold">{money(s.total)}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {s.lines.map((l) => `${l.qty}× ${l.nameSnap}`).join(', ')}
              </div>
              <div className="text-xs mt-1">
                <span className={s.status === 'SYNCED' ? 'text-emerald-400' : s.status === 'FAILED' ? 'text-red-400' : 'text-amber-400'}>
                  {s.status === 'SYNCED' ? 'In QuickBooks' : s.status === 'FAILED' ? 'Sync failed' : 'Queued for QuickBooks'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  )
}
