// ─── Next.js Instrumentation Hook ───
// Runs before any other code. Verifies that required secrets are provided
// through the environment — never hardcode credentials in this repository.
//
// Required environment variables (Vercel → Settings → Environment Variables):
//   DATABASE_URL      Neon PostgreSQL connection string
//   DIRECT_URL        Same connection string (used by Prisma migrations)
//   ADMIN_PASSWORD    Admin panel password
//   SESSION_SECRET    Random string used to sign admin session tokens

export async function register() {
  const missing = ['DATABASE_URL', 'ADMIN_PASSWORD', 'SESSION_SECRET'].filter(
    (k) => !process.env[k]
  )
  if (missing.length > 0) {
    console.warn(
      `[instrumentation] Missing environment variables: ${missing.join(', ')}. ` +
        'Set them in Vercel → Settings → Environment Variables (or a local .env file).'
    )
  }
}
