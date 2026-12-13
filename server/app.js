import express from 'express'
import { projectRoutes } from './projects.js'
import { videoRoutes } from './videos.js'
import { fetchVideo } from './ytdlp.js'

// The tests pass in their own "lookup" so they don't need YouTube.
export function createApp(db, lookup = fetchVideo) {
  const app = express()
  app.use(express.json()) // reads JSON sent by the browser into req.body

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/projects', projectRoutes(db))
  app.use('/api/videos', videoRoutes(lookup))

  // No route above matched
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  // A route crashed. Express knows this is for errors because it has four parameters.
  app.use((error, req, res, next) => {
    console.error(error)
    res.status(error.status || 500).json({ error: 'Something went wrong on the server.' })
  })

  return app
}
