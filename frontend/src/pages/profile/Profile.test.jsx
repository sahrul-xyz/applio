import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Profile from './Profile.jsx'
import { authService } from '../../services/auth.service.js'

const mockSetUser = vi.fn()
const mockUser = {
  id: 1,
  name: 'Sahrul',
  email: 'sahrul@example.com',
  about: 'Developer',
  interests: ['Web Development'],
  education: { school: 'Cakrawala University', degree: 'S1 Ilmu Komputer', period: '2025 – Sekarang' },
  skills: ['React'],
  created_at: '2026-12-20T00:00:00.000Z',
}

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: mockUser,
    setUser: mockSetUser,
    logout: vi.fn(),
  }),
}))

vi.mock('../../services/auth.service.js', () => ({
  authService: {
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}))

describe('Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses compact mobile padding for profile cards while preserving desktop padding', () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    )

    for (const title of ['About Me', 'Education', 'Skills', 'Quick Info']) {
      const heading = screen.getByRole('heading', { name: title })
      expect(heading.closest('section')).toHaveClass('p-4', 'sm:p-6')
    }
  })

  it('links to account settings instead of showing account forms on the profile page', () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Pengaturan Akun' })).toHaveAttribute(
      'href',
      '/settings/account',
    )
    expect(screen.queryByRole('heading', { name: 'Informasi Profil' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Keamanan Akun' })).not.toBeInTheDocument()
  })

  it('edits About Me, Education, and Skills via updateProfile', async () => {
    authService.updateProfile.mockResolvedValue({ data: mockUser })

    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Edit About Me' }))
    fireEvent.change(screen.getByLabelText('Tentang saya'), {
      target: { value: 'Frontend engineer' },
    })
    fireEvent.change(screen.getByLabelText('Interests'), {
      target: { value: 'UI/UX Design, React, react' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Sahrul',
        email: 'sahrul@example.com',
        about: 'Frontend engineer',
        interests: ['UI/UX Design', 'React'],
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Edit Education' }))
    fireEvent.change(screen.getByLabelText('Institusi / Universitas'), {
      target: { value: 'ITB' },
    })
    fireEvent.change(screen.getByLabelText('Jurusan / Gelar'), {
      target: { value: 'Informatika' },
    })
    fireEvent.change(screen.getByLabelText('Periode'), {
      target: { value: '2022 – 2026' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Sahrul',
        email: 'sahrul@example.com',
        education: { school: 'ITB', degree: 'Informatika', period: '2022 – 2026' },
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Edit Skills' }))
    fireEvent.change(screen.getByLabelText('Daftar skills'), {
      target: { value: 'TypeScript, Node.js' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Sahrul',
        email: 'sahrul@example.com',
        skills: ['TypeScript', 'Node.js'],
      }),
    )
  })
})
