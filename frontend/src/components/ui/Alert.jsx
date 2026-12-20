import { CheckCircle, Info, WarningCircle } from '@phosphor-icons/react'

const STYLES = {
  error: 'border-primary bg-primary-soft text-ink',
  success: 'border-surface bg-surface/40 text-ink',
  info: 'border-surface bg-canvas text-ink',
}

const ICONS = {
  error: WarningCircle,
  success: CheckCircle,
  info: Info,
}

export default function Alert({ variant = 'info', children }) {
  const Icon = ICONS[variant] ?? Info
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${STYLES[variant]}`}
    >
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
