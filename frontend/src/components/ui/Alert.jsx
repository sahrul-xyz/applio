import { CheckCircle, Info, WarningCircle } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'

const STYLES = {
  error: 'border-[#f3b8c8] bg-danger-soft/85 text-[#7f1f3b]',
  success: 'border-white/80 bg-white/55 text-ink',
  info: 'border-white/80 bg-white/40 text-ink',
}

const ICONS = {
  error: WarningCircle,
  success: CheckCircle,
  info: Info,
}

export default function Alert({ variant = 'info', children }) {
  const Icon = ICONS[variant] ?? Info
  const reduce = useReducedMotion()

  return (
    <motion.div
      role={variant === 'error' ? 'alert' : 'status'}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-card backdrop-blur-md ${STYLES[variant]}`}
    >
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </motion.div>
  )
}
