import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') || '').trim().toLowerCase()
  const lowOnly = searchParams.get('low') === '1'

  const items = await db.item.findMany({
    where: {
      active: true,
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { sku: { contains: q } },
              { barcode: { contains: q } },
              { category: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { name: 'asc' },
  })

  const filtered = lowOnly ? items.filter((i) => i.stock <= i.lowStockThreshold) : items
  return NextResponse.json({ items: filtered })
}

export async function POST(req: NextRequest) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await req.json()
    const name = String(body.name || '').trim()
    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

    const barcode = body.barcode ? String(body.barcode).trim() : null
    if (barcode) {
      const dup = await db.item.findUnique({ where: { barcode } })
      if (dup) return NextResponse.json({ error: 'That barcode is already on another item' }, { status: 409 })
    }

    const item = await db.item.create({
      data: {
        name,
        sku: body.sku ? String(body.sku).trim() : null,
        barcode,
        price: Number(body.price) || 0,
        description: body.description ? String(body.description) : null,
        category: body.category ? String(body.category).trim() : null,
        lowStockThreshold: Number.isFinite(Number(body.lowStockThreshold)) ? Number(body.lowStockThreshold) : 3,
        stock: Number.isFinite(Number(body.stock)) ? Math.max(0, Math.trunc(Number(body.stock))) : 0,
        source: 'MANUAL',
      },
    })
    if (item.stock > 0) {
      await db.stockMove.create({
        data: { itemId: item.id, delta: item.stock, reason: 'INIT', userId: me.uid, note: 'Initial stock' },
      })
    }
    return NextResponse.json({ item })
  } catch {
    return NextResponse.json({ error: 'Could not create item' }, { status: 400 })
  }
}
