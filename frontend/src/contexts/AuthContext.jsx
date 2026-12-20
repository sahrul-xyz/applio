import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/auth.service.js'
import { refreshAccessToken, setAccessToken } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const token = await refreshAccessToken()
        if (!token) return
        const data = await authService.me()
        if (active) setUser(data.data)
      } catch {
        if (active) {
          setAccessToken(null)
          setUser(null)
        }
      } finally {
        if (active) setReady(true)
      }
    }
    restoreSession()
    return () => {
      active = false
    }
  }, [])

  async function login(credentials) {
    const data = await authService.login(credentials)
    setAccessToken(data.data.accessToken)
    setUser(data.data.user)
    return data.data.user
  }

  async function register(payload) {
    return authService.register(payload)
  }

  async function logout() {
    try {
      await authService.logout()
    } catch {
      // Local session is still cleared when the network request fails.
    } finally {
      setAccessToken(null)
      setUser(null)
    }
  }

  async function refreshUser() {
    const data = await authService.me()
    setUser(data.data)
    return data.data
  }

  const value = useMemo(
    () => ({ user, ready, login, register, logout, refreshUser, setUser }),
    [user, ready],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
