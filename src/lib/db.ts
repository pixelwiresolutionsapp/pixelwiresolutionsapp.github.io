import { PrismaClient } from '@prisma/client'

// ─── Database connection ───
// The connection URL ALWAYS comes from the environment. Never commit it.
//   • Production (Vercel): set DATABASE_URL (+ DIRECT_URL) in
//     Project → Settings → Environment Variables.
//   • Local development: put it in `.env` (git-ignored).

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createClient() {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. Configure it in the environment ' +
        '(Vercel → Settings → Environment Variables, or a local .env file). ' +
        'Credentials must never be committed to the repository.'
    )
  }
  return new PrismaClient({
    datasourceUrl: url,
    log: process.env.NODE_ENV === 'development' ? ['query'] : [],
  })
}

export const db = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
