import { useEffect, useRef, useState } from 'react'
import { formatClock, formatLong, formatSlash, sortDesc } from '../lib/format.js'
import { SearchIcon } from './Icons.jsx'

export default function SearchBar({ sessions, onSelect, onClear }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [date, setDate] = useState('')
  const box = useRef(null)

  useEffect(() => {
    function onDoc(event) {
      if (!box.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const q = query.trim().toLowerCase()
  const matches = sortDesc(sessions).filter((session) => {
    if (date && session.session_date !== date) return false
    if (!q) return Boolean(date)
    const notes = (session.notes || '').toLowerCase()
    const when = `${formatSlash(session.session_date)} ${formatLong(session.session_date)} ${session.session_date}`.toLowerCase()
    return notes.includes(q) || when.includes(q)
  }).slice(0, 8)

  function choose(session) {
    onSelect(session)
    setOpen(false)
  }

  return (
    <div className="search" ref={box}>
      <label className="srch">
        <SearchIcon />
        <input
          placeholder="Search"
          aria-label="Search sessions"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
        />
      </label>
      {open && (
        <div className="search-pop">
          <label htmlFor="filter-date">Filter by date</label>
          <input id="filter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          {(date || q) && (
            <button type="button" className="btn g" style={{ marginBottom: 8, minHeight: 36 }} onClick={() => { setDate(''); setQuery(''); onClear?.() }}>
              Clear
            </button>
          )}
          {matches.length === 0 && (
            <div className="search-empty">
              {date || q ? 'No sessions match.' : 'Pick a date or type a word from your notes.'}
            </div>
          )}
          {matches.map((session) => (
            <button type="button" key={session.id} className="search-hit" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(session)}>
              <div className="hit-date">
                {formatSlash(session.session_date)} · {formatClock(session.start_time)} · {session.location_name}
              </div>
              <div className="hit-notes">{session.notes || 'No notes'}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
