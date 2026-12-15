import { neon } from '@neondatabase/serverless'

export function useDatabase() {
  const config = useRuntimeConfig()
  if (!config.databaseUrl) {
    throw createError({
      statusCode: 503,
      statusMessage: 'DATABASE_URL is not configured.'
    })
  }

  return neon(config.databaseUrl)
}
