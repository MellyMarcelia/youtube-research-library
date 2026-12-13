import { Router } from 'express'

const MAX_TITLE_LENGTH = 200

function readTitle(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  return title && title.length <= MAX_TITLE_LENGTH ? title : null
}

export function projectRoutes(db) {
  const router = Router()

  const list = (condition, order) =>
    db.prepare(`
      SELECT p.*, (SELECT count(*) FROM videos WHERE project_id = p.id) AS video_count
      FROM projects p WHERE ${condition} ORDER BY ${order}, p.id DESC
    `)
  const listActive = list('p.deleted_at IS NULL', 'p.updated_at DESC')
  const listTrash = list('p.deleted_at IS NOT NULL', 'p.deleted_at DESC')

  const insert = db.prepare('INSERT INTO projects (title) VALUES (?) RETURNING *')
  const rename = db.prepare(`
    UPDATE projects SET title = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND deleted_at IS NULL RETURNING *
  `)
  const trash = db.prepare(`
    UPDATE projects SET deleted_at = CURRENT_TIMESTAMP
    WHERE id = ? AND deleted_at IS NULL RETURNING *
  `)
  const restore = db.prepare(`
    UPDATE projects SET deleted_at = NULL
    WHERE id = ? AND deleted_at IS NOT NULL RETURNING *
  `)
  // Only projects already in the trash can be removed for good.
  const remove = db.prepare('DELETE FROM projects WHERE id = ? AND deleted_at IS NOT NULL RETURNING id')

  const badTitle = (res) =>
    res.status(400).json({ error: `Enter a title of 1 to ${MAX_TITLE_LENGTH} characters.` })

  const sendFound = (res, project, message) =>
    project ? res.json(project) : res.status(404).json({ error: message })

  router.get('/', (req, res) => {
    res.json(listActive.all())
  })

  router.get('/trash', (req, res) => {
    res.json(listTrash.all())
  })

  router.post('/', (req, res) => {
    const title = readTitle(req.body)
    if (!title) return badTitle(res)
    res.status(201).json(insert.get(title))
  })

  router.patch('/:id', (req, res) => {
    const title = readTitle(req.body)
    if (!title) return badTitle(res)
    sendFound(res, rename.get(title, req.params.id), 'This project is not in the library.')
  })

  router.post('/:id/trash', (req, res) => {
    sendFound(res, trash.get(req.params.id), 'This project is not in the library.')
  })

  router.post('/:id/restore', (req, res) => {
    sendFound(res, restore.get(req.params.id), 'This project is not in the trash.')
  })

  router.delete('/:id', (req, res) => {
    sendFound(res, remove.get(req.params.id), 'Only projects in the trash can be deleted permanently.')
  })

  return router
}
