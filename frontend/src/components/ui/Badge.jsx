import { STATUS_TONE } from '../../constants.js'

const TONES = {
  primary: 'bg-primary text-white',
  neutral: 'bg-surface text-ink',
  accent: 'border border-accent text-ink',
  muted: 'border border-muted text-muted',
}

export default function Badge({ children, tone }) {
  const resolved = tone ?? STATUS_TONE[children] ?? 'neutral'
  return (
    <span
      className={`inline-flex items-center rounded-pill px-3 py-1 text-xs font-medium whitespace-nowrap ${TONES[resolved] ?? TONES.neutral}`}
    >
      {children}
    </span>
  )
}
