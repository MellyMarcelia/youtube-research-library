import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// Kept outside the project folder: cloud sync (OneDrive, iCloud) can corrupt an open database.
export const libraryDir = process.env.LIBRARY_DIR || join(homedir(), '.youtube-research-library')

// ON DELETE CASCADE: deleting a project also deletes its videos, and their transcripts and notes.
const tables = `
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT -- set while the project is in the trash
  );

  CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    youtube_id TEXT NOT NULL,
    title TEXT NOT NULL,
    channel TEXT,
    duration_seconds INTEGER,
    position INTEGER NOT NULL DEFAULT 0,
    UNIQUE (project_id, youtube_id) -- the same video only once per project
  );

  CREATE TABLE IF NOT EXISTS transcript_segments (
    id INTEGER PRIMARY KEY,
    video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    start_seconds REAL NOT NULL,
    text TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    start_seconds REAL NOT NULL, -- the moment in the video this note comes from
    text TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY, -- the name of the setting, for example "model"
    value TEXT NOT NULL
  );
`

export function openDatabase(file) {
  if (!file) {
    mkdirSync(libraryDir, { recursive: true })
    file = join(libraryDir, 'library.db')
  }
  const db = new DatabaseSync(file)
  db.exec(tables)
  return db
}
