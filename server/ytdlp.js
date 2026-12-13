import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { libraryDir } from './db.js'

const fileName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
export const ytDlpPath = join(libraryDir, 'bin', fileName)

// execFile starts another program. promisify lets us use it with await.
const runProgram = promisify(execFile)

// Asks yt-dlp for the details of one video.
export async function fetchVideo(youtubeId) {
  const options = [
    '--ignore-config',
    '--no-playlist',
    '--js-runtimes', `node:${process.execPath}`, // yt-dlp needs JavaScript to read YouTube
    '--dump-single-json', // print the details as JSON, download nothing
    `https://www.youtube.com/watch?v=${youtubeId}`,
  ]
  const limits = {
    timeout: 60 * 1000, // stop after 60 seconds
    maxBuffer: 50 * 1024 * 1024, // allow up to 50 MB of output
  }

  const result = await runProgram(ytDlpPath, options, limits)
  const info = JSON.parse(result.stdout)

  return {
    youtube_id: info.id,
    title: info.title,
    channel: info.channel || null,
    duration_seconds: info.duration || null,
    thumbnail_url: `https://i.ytimg.com/vi/${info.id}/hqdefault.jpg`,
    has_captions: hasCaptions(info),
  }
}

function hasCaptions(info) {
  const written = Object.keys(info.subtitles || {})
  const automatic = Object.keys(info.automatic_captions || {})
  const languages = [...written, ...automatic]
  // YouTube lists the chat of a live stream as a subtitle, but it is not one.
  return languages.some((language) => language !== 'live_chat')
}

// Turns a yt-dlp error into a message the user can understand.
export function explainError(error) {
  if (error.code === 'ENOENT') {
    return 'yt-dlp is not installed. Run "npm run setup", then try again.'
  }
  if (error.killed) {
    return 'YouTube took too long to answer. Try again.'
  }
  return 'YouTube could not open this video. It may be private, deleted or blocked.'
}
