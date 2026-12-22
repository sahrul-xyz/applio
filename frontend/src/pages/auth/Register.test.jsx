import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Register from './Register.jsx'

const register = vi.fn()
const loginWithGoogle = vi.fn()

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ register, loginWithGoogle }),
}))

function renderRegister() {
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<p>Dashboard page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Register', () => {
  beforeEach(() => vi.clearAllMocks())

  it('registers and navigates to the dashboard', async () => {
    register.mockResolvedValue({ id: 1 })

    renderRegister()
    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: 'Sahrul' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sahrul@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Secret123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        name: 'Sahrul',
        email: 'sahrul@example.com',
        password: 'Secret123',
      }),
    )
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument()
  })

  it('starts Google signup/login from the Continue with Google button', async () => {
    loginWithGoogle.mockResolvedValue(undefined)

    renderRegister()
    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan dengan Google/i }))

    await waitFor(() => expect(loginWithGoogle).toHaveBeenCalledOnce())
  })
})
