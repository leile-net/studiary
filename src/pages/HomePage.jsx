import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import DiaryPage from '../components/DiaryPage.jsx'
import EntryDetail from '../components/EntryDetail.jsx'
import EntryMenu from '../components/EntryMenu.jsx'
import ExportDialog from '../components/ExportDialog.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { Squiggle } from '../components/Icons.jsx'
import {
  formatClock,
  formatDuration,
  formatSlash,
  maxSpread,
  monthLabel,
  pagesForSpread,
  sessionsOnDate,
  sortAsc,
  sortDesc,
  spreadIndexFor,
  ymd,
} from '../lib/format.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function HomePage({ sessions, focusId, revealId, onFocus, onRevealed, onLog, onEdit, onDelete }) {
  const [view, setView] = useState('studiary')
  const [spread, setSpread] = useState(0)
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [listId, setListId] = useState(null)
  const [menu, setMenu] = useState(null)
  const [exporting, setExporting] = useState(null)
  const listItemRefs = useRef(new Map())
  const scrollListTo = useRef(null)

  function openMenu(event, session) {
    event.preventDefault()
    event.stopPropagation()
    setMenu({ x: event.clientX, y: event.clientY, session })
  }

  const ascending = useMemo(() => sortAsc(sessions), [sessions])
  const descending = useMemo(() => sortDesc(sessions), [sessions])

  useEffect(() => {
    const id = focusId || revealId
    if (!id) return
    const index = ascending.findIndex((session) => session.id === id)
    if (index >= 0) setSpread(spreadIndexFor(ascending.length, index))
    const session = sessions.find((item) => item.id === id)
    if (!session) return
    setListId(session.id)
    setSelectedDate(session.session_date)
    setExpandedId(session.id)
    const [y, m] = session.session_date.split('-').map(Number)
    setMonth(new Date(y, m - 1, 1))
    if (revealId) onRevealed?.()
  }, [focusId, revealId, ascending, sessions, onRevealed])

  function selectFromSearch(session) {
    onFocus(session.id)
    setView((current) => current)
  }

  const limit = maxSpread(ascending.length)
  const pages = pagesForSpread(ascending, Math.min(spread, limit))
  const listSessions = focusId ? descending.filter((session) => session.id === focusId) : descending
  const selectedList = listSessions.find((session) => session.id === (focusId || listId)) || null
  const daySessions = selectedDate ? sessionsOnDate(sessions, selectedDate) : []

  function latestToday() {
    const today = ymd(new Date())
    return descending.find((session) => session.session_date === today) || null
  }

  function latestLogged() {
    return descending[0] || null
  }

  function sessionVisibleInView(session) {
    if (view === 'studiary') {
      return pages.left?.id === session.id || pages.right?.id === session.id
    }
    if (view === 'list') {
      if (focusId && focusId !== session.id) return false
      const node = listItemRefs.current.get(session.id)
      if (!node) return false
      const rect = node.getBoundingClientRect()
      return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth
    }
    if (view === 'calendar') {
      const [year, monthIndex] = session.session_date.split('-').map(Number)
      return (
        selectedDate === session.session_date
        && month.getFullYear() === year
        && month.getMonth() === monthIndex - 1
      )
    }
    return false
  }

  function showSession(session) {
    if (view === 'studiary') {
      const index = ascending.findIndex((item) => item.id === session.id)
      setSpread(spreadIndexFor(ascending.length, index))
      return
    }
    if (view === 'calendar') {
      const [year, monthIndex] = session.session_date.split('-').map(Number)
      setMonth(new Date(year, monthIndex - 1, 1))
      setSelectedDate(session.session_date)
      setExpandedId(session.id)
      onFocus(null)
      return
    }
    if (focusId) onFocus(null)
    setListId(session.id)
    scrollListTo.current = session.id
  }

  function showToday() {
    const latest = latestToday()
    if (latest) {
      if (view === 'calendar') {
        const now = new Date()
        setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
        setSelectedDate(ymd(now))
        setExpandedId(null)
        onFocus(null)
        return
      }
      showSession(latest)
      return
    }
    const recent = latestLogged()
    if (!recent || sessionVisibleInView(recent)) return
    showSession(recent)
  }

  useLayoutEffect(() => {
    const id = scrollListTo.current
    if (!id || view !== 'list') return
    const node = listItemRefs.current.get(id)
    if (!node) return
    scrollListTo.current = null
    node.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [view, listSessions, focusId, listId])

  return (
    <>
      <div className="row">
        <div>
          <div className="ttl">Your Studiary</div>
          <Squiggle />
        </div>
        <button type="button" className="btn tilt" onClick={onLog}>+ log study session</button>
      </div>
      <div className="row">
        <div className="tabs">
          <button type="button" className={`tab ${view === 'studiary' ? 'on' : ''}`} onClick={() => setView('studiary')}>Studiary view</button>
          <button type="button" className={`tab ${view === 'list' ? 'on' : ''}`} onClick={() => setView('list')}>List view</button>
          <button type="button" className={`tab ${view === 'calendar' ? 'on' : ''}`} onClick={() => setView('calendar')}>Calendar view</button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {focusId && (
            <button type="button" className="btn g" onClick={() => onFocus(null)}>Show all</button>
          )}
          <button type="button" className="tab" onClick={showToday}>Today</button>
          <SearchBar sessions={sessions} onSelect={selectFromSearch} onClear={() => onFocus(null)} />
        </div>
      </div>

      {view === 'studiary' && (
        <div className="book-wrap">
          <div className="book">
            <div className="tape" style={{ left: -20, top: -14, transform: 'rotate(-35deg)', width: 70 }} />
            <div className="tape g" style={{ right: -20, top: -14, transform: 'rotate(35deg)', width: 70 }} />
            <BookPage side="left" session={pages.left} empty="nothing on this page yet" onMenu={openMenu} />
            <div className="spine" />
            <BookPage side="right" session={pages.right} empty={ascending.length ? 'nothing on this page yet' : 'your studiary is waiting for its first entry'} onMenu={openMenu} />
            <div className="bookmark" />
          </div>
          <div className="book-nav">
            <button type="button" className="btn g" disabled={spread >= limit || ascending.length === 0} onClick={() => setSpread((n) => Math.min(limit, n + 1))}>
              ← previous
            </button>
            <button type="button" className="btn g" disabled={spread <= 0} onClick={() => setSpread((n) => Math.max(0, n - 1))}>
              next →
            </button>
          </div>
        </div>
      )}

      {view === 'list' && (
        <>
          <span className="dy">SELECT A SESSION TO VIEW DETAILS</span>
          {listSessions.length === 0 && <p className="hand">No study sessions yet.</p>}
          <div className="split" style={{ marginTop: 18 }}>
            <div className="card-col">
              {listSessions.map((session) => {
                const on = selectedList?.id === session.id
                return (
                  <button
                    type="button"
                    key={session.id}
                    className={`paper ruled card ${on ? 'on' : ''}`}
                    ref={(node) => {
                      if (node) listItemRefs.current.set(session.id, node)
                      else listItemRefs.current.delete(session.id)
                    }}
                    onClick={() => setListId(session.id)}
                    onContextMenu={(event) => openMenu(event, session)}
                  >
                    {on && <div className="tape" style={{ top: -12, left: 30, transform: 'rotate(-4deg)' }} />}
                    <div className="d">{formatSlash(session.session_date)}</div>
                    <div className="t">
                      {formatClock(session.start_time)} – {formatClock(session.end_time)} ({formatDuration(session.duration_minutes)})
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="detail-col">
              {selectedList && (
                <EntryDetail
                  key={selectedList.id}
                  session={selectedList}
                  onContextMenu={(event) => openMenu(event, selectedList)}
                />
              )}
            </div>
          </div>
        </>
      )}

      {view === 'calendar' && (
        <>
          <span className="dy">SELECT A DATE TO VIEW SESSIONS</span>
          <div className="split" style={{ marginTop: 18 }}>
            <Calendar
              month={month}
              sessions={sessions}
              selectedDate={selectedDate}
              onMonth={(dir) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + dir, 1))}
              onSelect={(iso) => {
                setSelectedDate(iso)
                setExpandedId(null)
                onFocus(null)
              }}
            />
            <div className="day-col">
              {selectedDate && daySessions.length === 0 && <p className="hand">No sessions on this day.</p>}
              {daySessions.map((session) => {
                const open = expandedId === session.id
                return (
                  <div className="session-block" key={session.id}>
                    <div className="paper card" style={{ cursor: 'default' }} onContextMenu={(event) => openMenu(event, session)}>
                      <div className="d">{formatSlash(session.session_date)}</div>
                      <div className="t">
                        {formatClock(session.start_time)} – {formatClock(session.end_time)} ({formatDuration(session.duration_minutes)})
                      </div>
                      <button
                        type="button"
                        className="btn g expand"
                        onClick={() => setExpandedId(open ? null : session.id)}
                      >
                        {open ? 'Collapse −' : 'Expand +'}
                      </button>
                    </div>
                    {open && (
                      <div style={{ marginTop: 12 }}>
                        <EntryDetail
                          key={session.id}
                          session={session}
                          onContextMenu={(event) => openMenu(event, session)}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
      {menu && (
        <EntryMenu
          x={menu.x}
          y={menu.y}
          onEdit={() => onEdit(menu.session)}
          onExport={() => setExporting(menu.session)}
          onDelete={() => onDelete(menu.session.id)}
          onClose={() => setMenu(null)}
        />
      )}
      {exporting && (
        <ExportDialog
          session={exporting}
          sessions={sessions}
          onClose={() => setExporting(null)}
        />
      )}
    </>
  )
}

function BookPage({ side, session, empty, onMenu }) {
  return (
    <div className={`book-page ${side}`} onContextMenu={session ? (event) => onMenu(event, session) : undefined}>
      {session ? (
        <DiaryPage elements={session.elements} empty="" edge={side} />
      ) : (
        <div className="blank-page">{empty}</div>
      )}
    </div>
  )
}

function Calendar({ month, sessions, selectedDate, onMonth, onSelect }) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const first = new Date(year, monthIndex, 1).getDay()
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const marked = new Set(sessions.map((session) => session.session_date))
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]

  return (
    <div className="paper graph cal">
      <div className="tape" style={{ top: -12, left: '40%' }} />
      <div className="cal-head">
        <button type="button" className="btn g" aria-label="Previous month" onClick={() => onMonth(-1)}>←</button>
        <div className="hand">{monthLabel(month)}</div>
        <button type="button" className="btn g" aria-label="Next month" onClick={() => onMonth(1)}>→</button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="dow">{day}</div>
        ))}
        {cells.map((day, index) => {
          if (!day) return <div key={`e-${index}`} />
          const iso = ymd(new Date(year, monthIndex, day))
          const has = marked.has(iso)
          return (
            <button
              type="button"
              key={iso}
              className={`day ${has ? 'has' : ''} ${selectedDate === iso ? 'on' : ''}`}
              aria-label={`${monthLabel(month)} ${day}`}
              onClick={() => onSelect(iso)}
            >
              {day}
              {has && <i className="dot" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
