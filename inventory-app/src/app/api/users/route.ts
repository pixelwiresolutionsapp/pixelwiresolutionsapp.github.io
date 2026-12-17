import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hashPassword } from '@/lib/auth'

export async function GET() {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const users = await db.user.findMany({
    select: { id: true, username: true, name: true, role: true, active: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ users })
}

export async function POST(req: NextRequest) {
  const me = await getSessionUser()
  if (!me || me.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { username, name, password, role } = await req.json()
    if (!username || !name || !password) {
      return NextResponse.json({ error: 'username, name and password are required' }, { status: 400 })
    }
    const exists = await db.user.findUnique({ where: { username: String(username).trim().toLowerCase() } })
    if (exists) return NextResponse.json({ error: 'That username is taken' }, { status: 409 })
    const user = await db.user.create({
      data: {
        username: String(username).trim().toLowerCase(),
        name: String(name).trim(),
        passwordHash: hashPassword(String(password)),
        role: role === 'ADMIN' ? 'ADMIN' : 'STAFF',
      },
      select: { id: true, username: true, name: true, role: true, active: true },
    })
    return NextResponse.json({ user })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
