import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hashPassword } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const body = await req.json()
    const data: Record<string, unknown> = {}
    if (typeof body.name === 'string') data.name = body.name.trim()
    if (typeof body.role === 'string') data.role = body.role === 'ADMIN' ? 'ADMIN' : 'STAFF'
    if (typeof body.active === 'boolean') data.active = body.active
    if (typeof body.password === 'string' && body.password) data.passwordHash = hashPassword(body.password)
    if (me.uid === id && data.active === false) {
      return NextResponse.json({ error: 'You cannot deactivate yourself' }, { status: 400 })
    }
    const user = await db.user.update({ where: { id }, data, select: { id: true, username: true, name: true, role: true, active: true } })
    return NextResponse.json({ user })
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 400 })
  }
}
