// ─── Next.js Instrumentation Hook ───
// Runs before any other code. Sets Neon DB URL as env fallback for Vercel.

export async function register() {
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = 'REDACTED-SET-DATABASE_URL-ENV-VAR'
  }
  if (!process.env.DIRECT_URL) {
    process.env.DIRECT_URL = 'REDACTED-SET-DATABASE_URL-ENV-VAR'
  }
  // Admin password fallback (override via ADMIN_PASSWORD env var for production)
  if (!process.env.ADMIN_PASSWORD) {
    process.env.ADMIN_PASSWORD = 'REDACTED-SET-ADMIN_PASSWORD-ENV-VAR'
  }
}
