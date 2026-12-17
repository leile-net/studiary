import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatClock, formatLong, monthLabel, pad, parseISODate, ymd } from '../lib/format.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]
const CLOSED = { lift: false, flip: false, placed: false }

function usePicker() {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(CLOSED)
  const root = useRef(null)
  const pop = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function onPointer(event) {
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    function onKey(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      root.current?.querySelector('.pick-btn')?.focus()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open || !root.current || !pop.current) return
    const field = root.current.getBoundingClientRect()
    const panel = pop.current.getBoundingClientRect()
    const margin = 12
    const spaceBelow = window.innerHeight - field.bottom
    const spaceAbove = field.top
    const lift = spaceBelow < panel.height + margin && spaceAbove > spaceBelow
    const overflowsRight = field.left + panel.width > window.innerWidth - margin
    const fitsFlipped = field.right - panel.width >= margin
    setPos({ lift, flip: overflowsRight && fitsFlipped, placed: true })
  }, [open])

  function show() {
    setPos(CLOSED)
    setOpen(true)
  }

  function toggle() {
    setPos(CLOSED)
    setOpen((current) => !current)
  }

  function close() {
    setOpen(false)
    root.current?.querySelector('.pick-btn')?.focus()
  }

  return { open, show, toggle, close, pos, root, pop }
}

