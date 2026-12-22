import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatCard from './StatCard.jsx'

describe('StatCard', () => {
  it('keeps narrow-grid labels unbroken and vertically stacked beside the icon', () => {
    render(<StatCard label="Total Lamaran" value={12} />)

    const label = screen.getByText('Total Lamaran')
    expect(label).toHaveClass('whitespace-nowrap')
    expect(label.parentElement?.parentElement).toHaveClass('flex', 'flex-col', 'items-center')
  })
})
