import { useRef } from 'react'
import { Sticker } from './Icons.jsx'

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

export default function DiaryPage({
  elements = [],
  editable = false,
  empty = 'this page is still blank',
  onMove,
  onChange,
  onDelete,
  onFront,
  onDropSticker,
}) {
  const pageRef = useRef(null)

  function drag(event, el) {
    if (!editable || !onMove) return
    event.preventDefault()
    onFront?.(el.id)
    const bounds = pageRef.current.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY
    const origX = el.x
    const origY = el.y
    function move(ev) {
      const x = clamp(origX + ((ev.clientX - startX) / bounds.width) * 100, 0, 86)
      const y = clamp(origY + ((ev.clientY - startY) / bounds.height) * 100, 0, 88)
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
    const bounds = pageRef.current.getBoundingClientRect()
    const x = clamp(((event.clientX - bounds.left) / bounds.width) * 100 - 4, 0, 86)
    const y = clamp(((event.clientY - bounds.top) / bounds.height) * 100 - 4, 0, 86)
    onDropSticker(raw.slice(8), x, y)
  }

  const ordered = [...elements].sort((a, b) => (a.z_index || 0) - (b.z_index || 0))

  return (
    <div
      className="page"
      ref={pageRef}
      onDragOver={editable ? (e) => e.preventDefault() : undefined}
      onDrop={drop}
    >
      {ordered.length === 0 && <div className="blank-page">{empty}</div>}
      {ordered.map((el) => {
        const style = {
          left: `${el.x}%`,
          top: `${el.y}%`,
          zIndex: el.z_index || 1,
          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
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
        const writing = el.kind === 'notes' || el.kind === 'text'
        return (
          <div key={el.id} className={`piece ${writing ? el.kind : 'field'}`} style={style}>
            {editable && (
              <div className="grip" onPointerDown={(e) => drag(e, el)}>
                <button type="button" className="x" aria-label="Remove" onPointerDown={(e) => e.stopPropagation()} onClick={() => onDelete?.(el.id)}>×</button>
              </div>
            )}
            {writing ? (
              editable ? (
                <textarea
                  value={el.content}
                  placeholder={el.kind === 'text' ? 'write something…' : ''}
                  rows={3}
                  onChange={(e) => onChange?.(el.id, e.target.value)}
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
  )
}
