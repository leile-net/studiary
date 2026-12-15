export function pad(n) {
  return String(n).padStart(2, '0')
}

export function ymd(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatSlash(iso) {
  const [y, m, d] = iso.split('-')
  return `${m}/${d}/${y.slice(2)}`
}

export function formatLong(iso) {
  return parseISODate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatClock(time) {
  if (!time) return ''
  const [hRaw, mRaw] = time.split(':')
  const h = Number(hRaw)
  const m = Number(mRaw)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hr = h % 12 || 12
  return `${hr}:${pad(m)} ${ampm}`
}

export function durationMinutes(start, end) {
  if (!start || !end) return 0
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return eh * 60 + em - (sh * 60 + sm)
}

export function formatDuration(mins) {
  const m = Math.max(0, Math.round(mins))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h && r) return `${h} hr ${r} min`
  if (h) return `${h} hr`
  return `${r} min`
}

export function timeRange(start, end, mins) {
  return `time: ${formatClock(start)} - ${formatClock(end)} (${formatDuration(mins)})`
}

export function compareSessions(a, b) {
  const as = `${a.session_date}T${a.start_time}`
  const bs = `${b.session_date}T${b.start_time}`
  if (as !== bs) return as < bs ? -1 : 1
  return (a.created_at || '') < (b.created_at || '') ? -1 : 1
}

export function sortAsc(sessions) {
  return [...sessions].sort(compareSessions)
}

export function sortDesc(sessions) {
  return sortAsc(sessions).reverse()
}

export function maxSpread(count) {
  return Math.max(0, Math.ceil(count / 2) - 1)
}

export function spreadIndexFor(count, index) {
  if (count <= 0 || index < 0) return 0
  return Math.floor((count - 1 - index) / 2)
}

export function pagesForSpread(sorted, spread) {
  const right = sorted.length - 1 - spread * 2
  return {
    left: right - 1 >= 0 ? sorted[right - 1] : null,
    right: right >= 0 ? sorted[right] : null,
  }
}

export function monthLabel(date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function weekRangeLabel(sunday) {
  const end = new Date(sunday)
  end.setDate(end.getDate() + 6)
  return `${formatSlash(ymd(sunday))}–${formatSlash(ymd(end))}`
}

export function startOfWeek(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - d.getDay())
  return d
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function startOfYear(date) {
  return new Date(date.getFullYear(), 0, 1)
}

export function periodStart(anchor, mode) {
  if (mode === 'week') return startOfWeek(anchor)
  if (mode === 'month') return startOfMonth(anchor)
  return startOfYear(anchor)
}

export function shiftPeriod(anchor, mode, dir) {
  const d = periodStart(anchor, mode)
  if (mode === 'week') d.setDate(d.getDate() + dir * 7)
  else if (mode === 'month') d.setMonth(d.getMonth() + dir)
  else d.setFullYear(d.getFullYear() + dir)
  return d
}

export function periodLabel(anchor, mode) {
  const start = periodStart(anchor, mode)
  if (mode === 'week') return weekRangeLabel(start)
  if (mode === 'month') return monthLabel(start)
  return String(start.getFullYear())
}

export function inPeriod(session, anchor, mode) {
  const start = ymd(periodStart(anchor, mode))
  const endDate = periodStart(anchor, mode)
  if (mode === 'week') endDate.setDate(endDate.getDate() + 7)
  else if (mode === 'month') endDate.setMonth(endDate.getMonth() + 1)
  else endDate.setFullYear(endDate.getFullYear() + 1)
  const end = ymd(endDate)
  return session.session_date >= start && session.session_date < end
}

export function sessionsOnDate(sessions, iso) {
  return sortDesc(sessions.filter((s) => s.session_date === iso))
}
