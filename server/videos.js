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

export function videoRoutes(db, youtube) {
  const router = Router()

  // Returns a video's details for review. Nothing is saved yet.
  router.post('/lookup', async (req, res) => {
    const id = parseVideoId(req.body?.url)
    if (!id) {
      return res.status(400).json({ error: 'Enter a full link to a YouTube video.' })
    }

    try {
      const video = await youtube.fetchVideo(id)
      res.json(video)
    } catch (error) {
      console.error(error)
      res.status(502).json({ error: explainError(error) })
    }
  })

  // Get one video and its transcript
  router.get('/:id', (req, res) => {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id)
    if (!video) return res.status(404).json({ error: 'This video is not in the library.' })

    video.transcript = db.prepare('SELECT * FROM transcript_segments WHERE video_id = ? ORDER BY start_seconds')
      .all(video.id)
    res.json(video)
  })

  // Gets a saved video's transcript from YouTube and saves it
  router.post('/:id/transcript', async (req, res) => {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id)
    if (!video) return res.status(404).json({ error: 'This video is not in the library.' })

    let segments
    try {
      segments = await youtube.fetchTranscript(video.youtube_id)
    } catch (error) {
      console.error(error)
      return res.status(502).json({ error: explainError(error) })
    }
    if (segments.length === 0) {
      return res.status(422).json({ error: 'This video has no captions in its own language.' })
    }

    // Never overwrite a transcript, because the user may have edited it.
    const existing = db.prepare('SELECT id FROM transcript_segments WHERE video_id = ?').get(video.id)
    if (existing) return res.status(409).json({ error: 'This video already has a transcript.' })

    saveTranscript(db, video.id, segments)
    res.status(201).json(segments)
  })

  // Change the text of one line of a transcript
  router.patch('/:videoId/transcript/:segmentId', (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
    if (!text) return res.status(400).json({ error: 'A line of the transcript cannot be empty.' })

    const result = db.prepare('UPDATE transcript_segments SET text = ? WHERE id = ? AND video_id = ?')
      .run(text, req.params.segmentId, req.params.videoId)
    if (result.changes === 0) return res.status(404).json({ error: 'This line is not in the transcript.' })
    res.json({ ok: true })
  })

  return router
}

// Saves all segments or none: if one fails, ROLLBACK undoes the others.
function saveTranscript(db, videoId, segments) {
  const insert = db.prepare('INSERT INTO transcript_segments (video_id, start_seconds, text) VALUES (?, ?, ?)')
  db.exec('BEGIN')
  try {
    for (const segment of segments) {
      insert.run(videoId, segment.start_seconds, segment.text)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
