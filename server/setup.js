// Downloads yt-dlp, which reads video details and captions. Run again to update it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { ytDlpPath } from './ytdlp.js'

// The latest release, because older ones stop working when YouTube changes.
const releaseUrl = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download'

// Each type of computer needs its own file.
const files = {
  'darwin-arm64': 'yt-dlp_macos', // darwin is macOS
  'darwin-x64': 'yt-dlp_macos',
  'linux-arm64': 'yt-dlp_linux_aarch64',
  'linux-x64': 'yt-dlp_linux',
  'win32-x64': 'yt-dlp.exe',
}

async function download(name) {
  const response = await fetch(`${releaseUrl}/${name}`)
  if (!response.ok) throw new Error(`Could not download ${name}.`)
  return Buffer.from(await response.arrayBuffer())
}

const computer = `${process.platform}-${process.arch}`
const fileName = files[computer]
if (!fileName) throw new Error(`yt-dlp has no download for this computer (${computer}).`)

console.log('Downloading yt-dlp...')
const program = await download(fileName)
const checksums = await download('SHA2-256SUMS')

// A checksum is a fingerprint of a file. If ours is in the official list, the download is intact.
const fingerprint = createHash('sha256').update(program).digest('hex')
const lines = checksums.toString().split('\n')
if (!lines.includes(`${fingerprint}  ${fileName}`)) {
  throw new Error('The yt-dlp download is damaged. Please try again.')
}

mkdirSync(dirname(ytDlpPath), { recursive: true })
writeFileSync(ytDlpPath, program, { mode: 0o755 }) // 0o755 means the file may be run as a program

const version = execFileSync(ytDlpPath, ['--version']).toString().trim()
console.log(`yt-dlp ${version} is ready.`)
