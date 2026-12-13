export async function api(method, path, body) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('The local server is not responding.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || 'The local server is not responding.')
  return data
}
