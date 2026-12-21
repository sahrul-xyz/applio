import { BookmarkSimple, CalendarCheck, Medal, PaperPlaneTilt, XCircle } from '@phosphor-icons/react'

export const STATUS_CARDS = [
  { status: 'Applied', icon: PaperPlaneTilt, tone: 'sky' },
  { status: 'Wishlist', icon: BookmarkSimple, tone: 'purple' },
  { status: 'Interview', icon: CalendarCheck, tone: 'amber' },
  { status: 'Offered', icon: Medal, tone: 'green' },
  { status: 'Rejected', icon: XCircle, tone: 'rose' },
]
