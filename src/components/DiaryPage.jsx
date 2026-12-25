import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import FitTextarea from './FitTextarea.jsx'
import InkScroll from './InkScroll.jsx'
import { Sticker } from './Icons.jsx'

const FONT_MIN = 14
const FONT_MAX = 72
const FONT_STEP = 2
const MIN_BOX_W = 120
const MIN_BOX_H = 88
const MIN_FIELD_H = 52
const FIELD_KINDS = new Set(['date', 'time', 'location', 'rating'])
const CORNERS = [
  ['nw', 'Resize from top left'],
  ['ne', 'Resize from top right'],
  ['sw', 'Resize from bottom left'],
  ['se', 'Resize from bottom right'],
]

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

function isTextBox(el) {
  return el.kind === 'text' || el.kind === 'notes'
}

function isFieldBox(el) {
  return FIELD_KINDS.has(el.kind)
}

function defaultFont(el) {
  return el.kind === 'text' ? 26 : 16
}

function fontSizeOf(el) {
  const size = Number(el.font_size)
  return Number.isFinite(size) && size > 0 ? size : defaultFont(el)
}

function pct(part, whole) {
  return Math.round((part / whole) * 10000) / 100
}

function resizedBox(orig, dx, dy, corner, minW, minH) {
  const west = corner.includes('w')
  const north = corner.includes('n')
  let x = orig.x
  let y = orig.y
  let w = orig.w
  let h = orig.h
  if (corner.includes('e')) w = orig.w + dx
  if (corner.includes('s')) h = orig.h + dy
  if (west) {
    w = orig.w - dx
    x = orig.x + dx
  }
  if (north) {
    h = orig.h - dy
    y = orig.y + dy
  }
  if (w < minW) {
    if (west) x -= minW - w
    w = minW
  }
  if (h < minH) {
    if (north) y -= minH - h
    h = minH
  }
  if (x < 0) {
    w += x
    x = 0
  }
  if (y < 0) {
    h += y
    y = 0
  }
  if (w < minW) w = minW
  if (h < minH) h = minH
  return { x, y, w, h }
}

