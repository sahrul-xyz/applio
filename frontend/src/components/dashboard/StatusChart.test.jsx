import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatusChart from './StatusChart.jsx'

const distribution = [
  { status: 'Wishlist', count: 2, percentage: 17 },
  { status: 'Applied', count: 1, percentage: 8 },
  { status: 'Interview', count: 3, percentage: 25 },
  { status: 'Offered', count: 4, percentage: 33 },
  { status: 'Rejected', count: 2, percentage: 17 },
]

describe('StatusChart', () => {
  it('renders each status slice with its rounded percentage label', () => {
    const { container } = render(<StatusChart total={12} distribution={distribution} />)

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Distribusi status dari 12 lamaran: Wishlist 2, Applied 1, Interview 3, Offered 4, Rejected 2',
    )
    expect(screen.getByText('33%')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.getByText('8%')).toBeInTheDocument()
    expect(screen.getAllByText('17%')).toHaveLength(2)
    expect(container.querySelectorAll('path[fill^="url(#top-"]')).toHaveLength(5)
    expect(container.querySelectorAll('path[fill^="url(#side-"]')).toHaveLength(7)
  })
})
