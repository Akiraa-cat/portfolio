import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE_NAME = 'portfolio_admin_session'

function sign(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('base64url')
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  )
}

export function verifyAdminPassword(password: string) {
  const config = useRuntimeConfig()
  if (!config.adminPassword || !config.adminSessionSecret) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Admin credentials are not configured.'
    })
  }

  return safeEqual(password, config.adminPassword)
}

export function createAdminSession(event: Parameters<typeof setCookie>[0]) {
  const config = useRuntimeConfig()
  const payload = `${Date.now() + 8 * 60 * 60 * 1000}.${crypto.randomUUID()}`
  const token = `${payload}.${sign(payload, config.adminSessionSecret)}`

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 8 * 60 * 60
  })
}

export function requireAdmin(event: Parameters<typeof getCookie>[0]) {
  const config = useRuntimeConfig()
  const token = getCookie(event, COOKIE_NAME)

  if (!config.adminSessionSecret || !token) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized.' })
  }

  const separator = token.lastIndexOf('.')
  if (separator === -1) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized.' })
  }

  const payload = token.slice(0, separator)
  const signature = token.slice(separator + 1)
  const expiresAt = Number(payload.split('.')[0])

  if (
    !Number.isFinite(expiresAt) ||
    expiresAt < Date.now() ||
    !safeEqual(signature, sign(payload, config.adminSessionSecret))
  ) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized.' })
  }
}

export function clearAdminSession(event: Parameters<typeof deleteCookie>[0]) {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}
