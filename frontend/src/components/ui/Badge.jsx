import { STATUS_TONE } from '../../constants.js'

const TONES = {
  primary:
    'bg-gradient-to-r from-[#5b7ef5] to-[#3a5be0] text-white shadow-[0_6px_14px_-8px_rgba(49,83,220,0.8)]',
  soft: 'border border-white/60 bg-[#d6e2ff]/85 text-[#1c3a8f]',
  neutral: 'bg-[#dfe5f7]/85 text-[#2f3d70]',
  accent: 'border border-white/60 bg-[#e2e1ff]/90 text-[#3936ad]',
  muted: 'border border-white/70 bg-white/45 text-muted',
  statusWishlist: 'bg-[#e8dcff] text-[#7050e0]',
  statusApplied: 'bg-[#d9ecff] text-[#2f80d8]',
  statusInterview: 'bg-[#fff1c7] text-[#e4a008]',
  statusOffered: 'bg-[#dbf3e2] text-[#2e9d4f]',
  statusRejected: 'bg-[#ffe0e7] text-[#ef476f]',
}

export default function Badge({ children, tone, className = '' }) {
  const resolved = tone ?? STATUS_TONE[children] ?? 'neutral'
  return (
    <span
      className={`inline-flex items-center justify-center rounded-pill px-3 py-1 text-xs font-semibold whitespace-nowrap ${TONES[resolved] ?? TONES.neutral} ${className}`}
    >
      {children}
    </span>
  )
}
