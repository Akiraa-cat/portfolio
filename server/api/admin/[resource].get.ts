const allowedResources = new Set([
  'projects',
  'films',
  'certificates',
  'galleries',
  'gallery-categories'
])

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const resource = getRouterParam(event, 'resource')
  if (!resource || !allowedResources.has(resource)) {
    throw createError({ statusCode: 404, statusMessage: 'Resource not found.' })
  }

  const sql = useDatabase()
  if (resource === 'projects') {
    return sql`SELECT * FROM projects ORDER BY sort_order, created_at`
  }
  if (resource === 'films') {
    return sql`SELECT * FROM films ORDER BY sort_order, created_at`
  }
  if (resource === 'certificates') {
    return sql`SELECT * FROM certificates ORDER BY sort_order, created_at`
  }
  if (resource === 'galleries') {
    return sql`SELECT g.*, c.name AS category_name, c.slug AS category_slug
               FROM galleries g
               JOIN gallery_categories c ON c.id = g.category_id
               ORDER BY c.sort_order, g.sort_order, g.created_at`
  }
  return sql`SELECT * FROM gallery_categories ORDER BY sort_order, created_at`
})
