import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

/** Adjust stock: {"mode":"set"|"add", "quantity":N, "note":"..."} */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const body = await req.json()
    const item = await db.item.findUnique({ where: { id } })
    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })

    let delta = 0
    let newStock = item.stock
    const qty = Math.trunc(Number(body.quantity))
    if (!Number.isFinite(qty)) return NextResponse.json({ error: 'Quantity must be a number' }, { status: 400 })

    if (body.mode === 'set') {
      newStock = Math.max(0, qty)
      delta = newStock - item.stock
    } else if (body.mode === 'add') {
      delta = qty
      newStock = Math.max(0, item.stock + qty)
    } else {
      return NextResponse.json({ error: 'mode must be set or add' }, { status: 400 })
    }

    const [updated] = await db.$transaction([
      db.item.update({ where: { id }, data: { stock: newStock } }),
      db.stockMove.create({
        data: {
          itemId: id,
          delta,
          reason: delta > 0 ? 'RESTOCK' : 'ADJUST',
          userId: me.uid,
          note: body.note ? String(body.note) : null,
        },
      }),
    ])
    return NextResponse.json({ item: updated })
  } catch {
    return NextResponse.json({ error: 'Adjustment failed' }, { status: 400 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    // Soft-delete keeps sale history intact
    await db.item.update({ where: { id }, data: { active: false } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Delete failed' }, { status: 400 })
  }
}
