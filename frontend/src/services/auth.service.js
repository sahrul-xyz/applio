import { apiRequest } from './api.js'

export const authService = {
  me() {
    return apiRequest('/auth/me')
  },
  updateProfile(payload) {
    return apiRequest('/users/me', { method: 'PUT', body: payload })
  },
  changePassword(payload) {
    return apiRequest('/users/me/password', { method: 'PATCH', body: payload })
  },
}
