import { useId } from 'react'
import { fieldClass } from './Input.jsx'

export default function Select({ label, error, children, id, className = '', ...props }) {
  const generatedId = useId()
  const selectId = id || generatedId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        className={`${fieldClass} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p className="text-sm text-primary" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
