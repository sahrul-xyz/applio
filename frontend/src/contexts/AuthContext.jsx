import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/auth.service.js'
import { authClient } from '../services/authClient.js'

const AuthContext = createContext(null)

function throwAuthError(result, fallback) {
  if (result?.error) {
    throw new Error(result.error.message || fallback)
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const data = await authService.me()
        if (active) setUser(data.data)
      } catch {
        if (active) setUser(null)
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
    const result = await authClient.signIn.email({
      email: credentials.email,
      password: credentials.password,
    })
    throwAuthError(result, 'Login gagal')
    const data = await authService.me()
    setUser(data.data)
    return data.data
  }

  async function register(payload) {
    const result = await authClient.signUp.email({
      name: payload.name,
      email: payload.email,
      password: payload.password,
    })
    throwAuthError(result, 'Registrasi gagal')
    const data = await authService.me()
    setUser(data.data)
    return data.data
  }

  async function loginWithGoogle() {
    const result = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${window.location.origin}/dashboard`,
      errorCallbackURL: `${window.location.origin}/login?error=google`,
    })
    throwAuthError(result, 'Gagal masuk dengan Google')
  }

  async function logout() {
    try {
      await authClient.signOut()
    } catch {
      // Local session is still cleared when the network request fails.
    } finally {
      setUser(null)
    }
  }

  async function refreshUser() {
    const data = await authService.me()
    setUser(data.data)
    return data.data
  }

  const value = useMemo(
    () => ({ user, ready, login, register, loginWithGoogle, logout, refreshUser, setUser }),
    [user, ready],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
