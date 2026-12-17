import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const body = await req.json()
    const data: Record<string, unknown> = {}
    for (const k of ['name', 'email', 'phone', 'address', 'city', 'country', 'shipTo', 'notes'] as const) {
      if (body[k] !== undefined) data[k] = body[k] === null || body[k] === '' ? null : String(body[k]).trim()
    }
    if (!data.name && body.name !== undefined) return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 })
    const customer = await db.customer.update({ where: { id }, data })
    // Name changed → re-sync to QuickBooks so the customer record matches
    if (data.name && customer.qbStatus === 'SYNCED') {
      await db.customer.update({ where: { id }, data: { qbStatus: 'PENDING' } })
    }
    return NextResponse.json({ customer })
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 400 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const used = await db.sale.count({ where: { customerId: id } })
    if (used > 0) return NextResponse.json({ error: 'Customer has sales recorded — cannot delete' }, { status: 409 })
    await db.customer.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Delete failed' }, { status: 400 })
  }
}
