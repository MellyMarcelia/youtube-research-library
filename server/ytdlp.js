import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { libraryDir } from './db.js'

const fileName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
export const ytDlpPath = join(libraryDir, 'bin', fileName)

// execFile starts another program. promisify lets us use it with await.
const runProgram = promisify(execFile)

// Asks yt-dlp for everything it knows about one video.
async function readInfo(youtubeId) {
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
  return JSON.parse(result.stdout)
}

// Returns the details we show when reviewing a video.
export async function fetchVideo(youtubeId) {
  const info = await readInfo(youtubeId)
  return {
    youtube_id: info.id,
    title: info.title,
    channel: info.channel || null,
    duration_seconds: info.duration || null,
    thumbnail_url: `https://i.ytimg.com/vi/${info.id}/hqdefault.jpg`,
    has_captions: findCaptions(info) !== null,
  }
}

// Returns the transcript as a list of { start_seconds, text }. The list is empty without captions.
export async function fetchTranscript(youtubeId) {
  const info = await readInfo(youtubeId)
  const captions = findCaptions(info)
  if (!captions) return []

  // YouTube offers captions in several file formats. json3 is the one that is JSON.
  const file = captions.find((format) => format.ext === 'json3')
  const response = await fetch(file.url)
  if (!response.ok) throw new Error(`YouTube did not send the captions (${response.status}).`)
  const data = await response.json()
  return readSegments(data.events)
}

// Picks captions in the language of the video. Captions written by a person come first,
// because automatic ones contain more mistakes. Returns null if there are none.
export function findCaptions(info) {
  const videoLanguage = getLanguage(info.language || 'en')

  for (const captions of [info.subtitles, info.automatic_captions]) {
    for (const name in captions) {
      if (getLanguage(name) === videoLanguage) return captions[name]
    }
  }
  return null
}

// "en-US" and "en-GB" are both "en"
function getLanguage(name) {
  return name.split('-')[0]
}

// Turns YouTube's caption events into our own simple format.
export function readSegments(events) {
  const segments = []
  for (const event of events) {
    const pieces = event.segs || [] // some events only hold layout, no text
    const text = pieces.map((piece) => piece.utf8).join('').replaceAll('\n', ' ').trim()
    if (text) segments.push({ start_seconds: event.tStartMs / 1000, text })
  }
  return segments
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
