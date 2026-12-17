import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET() {
  const me = await getSessionUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const [todaySales, todayAgg, totalCustomers, lowItems, pendingSync] = await Promise.all([
    db.sale.findMany({
      where: { createdAt: { gte: startOfDay } },
      include: { user: { select: { name: true } }, lines: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    db.sale.aggregate({ where: { createdAt: { gte: startOfDay } }, _sum: { total: true }, _count: true }),
    db.customer.count(),
    db.item.count({ where: { active: true, stock: { lte: 3 } } }),
    db.sale.count({ where: { status: { not: 'SYNCED' } } }),
  ])

  const itemCount = await db.item.count({ where: { active: true } })
  const lastSync = await db.appSetting.findUnique({ where: { key: 'qb_last_sync' } })

  return NextResponse.json({
    todayTotal: todayAgg._sum.total || 0,
    todayCount: todayAgg._count || 0,
    totalCustomers,
    itemCount,
    lowItems,
    pendingSync,
    lastSync: lastSync?.value || null,
    recent: todaySales,
  })
}
