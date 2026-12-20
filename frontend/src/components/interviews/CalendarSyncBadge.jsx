import Badge from '../ui/Badge.jsx'

const STATUS = {
  not_connected: { label: 'Calendar: belum terhubung', tone: 'muted' },
  pending: { label: 'Calendar: menunggu sinkron', tone: 'neutral' },
  synced: { label: 'Calendar: tersinkron', tone: 'primary' },
  failed: { label: 'Calendar: gagal sinkron', tone: 'accent' },
}

export default function CalendarSyncBadge({ status }) {
  const item = STATUS[status] ?? STATUS.not_connected
  return <Badge tone={item.tone}>{item.label}</Badge>
}
