import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, relative, resolve } from 'node:path'

const allowedFolders = new Set([
  'project',
  'certificate',
  'film',
  'gallery/work',
  'gallery/organization'
])
const allowedMimeTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg']
])

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file')
  const folder = parts?.find((part) => part.name === 'folder')?.data.toString()
  const prefix = parts?.find((part) => part.name === 'prefix')?.data.toString()

  const isGalleryFolder = /^gallery\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
    folder || ''
  )
  if (
    !file?.data ||
    !file.filename ||
    !folder ||
    (!allowedFolders.has(folder) && !isGalleryFolder)
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid upload.' })
  }
  if (file.data.length > 8 * 1024 * 1024) {
    throw createError({ statusCode: 413, statusMessage: 'Image exceeds 8 MB.' })
  }
  const extension = allowedMimeTypes.get(file.type || '')
  if (!extension) {
    throw createError({
      statusCode: 415,
      statusMessage: 'Unsupported image type.'
    })
  }
  if (folder === 'film' && !['L', 'P'].includes(prefix || '')) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Film prefix must be L or P.'
    })
  }

  const publicRoot = resolve(process.cwd(), 'public')
  const destination = resolve(publicRoot, 'images', folder)
  if (relative(publicRoot, destination).startsWith('..')) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid destination.'
    })
  }

  const originalExtension = extname(file.filename).toLowerCase()
  const safeExtension =
    allowedMimeTypes.get(file.type || '') || originalExtension
  const filename = `${prefix ? `${prefix}-` : ''}${randomUUID()}${safeExtension}`
  await mkdir(destination, { recursive: true })
  await writeFile(resolve(destination, filename), file.data)

  return { path: `/images/${folder}/${filename}` }
})
