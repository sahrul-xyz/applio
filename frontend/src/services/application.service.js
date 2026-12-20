import { apiRequest } from './api.js'

function toQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value)
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const applicationService = {
  list(params) {
    return apiRequest(`/applications${toQuery(params)}`)
  },
  get(id) {
    return apiRequest(`/applications/${id}`)
  },
  create(payload) {
    return apiRequest('/applications', { method: 'POST', body: payload })
  },
  update(id, payload) {
    return apiRequest(`/applications/${id}`, { method: 'PUT', body: payload })
  },
  remove(id) {
    return apiRequest(`/applications/${id}`, { method: 'DELETE' })
  },
  updateStatus(id, status) {
    return apiRequest(`/applications/${id}/status`, { method: 'PATCH', body: { status } })
  },
  history(id) {
    return apiRequest(`/applications/${id}/history`)
  },
  notes(id, params) {
    return apiRequest(`/applications/${id}/notes${toQuery(params)}`)
  },
  createNote(id, payload) {
    return apiRequest(`/applications/${id}/notes`, { method: 'POST', body: payload })
  },
  updateNote(id, payload) {
    return apiRequest(`/notes/${id}`, { method: 'PUT', body: payload })
  },
  removeNote(id) {
    return apiRequest(`/notes/${id}`, { method: 'DELETE' })
  },
}
