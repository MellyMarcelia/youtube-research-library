import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from './app.js'
import { openDatabase } from './db.js'
import { findCaptions, readSegments } from './ytdlp.js'

test('picks captions in the language of the video', () => {
  const subtitles = { ar: 'arabic', 'en-GB': 'english' }
  const automatic_captions = { en: 'automatic english', nl: 'automatic dutch' }

  assert.equal(findCaptions({ language: 'en-US', subtitles, automatic_captions }), 'english')
  assert.equal(findCaptions({ language: 'nl', subtitles, automatic_captions }), 'automatic dutch')
  assert.equal(findCaptions({ language: 'fr', subtitles, automatic_captions }), null)
})

test('turns caption events into segments', () => {
  const events = [
    { tStartMs: 0 },
    { tStartMs: 1200, segs: [{ utf8: 'All right,\nso' }, { utf8: ' here we are' }] },
    { tStartMs: 2000, segs: [{ utf8: '\n' }] },
  ]
  assert.deepEqual(readSegments(events), [{ start_seconds: 1.2, text: 'All right, so here we are' }])
})

test('saves a transcript once', async (t) => {
  const db = openDatabase(':memory:')
  db.exec(`
    INSERT INTO projects (id, title) VALUES (1, 'Lectures');
    INSERT INTO videos (id, project_id, youtube_id, title) VALUES (1, 1, 'with', 'A'), (2, 1, 'without', 'B');
  `)
  const youtube = {
    fetchTranscript: async (id) => (id === 'with' ? [{ start_seconds: 1.2, text: 'Hello' }] : []),
  }
  const server = createApp(db, youtube).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())

  async function getStatus(videoId) {
    const url = `http://127.0.0.1:${server.address().port}/api/videos/${videoId}/transcript`
    const response = await fetch(url, { method: 'POST' })
    return response.status
  }
  assert.equal(await getStatus(1), 201)
  assert.equal(await getStatus(1), 409) // already has one
  assert.equal(await getStatus(2), 422) // no captions
  assert.equal(await getStatus(99), 404)

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/videos/1`)
  const video = await response.json()
  assert.equal(video.title, 'A')
  assert.equal(video.transcript.length, 1)
  assert.equal(video.transcript[0].text, 'Hello')
})

test('edits a line of a transcript', async (t) => {
  const db = openDatabase(':memory:')
  db.exec(`
    INSERT INTO projects (id, title) VALUES (1, 'Lectures');
    INSERT INTO videos (id, project_id, youtube_id, title) VALUES (1, 1, 'abc', 'A');
    INSERT INTO transcript_segments (id, video_id, start_seconds, text) VALUES (1, 1, 0, 'Helo');
  `)
  const server = createApp(db, {}).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())

  async function edit(path, text) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/videos/${path}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    return response.status
  }
  assert.equal(await edit('1/transcript/1', ' Hello '), 200)
  assert.equal(await edit('1/transcript/1', ''), 400)
  assert.equal(await edit('2/transcript/1', 'Hello'), 404) // the line belongs to another video
  assert.equal(db.prepare('SELECT text FROM transcript_segments').get().text, 'Hello')
})
