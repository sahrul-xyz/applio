import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Applications from './Applications.jsx'

const list = vi.hoisted(() => vi.fn())
vi.mock('../../services/application.service.js', () => ({
  applicationService: { list, remove: vi.fn() },
}))
vi.mock('../../components/motion/MotionPrimitives.jsx', () => ({
  SoftReveal: ({ children }) => children,
}))

describe('Applications mobile cards', () => {
  it('does not underline company links in mobile cards', async () => {
    list.mockResolvedValue({
      data: [
        {
          id: 1,
          company_name: 'Example Co',
          job_position: 'Engineer',
          job_type: 'Full-time',
          application_date: '2026-12-21',
          status: 'Applied',
        },
      ],
      meta: { currentPage: 1, totalPages: 1, totalItems: 1 },
    })

    const { container } = render(
      <MemoryRouter>
        <Applications />
      </MemoryRouter>,
    )

    await screen.findAllByText('Example Co')
    const mobileCards = container.querySelector('ul')
    expect(within(mobileCards).getByRole('link', { name: 'Example Co' })).toHaveClass(
      'no-underline',
    )
  })
})