export default function DiaryPage({
  elements = [],
  editable = false,
  empty = 'this page is still blank',
  edge,
  onMove,
  onChange,
  onDelete,
  onFront,
  onDropSticker,
  onLayout,
}) {
  const scrollRef = useRef(null)
  const pageRef = useRef(null)
  const bubbleRef = useRef(null)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [canvas, setCanvas] = useState({ w: 0, h: 0 })
  const [selectedId, setSelectedId] = useState(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [resizeCursor, setResizeCursor] = useState('')

  useEffect(() => {
    if (!editable) return undefined
    function onDoc(event) {
      if (!event.target.closest?.('.piece.text, .piece.notes, .piece.field, .font-bubble')) setSelectedId(null)
    }
    function onKey(event) {
      if (event.key === 'Escape') setSelectedId(null)
    }
    document.addEventListener('pointerdown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [editable])

  useEffect(() => {
    if (selectedId && !elements.some((el) => el.id === selectedId)) setSelectedId(null)
  }, [elements, selectedId])

  useEffect(() => {
    if (!editable || !selectedId) return
    onFront?.(selectedId)
  }, [editable, selectedId, onFront])

  useEffect(() => {
    if (!editable || !selectedId) return undefined
    const scroll = scrollRef.current
    function onScroll() {
      if (scroll) setScrollTop(scroll.scrollTop)
    }
    onScroll()
    scroll?.addEventListener('scroll', onScroll, { passive: true })
    return () => scroll?.removeEventListener('scroll', onScroll)
  }, [editable, selectedId])

  useLayoutEffect(() => {
    const scroll = scrollRef.current
    const page = pageRef.current
    if (!scroll || !page) return

    const update = () => {
      const viewW = scroll.clientWidth
      const viewH = scroll.clientHeight
      let maxX = 0
      let maxY = 0
      for (const piece of page.querySelectorAll('.piece')) {
        maxX = Math.max(maxX, piece.offsetLeft + piece.offsetWidth)
        maxY = Math.max(maxY, piece.offsetTop + piece.offsetHeight)
      }
      const nextW = maxX + 20 > viewW ? maxX + 20 : viewW
      const nextH = maxY + 20 > viewH ? maxY + 20 : viewH
      setViewport((prev) => (prev.w === viewW && prev.h === viewH ? prev : { w: viewW, h: viewH }))
      setCanvas((prev) => (prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }))
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroll)
    for (const piece of page.querySelectorAll('.piece')) observer.observe(piece)
    return () => observer.disconnect()
  }, [elements])

  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    const page = pageRef.current
    const scroll = scrollRef.current
    if (!bubble || !page || !scroll) return
    const margin = 8
    bubble.style.setProperty('--nudge', '0px')
    const box = bubble.getBoundingClientRect()
    const view = scroll.getBoundingClientRect()
    const pageBox = page.getBoundingClientRect()
    const limitLeft = Math.max(pageBox.left, view.left) + margin
    const limitRight = Math.min(pageBox.right, view.right) - margin
    let nudge = 0
    if (box.left < limitLeft) nudge = limitLeft - box.left
    else if (box.right > limitRight) nudge = limitRight - box.right
    if (nudge) bubble.style.setProperty('--nudge', `${Math.round(nudge)}px`)
  }, [selectedId, resizeCursor, elements, viewport, scrollTop])

  function pick(el) {
    if (!editable) return
    setSelectedId(el.id)
  }

  function changeFont(el, delta) {
    const next = clamp(fontSizeOf(el) + delta, FONT_MIN, FONT_MAX)
    if (next === fontSizeOf(el)) return
    onLayout?.(el.id, { font_size: next })
  }

  function drag(event, el) {
    if (!editable || !onMove) return
    event.preventDefault()
    onFront?.(el.id)
    const scroll = scrollRef.current
    const width = scroll.clientWidth
    const height = scroll.clientHeight
    const startX = event.clientX
    const startY = event.clientY
    const origX = el.x
    const origY = el.y
    function move(ev) {
      const x = clamp(origX + ((ev.clientX - startX) / width) * 100, 0, 86)
      const y = clamp(origY + ((ev.clientY - startY) / height) * 100, 0, 88)
      onMove(el.id, x, y)
    }
    function up() {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function startResize(event, el, corner) {
    if (!editable || !onLayout) return
    event.preventDefault()
    event.stopPropagation()
    pick(el)
    const scroll = scrollRef.current
    const piece = event.currentTarget.closest('.piece')
    if (!scroll || !piece) return
    const vw = scroll.clientWidth
    const vh = scroll.clientHeight
    if (!vw || !vh) return
    const startX = event.clientX
    const startY = event.clientY
    const rect = piece.getBoundingClientRect()
    const orig = {
      x: (el.x / 100) * vw,
      y: (el.y / 100) * vh,
      w: rect.width,
      h: rect.height,
    }
    const cursor = corner === 'nw' || corner === 'se' ? 'nwse-resize' : 'nesw-resize'
    const prevCursor = document.body.style.cursor
    const prevSelect = document.body.style.userSelect
    const minH = isFieldBox(el) ? MIN_FIELD_H : MIN_BOX_H
    document.body.style.cursor = cursor
    document.body.style.userSelect = 'none'
    setResizeCursor(cursor)

    function move(ev) {
      ev.preventDefault()
      const next = resizedBox(orig, ev.clientX - startX, ev.clientY - startY, corner, MIN_BOX_W, minH)
      onLayout(el.id, {
        x: pct(next.x, vw),
        y: pct(next.y, vh),
        w: pct(next.w, vw),
        h: pct(next.h, vh),
      })
    }
    function up() {
      document.body.style.cursor = prevCursor
      document.body.style.userSelect = prevSelect
      setResizeCursor('')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  function drop(event) {
    if (!editable || !onDropSticker) return
    event.preventDefault()
    const raw = event.dataTransfer.getData('text/plain')
    if (!raw.startsWith('sticker:')) return
    const scroll = scrollRef.current
    const bounds = scroll.getBoundingClientRect()
    const x = clamp(((event.clientX - bounds.left + scroll.scrollLeft) / scroll.clientWidth) * 100 - 4, 0, 86)
    const y = clamp(((event.clientY - bounds.top + scroll.scrollTop) / scroll.clientHeight) * 100 - 4, 0, 86)
    onDropSticker(raw.slice(8), x, y)
  }

  function pieceStyle(el) {
    const writing = isTextBox(el)
    const field = isFieldBox(el)
    const style = {
      left: viewport.w ? `${(el.x / 100) * viewport.w}px` : `${el.x}%`,
      top: viewport.h ? `${(el.y / 100) * viewport.h}px` : `${el.y}%`,
      zIndex: el.z_index || 1,
      transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    }
    if (!writing && !field) {
      if (viewport.w) style.maxWidth = `${viewport.w * 0.78}px`
      return style
    }
    if (writing) {
      const widthPct = el.w == null ? 46 : el.w
      style.width = viewport.w ? `${(widthPct / 100) * viewport.w}px` : `${widthPct}%`
      style.maxWidth = 'none'
    } else if (el.w != null) {
      style.width = viewport.w ? `${(el.w / 100) * viewport.w}px` : `${el.w}%`
      style.maxWidth = 'none'
    } else if (viewport.w) {
      style.maxWidth = `${viewport.w * 0.78}px`
    }
    if (el.h != null) style.height = viewport.h ? `${(el.h / 100) * viewport.h}px` : `${el.h}%`
    style['--box-font'] = `${fontSizeOf(el)}px`
    return style
  }

  const ordered = [...elements].sort((a, b) => (a.z_index || 0) - (b.z_index || 0))
  const resizing = resizeCursor !== ''

  return (
    <InkScroll className="page-scroll" scrollerRef={scrollRef}>
      <div
        className={edge ? `page edge-${edge}` : 'page'}
        ref={pageRef}
        style={{
          width: canvas.w > viewport.w ? canvas.w : '100%',
          height: canvas.h > viewport.h ? canvas.h : '100%',
        }}
        onDragOver={editable ? (e) => e.preventDefault() : undefined}
        onDrop={drop}
      >
        {ordered.length === 0 && <div className="blank-page">{empty}</div>}
        {ordered.map((el) => {
          const writing = isTextBox(el)
          const style = pieceStyle(el)
          const selected = selectedId === el.id
          if (selected && resizeCursor) style.cursor = resizeCursor
          if (el.kind === 'sticker') {
            return (
              <div key={el.id} className="piece sticker-piece" style={style} onPointerDown={(e) => drag(e, el)}>
                {editable && (
                  <button type="button" className="x" aria-label="Remove sticker" onPointerDown={(e) => e.stopPropagation()} onClick={() => onDelete?.(el.id)}>
                    ×
                  </button>
                )}
                <Sticker name={el.content} />
              </div>
            )
          }
          if (el.kind === 'image') {
            return (
              <div key={el.id} className="piece" style={style}>
                {editable && (
                  <div className="grip" onPointerDown={(e) => drag(e, el)}>
                    <button type="button" className="x" aria-label="Remove photo" onPointerDown={(e) => e.stopPropagation()} onClick={() => onDelete?.(el.id)}>×</button>
                  </div>
                )}
                <div className="polaroid">
                  <img src={el.content} alt="Study session photo" />
                </div>
              </div>
            )
          }
          const size = fontSizeOf(el)
          const editing = editable && selected
          const bubbleBelow = viewport.h > 0 && (el.y / 100) * viewport.h - scrollTop < 74
          const boxKind = writing ? el.kind : 'field'
          return (
            <div
              key={el.id}
              className={`piece ${boxKind}${selected ? ' on' : ''}${el.h != null ? ' sized' : ''}${editing && resizing ? ' resizing' : ''}`}
              style={style}
              onPointerDown={editable ? () => pick(el) : undefined}
            >
              {editable && (
                <div className="grip" onPointerDown={(e) => drag(e, el)}>
                  <button type="button" className="x" aria-label="Remove" onPointerDown={(e) => e.stopPropagation()} onClick={() => onDelete?.(el.id)}>×</button>
                </div>
              )}
              {editing && !resizing && (
                <div
                  className={`font-bubble${bubbleBelow ? ' below' : ''}`}
                  role="group"
                  aria-label="Font size"
                  ref={bubbleRef}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-label">font size</span>
                  <button type="button" aria-label="Decrease font size" disabled={size <= FONT_MIN} onClick={() => changeFont(el, -FONT_STEP)}>−</button>
                  <span className="font-value" aria-live="polite">{size}px</span>
                  <button type="button" aria-label="Increase font size" disabled={size >= FONT_MAX} onClick={() => changeFont(el, FONT_STEP)}>+</button>
                </div>
              )}
              {editing && CORNERS.map(([corner, label]) => (
                <button
                  key={corner}
                  type="button"
                  className={`resize ${corner}`}
                  aria-label={label}
                  onPointerDown={(e) => startResize(e, el, corner)}
                  onClick={(e) => e.stopPropagation()}
                />
              ))}
              {writing ? (
                editable ? (
                  el.h != null ? (
                    <textarea
                      rows={2}
                      value={el.content}
                      placeholder={el.kind === 'text' ? 'write something…' : ''}
                      aria-label={el.kind === 'text' ? 'Custom text' : 'Notes'}
                      onChange={(e) => onChange?.(el.id, e.target.value)}
                      onFocus={() => pick(el)}
                    />
                  ) : (
                    <FitTextarea
                      value={el.content}
                      placeholder={el.kind === 'text' ? 'write something…' : ''}
                      aria-label={el.kind === 'text' ? 'Custom text' : 'Notes'}
                      fitSignal={size}
                      onChange={(e) => onChange?.(el.id, e.target.value)}
                      onFocus={() => pick(el)}
                    />
                  )
                ) : (
                  <div className="hand">{el.content}</div>
                )
              ) : (
                <div className="field-text">{el.content}</div>
              )}
            </div>
          )
        })}
      </div>
    </InkScroll>
  )
}
