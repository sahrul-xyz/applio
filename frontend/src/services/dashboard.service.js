import { apiRequest } from './api.js'

export const dashboardService = {
  summary() {
    return apiRequest('/dashboard/summary')
  },
  statusDistribution() {
    return apiRequest('/dashboard/status-distribution')
  },
  upcomingInterviews(limit = 5) {
    return apiRequest(`/dashboard/upcoming-interviews?limit=${limit}`)
  },
}
