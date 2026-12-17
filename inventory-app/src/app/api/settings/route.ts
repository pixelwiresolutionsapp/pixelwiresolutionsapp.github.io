import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hashPassword } from '@/lib/auth'
import { getSetting, setSetting } from '@/lib/qb-sync'

export async function GET() {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [wcUsername, incomeAccount, itemSync, lastSync, lastError, ownerId] = await Promise.all([
    getSetting('wc_username'),
    getSetting('qb_income_account'),
    getSetting('qb_item_sync'),
    getSetting('qb_last_sync'),
    getSetting('qb_last_error'),
    getSetting('qb_owner_id'),
  ])

  const [pendingCustomers, pendingItems, pendingSales] = await Promise.all([
    db.customer.count({ where: { qbStatus: 'PENDING' } }),
    db.item.count({ where: { qbStatus: 'PENDING', active: true } }),
    db.sale.count({ where: { status: 'PENDING' } }),
  ])

  return NextResponse.json({
    wcUsername: wcUsername || '',
    hasPassword: Boolean((await db.appSetting.findUnique({ where: { key: 'wc_password' } }))?.value),
    incomeAccount: incomeAccount || 'Sales',
    itemSync: itemSync !== 'OFF',
    lastSync,
    lastError,
    hasCertificate: Boolean(ownerId),
    queue: { pendingCustomers, pendingItems, pendingSales },
  })
}

export async function POST(req: NextRequest) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await req.json()
    if (typeof body.wcUsername === 'string' && body.wcUsername.trim()) {
      await setSetting('wc_username', body.wcUsername.trim())
    }
    if (typeof body.wcPassword === 'string' && body.wcPassword) {
      await setSetting('wc_password', hashPassword(body.wcPassword))
    }
    if (typeof body.incomeAccount === 'string' && body.incomeAccount.trim()) {
      await setSetting('qb_income_account', body.incomeAccount.trim())
    }
    if (typeof body.itemSync === 'boolean') {
      await setSetting('qb_item_sync', body.itemSync ? 'ON' : 'OFF')
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Save failed' }, { status: 400 })
  }
}
