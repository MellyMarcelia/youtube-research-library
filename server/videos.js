import { Router } from 'express'
import { explainError } from './ytdlp.js'

// Finds the video id in a YouTube link. Returns null if there is none.
export function parseVideoId(link) {
  if (!URL.canParse(link)) return null

  const url = new URL(link)
  const parts = url.pathname.split('/') // "/shorts/abc" becomes ['', 'shorts', 'abc']
  const youtubeHosts = ['www.youtube.com', 'youtube.com', 'm.youtube.com', 'music.youtube.com']
  let id = null

  if (url.hostname === 'youtu.be') {
    id = parts[1]
  } else if (youtubeHosts.includes(url.hostname)) {
    if (parts[1] === 'watch') id = url.searchParams.get('v')
    if (['shorts', 'live', 'embed'].includes(parts[1])) id = parts[2]
  }

  // A video id is always 11 letters, digits, dashes or underscores.
  const isValid = /^[A-Za-z0-9_-]{11}$/.test(id)
  return isValid ? id : null
}

export function videoRoutes(fetchVideo) {
  const router = Router()

  // Returns a video's details for review. Nothing is saved yet.
  router.post('/lookup', async (req, res) => {
    const id = parseVideoId(req.body?.url)
    if (!id) {
      return res.status(400).json({ error: 'Enter a full link to a YouTube video.' })
    }

    try {
      const video = await fetchVideo(id)
      res.json(video)
    } catch (error) {
      console.error(error)
      res.status(502).json({ error: explainError(error) })
    }
  })

  return router
}
