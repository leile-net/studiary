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

export function formatRating(rating) {
  if (!rating) return '0/10'
  const n = Math.round(rating * 10) / 10
  return Number.isInteger(n) ? `${n}/10` : `${n.toFixed(1)}/10`
}

export function statsFor(sessions, metric = 'time') {
  if (!sessions.length) {
    return {
      average: '—',
      most: '—',
      least: '—',
      favorite: '—',
    }
  }
  if (metric === 'rating') return ratingStats(sessions)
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
  return {
    average: formatDuration(total / byDay.size),
    most: `${formatDuration(byDay.get(mostKey).minutes)} (${formatSlash(mostKey)})`,
    least: `${formatDuration(byDay.get(leastKey).minutes)} (${formatSlash(leastKey)})`,
    favorite: favoriteBy(locations, (minutes) => minutes),
  }
}

function ratingStats(sessions) {
  const byDay = dayKeyTotals(sessions)
  const dayAverages = new Map()
  let mostKey = null
  let leastKey = null
  for (const [key, row] of byDay) {
    const avg = average(row.ratings)
    dayAverages.set(key, avg)
    if (!mostKey || avg > dayAverages.get(mostKey)) mostKey = key
    if (!leastKey || avg < dayAverages.get(leastKey)) leastKey = key
  }
  const locations = new Map()
  for (const session of sessions) {
    const name = session.location_name
    const ratings = locations.get(name) || []
    ratings.push(Number(session.rating))
    locations.set(name, ratings)
  }
  return {
    average: formatRating(average(sessions.map((session) => Number(session.rating)))),
    most: `${formatRating(dayAverages.get(mostKey))} (${formatSlash(mostKey)})`,
    least: `${formatRating(dayAverages.get(leastKey))} (${formatSlash(leastKey)})`,
    favorite: favoriteBy(locations, average),
  }
}

function favoriteBy(locations, score) {
  let favorite = '—'
  let best = -1
  for (const [name, value] of [...locations.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const n = score(value)
    if (n > best) {
      best = n
      favorite = name
    }
  }
  return favorite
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
