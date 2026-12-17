import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

/** Quick lookup by barcode (or name fallback) for the scanner. */
export async function GET(req: NextRequest) {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const code = (searchParams.get('code') || '').trim()
  if (!code) return NextResponse.json({ error: 'code required' }, { status: 400 })
  const item = await db.item.findFirst({
    where: { active: true, OR: [{ barcode: code }, { sku: code }, { name: { contains: code } }] },
  })
  return NextResponse.json({ item })
}