function Caret() {
  return (
    <svg className="pick-caret" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3 5.2 7 9l4-3.8" fill="none" stroke="#825623" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FieldButton({ id, open, text, placeholder, controls, onClick, popup }) {
  return (
    <button
      type="button"
      id={id}
      className={`pick-btn ${open ? 'open' : ''}`}
      aria-haspopup={popup}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
    >
      <span className={text ? '' : 'pick-empty'}>{text || placeholder}</span>
      <Caret />
    </button>
  )
}

function panelClass(pos, extra) {
  return `pick-pop ${extra} ${pos.lift ? 'up' : 'down'} ${pos.flip ? 'align-end' : 'align-start'} ${pos.placed ? 'placed' : ''}`
}

export function DateField({ id, value, onChange, placeholder = 'Select a date' }) {
  const { open, toggle, close, pos, root, pop } = usePicker()
  const panelId = `${id}-panel`
  const [cursor, setCursor] = useState(() => {
    const base = value ? parseISODate(value) : new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  useEffect(() => {
    if (!value) return
    const next = parseISODate(value)
    setCursor(new Date(next.getFullYear(), next.getMonth(), 1))
  }, [value])

  const year = cursor.getFullYear()
  const monthIndex = cursor.getMonth()
  const first = new Date(year, monthIndex, 1).getDay()
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const today = ymd(new Date())

  return (
    <div className="pick" ref={root}>
      <FieldButton
        id={id}
        open={open}
        text={value ? formatLong(value) : ''}
        placeholder={placeholder}
        controls={panelId}
        popup="dialog"
        onClick={toggle}
      />
      {open && (
        <div id={panelId} ref={pop} className={panelClass(pos, 'date-pop')} role="dialog" aria-label="Choose a date">
          <div className="tape" style={{ top: -10, left: '34%', width: 68, height: 16, transform: 'rotate(-3deg)' }} />
          <div className="cal-head">
            <button type="button" className="btn g" aria-label="Previous month" onClick={() => setCursor(new Date(year, monthIndex - 1, 1))}>←</button>
            <div className="hand">{monthLabel(cursor)}</div>
            <button type="button" className="btn g" aria-label="Next month" onClick={() => setCursor(new Date(year, monthIndex + 1, 1))}>→</button>
          </div>
          <div className="cal-grid">
            {WEEKDAYS.map((day) => (
              <div key={day} className="dow">{day}</div>
            ))}
            {cells.map((day, index) => {
              if (!day) return <div key={`e-${index}`} />
              const iso = ymd(new Date(year, monthIndex, day))
              const on = value === iso
              return (
                <button
                  type="button"
                  key={iso}
                  className={`day ${on ? 'on' : ''} ${today === iso ? 'today' : ''}`}
                  aria-pressed={on}
                  onClick={() => {
                    onChange(iso)
                    close()
                  }}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function clockParts(value) {
  if (!value || !value.includes(':')) return null
  const [hRaw, mRaw] = value.split(':')
  const hour = Number(hRaw)
  const minute = Number(mRaw)
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null
  return { h12: hour % 12 || 12, minute, pm: hour >= 12 }
}

function toTimeValue(h12, minute, pm) {
  const hour = (h12 % 12) + (pm ? 12 : 0)
  return `${pad(hour)}:${pad(minute)}`
}

function minuteChoices(minute) {
  if (minute == null || MINUTES.includes(minute)) return MINUTES
  return [...MINUTES, minute].sort((a, b) => a - b)
}

export function TimeField({ id, value, onChange, placeholder = 'Select a time' }) {
  const { open, toggle, pos, root, pop } = usePicker()
  const panelId = `${id}-panel`
  const selected = clockParts(value)
  const shown = selected || { h12: 9, minute: 0, pm: false }
  const minutes = minuteChoices(selected?.minute)

  function choose(patch) {
    onChange(toTimeValue(
      patch.h12 ?? shown.h12,
      patch.minute ?? shown.minute,
      patch.pm ?? shown.pm,
    ))
  }

  return (
    <div className="pick" ref={root}>
      <FieldButton
        id={id}
        open={open}
        text={value ? formatClock(value) : ''}
        placeholder={placeholder}
        controls={panelId}
        popup="dialog"
        onClick={toggle}
      />
      {open && (
        <div id={panelId} ref={pop} className={panelClass(pos, 'time-pop')} role="dialog" aria-label="Choose a time">
          <div className={`hand time-now ${value ? '' : 'empty'}`}>{value ? formatClock(value) : 'choose a time'}</div>
          <div className="time-cols">
            <div>
              <div className="dow">Hour</div>
              <div className="time-grid">
                {HOURS.map((hour) => (
                  <button
                    type="button"
                    key={hour}
                    className={`time-chip ${selected?.h12 === hour ? 'on' : ''}`}
                    aria-pressed={selected?.h12 === hour}
                    onClick={() => choose({ h12: hour })}
                  >
                    {hour}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="dow">Min</div>
              <div className="time-grid">
                {minutes.map((minute) => (
                  <button
                    type="button"
                    key={minute}
                    className={`time-chip ${selected?.minute === minute ? 'on' : ''}`}
                    aria-pressed={selected?.minute === minute}
                    onClick={() => choose({ minute })}
                  >
                    {pad(minute)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="ampm">
            <button type="button" className={`time-chip ${selected && !selected.pm ? 'on' : ''}`} aria-pressed={Boolean(selected && !selected.pm)} onClick={() => choose({ pm: false })}>AM</button>
            <button type="button" className={`time-chip ${selected?.pm ? 'on' : ''}`} aria-pressed={Boolean(selected?.pm)} onClick={() => choose({ pm: true })}>PM</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function MenuField({ id, value, onChange, options, placeholder = 'Select' }) {
  const { open, show, toggle, close, pos, root, pop } = usePicker()
  const panelId = `${id}-panel`
  const selected = options.find((option) => String(option.value) === String(value))
  const focusOption = useRef(false)

  useLayoutEffect(() => {
    if (!open || !focusOption.current || !pop.current) return
    focusOption.current = false
    const current = pop.current.querySelector('[aria-selected="true"]') || pop.current.querySelector('[role="option"]')
    current?.focus()
  }, [open, pop])

  function onKeyDown(event) {
    const items = [...(pop.current?.querySelectorAll('[role="option"]') || [])]
    const index = items.findIndex((item) => item === document.activeElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        focusOption.current = true
        show()
        return
      }
      items[Math.min(items.length - 1, index + 1)]?.focus()
    } else if (event.key === 'ArrowUp' && open) {
      event.preventDefault()
      items[Math.max(0, index < 0 ? 0 : index - 1)]?.focus()
    } else if (event.key === 'Home' && open) {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End' && open) {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  return (
    <div className="pick" ref={root} onKeyDown={onKeyDown}>
      <FieldButton
        id={id}
        open={open}
        text={selected?.label || ''}
        placeholder={placeholder}
        controls={panelId}
        popup="listbox"
        onClick={toggle}
      />
      {open && (
        <div id={panelId} ref={pop} className={panelClass(pos, 'menu-pop')} role="listbox" aria-labelledby={id}>
          {options.map((option) => {
            const on = String(option.value) === String(value)
            return (
              <button
                type="button"
                key={option.value}
                role="option"
                aria-selected={on}
                className={`menu-opt ${on ? 'on' : ''} ${option.accent ? 'accent' : ''}`}
                onClick={() => {
                  onChange(option.value)
                  close()
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
