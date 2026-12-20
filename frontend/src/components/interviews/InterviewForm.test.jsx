import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import InterviewForm from './InterviewForm.jsx'
import { interviewService } from '../../services/interview.service.js'
import { browserTimezone } from '../../utils/format.js'

vi.mock('../../services/interview.service.js', () => ({
  interviewService: {
    create: vi.fn(),
    update: vi.fn(),
  },
}))

describe('InterviewForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits a new interview with offset date and browser timezone', async () => {
    interviewService.create.mockResolvedValue({ data: { id: 9 } })
    const onSaved = vi.fn()

    render(<InterviewForm applicationId="3" onSaved={onSaved} />)

    fireEvent.change(screen.getByLabelText(/Tanggal & jam/), {
      target: { value: '2026-12-05T09:30' },
    })
    fireEvent.change(screen.getByLabelText(/Durasi/), { target: { value: '45' } })
    fireEvent.change(screen.getByLabelText(/^Lokasi$/), { target: { value: 'Jakarta' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Interview' }))

    await waitFor(() => expect(interviewService.create).toHaveBeenCalledTimes(1))
    const payload = interviewService.create.mock.calls[0][0]
    expect(payload).toMatchObject({
      application_id: 3,
      duration_minutes: 45,
      timezone: browserTimezone(),
      interview_type: 'Online',
      location: 'Jakarta',
      meeting_url: null,
      notes: null,
    })
    expect(payload.interview_date).toMatch(/^2026-12-05T09:30:00[+-]\d{2}:\d{2}$/)
    expect(new Date(payload.interview_date).getTime()).toBe(
      new Date('2026-12-05T09:30').getTime(),
    )
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: 9 }))
  })

  it('shows backend field validation errors', async () => {
    interviewService.create.mockRejectedValue({
      message: 'Validation failed',
      errors: [{ field: 'meeting_url', message: 'Meeting URL must be a valid URL' }],
    })

    render(<InterviewForm applicationId="3" onSaved={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Tanggal & jam/), {
      target: { value: '2026-12-05T09:30' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Interview' }))

    expect(await screen.findByText('Meeting URL must be a valid URL')).toBeInTheDocument()
  })
})
