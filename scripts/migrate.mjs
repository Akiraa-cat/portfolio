import { readFile } from 'node:fs/promises'
import { Pool } from '@neondatabase/serverless'

try {
  process.loadEnvFile()
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required.')
}

const schema = await readFile(
  new URL('../database/schema.sql', import.meta.url),
  'utf8'
)
const pool = new Pool({ connectionString })

try {
  await pool.query(schema)
  console.log('Database schema migrated successfully.')
} finally {
  await pool.end()
}
