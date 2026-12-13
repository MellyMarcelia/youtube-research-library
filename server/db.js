import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// Kept outside the project folder: cloud sync (OneDrive, iCloud) can corrupt an open database.
export const libraryDir = process.env.LIBRARY_DIR || join(homedir(), '.youtube-research-library')

// Each entry upgrades the database by one version. Add new ones at the end, never edit old ones.
const migrations = [
  `
  CREATE TABLE projects (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT -- set while the project is in the trash
  );

  CREATE TABLE videos (
    id INTEGER PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    youtube_id TEXT NOT NULL,
    title TEXT NOT NULL,
    channel TEXT,
    duration_seconds INTEGER,
    position INTEGER NOT NULL DEFAULT 0,
    UNIQUE (project_id, youtube_id)
  );

  CREATE TABLE transcript_segments (
    id INTEGER PRIMARY KEY,
    video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    start_seconds REAL NOT NULL,
    text TEXT NOT NULL
  );
  CREATE INDEX transcript_by_time ON transcript_segments (video_id, start_seconds);

  CREATE TABLE notes (
    id INTEGER PRIMARY KEY,
    video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    start_seconds REAL NOT NULL, -- the moment in the video this note comes from
    text TEXT NOT NULL
  );
  CREATE INDEX notes_by_time ON notes (video_id, start_seconds);
  `,
]

export function openDatabase(file) {
  if (!file) {
    mkdirSync(libraryDir, { recursive: true })
    file = join(libraryDir, 'library.db')
  }
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON')

  const { user_version: version } = db.prepare('PRAGMA user_version').get()
  for (let i = version; i < migrations.length; i++) {
    db.exec(`BEGIN; ${migrations[i]}; PRAGMA user_version = ${i + 1}; COMMIT;`)
  }
  return db
}
