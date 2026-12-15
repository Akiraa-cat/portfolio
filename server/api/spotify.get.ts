type SpotifyImage = {
  url?: string
}

type SpotifyArtist = {
  name: string
}

type SpotifyTrack = {
  name: string
  artists: SpotifyArtist[]
  album: {
    images: SpotifyImage[]
  }
  external_urls: {
    spotify: string
  }
  duration_ms: number
}

type SpotifyTopTracks = {
  items?: SpotifyTrack[]
}

type SpotifyCurrentlyPlaying = {
  item?: SpotifyTrack
  is_playing: boolean
  progress_ms: number
}

const mapTrack = (track: SpotifyTrack) => ({
  title: track.name,
  artist: track.artists.map((artist) => artist.name).join(', '),
  img: track.album.images[0]?.url,
  url: track.external_urls.spotify
})

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const credentials = [
    config.spotifyClientId,
    config.spotifyClientSecret,
    config.spotifyRefreshToken
  ]

  if (credentials.some((value) => !value)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Spotify environment variables are not configured.'
    })
  }

  const basic = Buffer.from(
    `${config.spotifyClientId}:${config.spotifyClientSecret}`
  ).toString('base64')

  const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: config.spotifyRefreshToken
    })
  })

  if (!tokenResponse.ok) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Unable to refresh the Spotify access token.'
    })
  }

  const tokenData = (await tokenResponse.json()) as { access_token?: string }
  if (!tokenData.access_token) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Spotify did not return an access token.'
    })
  }

  const headers = { Authorization: `Bearer ${tokenData.access_token}` }
  const [topResponse, nowResponse] = await Promise.all([
    fetch(
      'https://api.spotify.com/v1/me/top/tracks?limit=9&time_range=short_term',
      {
        headers
      }
    ),
    fetch('https://api.spotify.com/v1/me/player/currently-playing', { headers })
  ])

  if (!topResponse.ok) {
    const statusMessage =
      topResponse.status === 403
        ? 'Spotify requires an active Premium subscription for the app owner.'
        : 'Unable to load Spotify top tracks.'

    throw createError({
      statusCode: topResponse.status === 403 ? 403 : 502,
      statusMessage
    })
  }

  const top = (await topResponse.json()) as SpotifyTopTracks
  const now =
    nowResponse.status === 200
      ? ((await nowResponse.json()) as SpotifyCurrentlyPlaying)
      : null

  setHeaders(event, {
    'Cache-Control': 's-maxage=30, stale-while-revalidate=60',
    'Access-Control-Allow-Origin': '*'
  })

  return {
    tracks: (top.items || []).map(mapTrack),
    now: now?.item
      ? {
          ...mapTrack(now.item),
          isPlaying: now.is_playing,
          progress: now.progress_ms,
          duration: now.item.duration_ms
        }
      : null
  }
})
