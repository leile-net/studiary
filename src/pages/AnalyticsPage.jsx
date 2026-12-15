import { useMemo, useState } from 'react'
import { chartSeries, statsFor } from '../lib/analytics.js'
import { formatDuration, inPeriod, periodLabel, periodStart, shiftPeriod, ymd } from '../lib/format.js'

export default function AnalyticsPage({ sessions }) {
  const [metric, setMetric] = useState('time')
  const [mode, setMode] = useState('week')
  const [anchor, setAnchor] = useState(() => new Date())

  const todayStart = periodStart(new Date(), mode)
  const shownStart = periodStart(anchor, mode)
  const atCurrent = ymd(shownStart) >= ymd(todayStart)
  const ranged = useMemo(() => sessions.filter((session) => inPeriod(session, anchor, mode)), [sessions, anchor, mode])
  const stats = useMemo(() => statsFor(ranged), [ranged])
  const series = useMemo(() => chartSeries(sessions, anchor, mode, metric), [sessions, anchor, mode, metric])
  const max = metric === 'rating' ? 10 : niceMax(Math.max(0, ...series.map((bar) => bar.value)))
  const ticks = metric === 'rating' ? [2, 4, 6, 8, 10] : tickMarks(max)

  return (
    <>
      <div className="ttl" style={{ marginBottom: 16 }}>Analytics</div>
      <div className="analytics">
        <div className="chart-col">
          <div className="tabs">
            <button type="button" className={`tab ${metric === 'time' ? 'on' : ''}`} onClick={() => setMetric('time')}>Time studied</button>
            <button type="button" className={`tab ${metric === 'rating' ? 'on' : ''}`} onClick={() => setMetric('rating')}>Rating</button>
          </div>
          <div className="t chart-label">{metric === 'time' ? 'Hours' : 'Rating'}</div>
          <div className="period-row">
            <button type="button" className="btn g" aria-label="Previous period" onClick={() => setAnchor((current) => shiftPeriod(current, mode, -1))}>←</button>
            <div className="hand">{periodLabel(anchor, mode)}</div>
            <button type="button" className="btn g" aria-label="Next period" disabled={atCurrent} onClick={() => setAnchor((current) => shiftPeriod(current, mode, 1))}>→</button>
          </div>
          <div className="paper graph chart">
            <div className="tape" style={{ top: -12, left: '42%' }} />
            <div className="chart-inner">
              <div className="plot">
                {ticks.map((tick) => (
                  <div key={tick} className="tick" style={{ bottom: `${(tick / max) * 100}%` }}>
                    <span>{metric === 'time' ? hourLabel(tick) : tick}</span>
                  </div>
                ))}
                {series.map((bar, index) => (
                  <div className="bar-col" key={`${bar.label}-${index}`}>
                    <div
                      className={`bar ${index % 2 ? 'b' : 'a'}`}
                      style={{ height: `${max ? (bar.value / max) * 100 : 0}%` }}
                      title={metric === 'time' ? formatDuration(bar.minutes) : bar.rating ? bar.rating.toFixed(1) : '0'}
                    />
                  </div>
                ))}
              </div>
              <div className="label-row">
                {series.map((bar, index) => (
                  <div className="bar-label" key={`${bar.label}-l-${index}`}>{bar.label}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div className="tabs">
            {['week', 'month', 'year'].map((key) => (
              <button
                type="button"
                key={key}
                className={`tab ${mode === key ? 'on' : ''}`}
                onClick={() => {
                  setMode(key)
                  setAnchor(new Date())
                }}
              >
                {key === 'week' ? 'This week' : key === 'month' ? 'This month' : 'This year'}
              </button>
            ))}
            <button type="button" className="tab" disabled>All time</button>
          </div>
          <div className="note">
            <div className="tape p" style={{ top: -12, left: 120 }} />
            <Stat k="Average time studied in a day:" v={stats.average} />
            <Stat k="Most studied in a day:" v={stats.most} />
            <Stat k="Least studied in a day:" v={stats.least} />
            <Stat k="Favorite location:" v={stats.favorite} />
          </div>
        </div>
      </div>
    </>
  )
}

function Stat({ k, v }) {
  return (
    <div className="stat">
      <span className="k">{k}</span> <span className="hand">{v}</span>
    </div>
  )
}

function hourLabel(hours) {
  if (hours < 1) return formatDuration(hours * 60)
  if (Number.isInteger(hours)) return `${hours} hr`
  return formatDuration(Math.round(hours * 60))
}

function niceMax(value) {
  if (value <= 1) return 1
  const padded = value * 1.05
  const pow = 10 ** Math.floor(Math.log10(padded))
  const n = padded / pow
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return nice * pow
}

function tickMarks(max) {
  const step = max <= 5 ? 1 : max / 4
  const ticks = []
  for (let n = step; n < max - step / 5; n += step) ticks.push(Math.round(n * 100) / 100)
  ticks.push(max)
  return ticks
}
