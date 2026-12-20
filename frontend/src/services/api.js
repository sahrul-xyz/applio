const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
const CSRF_HEADERS = { 'X-Requested-With': 'XMLHttpRequest' }

let accessToken = null
let refreshPromise = null

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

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

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: CSRF_HEADERS,
    })
      .then(async (response) => {
        const data = await parseResponse(response)
        if (!response.ok) {
          accessToken = null
          return null
        }
        accessToken = data?.data?.accessToken ?? null
        return accessToken
      })
      .catch(() => {
        accessToken = null
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

export async function apiRequest(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { ...CSRF_HEADERS }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`

  let response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401 && auth && retry) {
    const token = await refreshAccessToken()
    if (token) {
      return apiRequest(path, { method, body, auth, retry: false })
    }
  }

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
