import { Router } from 'express'

// Used until the user saves their own settings
const defaults = {
  lmstudio_url: 'http://localhost:1234', // the address LM Studio uses when you start its server
  model: '',
}

// Returns all settings: the saved ones, and the defaults for the rest.
export function readSettings(db) {
  const settings = { ...defaults }
  const rows = db.prepare('SELECT key, value FROM settings').all()
  for (const row of rows) {
    settings[row.key] = row.value
  }
  return settings
}

// Returns the text without spaces around it, or '' if it is not text.
function readText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function settingsRoutes(db) {
  const router = Router()

  router.get('/', (req, res) => {
    res.json(readSettings(db))
  })

  router.put('/', (req, res) => {
    const url = readText(req.body?.lmstudio_url)
    const model = readText(req.body?.model)
    if (!URL.canParse(url)) return res.status(400).json({ error: 'Enter a full address, like http://localhost:1234.' })

    // INSERT OR REPLACE adds the setting, or overwrites it if it is already there.
    const save = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
    save.run('lmstudio_url', url)
    save.run('model', model)
    res.json(readSettings(db))
  })

  // Asks LM Studio which models it has. Uses the address in the form, even before it is saved.
  router.post('/test', async (req, res) => {
    const url = readText(req.body?.lmstudio_url)
    if (!URL.canParse(url)) return res.status(400).json({ error: 'Enter a full address, like http://localhost:1234.' })

    let data
    try {
      const response = await fetch(new URL('/v1/models', url), { signal: AbortSignal.timeout(5000) })
      data = await response.json()
    } catch {
      return res.status(502).json({ error: 'Could not reach LM Studio at this address. Is its server started?' })
    }

    const names = data.data.map((model) => model.id)
    // Embedding models cannot write text, so they are left out.
    const models = names.filter((name) => !name.includes('embed'))
    res.json(models)
  })

  return router
}
