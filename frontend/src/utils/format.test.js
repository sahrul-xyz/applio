import { describe, expect, it } from 'vitest'
import {
  browserTimezone,
  formatDateTime,
  formatSalary,
  formatTimeRange,
  localInputToIso,
  toDateTimeLocal,
} from './format.js'

describe('formatSalary', () => {
  it('returns a dash when both bounds are empty', () => {
    expect(formatSalary(null, null)).toBe('—')
  })

  it('formats single and range values in rupiah', () => {
    expect(formatSalary(0, null)).toContain('0')
    expect(formatSalary(2000000, 4000000)).toContain('2.000.000')
    expect(formatSalary(2000000, 4000000)).toContain('4.000.000')
  })
})

describe('interview date helpers', () => {
  it('keeps the chosen local instant when converting to ISO with offset', () => {
    const local = '2026-12-05T09:30'
    const iso = localInputToIso(local)

    expect(iso).toMatch(/^2026-12-05T09:30:00[+-]\d{2}:\d{2}$/)
    expect(new Date(iso).getTime()).toBe(new Date(local).getTime())
  })

  it('round-trips an ISO timestamp to datetime-local input', () => {
    const local = '2026-12-05T09:30'
    const iso = new Date(local).toISOString()

    expect(toDateTimeLocal(iso)).toBe(local)
  })

  it('returns a non-empty IANA timezone', () => {
    expect(browserTimezone()).toBeTruthy()
  })

  it('formats date time in the requested timezone', () => {
    const text = formatDateTime('2026-12-05T02:00:00.000Z', 'Asia/Jakarta')
    expect(text).toContain('2026')
    expect(text).toContain('09')
  })

  it('formats an interview time range in the requested timezone', () => {
    const text = formatTimeRange('2026-12-05T02:00:00.000Z', 60, 'Asia/Jakarta')
    expect(text).toBe('09.00 – 10.00')
  })
})
