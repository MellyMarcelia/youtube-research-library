// Turns 125 into "2 min 5 s"
export function formatDuration(seconds) {
  if (!seconds) return 'Unknown'
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${seconds % 60} s`
}
