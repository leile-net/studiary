import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import FitTextarea from './FitTextarea.jsx'
import InkScroll from './InkScroll.jsx'
import { Sticker } from './Icons.jsx'

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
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
}) {
  const scrollRef = useRef(null)
  const pageRef = useRef(null)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [canvas, setCanvas] = useState({ w: 0, h: 0 })
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    if (!editable) return undefined
    function onDoc(event) {
      if (!event.target.closest?.('.piece.text, .piece.notes, .piece.field')) setSelectedId(null)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [editable])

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

  const ordered = [...elements].sort((a, b) => (a.z_index || 0) - (b.z_index || 0))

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
          const writing = el.kind === 'notes' || el.kind === 'text'
          const style = {
            left: viewport.w ? `${(el.x / 100) * viewport.w}px` : `${el.x}%`,
            top: viewport.h ? `${(el.y / 100) * viewport.h}px` : `${el.y}%`,
            zIndex: el.z_index || 1,
            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            maxWidth: viewport.w ? `${viewport.w * 0.78}px` : undefined,
            width: writing && viewport.w ? `${viewport.w * 0.46}px` : undefined,
          }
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
          const selected = selectedId === el.id
          return (
            <div
              key={el.id}
              className={`piece ${writing ? el.kind : 'field'}${selected ? ' on' : ''}`}
              style={style}
              onPointerDown={editable ? () => setSelectedId(el.id) : undefined}
            >
              {editable && (
                <div className="grip" onPointerDown={(e) => drag(e, el)}>
                  <button type="button" className="x" aria-label="Remove" onPointerDown={(e) => e.stopPropagation()} onClick={() => onDelete?.(el.id)}>×</button>
                </div>
              )}
              {writing ? (
                editable ? (
                  <FitTextarea
                    value={el.content}
                    placeholder={el.kind === 'text' ? 'write something…' : ''}
                    aria-label={el.kind === 'text' ? 'Custom text' : 'Notes'}
                    onChange={(e) => onChange?.(el.id, e.target.value)}
                    onFocus={() => setSelectedId(el.id)}
                  />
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
