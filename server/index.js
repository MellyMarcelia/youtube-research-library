import { createApp } from './app.js'

const port = Number(process.env.PORT) || 3001

// Only listen on this computer: the library is personal and has no login.
createApp().listen(port, '127.0.0.1', (error) => {
  if (error) throw error
  console.log(`Server running at http://localhost:${port}`)
})
