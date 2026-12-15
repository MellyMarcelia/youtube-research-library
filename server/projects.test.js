import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from './app.js'
import { openDatabase } from './db.js'

async function startApi(t) {
  const server = createApp(openDatabase(':memory:')).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())

  return async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/projects${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    return { status: response.status, body: await response.json() }
  }
}

test('creates, lists and renames a project', async (t) => {
  const api = await startApi(t)
  const created = await api('POST', '', { title: '  Lectures ' })
  assert.equal(created.status, 201)
  assert.equal(created.body.title, 'Lectures')

  await api('PATCH', `/${created.body.id}`, { title: 'Design lectures' })
  const { body } = await api('GET', '')
  assert.deepEqual(body.map((p) => [p.title, p.video_count]), [['Design lectures', 0]])
})

test('rejects missing and overlong titles', async (t) => {
  const api = await startApi(t)
  for (const body of [undefined, {}, { title: '  ' }, { title: 5 }, { title: 'x'.repeat(201) }]) {
    assert.equal((await api('POST', '', body)).status, 400)
  }
})

test('moves a project to the trash and back', async (t) => {
  const api = await startApi(t)
  const { id } = (await api('POST', '', { title: 'Lectures' })).body

  await api('POST', `/${id}/trash`)
  assert.equal((await api('GET', '')).body.length, 0)
  assert.equal((await api('GET', '/trash')).body.length, 1)

  await api('POST', `/${id}/restore`)
  assert.equal((await api('GET', '')).body.length, 1)
  assert.equal((await api('GET', '/trash')).body.length, 0)
})

test('only deletes permanently from the trash', async (t) => {
  const api = await startApi(t)
  const { id } = (await api('POST', '', { title: 'Lectures' })).body

  assert.equal((await api('DELETE', `/${id}`)).status, 404)
  assert.equal((await api('GET', '')).body.length, 1)

  await api('POST', `/${id}/trash`)
  assert.equal((await api('DELETE', `/${id}`)).status, 200)
  assert.equal((await api('GET', '/trash')).body.length, 0)
})

test('adds a video to a project only once', async (t) => {
  const api = await startApi(t)
  const { id } = (await api('POST', '', { title: 'Lectures' })).body
  const video = { youtube_id: 'jNQXAC9IVRw', title: 'Me at the zoo', channel: null, duration_seconds: 19 }

  assert.equal((await api('POST', `/${id}/videos`, video)).status, 201)
  assert.equal((await api('POST', `/${id}/videos`, video)).status, 409)
  assert.equal((await api('GET', '')).body[0].video_count, 1)

  assert.equal((await api('POST', `/${id}/videos`, {})).status, 400)
  assert.equal((await api('POST', '/999/videos', video)).status, 404)
})

test('gets one project with its videos', async (t) => {
  const api = await startApi(t)
  const { id } = (await api('POST', '', { title: 'Lectures' })).body
  await api('POST', `/${id}/videos`, {
    youtube_id: 'jNQXAC9IVRw', title: 'Me at the zoo', channel: null, duration_seconds: 19,
  })

  const { body } = await api('GET', `/${id}`)
  assert.equal(body.title, 'Lectures')
  assert.equal(body.videos[0].title, 'Me at the zoo')
  assert.equal((await api('GET', '/999')).status, 404)
})
