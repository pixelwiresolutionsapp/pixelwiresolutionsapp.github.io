// Create the admin_settings table on production Neon (additive-only).
// The connection URL is parsed from src/lib/db.ts at runtime — never printed.
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const src = readFileSync('/home/z/my-project/src/lib/db.ts', 'utf8')
const m = src.match(/postgresql:\/\/[^\s'"`]+/)
if (!m) { console.error('NEON_URL not found in db.ts'); process.exit(1) }

const prisma = new PrismaClient({ datasourceUrl: m[0] })
try {
  const before = await prisma.$queryRawUnsafe(`SELECT to_regclass('public.admin_settings')::text AS t`)
  console.log('admin_settings exists:', before[0].t)
  if (!before[0].t) {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS admin_settings (key TEXT PRIMARY KEY, value TEXT)`
    )
    const after = await prisma.$queryRawUnsafe(`SELECT to_regclass('public.admin_settings')::text AS t`)
    console.log('created:', after[0].t)
  }
  const cols = await prisma.$queryRawUnsafe(
    `SELECT column_name FROM information_schema.columns WHERE table_name='admin_settings'`
  )
  console.log('columns:', cols.map(c => c.column_name).join(', '))
} finally {
  await prisma.$disconnect()
}
