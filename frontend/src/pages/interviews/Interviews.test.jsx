import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Interviews from './Interviews.jsx'

const services = vi.hoisted(() => ({
  applicationList: vi.fn(),
  interviewList: vi.fn(),
}))

vi.mock('../../services/application.service.js', () => ({
  applicationService: { list: services.applicationList },
}))
vi.mock('../../services/interview.service.js', () => ({
  interviewService: { list: services.interviewList },
}))
vi.mock('../../components/motion/MotionPrimitives.jsx', () => ({
  SoftReveal: ({ children }) => children,
  StaggerGroup: ({ children }) => children,
  StaggerItem: ({ children }) => children,
}))

describe('Interviews mobile card layout', () => {
  it('gives interview content the full row and places actions after it', async () => {
    services.applicationList.mockResolvedValue({
      data: [{ id: 4, company_name: 'PT Indofood', job_position: 'Frontend Engineer' }],
    })
    services.interviewList.mockResolvedValue({
      data: [
        {
          id: 9,
          application_id: 4,
          interview_date: '2026-12-24T09:00:00.000Z',
          timezone: 'Asia/Jakarta',
          duration_minutes: 60,
          interview_type: 'Online',
          location: 'Zoom',
          meeting_url: 'https://zoom.us/very/long/meeting/url',
          notes: '',
          calendar_sync_status: 'not_connected',
        },
      ],
      meta: {},
    })

    const { container } = render(
      <MemoryRouter>
        <Interviews />
      </MemoryRouter>,
    )

    const company = await screen.findByRole('link', { name: 'PT Indofood — Frontend Engineer' })
    const content = company.parentElement
    const actions = screen.getByRole('link', { name: 'Detail' }).parentElement

    expect(content).toHaveClass('w-full', 'min-w-0')
    expect(actions).toHaveClass('w-full')
    expect(content?.parentElement?.lastElementChild).toBe(actions)
    expect(container.querySelector('a[href="https://zoom.us/very/long/meeting/url"]')).toHaveClass(
      'break-all',
      'sm:break-normal',
    )
  })
})
