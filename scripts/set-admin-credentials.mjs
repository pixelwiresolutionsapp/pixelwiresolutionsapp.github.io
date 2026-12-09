// Upsert SMTP credentials into the production admin_settings table.
// Usage:  printf '%s' '<app-password>' | node scripts/set-admin-credentials.mjs
// The password is read from STDIN and never echoed, logged or printed.
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const src = readFileSync('/home/z/my-project/src/lib/db.ts', 'utf8')
const m = src.match(/postgresql:\/\/[^\s'"`]+/)
if (!m) { console.error('NEON_URL not found'); process.exit(1) }

const rows = [
  ['smtp_host', 'smtp.mail.yahoo.com'],
  ['smtp_port', '465'],
  ['smtp_user', 'pixelwiresolutions@yahoo.com'],
  ['smtp_from', 'PixelWire Admin <pixelwiresolutions@yahoo.com>'],
]

let stdin = ''
process.stdin.setEncoding('utf8')
for await (const chunk of process.stdin) stdin += chunk
const pass = stdin.trim()
if (!pass) { console.error('ERROR: no password received on STDIN'); process.exit(1) }
rows.push(['smtp_pass', pass])

const prisma = new PrismaClient({ datasourceUrl: m[0] })
try {
  for (const [key, value] of rows) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO admin_settings (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
      key, value
    )
  }
  const keys = await prisma.$queryRawUnsafe(`SELECT key FROM admin_settings ORDER BY key`)
  console.log('stored keys:', keys.map(k => k.key).join(', '))
  console.log('smtp_pass stored (value never displayed). Relay will pick it up on the next request.')
} finally {
  await prisma.$disconnect()
}
