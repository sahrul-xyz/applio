import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Login from './Login.jsx'

const login = vi.fn()
const loginWithGoogle = vi.fn()

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ login, loginWithGoogle }),
}))

function renderLogin(initialEntry = '/login') {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<p>Dashboard page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Login', () => {
  beforeEach(() => vi.clearAllMocks())

  it('submits email and password credentials', async () => {
    login.mockResolvedValue({ id: 1 })

    renderLogin()
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sahrul@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Secret123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith({ email: 'sahrul@example.com', password: 'Secret123' }),
    )
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument()
  })

  it('starts Google login from the Continue with Google button', async () => {
    loginWithGoogle.mockResolvedValue(undefined)

    renderLogin()
    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan dengan Google/i }))

    await waitFor(() => expect(loginWithGoogle).toHaveBeenCalledOnce())
  })

  it('shows an alert when Google login fails', async () => {
    renderLogin('/login?error=google')

    expect(
      await screen.findByText('Gagal masuk dengan Google. Silakan coba lagi.'),
    ).toBeInTheDocument()
  })
})
