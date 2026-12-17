'use client'

import AppShell, { useMe } from '@/components/AppShell'
import { useCallback, useEffect, useState } from 'react'

interface User {
  id: string
  username: string
  name: string
  role: string
  active: boolean
}

export default function UsersPage() {
  const { me } = useMe()
  const [users, setUsers] = useState<User[]>([])
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    fetch('/api/users')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUsers(d?.users || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (me && me.role !== 'ADMIN') {
    return (
      <AppShell>
        <p className="text-slate-500 text-sm">Only admins can manage users.</p>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-400">App users</h2>
        <button
          onClick={() => setAdding(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-xl px-4 py-2 transition"
        >
          + User
        </button>
      </div>
      {msg && <p className="text-emerald-400 text-sm mb-3">{msg}</p>}
      {err && <p className="text-red-400 text-sm mb-3">{err}</p>}

      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-medium">
                {u.name} {!u.active && <span className="text-slate-600">(inactive)</span>}
              </p>
              <p className="text-xs text-slate-500">@{u.username}</p>
            </div>
            <span className={`text-[11px] rounded-full px-2 py-0.5 border ${u.role === 'ADMIN' ? 'text-emerald-400 border-emerald-500/30' : 'text-slate-400 border-slate-600/40'}`}>
              {u.role}
            </span>
            {me && u.id !== me.id && (
              <button
                onClick={async () => {
                  setErr('')
                  const res = await fetch(`/api/users/${u.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ active: !u.active }),
                  })
                  if (!res.ok) {
                    const d = await res.json().catch(() => ({}))
                    setErr(d.error || 'Failed')
                  }
                  load()
                }}
                className="text-xs text-slate-400 hover:text-white underline"
              >
                {u.active ? 'Disable' : 'Enable'}
              </button>
            )}
          </li>
        ))}
      </ul>

      {adding && (
        <AddUserDialog
          onClose={() => setAdding(false)}
          onDone={(m) => {
            setAdding(false)
            setMsg(m)
            load()
          }}
        />
      )}
    </AppShell>
  )
}

function AddUserDialog({ onClose, onDone }: { onClose: () => void; onDone: (m: string) => void }) {
  const [f, setF] = useState({ name: '', username: '', password: '', role: 'STAFF' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))

  const submit = async () => {
    setErr('')
    setBusy(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed')
      onDone(`${f.name} can now sign in`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold text-white mb-4">Add user</h3>
        <div className="space-y-3">
          {(['name', 'username', 'password'] as const).map((k) => (
            <div key={k}>
              <label className="block text-xs text-slate-400 mb-1 capitalize">{k} *</label>
              <input
                type={k === 'password' ? 'password' : 'text'}
                value={f[k]}
                onChange={(e) => set(k, e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs text-slate-400 mb-1">Role</label>
            <select
              value={f.role}
              onChange={(e) => set('role', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white"
            >
              <option value="STAFF">Staff — record sales, manage stock &amp; customers</option>
              <option value="ADMIN">Admin — also manages users and QuickBooks</option>
            </select>
          </div>
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <button
            onClick={submit}
            disabled={busy || !f.name || !f.username || !f.password}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
          >
            {busy ? 'Creating…' : 'Create user'}
          </button>
        </div>
      </div>
    </div>
  )
}
