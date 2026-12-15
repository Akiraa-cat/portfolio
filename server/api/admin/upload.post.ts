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

  const config = useRuntimeConfig()
  if (process.env.NODE_ENV === 'production') {
    if (!config.cloudinaryCloudName || !config.cloudinaryUploadPreset) {
      throw createError({
        statusCode: 503,
        statusMessage:
          'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET.'
      })
    }

    const uploadData = new FormData()
    uploadData.append(
      'file',
      `data:${file.type || 'application/octet-stream'};base64,${file.data.toString('base64')}`
    )
    uploadData.append('upload_preset', String(config.cloudinaryUploadPreset))
    uploadData.append('folder', `portfolio/${folder}`)
    uploadData.append('public_id', `${prefix || 'image'}-${randomUUID()}`)

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${String(config.cloudinaryCloudName)}/image/upload`,
      {
        method: 'POST',
        body: uploadData
      }
    )
    const result = (await response.json()) as {
      secure_url?: string
      error?: { message?: string }
    }
    if (!response.ok || !result.secure_url) {
      throw createError({
        statusCode: 502,
        statusMessage:
          result.error?.message || 'Cloudinary rejected the image upload.'
      })
    }

    return { path: result.secure_url }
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
