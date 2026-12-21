import { CircleNotch } from '@phosphor-icons/react'

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#5a7df6] to-[#3253dc] text-white shadow-glow hover:brightness-105',
  secondary:
    'border border-white/75 bg-white/45 text-ink backdrop-blur hover:bg-white/65',
  ghost: 'text-ink hover:bg-white/45',
  danger:
    'border border-white/75 bg-white/45 text-danger backdrop-blur hover:bg-danger-soft/70',
}

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  static: isStatic = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-pill px-5 py-2 text-sm font-semibold [-webkit-tap-highlight-color:transparent] transition-[transform,filter,background-color,opacity] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${!isStatic ? 'enabled:active:scale-[0.96]' : ''} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`}
      {...props}
    >
      {loading && <CircleNotch size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
