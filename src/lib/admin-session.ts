import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Signed admin session tokens (HMAC-SHA256).
 *
 * Format: base64url(JSON payload) + '.' + base64url(signature)
 * The signing key comes from the SESSION_SECRET environment variable —
 * never hardcoded, never committed.
 *
 * Payload: { exp: <expiry epoch ms> }
 */

const SESSION_TTL_MS = 8 * 60 * 60 * 1000 // 8 hours

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString('base64url')
}

function secretKey(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret) {
    throw new Error(
      'SESSION_SECRET is not set. Add it in Vercel → Settings → Environment ' +
        'Variables (a long random string). Sessions cannot be signed without it.'
    )
  }
  return secret
}

function sign(payload: string, secret: string): string {
  return b64url(createHmac('sha256', secret).update(payload).digest())
}

export function createSessionToken(): string {
  const payload = JSON.stringify({ exp: Date.now() + SESSION_TTL_MS })
  const body = b64url(payload)
  return `${body}.${sign(body, secretKey())}`
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token || !token.includes('.')) return false
  const [body, sig] = token.split('.')
  if (!body || !sig) return false
  try {
    const secret = secretKey()
    const expected = Buffer.from(sign(body, secret))
    const received = Buffer.from(sig)
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      return false
    }
    const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as { exp?: number }
    return typeof data.exp === 'number' && data.exp > Date.now()
  } catch {
    return false
  }
}
