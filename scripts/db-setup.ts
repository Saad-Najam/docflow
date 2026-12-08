/**
 * One-command database bootstrap, identical for a local SQLite file and a
 * hosted Turso database:
 *   1. applies prisma/migrations/*\/migration.sql if the schema is missing
 *   2. seeds the demo users/documents if the database has no users yet
 * Safe to re-run. Pass --reset to wipe and re-seed.
 */
import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { createClient } from '@libsql/client'
import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { seedDatabase } from '../prisma/seed'

async function main() {
  const url = process.env.DATABASE_URL ?? 'file:./dev.db'
  const authToken = process.env.DATABASE_AUTH_TOKEN || undefined
  const reset = process.argv.includes('--reset')

  const client = createClient({ url, authToken })
  const existing = await client.execute(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='User'`
  )
  if (existing.rows.length === 0) {
    const dir = path.join(process.cwd(), 'prisma', 'migrations')
    const migrations = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
    for (const m of migrations) {
      const sql = fs.readFileSync(path.join(dir, m, 'migration.sql'), 'utf8')
      await client.executeMultiple(sql)
      console.log(`Applied migration ${m}`)
    }
  } else {
    console.log('Schema already present')
  }
  client.close()

  const prisma = new PrismaClient({ adapter: new PrismaLibSql({ url, authToken }) })
  try {
    const users = await prisma.user.count()
    if (users === 0 || reset) await seedDatabase(prisma)
    else console.log(`Found ${users} users, skipping seed (use --reset to re-seed)`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
