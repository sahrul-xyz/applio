import { CircleNotch } from '@phosphor-icons/react'

const VARIANTS = {
  primary: 'bg-primary text-white hover:opacity-90',
  secondary: 'border border-surface bg-canvas text-ink hover:bg-surface/40',
  ghost: 'text-ink hover:bg-surface/50',
  danger: 'border border-ink bg-canvas text-ink hover:bg-surface/60',
}

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-pill px-5 py-2 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`}
      {...props}
    >
      {loading && <CircleNotch size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
