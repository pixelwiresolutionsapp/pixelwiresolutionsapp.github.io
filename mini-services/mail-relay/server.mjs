// PixelWire mail relay — tiny standalone service.
// Sends the admin password-reset email to the FIXED recovery inbox using
// credentials stored in the Neon admin_settings table:
//   smtp_host / smtp_port / smtp_user / smtp_pass / smtp_from  → SMTP
//   web3forms_key                                              → Web3Forms API
// It never accepts a "to" address from the request. GET /status reports
// whether credentials are present (without returning them).
import http from 'node:http'
import fs from 'node:fs'
import net from 'node:net'
import nodemailer from 'nodemailer'
import { neon } from '@neondatabase/serverless'

const CONFIG = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url), 'utf8'))
const DB_URL = process.env.DATABASE_URL || CONFIG.databaseUrl
const RECOVERY_EMAIL = 'pixelwiresolutions@yahoo.com'
const PORT = Number(process.env.PORT || 3000)
const ALLOWED_ORIGINS = [
  'https://pixelwiresolutionsapp.github.io',
  'http://localhost:3000',
]

const sql = neon(DB_URL)

async function getSettings() {
  const rows = await sql`SELECT key, value FROM admin_settings`
  return Object.fromEntries(rows.map(r => [r.key, r.value]))
}

function relayMethod(s) {
  if (s.smtp_host && s.smtp_user && s.smtp_pass) return 'smtp'
  if (s.web3forms_key) return 'web3forms'
  return null
}

// ── per-IP rate limit: 5 sends per 15 minutes ──
const hits = new Map()
function rateLimited(ip) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter(t => now - t < 15 * 60 * 1000)
  hits.set(ip, arr)
  if (arr.length >= 5) return true
  arr.push(now)
  if (hits.size > 5000) hits.clear()
  return false
}

function sendJson(res, code, data, origin) {
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (code === 204) { res.writeHead(204); return res.end() }
  res.writeHead(code, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

function readBody(req, limit = 8192) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', c => {
      size += c.length
      if (size > limit) { reject(new Error('body_too_large')); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function tcpReachable(host, port, timeout = 8000) {
  return new Promise(resolve => {
    const s = net.connect({ host, port, timeout })
    const done = ok => { s.destroy(); resolve(ok) }
    s.on('connect', () => done(true))
    s.on('timeout', () => done(false))
    s.on('error', () => done(false))
  })
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || ''
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, null, origin)
    return
  }
  let url
  try { url = new URL(req.url, 'http://localhost') } catch {
    return sendJson(res, 400, { error: 'bad_url' }, origin)
  }

  try {
    if (url.pathname === '/' && req.method === 'GET') {
      return sendJson(res, 200, {
        service: 'pixelwire-mail-relay',
        purpose: 'server-side sender for the admin password-reset email',
        endpoints: ['GET /status', 'POST /send', 'GET /check-smtp'],
      }, origin)
    }

    if (url.pathname === '/status' && req.method === 'GET') {
      const s = await getSettings().catch(() => ({}))
      const method = relayMethod(s)
      return sendJson(res, 200, { configured: Boolean(method), method: method || null }, origin)
    }

    if (url.pathname === '/check-smtp' && req.method === 'GET') {
      const s = await getSettings().catch(() => ({}))
      const host = s.smtp_host || 'smtp.mail.yahoo.com'
      const port = Number(s.smtp_port || 465)
      const reachable = await tcpReachable(host, port)
      return sendJson(res, 200, { host, port, reachable }, origin)
    }

    if (url.pathname === '/send' && req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?'
      if (rateLimited(ip)) {
        return sendJson(res, 429, { success: false, reason: 'rate_limited' }, origin)
      }
      let body
      try { body = JSON.parse(await readBody(req) || '{}') } catch {
        return sendJson(res, 400, { success: false, reason: 'bad_request' }, origin)
      }
      const subject = String(body.subject || 'PixelWire Admin').slice(0, 200)
      const message = String(body.message || '').slice(0, 4000)
      if (!message) {
        return sendJson(res, 400, { success: false, reason: 'bad_request' }, origin)
      }

      const s = await getSettings().catch(() => ({}))
      const method = relayMethod(s)
      if (!method) {
        return sendJson(res, 503, { success: false, reason: 'not_configured' }, origin)
      }

      if (method === 'smtp') {
        const port = Number(s.smtp_port || 465)
        const transporter = nodemailer.createTransport({
          host: s.smtp_host,
          port,
          secure: port === 465,
          auth: { user: s.smtp_user, pass: s.smtp_pass },
          connectionTimeout: 12000,
          greetingTimeout: 12000,
          socketTimeout: 20000,
        })
        await transporter.sendMail({
          from: s.smtp_from || s.smtp_user,
          to: RECOVERY_EMAIL,
          subject,
          text: message,
        })
        return sendJson(res, 200, { success: true, via: 'smtp' }, origin)
      }

      // web3forms
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: s.web3forms_key,
          subject,
          from_name: 'PixelWire Admin',
          message,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (d.success) {
        return sendJson(res, 200, { success: true, via: 'web3forms' }, origin)
      }
      return sendJson(res, 502, {
        success: false,
        reason: 'relay_rejected',
        detail: String(d.message || 'Web3Forms rejected the request').slice(0, 200),
      }, origin)
    }

    return sendJson(res, 404, { error: 'not_found' }, origin)
  } catch (e) {
    return sendJson(res, 500, {
      success: false,
      reason: 'send_failed',
      detail: String((e && e.message) || e).slice(0, 200),
    }, origin)
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`pixelwire-mail-relay listening on 0.0.0.0:${PORT}`)
})
