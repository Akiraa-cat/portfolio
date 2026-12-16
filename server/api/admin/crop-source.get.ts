const allowedHosts = new Set([
  'images.unsplash.com',
  'plus.unsplash.com',
  'i.pinimg.com',
  'i.ibb.co',
  'images.pexels.com',
  'cdn.pixabay.com',
  'res.cloudinary.com',
  'image.tmdb.org',
  'media.themoviedb.org',
  'm.media-amazon.com',
  'images-na.ssl-images-amazon.com',
  'i.ytimg.com',
  'lh3.googleusercontent.com',
  'pbs.twimg.com',
  'cdn.shopify.com',
  'upload.wikimedia.org'
])

const allowedContentTypes = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp'
])
const maxImageSize = 8 * 1024 * 1024

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const source = getQuery(event).url
  if (typeof source !== 'string' || source.length > 2048) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A valid image URL is required.'
    })
  }

  let imageUrl: URL
  try {
    imageUrl = new URL(source)
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'A valid image URL is required.'
    })
  }

  if (
    imageUrl.protocol !== 'https:' ||
    imageUrl.username ||
    imageUrl.password ||
    imageUrl.port ||
    !allowedHosts.has(imageUrl.hostname.toLowerCase())
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'This image host is not supported for cropping.'
    })
  }

  let response: Response | undefined
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    try {
      response = await fetch(imageUrl, {
        headers: { Accept: [...allowedContentTypes].join(', ') },
        redirect: 'manual',
        signal: AbortSignal.timeout(10000)
      })
    } catch (error) {
      throw createError({
        statusCode: 502,
        statusMessage:
          error instanceof Error
            ? `Could not fetch the image: ${error.message}`
            : 'Could not fetch the image.'
      })
    }

    if (response.status < 300 || response.status >= 400) break
    const location = response.headers.get('location')
    if (!location || redirectCount === 3) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'The image URL redirects too many times. Use a direct image URL.'
      })
    }

    let redirectedUrl: URL
    try {
      redirectedUrl = new URL(location, imageUrl)
    } catch {
      throw createError({
        statusCode: 400,
        statusMessage: 'The image source returned an invalid redirect.'
      })
    }

    if (
      redirectedUrl.protocol !== 'https:' ||
      redirectedUrl.username ||
      redirectedUrl.password ||
      redirectedUrl.port ||
      !allowedHosts.has(redirectedUrl.hostname.toLowerCase())
    ) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'The image URL redirects to an unsupported host. Use a direct image URL.'
      })
    }
    imageUrl = redirectedUrl
  }
  const imageResponse = response
  if (!imageResponse?.ok || !imageResponse.body) {
    throw createError({
      statusCode: 502,
      statusMessage: `The image source returned HTTP ${imageResponse?.status ?? 'an unknown status'}.`
    })
  }

  const contentType = imageResponse.headers
    .get('content-type')
    ?.split(';')[0]
    ?.trim()
    .toLowerCase()
  if (!contentType || !allowedContentTypes.has(contentType)) {
    throw createError({
      statusCode: 415,
      statusMessage: 'The URL did not return a supported image format.'
    })
  }

  const contentLength = Number(imageResponse.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > maxImageSize) {
    throw createError({
      statusCode: 413,
      statusMessage: 'Image exceeds 8 MB.'
    })
  }

  const reader = imageResponse.body.getReader()
  const chunks: Uint8Array[] = []
  let totalSize = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    totalSize += value.byteLength
    if (totalSize > maxImageSize) {
      await reader.cancel()
      throw createError({
        statusCode: 413,
        statusMessage: 'Image exceeds 8 MB.'
      })
    }
    chunks.push(value)
  }

  setResponseHeader(event, 'Content-Type', contentType)
  setResponseHeader(event, 'Content-Length', totalSize)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  return Buffer.concat(chunks, totalSize)
})
