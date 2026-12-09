'use client'

import { useState } from 'react'
import { Lock, Eye, EyeOff, ShieldCheck, Mail, ArrowLeft, KeyRound } from 'lucide-react'
import { getApiUrl, apiFetch } from '@/lib/api-config'

// ─── Password verification ───
// The admin password is stored as a salted SHA-256 hash in this browser's
// localStorage. The DEFAULT hash below corresponds to the factory password.
// Using a hash (instead of plaintext) means the password is never embedded
// in the deployed JavaScript bundle.
const DEFAULT_PASSWORD_HASH = '08c1f66ea8d61619b047469e4ccaa593ef0b27ee79306c608f8a38758546294a'

// Recovery email — receives password reset codes
const RECOVERY_EMAIL = 'pixelwiresolutions@yahoo.com'

const RESET_EMAIL = 'PixelWire Admin — Password Reset Code'

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function checkPassword(password: string): Promise<boolean> {
  const salt = localStorage.getItem('admin_pw_salt') || ''
  const stored = localStorage.getItem('admin_pw_hash') || DEFAULT_PASSWORD_HASH
  const hash = await sha256(salt + password)
  return hash === stored
}

function randomCode(): string {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return String(arr[0] % 1000000).padStart(6, '0')
}

function randomSalt(): string {
  const arr = new Uint8Array(16)
  crypto.getRandomValues(arr)
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('')
}

// ─── Email relay ───
// 1) Server relay (Vercel API + own Yahoo SMTP) — most reliable, configured
//    by the site owner outside this page.
// 2) FormSubmit (no setup required — first use sends a one-time activation
//    email to the recovery address).
// 3) Web3Forms access key stored locally (create free at web3forms.com).
// Every request has a hard timeout so the UI can never spin forever.

const FETCH_TIMEOUT_MS = 12000

function fetchWithTimeout(url: string, opts: RequestInit): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(timer))
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

async function tryFormSubmit(text: string, onStatus?: (s: string) => void): Promise<{ ok: boolean; msg?: string }> {
  // Up to 2 attempts — but ONLY retry when the first response was a
  // security-check page (a short pause usually gets through). A network
  // timeout is never retried: if the host is unreachable a second 12s
  // wait just doubles the spinner time for nothing.
  for (let attempt = 1; attempt <= 2; attempt++) {
    onStatus?.(attempt === 1 ? 'Sending via FormSubmit…' : 'Retrying via FormSubmit…')
    try {
      const res = await fetchWithTimeout('https://formsubmit.co/ajax/pixelwiresolutions@yahoo.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: RESET_EMAIL,
          _template: 'box',
          _captcha: 'false',
          message: text,
        }),
      })
      const ct = res.headers.get('content-type') || ''
      if (ct.includes('application/json')) {
        const data = await res.json().catch(() => ({}) as Record<string, unknown>)
        if (String(data.success) === 'true') {
          return { ok: true, msg: String(data.message || '') }
        }
        return { ok: false, msg: String(data.message || 'FormSubmit could not send the email.') }
      }
      // Non-JSON response (security-check page) — retry once, then give up
      if (attempt === 1) { await sleep(1500); continue }
      return { ok: false, msg: 'The email relay is busy (security check). Please try again in a minute.' }
    } catch {
      // network error / timeout — fail fast and point at the working option
      return {
        ok: false,
        msg: 'Could not reach the email service (connection timed out). This network cannot reach formsubmit.co — set up the Web3Forms option below (about 1 minute), then press "Send Code" again.',
      }
    }
  }
  return { ok: false, msg: 'Email relay unavailable.' }
}

// Dedicated server-side relay (reads credentials from the admin_settings
// table on Neon — SMTP or Web3Forms) so the reset email also works when the
// visitor's network blocks the browser-side email services.
const RELAY_URL = 'https://pixelwire-reset-relay-vgfj.zai-ai.site'

// Which server-side relay is usable. Only POSITIVE results are cached so a
// freshly configured relay is picked up without a page reload.
let relayStatusCache: 'unknown' | 'vercel' | 'relay' = 'unknown'

