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
  const id = getQuery(event).id

  if (!resource || !allowedResources.has(resource)) {
    throw createError({ statusCode: 404, statusMessage: 'Resource not found.' })
  }
  if (typeof id !== 'string' || !id) {
    throw createError({ statusCode: 400, statusMessage: 'id is required.' })
  }

  const sql = useDatabase()
  let rows: Array<Record<string, any>> = []
  if (resource === 'projects')
    rows = await sql`DELETE FROM projects WHERE id = ${id} RETURNING id`
  if (resource === 'films')
    rows = await sql`DELETE FROM films WHERE id = ${id} RETURNING id`
  if (resource === 'certificates')
    rows = await sql`DELETE FROM certificates WHERE id = ${id} RETURNING id`
  if (resource === 'galleries')
    rows = await sql`DELETE FROM galleries WHERE id = ${id} RETURNING id`
  if (resource === 'gallery-categories')
    rows =
      await sql`DELETE FROM gallery_categories WHERE id = ${id} RETURNING id`

  if (!rows?.length) {
    throw createError({ statusCode: 404, statusMessage: 'Item not found.' })
  }
  return { deleted: true }
})
