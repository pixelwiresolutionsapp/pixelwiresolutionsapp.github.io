import { NextRequest, NextResponse } from 'next/server'
import { verifySessionToken, SESSION_COOKIE } from '@/lib/auth'

/**
 * Guards the JSON APIs. Pages render their shell (HTTP 200) and redirect
 * client-side — all data lives behind these guarded endpoints.
 * Public: login API and the QuickBooks Web Connector SOAP endpoint
 * (which has its own credential check inside).
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (!pathname.startsWith('/api/')) return NextResponse.next()

  if (pathname === '/api/auth/login' || pathname.startsWith('/api/qbwc')) {
    return NextResponse.next()
  }

  if (verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next()
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export const config = {
  matcher: ['/api/:path*'],
  runtime: 'nodejs',
}