async function detectRelay(): Promise<'vercel' | 'relay' | null> {
  if (relayStatusCache !== 'unknown') return relayStatusCache
  // 1) proper backend route (used when the Vercel backend gets redeployed)
  try {
    const res = await fetchWithTimeout(getApiUrl('/api/admin/forgot-password'), {})
    const ct = res.headers.get('content-type') || ''
    if (ct.includes('application/json')) {
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (data.configured === true) {
        relayStatusCache = 'vercel'
        return 'vercel'
      }
    }
  } catch {}
  // 2) dedicated mail relay
  try {
    const res = await fetchWithTimeout(`${RELAY_URL}/status`, {})
    const ct = res.headers.get('content-type') || ''
    if (ct.includes('application/json')) {
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (data.configured === true) {
        relayStatusCache = 'relay'
        return 'relay'
      }
    }
  } catch {}
  return null
}

async function relayConfigured(): Promise<boolean> {
  return (await detectRelay()) !== null
}

// 1) Server-side relay — sends from the site's own mailbox / relay account
async function tryServerRelay(text: string, onStatus?: (s: string) => void): Promise<{ ok: boolean; configured: boolean; msg?: string }> {
  const which = await detectRelay()
  if (!which) return { ok: false, configured: false }
  onStatus?.('Sending via the site email relay…')
  const url = which === 'vercel' ? getApiUrl('/api/admin/forgot-password') : `${RELAY_URL}/send`
  try {
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: RESET_EMAIL, message: text }),
    })
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('application/json')) return { ok: false, configured: false }
    const data = await res.json().catch(() => ({}) as Record<string, unknown>)
    if (data.success === true) return { ok: true, configured: true }
    if (String(data.reason || '') === 'not_configured') return { ok: false, configured: false }
    return { ok: false, configured: true, msg: 'The server could not send the email right now. Trying alternatives.' }
  } catch {
    return { ok: false, configured: false }
  }
}

async function sendResetEmail(code: string, onStatus?: (s: string) => void): Promise<{ ok: boolean; msg?: string }> {
  const text =
    `Your PixelWire Solutions admin password reset code is: ${code}\n\n` +
    `This code expires in 15 minutes.\n` +
    `If you did not request a password reset, you can safely ignore this email.`

  // 1) Server relay (own mailbox via the API backend)
  const server = await tryServerRelay(text, onStatus)
  if (server.ok) return { ok: true }

  // 2) Web3Forms — if the owner saved a key, prefer it (fast and reliable)
  const savedKey = localStorage.getItem('pw_mail_key')
  if (savedKey) {
    onStatus?.('Sending via Web3Forms…')
    try {
      const res = await fetchWithTimeout('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: savedKey,
          subject: RESET_EMAIL,
          from_name: 'PixelWire Admin',
          message: text,
        }),
      })
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (data.success) return { ok: true }
      return { ok: false, msg: String(data.message || 'Web3Forms could not send the email.') }
    } catch {
      return { ok: false, msg: 'Could not reach the email service. Check your connection and try again.' }
    }
  }

  // 3) FormSubmit — zero setup (first use sends a one-time activation email)
  const primary = await tryFormSubmit(text, onStatus)
  if (primary.ok) return primary

  return {
    ok: false,
    msg: primary.msg || 'No working email relay. Follow the 3-step email setup below (about a minute), then press "Send Code" again.',
  }
}

interface AdminLoginProps {
  onLogin: () => void
}

