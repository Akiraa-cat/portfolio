export default defineEventHandler(async (event) => {
  const sql = useDatabase()
  const [projects, films, certificates, galleryCategories, galleries] =
    await Promise.all([
      sql`SELECT id, title, description, url, image_1, image_2, image_3, sort_order
        FROM projects
        ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT id, title, description, url, landscape_image, portrait_image, sort_order
        FROM films
        ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT id, title, image, sort_order
        FROM certificates
        ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT id, name, slug, sort_order
        FROM gallery_categories
        ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT g.id, g.category_id, c.name AS category_name, c.slug AS category_slug,
               g.title, g.image, g.height, g.sort_order
        FROM galleries g
        JOIN gallery_categories c ON c.id = g.category_id
        ORDER BY c.sort_order ASC, g.sort_order ASC, g.created_at ASC`
    ])

  setHeaders(event, {
    'Cache-Control': 's-maxage=30, stale-while-revalidate=60'
  })

  return {
    projects,
    films,
    certificates,
    galleryCategories,
    galleries
  }
})
