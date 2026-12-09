import { NextRequest, NextResponse } from 'next/server'
import { cors, getAllowedOrigin } from '@/lib/cors'
import { verifySessionToken } from '@/lib/admin-session'

// Verify admin session token (signed, HMAC-SHA256)
export async function GET(req: NextRequest) {
  const origin = getAllowedOrigin(req)
  const token = req.cookies.get('admin_token')?.value

  if (verifySessionToken(token)) {
    const response = NextResponse.json({ authenticated: true })
    return cors(response, origin)
  }

  const response = NextResponse.json({ authenticated: false }, { status: 401 })
  return cors(response, origin)
}

// Handle CORS preflight
export async function OPTIONS(req: NextRequest) {
  const { corsPreflight } = await import('@/lib/cors')
  return corsPreflight(req)
}
