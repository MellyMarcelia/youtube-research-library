import { Router } from 'express'
import { VideoError } from './ytdlp.js'

// Finds the video id in any common YouTube link. Returns null for anything else.
export function parseVideoId(link) {
  let url
  try {
    url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id
  if (host === 'youtu.be') id = first
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (first === 'watch') id = url.searchParams.get('v')
    else if (['shorts', 'live', 'embed'].includes(first)) id = second
  }
  return /^[\w-]{11}$/.test(id ?? '') ? id : null
}

export function videoRoutes(fetchVideo) {
  const router = Router()

  // Returns a video's details for review. Nothing is saved yet.
  router.post('/lookup', async (req, res) => {
    const link = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
    const id = parseVideoId(link)
    if (!id) return res.status(400).json({ error: 'Enter a link to a YouTube video.' })
    try {
      res.json(await fetchVideo(id))
    } catch (error) {
      if (!(error instanceof VideoError)) throw error
      res.status(502).json({ error: error.message })
    }
  })

  return router
}
