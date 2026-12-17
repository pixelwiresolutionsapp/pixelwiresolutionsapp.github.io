import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

const STORE_API = process.env.STORE_API_URL || 'https://temporary-snappy-beryl-va7pr0z.vercel.app'

interface StoreProduct {
  id: string
  name: string
  price: number
  description?: string | null
  model?: string | null
  category?: { name?: string } | { name: string } | null
  brand?: { name?: string } | { name: string } | null
  images?: unknown
}

function pickName(x: unknown): string | null {
  if (x && typeof x === 'object' && 'name' in (x as Record<string, unknown>)) {
    return String((x as Record<string, unknown>).name)
  }
  return null
}

/**
 * Admin: import the product catalog from the PixelWire online store API.
 * Existing imports are refreshed (name/price/category) — stock stays local.
 */
export async function POST(_req: NextRequest) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const res = await fetch(`${STORE_API}/api/products`, {
      headers: { Accept: 'application/json', 'User-Agent': 'PixelWireInventory/1.0' },
      cache: 'no-store',
    })
    if (!res.ok) return NextResponse.json({ error: `Store API returned ${res.status}` }, { status: 502 })
    const payload = (await res.json()) as { products?: StoreProduct[] } | StoreProduct[]
    const products = Array.isArray(payload) ? payload : payload.products || []

    let created = 0
    let updated = 0
    for (const p of products) {
      const category = pickName(p.category) || pickName(p.brand) || 'Store'
      const existing = await db.item.findUnique({ where: { storeProductId: p.id } })
      if (existing) {
        await db.item.update({
          where: { id: existing.id },
          data: {
            name: p.name,
            price: Number(p.price) || existing.price,
            description: p.description || existing.description,
            category,
            sku: p.model ? String(p.model).trim() : existing.sku,
          },
        })
        updated++
      } else {
        await db.item.create({
          data: {
            name: p.name,
            price: Number(p.price) || 0,
            description: p.description || null,
            category,
            sku: p.model ? String(p.model).trim() : null,
            source: 'STORE',
            storeProductId: p.id,
            stock: 0,
          },
        })
        created++
      }
    }
    return NextResponse.json({ ok: true, created, updated, total: products.length })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Import failed — is the store API reachable?' },
      { status: 502 }
    )
  }
}
