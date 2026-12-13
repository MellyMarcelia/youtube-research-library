import { join } from 'node:path'
import { libraryDir } from './db.js'

export const ytDlpPath = join(libraryDir, 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
