export default defineEventHandler((event) => {
  requireAdmin(event)
  return { authenticated: true }
})
