import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AccountSettings from './AccountSettings.jsx'
import { authService } from '../../services/auth.service.js'

const state = {
  user: {
    id: 1,
    name: 'Sahrul',
    email: 'sahrul@example.com',
    created_at: '2026-12-20',
    has_password: true,
  },
}
const setUser = vi.fn()
const logout = vi.fn()

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ user: state.user, setUser, logout }),
}))
vi.mock('../../services/auth.service.js', () => ({
  authService: { updateProfile: vi.fn(), changePassword: vi.fn() },
}))

describe('AccountSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.user = {
      id: 1,
      name: 'Sahrul',
      email: 'sahrul@example.com',
      created_at: '2026-12-20',
      has_password: true,
    }
  })

  it('updates profile information', async () => {
    authService.updateProfile.mockResolvedValue({ data: { ...state.user, name: 'Sahrul A.' } })

    render(
      <MemoryRouter>
        <AccountSettings />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Nama *'), { target: { value: 'Sahrul A.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Profil' }))

    await waitFor(() =>
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Sahrul A.',
        email: 'sahrul@example.com',
      }),
    )
    expect(setUser).toHaveBeenCalledWith({ ...state.user, name: 'Sahrul A.' })
  })

  it('changes password and logs out to login with a notice', async () => {
    authService.changePassword.mockResolvedValue({})
    logout.mockResolvedValue(undefined)

    render(
      <MemoryRouter initialEntries={['/settings/account']}>
        <Routes>
          <Route path="/settings/account" element={<AccountSettings />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Password saat ini *'), { target: { value: 'old-pass' } })
    fireEvent.change(screen.getByLabelText('Password baru *'), { target: { value: 'new-pass-123' } })
    fireEvent.change(screen.getByLabelText('Konfirmasi password baru *'), { target: { value: 'new-pass-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ganti Password' }))

    await waitFor(() => expect(authService.changePassword).toHaveBeenCalledWith({
      current_password: 'old-pass',
      new_password: 'new-pass-123',
    }))
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(logout).toHaveBeenCalledOnce()
  })

  it('lets a Google-created user set a password without a current password', async () => {
    state.user = { ...state.user, has_password: false }
    authService.changePassword.mockResolvedValue({})
    logout.mockResolvedValue(undefined)

    render(
      <MemoryRouter initialEntries={['/settings/account']}>
        <Routes>
          <Route path="/settings/account" element={<AccountSettings />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.queryByLabelText('Password saat ini *')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Password baru *'), { target: { value: 'new-pass-123' } })
    fireEvent.change(screen.getByLabelText('Konfirmasi password baru *'), { target: { value: 'new-pass-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Atur Password' }))

    await waitFor(() =>
      expect(authService.changePassword).toHaveBeenCalledWith({ new_password: 'new-pass-123' }),
    )
    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })
})
