export default defineEventHandler(async (event) => {
  const body = await readBody<{ password?: string }>(event)
  if (!body.password || !verifyAdminPassword(body.password)) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid password.' })
  }

  createAdminSession(event)
  return { authenticated: true }
})
