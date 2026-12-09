import { NextRequest, NextResponse } from 'next/server'
import { cors, corsPreflight, getAllowedOrigin } from '@/lib/cors'
import { verifySessionToken } from '@/lib/admin-session'

/**
 * Middleware — CORS + admin authentication.
 *
 * Rules:
 *  1. CORS preflight handled for all /api/* routes.
 *  2. ALL /api/admin/* routes (except login + forgot-password) require a
 *     valid signed session cookie.
 *  3. ALL write methods (POST/PUT/PATCH/DELETE) on other /api/* routes
 *     require a valid signed session cookie — EXCEPT public endpoints:
 *       • POST /api/orders            (customer checkout)
 *       • POST /api/admin/login       (authentication itself)
 *       • POST /api/admin/forgot-password (password reset relay)
 *  4. GET requests stay public (storefront reads products, categories, …).
 */

const PUBLIC_WRITE_PATHS = new Set([
  '/api/admin/login',
  '/api/admin/forgot-password',
  '/api/orders',
])

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const origin = getAllowedOrigin(req)

  // Handle CORS preflight for all API routes
  if (req.method === 'OPTIONS' && pathname.startsWith('/api/')) {
    return corsPreflight(req)
  }

  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
  const needsAuth =
    (pathname.startsWith('/api/admin/') &&
      pathname !== '/api/admin/login' &&
      pathname !== '/api/admin/forgot-password') ||
    (isWrite && !PUBLIC_WRITE_PATHS.has(pathname))

  if (needsAuth && !verifySessionToken(req.cookies.get('admin_token')?.value)) {
    const response = NextResponse.json(
      { error: 'Unauthorized — admin session required' },
      { status: 401 }
    )
    return cors(response, origin)
  }

  // Add CORS headers to all API responses
  const response = NextResponse.next()
  if (pathname.startsWith('/api/')) {
    return cors(response, origin)
  }

  return response
}

export const config = {
  matcher: ['/api/:path*'],
  runtime: 'nodejs',
}
