import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export default function EntryMenu({ x, y, onEdit, onExport, onDelete, onClose }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(() => place(x, y, 190, 148))

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setPos(place(x, y, el.offsetWidth, el.offsetHeight))
  }, [x, y])

  useEffect(() => {
    function onPointer(event) {
      if (event.button === 2) return
      if (!ref.current?.contains(event.target)) onClose()
    }
    function onContext(event) {
      if (ref.current?.contains(event.target)) {
        event.preventDefault()
        return
      }
      onClose()
    }
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('contextmenu', onContext)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onClose, true)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('contextmenu', onContext)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  return (
    <div className="menu ctx" ref={ref} style={{ left: pos.left, top: pos.top }} role="menu">
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onEdit()
          onClose()
        }}
      >
        Edit entry
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onExport()
          onClose()
        }}
      >
        Export entry
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onDelete()
          onClose()
        }}
      >
        Delete entry
      </button>
    </div>
  )
}

function place(x, y, width, height) {
  const margin = 8
  return {
    left: Math.max(margin, Math.min(x, window.innerWidth - width - margin)),
    top: Math.max(margin, Math.min(y, window.innerHeight - height - margin)),
  }
}
