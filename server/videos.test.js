import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from './app.js'
import { openDatabase } from './db.js'
import { parseVideoId } from './videos.js'
import { VideoError } from './ytdlp.js'

test('finds the video id in common YouTube links', () => {
  for (const link of [
    'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    'https://www.youtube.com/watch?list=PL123&v=jNQXAC9IVRw&t=5s',
    'youtube.com/watch?v=jNQXAC9IVRw',
    'https://m.youtube.com/watch?v=jNQXAC9IVRw',
    'https://youtu.be/jNQXAC9IVRw?si=abc',
    'https://www.youtube.com/shorts/jNQXAC9IVRw',
    'https://www.youtube.com/live/jNQXAC9IVRw',
  ]) {
    assert.equal(parseVideoId(link), 'jNQXAC9IVRw', link)
  }
})

test('rejects anything that is not a YouTube video', () => {
  for (const link of [
    '',
    'hello',
    'https://vimeo.com/12345',
    'https://youtube.com.example.com/watch?v=jNQXAC9IVRw',
    'https://www.youtube.com/playlist?list=PL123',
    'https://www.youtube.com/watch?v=--exec',
  ]) {
    assert.equal(parseVideoId(link), null, link)
  }
})

test('looks up a video and passes on readable errors', async (t) => {
  const fetchVideo = async (id) => {
    if (id === 'unavailable') throw new VideoError('Video unavailable')
    return { youtube_id: id, title: 'Me at the zoo' }
  }
  const server = createApp(openDatabase(':memory:'), { fetchVideo }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())
  const lookup = async (url) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/videos/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    return [response.status, await response.json()]
  }

  assert.deepEqual(await lookup(' https://youtu.be/jNQXAC9IVRw '), [
    200,
    { youtube_id: 'jNQXAC9IVRw', title: 'Me at the zoo' },
  ])
  assert.deepEqual(await lookup('https://youtu.be/unavailable'), [502, { error: 'Video unavailable' }])
  assert.equal((await lookup('https://vimeo.com/12345'))[0], 400)
})
