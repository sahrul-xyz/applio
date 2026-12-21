import { useId } from 'react'
import { fieldClass } from './Input.jsx'

export default function Select({
  label,
  error,
  children,
  id,
  className = '',
  wrapperClassName = '',
  ...props
}) {
  const generatedId = useId()
  const selectId = id || generatedId
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={selectId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${selectId}-error` : undefined}
        className={`${fieldClass} ${error ? 'border-danger/60' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${selectId}-error`} className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
