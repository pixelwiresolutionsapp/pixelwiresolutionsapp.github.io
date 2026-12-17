import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json()
    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 })
    }
    const user = await db.user.findUnique({ where: { username: String(username).trim().toLowerCase() } })
    if (!user || !user.active || !verifyPassword(String(password), user.passwordHash)) {
      return NextResponse.json({ error: 'Wrong username or password' }, { status: 401 })
    }
    const token = createSessionToken(user.id, user.role)
    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, username: user.username, role: user.role },
    })
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions())
    return res
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
