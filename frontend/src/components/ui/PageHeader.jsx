export default function PageHeader({ title, description, action, className = 'mb-6' }) {
  return (
    <div className={`${className} flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between`}>
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted sm:mt-2 sm:text-base">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  )
}
