const SEGMENT_STYLES = [
  'bg-primary',
  'bg-primary/75',
  'bg-primary/50',
  'bg-accent',
  'bg-surface',
]

export default function StatusChart({ total, distribution }) {
  if (!total) {
    return (
      <p className="py-6 text-center text-sm text-muted">
        Belum ada lamaran untuk ditampilkan.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <div
        className="flex h-10 w-full overflow-hidden rounded-pill border border-surface"
        role="img"
        aria-label={`Distribusi status dari ${total} lamaran`}
      >
        {distribution
          .filter((item) => item.count > 0)
          .map((item, index) => (
            <div
              key={item.status}
              className={`flex min-w-0 items-center justify-center px-1 text-[11px] font-medium text-white first:rounded-l-pill last:rounded-r-pill ${SEGMENT_STYLES[index % SEGMENT_STYLES.length]}`}
              style={{ width: `${item.percentage}%` }}
              title={`${item.status}: ${item.count} (${item.percentage}%)`}
            >
              {item.percentage >= 8 ? `${item.percentage}%` : ''}
            </div>
          ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {distribution.map((item, index) => (
          <li
            key={item.status}
            className="flex items-center justify-between gap-2 rounded-md border border-surface px-3 py-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-3 w-3 rounded-full border border-surface ${SEGMENT_STYLES[index % SEGMENT_STYLES.length]}`}
              />
              {item.status}
            </span>
            <span className="font-medium">
              {item.count} · {item.percentage}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
