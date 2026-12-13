// Downloads yt-dlp, which reads video details and captions. Run again to update it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { ytDlpPath } from './ytdlp.js'

// The latest release, because older ones stop working when YouTube changes.
const releaseUrl = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download'

const builds = {
  'darwin-arm64': 'yt-dlp_macos',
  'darwin-x64': 'yt-dlp_macos',
  'linux-arm64': 'yt-dlp_linux_aarch64',
  'linux-x64': 'yt-dlp_linux',
  'win32-x64': 'yt-dlp.exe',
}

async function download(name) {
  const response = await fetch(`${releaseUrl}/${name}`)
  if (!response.ok) throw new Error(`Could not download ${name} (HTTP ${response.status}).`)
  return Buffer.from(await response.arrayBuffer())
}

const platform = `${process.platform}-${process.arch}`
const build = builds[platform]
if (!build) throw new Error(`yt-dlp has no download for this computer (${platform}).`)

console.log('Downloading yt-dlp...')
const [file, checksums] = await Promise.all([download(build), download('SHA2-256SUMS')])

const expected = checksums
  .toString()
  .split('\n')
  .map((line) => line.trim().split(/\s+/))
  .find(([, name]) => name === build)?.[0]
if (createHash('sha256').update(file).digest('hex') !== expected) {
  throw new Error('The yt-dlp download does not match its official checksum. Please try again.')
}

// Written under a temporary name first, so a failed setup never replaces a working copy.
mkdirSync(dirname(ytDlpPath), { recursive: true })
writeFileSync(`${ytDlpPath}.new`, file, { mode: 0o755 })
renameSync(`${ytDlpPath}.new`, ytDlpPath)

const version = execFileSync(ytDlpPath, ['--version'], { encoding: 'utf8' }).trim()
console.log(`yt-dlp ${version} is ready.`)
