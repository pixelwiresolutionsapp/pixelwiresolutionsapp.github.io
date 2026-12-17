/**
 * Create (or reset) a test admin directly in the DB given by DATABASE_URL.
 * Usage: node scripts/make-test-admin.mjs <username> <password>
 */
import { PrismaClient } from '@prisma/client'
import { randomBytes, scryptSync } from 'crypto'

const db = new PrismaClient()
const [username, password] = process.argv.slice(2)

function hashPassword(p) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(p, salt, 64).toString('hex')}`
}

const user = await db.user.upsert({
  where: { username: (username || 'admin').toLowerCase() },
  create: {
    username: (username || 'admin').toLowerCase(),
    name: 'Test Admin',
    passwordHash: hashPassword(password || 'testpass123'),
    role: 'ADMIN',
  },
  update: { passwordHash: hashPassword(password || 'testpass123'), role: 'ADMIN', active: true },
})
console.log(`test admin ready: ${user.username} (${user.id})`)
await db.$disconnect()
