// Turns 125 into "2 min 5 s"
export function formatDuration(seconds) {
  if (!seconds) return 'Unknown'
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${seconds % 60} s`
}

// Turns 125 into "2:05"
export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}
