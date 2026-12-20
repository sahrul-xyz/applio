import { useId } from 'react'

export const fieldClass =
  'min-h-11 w-full rounded-md border border-surface bg-canvas px-3 py-2 text-base text-ink shadow-card placeholder:text-muted/60 focus:border-primary focus:outline-none disabled:bg-surface/30'

export default function Input({ label, error, hint, id, className = '', ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`${fieldClass} ${error ? 'border-ink' : ''} ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${inputId}-error`} className="text-sm text-primary" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
