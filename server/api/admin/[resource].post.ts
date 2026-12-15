const allowedResources = new Set([
  'projects',
  'films',
  'certificates',
  'galleries',
  'gallery-categories'
])

function requireText(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} is required.`
    })
  }
  return value.trim()
}

function optionalText(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function requireImageSource(value: unknown, label: string) {
  const source = requireText(value, label)
  if (source.startsWith('/')) return source

  try {
    const url = new URL(source)
    if (url.protocol === 'https:' && url.hostname) return source
  } catch {
    // Invalid URLs are handled below.
  }

  throw createError({
    statusCode: 400,
    statusMessage: `${label} must be a local path or an HTTPS image URL.`
  })
}

function optionalImageSource(value: unknown, label: string) {
  return typeof value === 'string' && value.trim()
    ? requireImageSource(value, label)
    : null
}

function requireOrder(value: unknown) {
  const order = Number(value ?? 0)
  if (!Number.isInteger(order) || order < 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'sort_order must be a non-negative integer.'
    })
  }
  return order
}

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const resource = getRouterParam(event, 'resource')
  if (!resource || !allowedResources.has(resource)) {
    throw createError({ statusCode: 404, statusMessage: 'Resource not found.' })
  }

  const body = await readBody<Record<string, unknown>>(event)
  const sql = useDatabase()
  const id = optionalText(body.id)
  const sortOrder = requireOrder(body.sort_order)

  if (resource === 'projects') {
    const values = [
      requireText(body.title, 'title'),
      requireText(body.description, 'description'),
      optionalText(body.url),
      requireImageSource(body.image_1, 'image_1'),
      optionalImageSource(body.image_2, 'image_2'),
      optionalImageSource(body.image_3, 'image_3'),
      sortOrder
    ]
    if (id) {
      const rows = await sql`
        UPDATE projects
        SET title = ${values[0]}, description = ${values[1]}, url = ${values[2]},
            image_1 = ${values[3]}, image_2 = ${values[4]}, image_3 = ${values[5]},
            sort_order = ${values[6]}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `
      if (!rows.length)
        throw createError({
          statusCode: 404,
          statusMessage: 'Project not found.'
        })
      return rows[0]
    }
    const rows = await sql`
      INSERT INTO projects (title, description, url, image_1, image_2, image_3, sort_order)
      VALUES (${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]}, ${values[5]}, ${values[6]})
      RETURNING *
    `
    return rows[0]
  }

  if (resource === 'films') {
    const values = [
      requireText(body.title, 'title'),
      requireText(body.description, 'description'),
      optionalText(body.url),
      requireImageSource(body.landscape_image, 'landscape_image'),
      requireImageSource(body.portrait_image, 'portrait_image'),
      sortOrder
    ]
    if (id) {
      const rows = await sql`
        UPDATE films
        SET title = ${values[0]}, description = ${values[1]}, url = ${values[2]},
            landscape_image = ${values[3]}, portrait_image = ${values[4]},
            sort_order = ${values[5]}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `
      if (!rows.length)
        throw createError({ statusCode: 404, statusMessage: 'Film not found.' })
      return rows[0]
    }
    const rows = await sql`
      INSERT INTO films (title, description, url, landscape_image, portrait_image, sort_order)
      VALUES (${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]}, ${values[5]})
      RETURNING *
    `
    return rows[0]
  }

  if (resource === 'certificates') {
    const values = [
      requireText(body.title, 'title'),
      requireImageSource(body.image, 'image'),
      sortOrder
    ]
    if (id) {
      const rows = await sql`
        UPDATE certificates
        SET title = ${values[0]}, image = ${values[1]}, sort_order = ${values[2]}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `
      if (!rows.length)
        throw createError({
          statusCode: 404,
          statusMessage: 'Certificate not found.'
        })
      return rows[0]
    }
    const rows = await sql`
      INSERT INTO certificates (title, image, sort_order)
      VALUES (${values[0]}, ${values[1]}, ${values[2]})
      RETURNING *
    `
    return rows[0]
  }

  if (resource === 'gallery-categories') {
    const name = requireText(body.name, 'name')
    const slug = requireText(body.slug, 'slug')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    if (!slug) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid category slug.'
      })
    }
    const values = [name, slug, sortOrder]
    if (id) {
      const rows = await sql`
        UPDATE gallery_categories
        SET name = ${values[0]}, slug = ${values[1]}, sort_order = ${values[2]}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `
      if (!rows.length)
        throw createError({
          statusCode: 404,
          statusMessage: 'Gallery category not found.'
        })
      return rows[0]
    }
    const rows = await sql`
      INSERT INTO gallery_categories (name, slug, sort_order)
      VALUES (${values[0]}, ${values[1]}, ${values[2]})
      RETURNING *
    `
    return rows[0]
  }

  const categoryId = requireText(body.category_id, 'category_id')
  const categoryRows = await sql`
    SELECT id FROM gallery_categories WHERE id = ${categoryId}
  `
  if (!categoryRows.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid gallery category.'
    })
  }
  const height = Number(body.height ?? 300)
  if (!Number.isInteger(height) || height < 180 || height > 600) {
    throw createError({
      statusCode: 400,
      statusMessage: 'height must be an integer between 180 and 600.'
    })
  }
  const values = [
    categoryId,
    requireText(body.title, 'title'),
    requireImageSource(body.image, 'image'),
    height,
    sortOrder
  ]
  if (id) {
    const rows = await sql`
      UPDATE galleries
      SET category_id = ${values[0]}, title = ${values[1]}, image = ${values[2]},
          height = ${values[3]}, sort_order = ${values[4]}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `
    if (!rows.length)
      throw createError({
        statusCode: 404,
        statusMessage: 'Gallery item not found.'
      })
    return rows[0]
  }
  const rows = await sql`
    INSERT INTO galleries (category_id, title, image, height, sort_order)
    VALUES (${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]})
    RETURNING *
  `
  return rows[0]
})
