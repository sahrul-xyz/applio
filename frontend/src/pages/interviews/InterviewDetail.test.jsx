import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import InterviewDetail from './InterviewDetail.jsx'
import { interviewService } from '../../services/interview.service.js'
import { applicationService } from '../../services/application.service.js'
import { calendarService } from '../../services/calendar.service.js'

vi.mock('../../services/interview.service.js', () => ({
  interviewService: {
    get: vi.fn(),
    remove: vi.fn(),
    syncCalendar: vi.fn(),
  },
}))
vi.mock('../../services/application.service.js', () => ({
  applicationService: { get: vi.fn() },
}))
vi.mock('../../services/calendar.service.js', () => ({
  calendarService: { status: vi.fn() },
}))

const baseInterview = {
  id: 1,
  application_id: 2,
  interview_date: '2026-12-25T02:00:00.000Z',
  duration_minutes: 60,
  timezone: 'Asia/Jakarta',
  interview_type: 'Online',
  location: null,
  meeting_url: null,
  notes: null,
  calendar_sync_status: 'failed',
  last_calendar_sync_at: null,
  calendar_sync_error: 'Google Calendar request failed. Please try again.',
}

describe('InterviewDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    interviewService.get.mockResolvedValue({ data: baseInterview })
    applicationService.get.mockResolvedValue({
      data: { id: 2, company_name: 'Google', job_position: 'Frontend Developer' },
    })
    calendarService.status.mockResolvedValue({
      data: { connection_status: 'connected', google_email: 'user@gmail.com' },
    })
  })

  it('retries Google Calendar sync for a failed interview', async () => {
    interviewService.syncCalendar.mockResolvedValue({
      data: { ...baseInterview, calendar_sync_status: 'synced', calendar_sync_error: null },
    })

    render(
      <MemoryRouter initialEntries={['/interviews/1']}>
        <Routes>
          <Route path="/interviews/:id" element={<InterviewDetail />} />
        </Routes>
      </MemoryRouter>,
    )

    const retryButton = await screen.findByRole('button', { name: 'Sinkronkan Ulang' })
    fireEvent.click(retryButton)

    await waitFor(() => expect(interviewService.syncCalendar).toHaveBeenCalledWith('1'))
    expect(await screen.findByText('Calendar: tersinkron')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sinkronkan Ulang' })).not.toBeInTheDocument()
  })

  it('offers manual sync for an interview created before Google Calendar was connected', async () => {
    const notConnectedInterview = {
      ...baseInterview,
      calendar_sync_status: 'not_connected',
      calendar_sync_error: null,
    }
    interviewService.get.mockResolvedValue({ data: notConnectedInterview })
    interviewService.syncCalendar.mockResolvedValue({
      data: { ...notConnectedInterview, calendar_sync_status: 'synced' },
    })

    render(
      <MemoryRouter initialEntries={['/interviews/1']}>
        <Routes>
          <Route path="/interviews/:id" element={<InterviewDetail />} />
        </Routes>
      </MemoryRouter>,
    )

    const syncButton = await screen.findByRole('button', { name: 'Sinkronkan ke Calendar' })
    fireEvent.click(syncButton)

    await waitFor(() => expect(interviewService.syncCalendar).toHaveBeenCalledWith('1'))
    expect(await screen.findByText('Calendar: tersinkron')).toBeInTheDocument()
  })
})
