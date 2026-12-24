import { useEffect, useRef, useState } from 'react'
import { captureEntryPage, downloadEntry, edgeForSession } from '../lib/exportEntry.js'
import DiaryPage from './DiaryPage.jsx'
import { MenuField } from './FieldPickers.jsx'

const FORMATS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'png', label: 'PNG' },
]

export default function ExportDialog({ session, sessions, onClose }) {
  const edge = edgeForSession(sessions, session.id)
  const dialog = useRef(null)
  const capture = useRef(null)
  const canvasRef = useRef(null)
  const [format, setFormat] = useState('png')
  const [previewUrl, setPreviewUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dialog.current?.focus()
    function onKey(event) {
      if (event.key !== 'Escape' || busy) return
      if (dialog.current?.querySelector('.pick-pop')) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  useEffect(() => {
    let alive = true
    canvasRef.current = null
    setPreviewUrl('')
    setError('')

    async function loadPreview() {
      try {
        const canvas = await captureEntryPage(capture.current)
        if (!alive) return
        canvasRef.current = canvas
        setPreviewUrl(canvas.toDataURL('image/png'))
      } catch (err) {
        if (!alive) return
        setError(err.message || 'Could not load the entry preview.')
      }
    }

    loadPreview()
    return () => {
      alive = false
    }
  }, [session])

  async function exportEntry() {
    setBusy(true)
    setError('')
    try {
      const canvas = canvasRef.current || await captureEntryPage(capture.current)
      await downloadEntry(canvas, session, format)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not export this entry.')
      setBusy(false)
    }
  }

  return (
    <div className="export-back" onMouseDown={() => { if (!busy) onClose() }}>
      <div
        className="paper export-pop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        tabIndex={-1}
        ref={dialog}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="tape" style={{ top: -12, left: 36, transform: 'rotate(-4deg)' }} />
        <div className="ttl export-title" id="export-title">export entry</div>
        <div className="export-preview">
          {previewUrl ? (
            <img className="export-preview-image" src={previewUrl} alt="Studiary entry preview" />
          ) : (
            <div className="export-preview-wait">loading preview…</div>
          )}
        </div>
        <div className="export-offscreen" aria-hidden="true">
          <div className={`book-page ${edge} export-sheet`} ref={capture}>
            <DiaryPage elements={session.elements || []} empty="" edge={edge} />
          </div>
        </div>
        <div className="fld export-format">
          <label htmlFor="export-format">Format</label>
          <MenuField
            id="export-format"
            value={format}
            onChange={setFormat}
            options={FORMATS}
          />
        </div>
        {error && <div className="err">{error}</div>}
        <div className="export-actions">
          <button type="button" className="btn" disabled={busy} onClick={exportEntry}>
            {busy ? 'Exporting…' : 'Export'}
          </button>
          <button type="button" className="btn g" disabled={busy} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
