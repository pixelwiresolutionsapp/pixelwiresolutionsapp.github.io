// List admin_settings KEYS ONLY (never values) on production Neon.
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const src = readFileSync('/home/z/my-project/src/lib/db.ts', 'utf8')
const m = src.match(/postgresql:\/\/[^\s'"`]+/)
const prisma = new PrismaClient({ datasourceUrl: m[0] })
try {
  const rows = await prisma.$queryRawUnsafe(`SELECT key, updated_at::text FROM admin_settings`)
  if (!rows.length) console.log('(table is empty — no settings stored)')
  for (const r of rows) console.log('key:', r.key, '| updated:', r.updated_at)
} finally {
  await prisma.$disconnect()
}
