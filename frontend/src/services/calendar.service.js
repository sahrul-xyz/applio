import { apiRequest } from './api.js'

export const calendarService = {
  status() {
    return apiRequest('/integrations/google-calendar/status')
  },
  connect() {
    return apiRequest('/integrations/google-calendar/connect')
  },
  disconnect() {
    return apiRequest('/integrations/google-calendar/disconnect', { method: 'DELETE' })
  },
}
