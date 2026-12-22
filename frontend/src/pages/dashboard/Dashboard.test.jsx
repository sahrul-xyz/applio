import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './Dashboard.jsx'

const services = vi.hoisted(() => ({
  summary: vi.fn(),
  statusDistribution: vi.fn(),
  upcomingInterviews: vi.fn(),
  applications: vi.fn(),
}))

vi.mock('../../services/dashboard.service.js', () => ({
  dashboardService: {
    summary: services.summary,
    statusDistribution: services.statusDistribution,
    upcomingInterviews: services.upcomingInterviews,
  },
}))
vi.mock('../../services/application.service.js', () => ({
  applicationService: { list: services.applications },
}))
vi.mock('../../components/motion/MotionPrimitives.jsx', () => ({
  StaggerGroup: ({ children }) => children,
  StaggerItem: ({ children }) => children,
  SoftReveal: ({ children }) => children,
}))

describe('Dashboard upcoming interview mobile layout', () => {
  it('uses compact mobile spacing while keeping the desktop grid and full-width action', async () => {
    services.summary.mockResolvedValue({ data: {} })
    services.statusDistribution.mockResolvedValue({
      data: { total: 1, distribution: [{ status: 'Applied', count: 1 }] },
    })
    services.upcomingInterviews.mockResolvedValue({
      data: [
        {
          id: 1,
          company_name: 'Example Co',
          job_position: 'Engineer',
          interview_date: '2026-12-23T09:00:00.000Z',
          duration_minutes: 60,
          timezone: 'Asia/Jakarta',
        },
      ],
    })
    services.applications.mockResolvedValue({ data: [], meta: {} })

    const { container } = render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const title = await screen.findByText('Mendatang')
    const banner = title.closest('section')
    const grid = banner?.querySelector('.grid')
    const action = screen.getByRole('link', { name: /Lihat detail interview Example Co/ })

    expect(banner).toHaveClass('p-3', 'sm:px-8', 'sm:py-5')
    expect(grid).toHaveClass('gap-3', 'md:gap-5', 'md:grid-cols-[1.05fr_1fr_1fr_auto]')
    expect(action).toHaveClass('w-full', 'md:w-11')
    expect(container).toBeTruthy()
  })
})
