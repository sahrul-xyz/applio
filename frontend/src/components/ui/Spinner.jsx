import { CircleNotch } from '@phosphor-icons/react'

export default function Spinner({ label = 'Memuat…' }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted" role="status">
      <CircleNotch size={20} className="animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
