import { useId } from 'react'

export const fieldClass =
  'min-h-11 w-full rounded-lg border border-white/75 bg-white/45 px-4 py-2.5 text-base text-ink shadow-card backdrop-blur-sm placeholder:text-muted/85 focus:border-primary focus:bg-white/70 disabled:cursor-not-allowed disabled:opacity-60'

export default function Input({ label, error, hint, id, className = '', ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`${fieldClass} ${error ? 'border-danger/60' : ''} ${className}`}
        {...props}
      />
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
