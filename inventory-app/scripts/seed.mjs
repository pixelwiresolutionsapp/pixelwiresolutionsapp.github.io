/**
 * Seed the inventory app: first admin user + store catalog import.
 * Usage: node scripts/seed.mjs <admin-username> <admin-password> <admin-name>
 */
import { PrismaClient } from '@prisma/client'
import { randomBytes, scryptSync } from 'crypto'

const db = new PrismaClient()
const STORE_API = process.env.STORE_API_URL || 'https://temporary-snappy-beryl-va7pr0z.vercel.app'

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

function pickName(x) {
  return x && typeof x === 'object' && 'name' in x ? String(x.name) : null
}

const [username, password, name] = process.argv.slice(2)

const user = await db.user.upsert({
  where: { username: (username || 'admin').toLowerCase() },
  create: {
    username: (username || 'admin').toLowerCase(),
    name: name || 'Owner',
    passwordHash: hashPassword(password || 'changeme'),
    role: 'ADMIN',
  },
  update: {},
})
console.log(`admin user ready: ${user.username}`)

// Import store catalog
try {
  const res = await fetch(`${STORE_API}/api/products`, {
    headers: { Accept: 'application/json', 'User-Agent': 'PixelWireInventory/1.0' },
  })
  if (!res.ok) throw new Error(`store API ${res.status}`)
  const payload = await res.json()
  const products = Array.isArray(payload) ? payload : payload.products || []
  let created = 0
  let updated = 0
  for (const p of products) {
    const category = pickName(p.category) || pickName(p.brand) || 'Store'
    const existing = await db.item.findUnique({ where: { storeProductId: p.id } })
    if (existing) {
      await db.item.update({
        where: { id: existing.id },
        data: {
          name: p.name,
          price: Number(p.price) || existing.price,
          description: p.description || existing.description,
          category,
          sku: p.model ? String(p.model).trim() : existing.sku,
        },
      })
      updated++
    } else {
      await db.item.create({
        data: {
          name: p.name,
          price: Number(p.price) || 0,
          description: p.description || null,
          category,
          sku: p.model ? String(p.model).trim() : null,
          source: 'STORE',
          storeProductId: p.id,
          stock: 0,
        },
      })
      created++
    }
  }
  console.log(`store catalog: ${created} created, ${updated} refreshed (of ${products.length})`)
} catch (e) {
  console.log(`store import skipped: ${e.message}`)
}

await db.$disconnect()
