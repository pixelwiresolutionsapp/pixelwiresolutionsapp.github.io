// Check / create the admin_settings table on production Neon.
// Additive-only: CREATE TABLE IF NOT EXISTS, no data changes.
import { neon } from '@neondatabase/serverless'
import { readFileSync } from 'fs'

const env = readFileSync('/home/z/my-project/.env', 'utf8')
const url = env.match(/DATABASE_URL\s*=\s*"?([^"\n]+)"?/)?.[1]
if (!url) { console.error('no DATABASE_URL'); process.exit(1) }

const sql = neon(url)
const exists = await sql`SELECT to_regclass('public.admin_settings') AS t`
console.log('admin_settings table:', exists[0].t)
if (!exists[0].t) {
  await sql`CREATE TABLE IF NOT EXISTS admin_settings (key TEXT PRIMARY KEY, value TEXT)`
  const after = await sql`SELECT to_regclass('public.admin_settings') AS t`
  console.log('created ->', after[0].t)
} else {
  const rows = await sql`SELECT key FROM admin_settings`
  console.log('existing keys:', rows.map(r => r.key).join(', ') || '(empty)')
}
