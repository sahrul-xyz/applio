import { apiRequest } from './api.js'

function toQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value)
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const interviewService = {
  list(params) {
    return apiRequest(`/interviews${toQuery(params)}`)
  },
  get(id) {
    return apiRequest(`/interviews/${id}`)
  },
  create(payload) {
    return apiRequest('/interviews', { method: 'POST', body: payload })
  },
  update(id, payload) {
    return apiRequest(`/interviews/${id}`, { method: 'PUT', body: payload })
  },
  remove(id) {
    return apiRequest(`/interviews/${id}`, { method: 'DELETE' })
  },
  syncCalendar(id) {
    return apiRequest(`/interviews/${id}/calendar-sync`, { method: 'POST' })
  },
}
