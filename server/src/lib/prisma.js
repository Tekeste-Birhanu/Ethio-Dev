import { attachDatabasePool } from '@neon/functions'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.ts'
import { Pool } from 'pg'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL must be set before starting the server')
}

const pool = new Pool({ connectionString, max: 5 })
attachDatabasePool(pool)

const adapter = new PrismaPg(pool)

export const prisma = new PrismaClient({ adapter })
