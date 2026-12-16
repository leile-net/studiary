import { useEffect, useRef, useState } from 'react'
import { PersonIcon } from './Icons.jsx'

export default function Shell({ onHome, onAnalytics, onLogout, children }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef(null)

  useEffect(() => {
    function onDoc(event) {
      if (!wrap.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div className="pg">
      <header className="hd">
        <div className="tape" style={{ left: 24, top: -6, transform: 'rotate(-30deg)' }} />
        <div className="tape g" style={{ right: 140, top: -8, transform: 'rotate(12deg)' }} />
        <button type="button" className="logo" onClick={onHome}>studiary</button>
        <div className="av-wrap" ref={wrap}>
          <button type="button" className="av" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <PersonIcon />
          </button>
          {open && (
            <div className="menu">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onAnalytics()
                }}
              >
                View analytics
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onLogout()
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="w">{children}</div>
    </div>
  )
}
