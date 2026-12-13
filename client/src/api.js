// Sends a request to the local server and returns its answer.
// Throws an error with a readable message if something goes wrong.
export async function api(method, path, body) {
  const options = { method }
  if (body) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  let response
  let data
  try {
    response = await fetch(`/api${path}`, options)
    data = await response.json()
  } catch {
    throw new Error('The local server is not responding.')
  }

  if (!response.ok) throw new Error(data.error)
  return data
}
