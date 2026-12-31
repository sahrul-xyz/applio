import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Badge from './Badge.jsx'

describe('Badge application status colors', () => {
  it.each([
    ['Applied', 'bg-[#d9ecff]', 'text-[#2f80d8]'],
    ['Wishlist', 'bg-[#e8dcff]', 'text-[#7050e0]'],
    ['Interview', 'bg-[#fff1c7]', 'text-[#e4a008]'],
    ['Offered', 'bg-[#dbf3e2]', 'text-[#2e9d4f]'],
    ['Rejected', 'bg-[#ffe0e7]', 'text-[#ef476f]'],
  ])('uses the dashboard %s status palette', (status, background, text) => {
    render(<Badge>{status}</Badge>)
    expect(screen.getByText(status)).toHaveClass(background, text)
  })

  it('keeps explicit badge tones available for non-application statuses', () => {
    render(<Badge tone="primary">Calendar: tersinkron</Badge>)
    expect(screen.getByText('Calendar: tersinkron')).toHaveClass('bg-gradient-to-r', 'text-white')
  })
})
