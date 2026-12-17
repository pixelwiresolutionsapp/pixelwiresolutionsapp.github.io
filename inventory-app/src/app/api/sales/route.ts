import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const take = Math.min(200, Number(searchParams.get('take')) || 50)
  const sales = await db.sale.findMany({
    orderBy: { createdAt: 'desc' },
    take,
    include: {
      customer: { select: { id: true, name: true, phone: true, address: true, city: true, shipTo: true } },
      user: { select: { id: true, name: true } },
      lines: true,
    },
  })
  return NextResponse.json({ sales })
}

export async function POST(req: NextRequest) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await req.json()
    const rawLines = Array.isArray(body.lines) ? body.lines : []

    if (rawLines.length === 0) {
      return NextResponse.json({ error: 'Add at least one item to the sale' }, { status: 400 })
    }

    /*
     * Customer handling. Two ways to attach a customer to a sale:
     *   customerId — link an already-saved customer
     *   customer   — inline details typed straight into the sale
     *                { name, phone, email, address, city, country, shipTo }
     * Inline details reuse an existing customer when the name matches
     * (case-insensitive), otherwise a new customer record is created and
     * queued for QuickBooks exactly like the Customers screen does.
     * Resolution runs AFTER stock validation so a rejected sale never
     * leaves an orphan customer behind.
     */
    const inline =
      body.customer && typeof body.customer === 'object' && String(body.customer.name || '').trim()
        ? body.customer
        : null
    let customerId: string | null = body.customerId ? String(body.customerId) : null
    let reusedCustomer = false

    // Load and validate all items first
    const ids = rawLines.map((l: { itemId: string }) => String(l.itemId))
    const items = await db.item.findMany({ where: { id: { in: ids } } })
    const itemMap = new Map(items.map((i) => [i.id, i]))

    const lines = rawLines.map((l: { itemId: string; qty: number; unitPrice?: number }) => {
      const item = itemMap.get(String(l.itemId))
      if (!item) throw new Error('An item in this sale no longer exists')
      const qty = Math.trunc(Number(l.qty))
      if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantities must be at least 1')
      const unitPrice = l.unitPrice != null ? Number(l.unitPrice) : item.price
      return { item, qty, unitPrice }
    })

    const shortages = lines
      .filter((l: { item: { stock: number; name: string }; qty: number }) => l.item.stock < l.qty)
      .map((l: { item: { stock: number; name: string }; qty: number }) => `${l.item.name} (have ${l.item.stock})`)
    if (shortages.length > 0) {
      return NextResponse.json(
        { error: `Not enough stock for: ${shortages.join(', ')}. Adjust inventory first if you counted differently.` },
        { status: 409 }
      )
    }

    const total = lines.reduce((sum: number, l: { qty: number; unitPrice: number }) => sum + l.qty * l.unitPrice, 0)

    // Resolve the customer only once the sale can actually happen
    if (!customerId && inline) {
      const name = String(inline.name).trim()
      // SQLite string filters are case-sensitive, so match by name in code
      const all = await db.customer.findMany({ select: { id: true, name: true }, orderBy: { createdAt: 'asc' } })
      const existing = all.find((c) => c.name.toLowerCase() === name.toLowerCase())
      if (existing) {
        customerId = existing.id
        reusedCustomer = true
      } else {
        const created = await db.customer.create({
          data: {
            name,
            email: inline.email ? String(inline.email).trim() : null,
            phone: inline.phone ? String(inline.phone).trim() : null,
            address: inline.address ? String(inline.address).trim() : null,
            city: inline.city ? String(inline.city).trim() : null,
            country: inline.country ? String(inline.country).trim() : 'Jamaica',
            shipTo: inline.shipTo ? String(inline.shipTo).trim() : null,
          },
        })
        customerId = created.id
      }
    }

    const sale = await db.$transaction(async (tx) => {
      const max = await tx.sale.aggregate({ _max: { number: true } })
      const number = (max._max.number || 0) + 1
      const created = await tx.sale.create({
        data: {
          number,
          customerId,
          userId: me.uid,
          total: Math.round(total * 100) / 100,
          status: 'PENDING',
          lines: {
            create: lines.map((l: { item: { id: string; name: string }; qty: number; unitPrice: number }) => ({
              itemId: l.item.id,
              nameSnap: l.item.name,
              qty: l.qty,
              unitPrice: l.unitPrice,
              lineTotal: Math.round(l.qty * l.unitPrice * 100) / 100,
            })),
          },
        },
        include: { lines: true },
      })
      for (const l of lines) {
        await tx.item.update({ where: { id: l.item.id }, data: { stock: { decrement: l.qty } } })
        await tx.stockMove.create({
          data: {
            itemId: l.item.id,
            delta: -l.qty,
            reason: 'SALE',
            saleId: created.id,
            userId: me.uid,
            note: `Sale #${number}`,
          },
        })
      }
      return created
    })

    return NextResponse.json({ sale, customerLinked: customerId ? { id: customerId, reused: reusedCustomer } : null })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not record sale' },
      { status: 400 }
    )
  }
}
