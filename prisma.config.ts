import 'dotenv/config'
import path from 'path'
import { defineConfig, env } from 'prisma/config'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

export default defineConfig({
  schema: path.join(process.cwd(), 'prisma/schema.prisma'),
  datasource: {
    url: env('DATABASE_URL'),
  },
  migrate: {
    async adapter(datasourceEnv) {
      const url = datasourceEnv.DATABASE_URL ?? 'file:./dev.db'
      return new PrismaBetterSqlite3({ url })
    },
  },
})