export default function AdminLogin({ onLogin }: AdminLoginProps) {
  const [view, setView] = useState<'login' | 'forgot1' | 'forgot2' | 'resetDone'>('login')

  // login
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // forgot step 1 (email)
  const [email, setEmail] = useState(RECOVERY_EMAIL)
  const [info, setInfo] = useState('')
  const [status, setStatus] = useState('')
  const [showRelaySetup, setShowRelaySetup] = useState(false)
  const [web3Key, setWeb3Key] = useState('')
  const [savingKey, setSavingKey] = useState(false)

  // forgot step 2 (code + new password)
  const [code, setCode] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [showNew, setShowNew] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Try server-side authentication first (via Vercel API)
      const res = await apiFetch(getApiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'include',
      })

      const contentType = res.headers.get('content-type') || ''
      if (contentType.includes('application/json')) {
        const data = await res.json()
        if (res.ok && data.success) {
          localStorage.setItem('admin_auth', 'server')
          localStorage.setItem('admin_ts', String(Date.now()))
          onLogin()
          return
        }
        // Server rejected the password — it may have been reset locally.
        // Fall through to the local hash check before showing an error.
      }
    } catch {
      // API unreachable — local check below
    }

    // Local password check (works offline / when API routes are not deployed)
    if (await checkPassword(password)) {
      localStorage.setItem('admin_auth', 'client')
      localStorage.setItem('admin_ts', String(Date.now()))
      onLogin()
      return
    }

    setError('Invalid password')
    setPassword('')
    setLoading(false)
  }

  // ─── Step 1: email the reset code ───
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (email.trim().toLowerCase() !== RECOVERY_EMAIL) {
      setError(`Only the registered recovery email (${RECOVERY_EMAIL}) can request a reset.`)
      return
    }
    setLoading(true)
    setStatus('')

    const resetCode = randomCode()
    const result = await sendResetEmail(resetCode, setStatus)

    setStatus('')
    if (result.ok) {
      // Store the code hash locally (never the code itself)
      const salt = randomSalt()
      localStorage.setItem('pw_reset_salt', salt)
      localStorage.setItem('pw_reset_hash', await sha256(salt + resetCode))
      localStorage.setItem('pw_reset_expires', String(Date.now() + 15 * 60 * 1000))
      setInfo(
        'Reset code sent! Check the inbox of ' + RECOVERY_EMAIL +
        ' (and the spam folder). The code expires in 15 minutes.' +
        (result.msg && /activat/i.test(result.msg)
          ? ' NOTE: FormSubmit requires one-time activation — please click the Confirm link in the email FormSubmit just sent you, then request the code again.'
          : '')
      )
      setView('forgot2')
    } else {
      setShowRelaySetup(true)
      setError(result.msg || 'Could not send the reset email.')
    }
    setLoading(false)
  }

  // ─── Step 2: verify code, set new password ───
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')

    const hash = localStorage.getItem('pw_reset_hash')
    const salt = localStorage.getItem('pw_reset_salt') || ''
    const expires = Number(localStorage.getItem('pw_reset_expires') || 0)

    if (!hash || Date.now() > expires) {
      setError('The reset code has expired. Please request a new one.')
      return
    }
    const inputHash = await sha256(salt + code.trim())
    if (inputHash !== hash) {
      setError('Incorrect reset code. Check the email and try again.')
      return
    }
    if (newPass.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    if (newPass !== confirmPass) {
      setError('Passwords do not match.')
      return
    }

    // Save the new password (salted hash) on this device
    const newSalt = randomSalt()
    localStorage.setItem('admin_pw_salt', newSalt)
    localStorage.setItem('admin_pw_hash', await sha256(newSalt + newPass))
    // Clear the reset code so it cannot be reused
    localStorage.removeItem('pw_reset_hash')
    localStorage.removeItem('pw_reset_salt')
    localStorage.removeItem('pw_reset_expires')

    setView('resetDone')
  }

  const saveRelayKey = async () => {
    const key = web3Key.trim()
    if (!key || savingKey) return
    setSavingKey(true)
    setInfo('Verifying Web3Forms key…')
    setError('')
    try {
      // Send a one-time test email so a wrong key (or a key tied to a
      // different inbox) is caught immediately, before a reset code
      // depends on it.
      const res = await fetchWithTimeout('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: key,
          subject: 'PixelWire Admin — Web3Forms key verified',
          from_name: 'PixelWire Admin',
          message:
            'This is a one-time test to verify your Web3Forms access key. ' +
            'If you can read this in ' + RECOVERY_EMAIL + ', password reset codes will reach this inbox. ' +
            'You can now press "Send Code" on the reset page.',
        }),
      })
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (data.success) {
        localStorage.setItem('pw_mail_key', key)
        setShowRelaySetup(false)
        setInfo(
          'Web3Forms key saved and verified — a test email was just sent to ' + RECOVERY_EMAIL +
          ' (check the spam folder). Once it arrives, press "Send Code".'
        )
      } else {
        setInfo('')
        setError(
          'Web3Forms rejected the key (' + String(data.message || 'invalid key') +
          '). Make sure the key was created for ' + RECOVERY_EMAIL + ', then paste it again.'
        )
      }
    } catch {
      setInfo('')
      setError('Could not reach api.web3forms.com from this network. Check your connection and try again.')
    }
    setSavingKey(false)
  }

  // Probed once when the reset screen opens: if no relay is configured,
  // reveal the setup panel immediately instead of after a failed send.
  const probeRelay = async () => {
    const ok = await relayConfigured()
    if (!ok) {
      setShowRelaySetup(true)
      setInfo('Email delivery is not set up yet — follow the 3 steps below (about 1 minute), then press "Send Code".')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 relative">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg shadow-blue-500/25 mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">PixelWire Solutions</h1>
          <p className="text-slate-400 mt-1">Admin Dashboard</p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
          {view === 'login' && (
            <>
              <div className="flex items-center gap-2 mb-6">
                <Lock className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-semibold text-white">Sign In</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError('') }}
                      placeholder="Enter admin password"
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      autoFocus
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                    <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
                    </svg>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !password}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      Sign In
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 text-center">
                <button
                  onClick={() => { setView('forgot1'); setError(''); setInfo(''); void probeRelay() }}
                  className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            </>
          )}

          {view === 'forgot1' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => { setView('login'); setError(''); setInfo('') }} className="text-slate-400 hover:text-white transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <Mail className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-semibold text-white">Reset Password</h2>
              </div>
              <p className="text-sm text-slate-400 mb-5">
                We will email a 6-digit reset code to the registered recovery address. Enter it with a new password to regain access.
              </p>

              <form onSubmit={handleSendCode} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                    Recovery email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError('') }}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    disabled={loading}
                  />
                </div>

                {error && (
                  <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}
                {info && (
                  <div className="text-green-400 text-sm bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
                    {info}
                  </div>
                )}
                {status && (
                  <div className="flex items-center gap-2 text-blue-300 text-xs bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2">
                    <svg className="animate-spin h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {status}
                  </div>
                )}

                {showRelaySetup && (
                  <div className="text-xs text-slate-300 bg-slate-900/60 border border-slate-600/40 rounded-lg px-3 py-3 space-y-2">
                    <p className="font-semibold text-slate-200">Email delivery setup — one-time, ~1 minute:</p>
                    <p className="text-slate-400">Follow the 3 steps below. This proves you own the recovery inbox — that is what stops strangers from resetting your password, so no site can skip it.</p>
                    <p><b>Step 1:</b> tap <b>Get free key</b> below → the Web3Forms signup page opens → enter <b>{RECOVERY_EMAIL}</b> → submit the form.</p>
                    <p><b>Step 2:</b> open your Yahoo inbox — an email from <b>Web3Forms</b> contains the <b>access key</b> (a long code). Copy it. Not there after 2 minutes? Check <b>Spam</b>.</p>
                    <p><b>Step 3:</b> paste the key below → press <b>Save &amp; test</b>. A check email arrives in the Yahoo inbox — once you see it, press <b>Send Code</b> and the reset code will arrive the same way.</p>
                    <div className="flex gap-2">
                      <a
                        href="https://app.web3forms.com/onboarding/create"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded text-white text-xs font-medium transition whitespace-nowrap"
                      >
                        Get free key
                      </a>
                      <input
                        type="text"
                        value={web3Key}
                        onChange={(e) => setWeb3Key(e.target.value)}
                        placeholder="Paste Web3Forms access key"
                        className="flex-1 min-w-0 px-2 py-1.5 bg-slate-900 border border-slate-600/50 rounded text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        disabled={savingKey}
                      />
                      <button
                        type="button"
                        onClick={saveRelayKey}
                        disabled={savingKey || !web3Key.trim()}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded text-white text-xs font-medium transition whitespace-nowrap"
                      >
                        {savingKey ? 'Verifying…' : 'Save & test'}
                      </button>
                    </div>
                    <p><b>Option 2</b> — FormSubmit: press "Send Code" again. The first time, FormSubmit emails a one-time <b>"Activate Form"</b> link to {RECOVERY_EMAIL} — open that email, click Confirm, then request the code once more. (If attempts keep timing out, this network cannot reach formsubmit.co — use Option 1.)</p>
                    <p><b>Option 3</b> — Server relay from your own Yahoo mailbox via the site backend. Being set up server-side by the site developer; once it is live, codes send automatically from your own mailbox and this panel will not appear.</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      Send Code
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => { setView('login'); setError(''); setInfo('') }}
                  className="w-full text-sm text-slate-400 hover:text-slate-300 transition-colors"
                >
                  Back to sign in
                </button>
              </form>
            </>
          )}

          {view === 'forgot2' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => { setView('forgot1'); setError(''); setInfo('') }} className="text-slate-400 hover:text-white transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <KeyRound className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-semibold text-white">Enter Code</h2>
              </div>
              <p className="text-sm text-slate-400 mb-5">
                A 6-digit code was emailed to {RECOVERY_EMAIL}. Enter it below with your new password.
              </p>

              {info && (
                <div className="mb-4 text-green-400 text-sm bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
                  {info}
                </div>
              )}

              {status && (
                <div className="mb-4 flex items-center gap-2 text-blue-300 text-xs bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2">
                  <svg className="animate-spin h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {status}
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-5">
                <div>
                  <label htmlFor="code" className="block text-sm font-medium text-slate-300 mb-2">
                    Reset code
                  </label>
                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError('') }}
                    placeholder="000000"
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600/50 rounded-xl text-white text-center text-2xl font-mono tracking-[0.5em] placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    autoFocus
                    disabled={loading}
                  />
                </div>

                <div>
                  <label htmlFor="newPass" className="block text-sm font-medium text-slate-300 mb-2">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="newPass"
                      type={showNew ? 'text' : 'password'}
                      value={newPass}
                      onChange={(e) => { setNewPass(e.target.value); setError('') }}
                      placeholder="At least 6 characters"
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPass" className="block text-sm font-medium text-slate-300 mb-2">
                    Confirm new password
                  </label>
                  <input
                    id="confirmPass"
                    type={showNew ? 'text' : 'password'}
                    value={confirmPass}
                    onChange={(e) => { setConfirmPass(e.target.value); setError('') }}
                    placeholder="Repeat new password"
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    disabled={loading}
                  />
                </div>

                {error && (
                  <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || code.length !== 6 || !newPass || !confirmPass}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" />
                  Set New Password
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setError(''); setInfo(''); setStatus('')
                    setLoading(true)
                    const resetCode = randomCode()
                    const result = await sendResetEmail(resetCode, setStatus)
                    setStatus('')
                    if (result.ok) {
                      const salt = randomSalt()
                      localStorage.setItem('pw_reset_salt', salt)
                      localStorage.setItem('pw_reset_hash', await sha256(salt + resetCode))
                      localStorage.setItem('pw_reset_expires', String(Date.now() + 15 * 60 * 1000))
                      setInfo('A new code was sent to ' + RECOVERY_EMAIL + ' (check spam folder too).')
                    } else {
                      setError(result.msg || 'Could not resend the code.')
                    }
                    setLoading(false)
                  }}
                  className="w-full text-sm text-slate-400 hover:text-slate-300 transition-colors"
                >
                  Resend code
                </button>
              </form>
            </>
          )}

          {view === 'resetDone' && (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-green-500/20 rounded-2xl mb-4">
                <ShieldCheck className="w-7 h-7 text-green-400" />
              </div>
              <h2 className="text-lg font-semibold text-white mb-2">Password updated</h2>
              <p className="text-sm text-slate-400 mb-6">
                Your admin password has been changed on this device. Sign in with the new password.
              </p>
              <button
                onClick={() => { setView('login'); setPassword(''); setError('') }}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 transition-all"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-slate-500 text-xs mt-6">
          Protected area &middot; Authorized personnel only
        </p>
      </div>
    </div>
  )
}
