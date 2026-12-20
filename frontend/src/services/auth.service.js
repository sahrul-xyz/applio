import { apiRequest } from './api.js'

export const authService = {
  register(payload) {
    return apiRequest('/auth/register', { method: 'POST', body: payload, auth: false })
  },
  login(payload) {
    return apiRequest('/auth/login', { method: 'POST', body: payload, auth: false })
  },
  logout() {
    return apiRequest('/auth/logout', { method: 'POST', auth: false })
  },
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
