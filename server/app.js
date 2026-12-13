import express from 'express'

export function createApp() {
  const app = express()
  app.use(express.json({ limit: '10mb' }))

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  return app
}
