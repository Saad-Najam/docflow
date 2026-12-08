import 'dotenv/config'
import path from 'path'
import { defineConfig } from 'prisma/config'

// Used only by `prisma generate`. Runtime and schema bootstrap go through
// lib/prisma.ts and scripts/db-setup.ts (libSQL adapter).
export default defineConfig({
  schema: path.join(process.cwd(), 'prisma/schema.prisma'),
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
})
