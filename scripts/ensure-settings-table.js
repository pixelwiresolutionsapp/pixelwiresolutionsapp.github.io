// One-off: ensure admin_settings table exists in Neon via Prisma client.
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

function databaseUrl() {
  // prefer a real postgres URL from env/.env; otherwise use the Neon URL
  // constant in src/lib/db.ts (never printed)
  const candidates = [];
  if (process.env.DATABASE_URL) candidates.push(process.env.DATABASE_URL);
  try {
    const env = fs.readFileSync('/home/z/my-project/.env', 'utf8');
    const m = env.match(/DATABASE_URL\s*=\s*["']?([^"'\n]+)["']?/);
    if (m) candidates.push(m[1].trim());
  } catch {}
  for (const c of candidates) {
    if (c.startsWith('postgresql://') || c.startsWith('postgres://')) return c;
  }
  const src = fs.readFileSync('/home/z/my-project/src/lib/db.ts', 'utf8');
  const m2 = src.match(/postgresql:\/\/[^\s'"]+/);
  if (m2) return m2[0];
  throw new Error('No postgres DATABASE_URL found');
}

(async () => {
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl() });
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS admin_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const rows = await prisma.$queryRawUnsafe('SELECT count(*)::int AS n FROM admin_settings');
  console.log('admin_settings ready, rows:', rows[0].n);
  await prisma.$disconnect();
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
