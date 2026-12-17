import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

/**
 * Auth: named users, scrypt password hashes, HMAC-signed session cookies.
 * Secrets come from the environment (APP_SECRET) — never hardcoded.
 */

const SECRET = process.env.APP_SECRET || 'dev-only-insecure-secret-change-me'
export const SESSION_COOKIE = 'inv_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

// ─── Passwords ───

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}

// ─── Sessions ───

interface SessionPayload {
  uid: string
  role: string
  exp: number
}

function sign(data: string): string {
  return createHmac('sha256', SECRET).update(Buffer.from(data)).digest('base64url')
}

export function createSessionToken(uid: string, role: string): string {
  const payload: SessionPayload = { uid, role, exp: Date.now() + SESSION_TTL_MS }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body)}`
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = Buffer.from(sign(body))
  const received = Buffer.from(sig)
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as SessionPayload
    if (!payload.uid || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export interface SessionUser {
  uid: string
  role: string
  name: string
  username: string
}

/** Read the current session user from the request cookies (route handlers). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies()
  const payload = verifySessionToken(jar.get(SESSION_COOKIE)?.value)
  if (!payload) return null
  const { db } = await import('./db')
  const user = await db.user.findUnique({ where: { id: payload.uid } })
  if (!user || !user.active) return null
  return { uid: user.id, role: user.role, name: user.name, username: user.username }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  }
}
