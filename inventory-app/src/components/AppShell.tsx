'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export interface Me {
  id: string
  name: string
  username: string
  role: string
}

const TABS = [
  { href: '/', label: 'Today', icon: '◧' },
  { href: '/new-sale', label: 'Sell', icon: '🛒' },
  { href: '/inventory', label: 'Stock', icon: '▤' },
  { href: '/customers', label: 'Customers', icon: '☺' },
  { href: '/sales', label: 'History', icon: '≡' },
]

export function useMe() {
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d?.user || null))
      .catch(() => setMe(null))
      .finally(() => setLoading(false))
  }, [])
  return { me, loading }
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { me, loading } = useMe()

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Loading…
      </div>
    )
  }

  if (!me) {
    if (pathname !== '/login') {
      router.replace('/login')
    }
    return null
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
  }

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pixelwire-logo.png"
              alt="PixelWire Solutions"
              className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
            />
            <span className="min-w-0">
              <span className="block text-white font-bold leading-tight truncate">
                PixelWire <span className="text-sky-400">Solutions</span>
              </span>
              <span className="block text-[10px] text-slate-500 leading-tight">Inventory &amp; Sales</span>
            </span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-400 hidden sm:inline">
              {me.name} <span className="text-slate-600">·</span>{' '}
              <span className={me.role === 'ADMIN' ? 'text-emerald-400' : 'text-slate-500'}>{me.role}</span>
            </span>
            {me.role === 'ADMIN' && (
              <Link href="/users" className="text-slate-400 hover:text-white">
                Users
              </Link>
            )}
            {me.role === 'ADMIN' && (
              <Link href="/quickbooks" className="text-slate-400 hover:text-white">
                QuickBooks
              </Link>
            )}
            <button onClick={logout} className="text-slate-400 hover:text-white">
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 pb-24">{children}</main>

      {/* Bottom nav (mobile-first) */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800">
        <div className="max-w-3xl mx-auto flex">
          {TABS.map((t) => {
            const active = pathname === t.href
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex-1 flex flex-col items-center py-2.5 text-[11px] transition ${
                  active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <span className="text-lg leading-none mb-0.5">{t.icon}</span>
                {t.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
