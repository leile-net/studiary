import { formatDuration, formatSlash, inPeriod, pad, periodStart, ymd } from './format.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dayKeyTotals(sessions) {
  const map = new Map()
  for (const session of sessions) {
    const key = session.session_date
    const row = map.get(key) || { minutes: 0, ratings: [] }
    row.minutes += session.duration_minutes
    row.ratings.push(Number(session.rating))
    map.set(key, row)
  }
  return map
}

export function statsFor(sessions) {
  if (!sessions.length) {
    return {
      average: '—',
      most: '—',
      least: '—',
      favorite: '—',
    }
  }
  const byDay = dayKeyTotals(sessions)
  let mostKey = null
  let leastKey = null
  let total = 0
  for (const [key, row] of byDay) {
    total += row.minutes
    if (!mostKey || row.minutes > byDay.get(mostKey).minutes) mostKey = key
    if (!leastKey || row.minutes < byDay.get(leastKey).minutes) leastKey = key
  }
  const locations = new Map()
  for (const session of sessions) {
    const name = session.location_name
    locations.set(name, (locations.get(name) || 0) + session.duration_minutes)
  }
  let favorite = '—'
  let best = -1
  for (const [name, minutes] of [...locations.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (minutes > best) {
      best = minutes
      favorite = name
    }
  }
  return {
    average: formatDuration(total / byDay.size),
    most: `${formatDuration(byDay.get(mostKey).minutes)} (${formatSlash(mostKey)})`,
    least: `${formatDuration(byDay.get(leastKey).minutes)} (${formatSlash(leastKey)})`,
    favorite,
  }
}

function average(nums) {
  if (!nums.length) return 0
  return nums.reduce((sum, n) => sum + n, 0) / nums.length
}

export function chartSeries(sessions, anchor, mode, metric) {
  const start = periodStart(anchor, mode)
  const inRange = sessions.filter((s) => inPeriod(s, anchor, mode))
  const buckets = []

  if (mode === 'week') {
    for (let i = 0; i < 7; i++) {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      buckets.push({ key: ymd(day), label: WEEKDAYS[i] })
    }
  } else if (mode === 'month') {
    const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    for (let i = 1; i <= days; i++) {
      buckets.push({
        key: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(i)}`,
        label: String(i),
      })
    }
  } else {
    for (let i = 0; i < 12; i++) {
      buckets.push({ key: `${start.getFullYear()}-${pad(i + 1)}`, label: MONTHS[i] })
    }
  }

  return buckets.map((bucket) => {
    const rows =
      mode === 'year'
        ? inRange.filter((s) => s.session_date.slice(0, 7) === bucket.key)
        : inRange.filter((s) => s.session_date === bucket.key)
    const minutes = rows.reduce((sum, s) => sum + s.duration_minutes, 0)
    const rating = average(rows.map((s) => Number(s.rating)))
    return {
      label: bucket.label,
      value: metric === 'rating' ? rating : minutes / 60,
      minutes,
      rating,
    }
  })
}
