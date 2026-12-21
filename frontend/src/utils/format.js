export function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export function formatDateTime(value, timeZone) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(value))
}

export function formatTimeRange(startValue, durationMinutes, timeZone) {
  if (!startValue) return '—'
  const start = new Date(startValue)
  const end = new Date(start.getTime() + (Number(durationMinutes) || 0) * 60000)
  const formatter = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  })
  return `${formatter.format(start)} – ${formatter.format(end)}`
}

export function formatSalary(min, max) {
  if (min == null && max == null) return '—'
  const formatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  })
  if (min != null && max != null) {
    return `Rp ${formatter.format(min)} – ${formatter.format(max)}`
  }
  return `Rp ${formatter.format(min ?? max)}`
}

export function toDateTimeLocal(value) {
  if (!value) return ''
  const date = new Date(value)
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export function localInputToIso(value) {
  const date = new Date(value)
  const pad = (part) => String(part).padStart(2, '0')
  const offsetMinutes = -date.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const absolute = Math.abs(offsetMinutes)
  const offset = `${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`
  return `${value}:00${offset}`
}

export function browserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}
