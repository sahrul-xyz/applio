import { useId } from 'react'
import { fieldClass } from './Input.jsx'

export default function Textarea({ label, error, id, className = '', rows = 4, ...props }) {
  const generatedId = useId()
  const textareaId = id || generatedId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={textareaId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        className={`${fieldClass} ${error ? 'border-danger/60' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p id={`${textareaId}-error`} className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
