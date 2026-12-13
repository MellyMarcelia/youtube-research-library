import express from 'express'
import { projectRoutes } from './projects.js'
import { videoRoutes } from './videos.js'
import { fetchVideo as fetchFromYouTube } from './ytdlp.js'

export function createApp(db, { fetchVideo = fetchFromYouTube } = {}) {
  const app = express()
  app.use(express.json({ limit: '10mb' }))

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/projects', projectRoutes(db))
  app.use('/api/videos', videoRoutes(fetchVideo))

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  app.use((error, req, res, next) => {
    const status = error.status || 500
    if (status >= 500) console.error(error)
    res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : error.message })
  })

  return app
}
