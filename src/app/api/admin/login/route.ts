import { NextRequest, NextResponse } from 'next/server'
import { cors, getAllowedOrigin } from '@/lib/cors'
import { createSessionToken } from '@/lib/admin-session'

// Admin login endpoint — verifies password and issues a signed session cookie.
// Both ADMIN_PASSWORD and SESSION_SECRET come ONLY from the environment.

export async function POST(req: NextRequest) {
  const origin = getAllowedOrigin(req)

  try {
    const { password } = await req.json()

    if (!password) {
      const response = NextResponse.json({ error: 'Password is required' }, { status: 400 })
      return cors(response, origin)
    }

    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
    if (!ADMIN_PASSWORD) {
      const response = NextResponse.json(
        { error: 'Server not configured: ADMIN_PASSWORD env var is missing' },
        { status: 500 }
      )
      return cors(response, origin)
    }

    if (password === ADMIN_PASSWORD) {
      let token: string
      try {
        token = createSessionToken()
      } catch {
        const response = NextResponse.json(
          { error: 'Server not configured: SESSION_SECRET env var is missing' },
          { status: 500 }
        )
        return cors(response, origin)
      }

      // Determine if this is a cross-origin request (from GitHub Pages)
      // Cross-origin requires SameSite=None; Secure
      const isCrossOrigin = origin && origin !== `https://${req.headers.get('host')}`
      const cookieSameSite = isCrossOrigin ? 'None' : 'Lax'
      const cookieSecure = isCrossOrigin ? '; Secure' : ''

      const response = NextResponse.json({ success: true, token }, { status: 200 })
      response.headers.set(
        'Set-Cookie',
        `admin_token=${token}; Path=/; HttpOnly; SameSite=${cookieSameSite}${cookieSecure}; Max-Age=28800`
      )
      return cors(response, origin)
    }

    const response = NextResponse.json({ error: 'Invalid password' }, { status: 401 })
    return cors(response, origin)
  } catch {
    const response = NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    return cors(response, origin)
  }
}

// Handle CORS preflight
export async function OPTIONS(req: NextRequest) {
  const { corsPreflight } = await import('@/lib/cors')
  return corsPreflight(req)
}
