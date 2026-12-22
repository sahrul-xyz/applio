const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
const CSRF_HEADERS = { 'X-Requested-With': 'XMLHttpRequest' }

async function parseResponse(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { ...CSRF_HEADERS }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const data = await parseResponse(response)
  if (!response.ok) {
    const error = new Error(data?.message || 'Request failed')
    error.status = response.status
    error.code = data?.code
    error.errors = data?.errors ?? []
    throw error
  }
  return data
}

export { API_URL, CSRF_HEADERS }
