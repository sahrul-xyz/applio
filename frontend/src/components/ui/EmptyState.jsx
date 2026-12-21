import { SoftReveal } from '../motion/MotionPrimitives.jsx'

export default function EmptyState({ title, description, action }) {
  return (
    <SoftReveal className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/80 bg-white/25 px-6 py-12 text-center backdrop-blur-md">
      <h3 className="text-xl font-bold text-ink">{title}</h3>
      {description && <p className="max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </SoftReveal>
  )
}
