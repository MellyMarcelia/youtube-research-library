import { Router } from 'express'

const titleError = 'Enter a title of 1 to 200 characters.'

// Returns the title without spaces around it, or null if it is not valid.
function readTitle(body) {
  if (typeof body?.title !== 'string') return null
  const title = body.title.trim()
  if (title.length < 1 || title.length > 200) return null
  return title
}

export function projectRoutes(db) {
  const router = Router()

  // List the projects in the library
  router.get('/', (req, res) => {
    const projects = db.prepare(`
      SELECT *, (SELECT count(*) FROM videos WHERE project_id = projects.id) AS video_count
      FROM projects WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC
    `).all()
    res.json(projects)
  })

  // List the projects in the trash
  router.get('/trash', (req, res) => {
    const projects = db.prepare(`
      SELECT *, (SELECT count(*) FROM videos WHERE project_id = projects.id) AS video_count
      FROM projects WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, id DESC
    `).all()
    res.json(projects)
  })

  // Get one project and its videos
  router.get('/:id', (req, res) => {
    const project = db.prepare('SELECT * FROM projects WHERE id = ? AND deleted_at IS NULL').get(req.params.id)
    if (!project) return res.status(404).json({ error: 'This project is not in the library.' })

    project.videos = db.prepare('SELECT * FROM videos WHERE project_id = ? ORDER BY id').all(req.params.id)
    res.json(project)
  })

  // Create a project
  router.post('/', (req, res) => {
    const title = readTitle(req.body)
    if (!title) return res.status(400).json({ error: titleError })

    const project = db.prepare('INSERT INTO projects (title) VALUES (?) RETURNING *').get(title)
    res.status(201).json(project)
  })

  // Rename a project
  router.patch('/:id', (req, res) => {
    const title = readTitle(req.body)
    if (!title) return res.status(400).json({ error: titleError })

    const result = db.prepare(`
      UPDATE projects SET title = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND deleted_at IS NULL
    `).run(title, req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'This project is not in the library.' })
    res.json({ ok: true })
  })

  // Move a project to the trash
  router.post('/:id/trash', (req, res) => {
    const result = db.prepare(`
      UPDATE projects SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL
    `).run(req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'This project is not in the library.' })
    res.json({ ok: true })
  })

  // Take a project out of the trash
  router.post('/:id/restore', (req, res) => {
    const result = db.prepare(`
      UPDATE projects SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL
    `).run(req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'This project is not in the trash.' })
    res.json({ ok: true })
  })

  // Delete a project for good. Only works if it is already in the trash.
  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM projects WHERE id = ? AND deleted_at IS NOT NULL').run(req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'This project is not in the trash.' })
    res.json({ ok: true })
  })

  // Add a video to a project
  router.post('/:id/videos', (req, res) => {
    const projectId = req.params.id
    const video = req.body
    if (!video?.youtube_id || !video.title) {
      return res.status(400).json({ error: 'The video details are missing.' })
    }

    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND deleted_at IS NULL').get(projectId)
    if (!project) return res.status(404).json({ error: 'This project is not in the library.' })

    const existing = db.prepare('SELECT id FROM videos WHERE project_id = ? AND youtube_id = ?')
      .get(projectId, video.youtube_id)
    if (existing) return res.status(409).json({ error: 'This video is already in that project.' })

    db.prepare(`
      INSERT INTO videos (project_id, youtube_id, title, channel, duration_seconds)
      VALUES (?, ?, ?, ?, ?)
    `).run(projectId, video.youtube_id, video.title, video.channel, video.duration_seconds)
    db.prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(projectId)
    res.status(201).json({ ok: true })
  })

  return router
}
