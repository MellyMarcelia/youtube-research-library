import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { libraryDir } from './db.js'

export const ytDlpPath = join(libraryDir, 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')

const run = promisify(execFile)

// An error whose message is meant for the user.
export class VideoError extends Error {}

export async function fetchVideo(youtubeId) {
  let stdout
  try {
    ;({ stdout } = await run(
      ytDlpPath,
      [
        '--ignore-config',
        '--no-playlist',
        '--js-runtimes', `node:${process.execPath}`,
        '--dump-single-json',
        `https://www.youtube.com/watch?v=${youtubeId}`,
      ],
      { timeout: 60_000, maxBuffer: 50 * 1024 * 1024 },
    ))
  } catch (error) {
    throw new VideoError(explain(error))
  }

  const info = JSON.parse(stdout)
  const captions = Object.keys({ ...info.subtitles, ...info.automatic_captions })
  return {
    youtube_id: info.id,
    title: info.title,
    channel: info.channel ?? info.uploader ?? null,
    duration_seconds: info.duration ?? null,
    thumbnail_url: `https://i.ytimg.com/vi/${info.id}/hqdefault.jpg`,
    has_captions: captions.some((language) => language !== 'live_chat'),
  }
}

function explain(error) {
  if (error.code === 'ENOENT') return 'yt-dlp is not installed. Run "npm run setup", then try again.'
  if (error.killed) return 'YouTube took too long to answer. Try again.'
  const reason = /^ERROR: (?:\[[^\]]+\] )?(?:[\w-]{11}: )?(.+)$/m.exec(error.stderr)?.[1]
  return reason ? `YouTube could not open this video: ${reason}` : 'Could not read this video from YouTube.'
}
