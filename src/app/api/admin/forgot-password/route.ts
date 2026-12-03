import { NextRequest, NextResponse } from 'next/server'
import { cors, getAllowedOrigin } from '@/lib/cors'
import { db } from '@/lib/db'

// The ONLY address this route will ever email — the admin recovery inbox.
const RECOVERY_EMAIL = 'pixelwiresolutions@yahoo.com'

type SettingsRow = { key: string; value: string }

async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.$queryRawUnsafe<SettingsRow[]>(
    'SELECT key, value FROM admin_settings'
  )
  return Object.fromEntries(rows.map(r => [r.key, r.value]))
}

function smtpConfigured(s: Record<string, string>): boolean {
  return Boolean(s.smtp_host && s.smtp_user && s.smtp_pass)
}

// Diagnostics: is the server-side relay configured? (No secrets returned.)
export async function GET(req: NextRequest) {
  const origin = getAllowedOrigin(req)
  let configured = false
  try {
    configured = smtpConfigured(await getSettings())
  } catch {}
  return cors(NextResponse.json({ configured, recoveryEmail: RECOVERY_EMAIL }), origin)
}

// Send the password reset email. The client generates the code and verifies
// it locally; this route is only a relay to the recovery inbox.
export async function POST(req: NextRequest) {
  const origin = getAllowedOrigin(req)
  try {
    const body = await req.json().catch(() => null)
    const subject = String(body?.subject || 'PixelWire Admin — Password Reset Code').slice(0, 160)
    const message = String(body?.message || '').slice(0, 4000)
    if (!message) {
      return cors(NextResponse.json({ success: false, reason: 'bad_request' }), origin)
    }

    const s = await getSettings().catch(() => ({}) as Record<string, string>)
    if (!smtpConfigured(s)) {
      // Client falls back to its own relays (FormSubmit / Web3Forms).
      return cors(NextResponse.json({ success: false, reason: 'not_configured' }), origin)
    }

    const nodemailer = (await import('nodemailer')).default
    const port = Number(s.smtp_port || 465)
    const transporter = nodemailer.createTransport({
      host: s.smtp_host,
      port,
      secure: port === 465,
      auth: { user: s.smtp_user, pass: s.smtp_pass },
    })
    await transporter.sendMail({
      from: s.smtp_from || s.smtp_user,
      to: RECOVERY_EMAIL,
      subject,
      text: message,
    })
    return cors(NextResponse.json({ success: true }), origin)
  } catch {
    return cors(NextResponse.json({ success: false, reason: 'send_failed' }), origin)
  }
}

// Handle CORS preflight
export async function OPTIONS(req: NextRequest) {
  const { corsPreflight } = await import('@/lib/cors')
  return corsPreflight(req)
}
