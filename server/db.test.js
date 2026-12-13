import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { openDatabase } from './db.js'

test('keeps projects when the library is reopened', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'library-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'library.db')

  const first = openDatabase(file)
  first.prepare('INSERT INTO projects (title) VALUES (?)').run('Lectures')
  first.close()

  const second = openDatabase(file)
  assert.equal(second.prepare('SELECT title FROM projects').get().title, 'Lectures')
  second.close()
})

test('removes videos and notes together with their project', () => {
  const db = openDatabase(':memory:')
  db.exec(`
    INSERT INTO projects (id, title) VALUES (1, 'Lectures');
    INSERT INTO videos (id, project_id, youtube_id, title) VALUES (1, 1, 'abc', 'Intro');
    INSERT INTO notes (video_id, start_seconds, text) VALUES (1, 12.5, 'Key idea');
    DELETE FROM projects;
  `)
  assert.equal(db.prepare('SELECT count(*) AS n FROM videos').get().n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM notes').get().n, 0)
})
