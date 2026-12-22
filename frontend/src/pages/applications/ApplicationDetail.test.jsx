import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ApplicationDetail from './ApplicationDetail.jsx'

const services = vi.hoisted(() => ({
  applicationGet: vi.fn(),
  applicationHistory: vi.fn(),
  applicationNotes: vi.fn(),
  interviewList: vi.fn(),
}))

vi.mock('../../services/application.service.js', () => ({
  applicationService: {
    get: services.applicationGet,
    history: services.applicationHistory,
    notes: services.applicationNotes,
  },
}))
vi.mock('../../services/interview.service.js', () => ({
  interviewService: { list: services.interviewList },
}))
vi.mock('../../components/motion/MotionPrimitives.jsx', () => ({
  SoftReveal: ({ children }) => children,
  StaggerGroup: ({ children }) => children,
  StaggerItem: ({ children }) => children,
}))

describe('ApplicationDetail status form mobile layout', () => {
  it('sizes the status field to its content on mobile and keeps desktop flex behavior', async () => {
    services.applicationGet.mockResolvedValue({
      data: {
        id: 4,
        company_name: 'Example Co',
        job_position: 'Engineer',
        status: 'Wishlist',
        job_type: 'Full-time',
        application_date: '2026-12-20',
      },
    })
    services.applicationHistory.mockResolvedValue({ data: [] })
    services.applicationNotes.mockResolvedValue({ data: [], meta: {} })
    services.interviewList.mockResolvedValue({ data: [], meta: {} })

    render(
      <MemoryRouter initialEntries={['/applications/4']}>
        <Routes>
          <Route path="/applications/:id" element={<ApplicationDetail />} />
        </Routes>
      </MemoryRouter>,
    )

    const statusSelect = await screen.findByLabelText('Ubah status')
    const form = statusSelect.closest('form')

    expect(form).toHaveClass('gap-2', 'p-3', 'sm:flex-row', 'sm:gap-3', 'sm:p-4')
    expect(statusSelect.parentElement?.parentElement).toHaveClass('w-full', 'sm:flex-1', 'sm:basis-48')
    expect(screen.getByRole('button', { name: 'Update Status' })).toHaveClass('w-full', 'sm:w-auto')
  })
})
