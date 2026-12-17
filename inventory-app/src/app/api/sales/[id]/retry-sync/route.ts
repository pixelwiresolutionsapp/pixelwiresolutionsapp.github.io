import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

/** Re-queue a failed sale for QuickBooks sync. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const sale = await db.sale.update({
      where: { id },
      data: { status: 'PENDING', qbError: null },
    })
    return NextResponse.json({ sale })
  } catch {
    return NextResponse.json({ error: 'Retry failed' }, { status: 400 })
  }
}
