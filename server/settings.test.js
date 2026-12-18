import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createApp } from './app.js'
import { openDatabase } from './db.js'

// Starts a test server. "handler" answers the requests: our app, or a fake LM Studio.
async function start(t, handler) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())
  return `http://127.0.0.1:${server.address().port}`
}

async function send(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

test('saves settings and keeps defaults for the rest', async (t) => {
  const api = (await start(t, createApp(openDatabase(':memory:')))) + '/api/settings'

  assert.equal((await send('GET', api)).body.lmstudio_url, 'http://localhost:1234')

  const saved = await send('PUT', api, { lmstudio_url: 'http://localhost:5555', model: 'qwen' })
  assert.deepEqual(saved.body, { lmstudio_url: 'http://localhost:5555', model: 'qwen' })
  assert.deepEqual((await send('GET', api)).body, saved.body)

  assert.equal((await send('PUT', api, { lmstudio_url: 'not an address' })).status, 400)
})

test('lists the models of LM Studio', async (t) => {
  // A fake LM Studio that answers like the real one
  const fakeLmStudio = (req, res) => {
    res.end(JSON.stringify({ data: [{ id: 'qwen/qwen3-4b' }, { id: 'text-embedding-nomic' }] }))
  }
  const lmStudioUrl = await start(t, fakeLmStudio)
  const api = (await start(t, createApp(openDatabase(':memory:')))) + '/api/settings'

  const found = await send('POST', api + '/test', { lmstudio_url: lmStudioUrl })
  assert.deepEqual(found.body, ['qwen/qwen3-4b'])

  const missing = await send('POST', api + '/test', { lmstudio_url: 'http://127.0.0.1:1' })
  assert.equal(missing.status, 502)
})
