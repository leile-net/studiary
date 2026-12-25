import { useEffect, useRef, useState } from 'react'
import BackButton from '../components/BackButton.jsx'
import DiaryPage from '../components/DiaryPage.jsx'
import { DateField, LocationField, MenuField, TimeField } from '../components/FieldPickers.jsx'
import FitTextarea from '../components/FitTextarea.jsx'
import { CameraIcon, PhotoIcon, STICKERS, Sticker } from '../components/Icons.jsx'
import { durationMinutes, formatDuration, formatLong, timeRange } from '../lib/format.js'

const AUTO = {
  date: { x: 6, y: 6 },
  time: { x: 6, y: 16 },
  location: { x: 6, y: 28 },
  rating: { x: 6, y: 40 },
  notes: { x: 6, y: 54 },
}

const FIELD_KINDS = new Set(['date', 'time', 'location', 'rating', 'notes'])

function uid() {
  return crypto.randomUUID()
}

function timeValue(value) {
  if (!value) return ''
  const [h = '', m = ''] = value.split(':')
  if (h === '' || m === '') return ''
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`
}

function startingLocationId(locations, entry) {
  if (!entry?.location_name) return ''
  const found = locations.find((item) => item.name.toLowerCase() === entry.location_name.toLowerCase())
  return found ? found.id : '__saved'
}

function seedElements(entry) {
  const seen = new Set()
  const next = []
  for (const el of entry.elements || []) {
    if (FIELD_KINDS.has(el.kind)) {
      if (seen.has(el.kind)) continue
      seen.add(el.kind)
      next.push({ ...el, id: `auto-${el.kind}` })
    } else {
      next.push(el)
    }
  }
  return next
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const max = 1000
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image.'))
    }
    img.src = url
  })
}

function syncAuto(prev, specs) {
  let next = prev
  let changed = false
  const ensure = () => {
    if (!changed) {
      next = [...prev]
      changed = true
    }
  }
  for (const spec of specs) {
    const index = next.findIndex((el) => el.kind === spec.kind && String(el.id).startsWith('auto-'))
    if (!spec.content) {
      if (index >= 0) {
        ensure()
        next.splice(index, 1)
      }
      continue
    }
    if (index >= 0) {
      if (next[index].content !== spec.content) {
        ensure()
        next[index] = { ...next[index], content: spec.content }
      }
    } else {
      ensure()
      const spot = AUTO[spec.kind]
      next.push({
        id: `auto-${spec.kind}`,
        kind: spec.kind,
        content: spec.content,
        x: spot.x,
        y: spot.y,
        rotation: 0,
        z_index: 1,
      })
    }
  }
  return changed ? next : prev
}

export default function LogPage({ locations, onAddLocation, onUpdateLocation, onDeleteLocation, onSubmit, onBack, entry = null }) {
  const [mode, setMode] = useState('details')
  const [date, setDate] = useState(entry?.session_date || '')
  const [start, setStart] = useState(timeValue(entry?.start_time))
  const [end, setEnd] = useState(timeValue(entry?.end_time))
  const [locationId, setLocationId] = useState(() => startingLocationId(locations, entry))
  const [adding, setAdding] = useState(false)
  const [newLocation, setNewLocation] = useState('')
  const [retiredNames, setRetiredNames] = useState([])
  const [rating, setRating] = useState(entry?.rating ? String(entry.rating) : '')
  const [notes, setNotes] = useState(
    () => entry?.notes || entry?.elements?.find((el) => el.kind === 'notes')?.content || '',
  )
  const [elements, setElements] = useState(() => (entry ? seedElements(entry) : []))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const stickerDragged = useRef(false)
  const photoDialog = useRef(null)
  const pastedImage = useRef(false)

  const location = locations.find((item) => item.id === locationId)
  const savedLocationName =
    entry?.location_name &&
    !locations.some((item) => item.name.toLowerCase() === entry.location_name.toLowerCase()) &&
    !retiredNames.some((name) => name.toLowerCase() === entry.location_name.toLowerCase())
      ? entry.location_name
      : ''
  const locationName = location?.name || (locationId === '__saved' ? savedLocationName : '')
  const minutes = durationMinutes(start, end)

  useEffect(() => {
    setElements((prev) =>
      syncAuto(prev, [
        { kind: 'date', content: date ? `date: ${formatLong(date)}` : '' },
        { kind: 'time', content: start && end && minutes > 0 ? timeRange(start, end, minutes) : '' },
        { kind: 'location', content: locationName ? `📍${locationName}` : '' },
        { kind: 'rating', content: rating ? `rating: ${rating}/10` : '' },
        { kind: 'notes', content: notes },
      ]),
    )
  }, [date, start, end, minutes, locationName, rating, notes])

  async function addLocation() {
    const name = newLocation.trim()
    if (!name) return
    setError('')
    try {
      const saved = await onAddLocation(name)
      setLocationId(saved.id)
      setAdding(false)
      setNewLocation('')
    } catch (err) {
      setError(err.message || 'Could not save that location.')
    }
  }

  async function addImageFiles(files) {
    setError('')
    const urls = []
    for (const file of files) {
      if (!file?.type?.startsWith('image/')) continue
      urls.push(await readImage(file))
    }
    if (!urls.length) {
      setError('That didn’t include a photo.')
      return false
    }
    setElements((prev) => {
      const images = prev.filter((el) => el.kind === 'image').length
      return [
        ...prev,
        ...urls.map((url, i) => ({
          id: uid(),
          kind: 'image',
          content: url,
          x: 58,
          y: Math.min(8 + (images + i) * 22, 62),
          rotation: (images + i) % 2 === 0 ? -4 : 4,
          z_index: 2 + images + i,
        })),
      ]
    })
    return true
  }

  async function onFiles(event) {
    const files = [...event.target.files]
    event.target.value = ''
    if (!files.length) return
    try {
      const added = await addImageFiles(files)
      if (added) setPhotoOpen(false)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (!photoOpen) return undefined
    photoDialog.current?.focus()

    function imageFiles(data) {
      const fromItems = [...(data?.items || [])]
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean)
      if (fromItems.length) return fromItems
      return [...(data?.files || [])].filter((file) => file.type.startsWith('image/'))
    }

    async function place(files) {
      try {
        const added = await addImageFiles(files)
        if (added) setPhotoOpen(false)
      } catch (err) {
        setError(err.message)
      }
    }

    async function readClipboard() {
      if (!navigator.clipboard?.read) {
        setError('Could not read a pasted photo. Use upload photos instead.')
        return
      }
      try {
        const items = await navigator.clipboard.read()
        const files = []
        for (const item of items) {
          const type = item.types.find((entry) => entry.startsWith('image/'))
          if (!type) continue
          const blob = await item.getType(type)
          files.push(new File([blob], 'pasted-photo', { type }))
        }
        if (!files.length) {
          setError('That didn’t include a photo.')
          return
        }
        await place(files)
      } catch (err) {
        setError(
          err?.name === 'NotAllowedError'
            ? 'Allow clipboard access to paste with control + V, or use upload photos.'
            : err?.message || 'Could not read a pasted photo.',
        )
      }
    }

    let clipboardTimer = 0
    function onKey(event) {
      if (event.key === 'Escape') {
        setPhotoOpen(false)
        return
      }
      if (event.key.toLowerCase() !== 'v' || !event.ctrlKey || event.metaKey || event.altKey) return
      pastedImage.current = false
      window.clearTimeout(clipboardTimer)
      clipboardTimer = window.setTimeout(() => {
        if (!pastedImage.current) readClipboard()
      }, 80)
    }

    function onPaste(event) {
      const files = imageFiles(event.clipboardData)
      if (!files.length) return
      pastedImage.current = true
      event.preventDefault()
      place(files)
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('paste', onPaste)
    return () => {
      window.clearTimeout(clipboardTimer)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('paste', onPaste)
    }
  }, [photoOpen])

  function addText() {
    const count = elements.filter((el) => el.kind === 'text').length
    setElements((prev) => [
      ...prev,
      {
        id: uid(),
        kind: 'text',
        content: '',
        x: 8 + (count % 3) * 8,
        y: 62 - (count % 2) * 8,
        rotation: 0,
        z_index: 10 + count,
      },
    ])
  }

  function addSticker(name, x = 70, y = 70) {
    const count = elements.filter((el) => el.kind === 'sticker').length
    setElements((prev) => [
      ...prev,
      {
        id: uid(),
        kind: 'sticker',
        content: name,
        x,
        y,
        rotation: ((count * 7) % 11) - 5,
        z_index: 20 + count,
      },
    ])
  }

  async function submit() {
    const missing = []
    if (!date) missing.push('date')
    if (!start) missing.push('start time')
    if (!end) missing.push('end time')
    if (!locationName) missing.push('location')
    if (!rating) missing.push('rating')
    if (missing.length) {
      setError(`Fill in ${missing.join(', ')} before submitting. Photos and notes can be left blank.`)
      return
    }
    if (minutes <= 0) {
      setError('End time needs to be later than start time.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const kept = elements.filter((el) => el.kind !== 'text' || el.content.trim())
      await onSubmit({
        session_date: date,
        start_time: start,
        end_time: end,
        duration_minutes: minutes,
        location_name: locationName,
        rating: Number(rating),
        notes,
        elements: kept,
      })
    } catch (err) {
      setError(err.message || 'Could not save this entry.')
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <BackButton onClick={onBack} />
        <div className="ttl">{entry ? 'Edit your study session' : 'Log your study session'}</div>
      </div>
      <div className="log-layout">
        <div className="preview-col">
          <div className="paper ruled preview">
            <div className="tape" style={{ top: -12, left: 60, transform: 'rotate(-4deg)' }} />
            <DiaryPage
              elements={elements}
              editable
              empty="fill in the details and they’ll land on this page"
              onMove={(id, x, y) => setElements((prev) => prev.map((el) => (el.id === id ? { ...el, x, y } : el)))}
              onLayout={(id, patch) => setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...patch } : el)))}
              onChange={(id, content) => {
                const target = elements.find((el) => el.id === id)
                if (target?.kind === 'notes') setNotes(content)
                setElements((prev) => prev.map((el) => (el.id === id ? { ...el, content } : el)))
              }}
              onDelete={(id) => {
                const target = elements.find((el) => el.id === id)
                if (target?.kind === 'notes') setNotes('')
                if (target?.kind === 'date') setDate('')
                if (target?.kind === 'time') {
                  setStart('')
                  setEnd('')
                }
                if (target?.kind === 'location') setLocationId('')
                if (target?.kind === 'rating') setRating('')
                setElements((prev) => prev.filter((el) => el.id !== id))
              }}
              onFront={(id) =>
                setElements((prev) => {
                  const current = prev.find((el) => el.id === id)
                  if (!current) return prev
                  const max = Math.max(1, ...prev.map((el) => el.z_index || 1))
                  const atMax = prev.filter((el) => (el.z_index || 1) === max)
                  if (atMax.length === 1 && atMax[0].id === id) return prev
                  return prev.map((el) => (el.id === id ? { ...el, z_index: max + 1 } : el))
                })
              }
              onDropSticker={addSticker}
            />
          </div>
          <div className="stamp-row"><span className="dy">ENTRY PREVIEW</span></div>
          <p className="hint">click a text box to resize it or change the font · drag a piece to move it · × removes it</p>
        </div>

        <div className="form-col">
          <div className="tabs" style={{ marginBottom: 16 }}>
            <button type="button" className={`tab ${mode === 'details' ? 'on' : ''}`} onClick={() => setMode('details')}>Details</button>
            <button type="button" className={`tab ${mode === 'customize' ? 'on' : ''}`} onClick={() => setMode('customize')}>Customize</button>
          </div>

          {error && <div className="err">{error}</div>}

          {mode === 'details' ? (
            <>
              <div className="details-head">
                <div className="details-times">
                  <div className="fld">
                    <label htmlFor="date">Date</label>
                    <DateField id="date" value={date} onChange={setDate} />
                  </div>
                  <div className="fld">
                    <label htmlFor="start">Start time</label>
                    <TimeField id="start" value={start} onChange={setStart} />
                  </div>
                  <div className="fld">
                    <label htmlFor="end">End time</label>
                    <TimeField id="end" value={end} onChange={setEnd} />
                    {start && end && minutes > 0 && <div className="t">Duration: {formatDuration(minutes)}</div>}
                  </div>
                </div>
                <button
                  type="button"
                  className="paper upload"
                  onClick={() => {
                    setError('')
                    setPhotoOpen(true)
                  }}
                >
                  <PhotoIcon />
                  <span>add images</span>
                </button>
              </div>
              <div className="fld">
                <label htmlFor="location">Location</label>
                <LocationField
                  id="location"
                  value={locationId}
                  adding={adding}
                  savedLocationName={savedLocationName}
                  locations={locations}
                  placeholder="Select a location"
                  onError={setError}
                  onChange={(next) => {
                    if (next === '__new') {
                      setAdding(true)
                      setLocationId('')
                    } else {
                      setAdding(false)
                      setLocationId(next)
                    }
                  }}
                  onRename={async (id, name) => {
                    const current = locations.find((item) => item.id === id)
                    await onUpdateLocation(id, name)
                    if (current) setRetiredNames((prev) => [...prev, current.name])
                  }}
                  onDelete={async (id) => {
                    const current = locations.find((item) => item.id === id)
                    await onDeleteLocation(id)
                    if (current) setRetiredNames((prev) => [...prev, current.name])
                    if (locationId === id) setLocationId('')
                  }}
                />
              </div>
              {adding && (
                <div className="add-loc">
                  <input
                    aria-label="New location"
                    placeholder="New location"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addLocation()
                    }}
                  />
                  <button type="button" className="btn g" onClick={addLocation}>Add</button>
                </div>
              )}
              <div className="fld">
                <label htmlFor="rating">Rating</label>
                <MenuField
                  id="rating"
                  value={rating}
                  placeholder="Select a rating"
                  onChange={setRating}
                  options={Array.from({ length: 10 }, (_, i) => {
                    const n = String(i + 1)
                    return { value: n, label: `${n}/10` }
                  })}
                />
              </div>
              <div className="fld">
                <label htmlFor="notes">Notes / thoughts</label>
                <FitTextarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <button type="button" className="btn g" onClick={addText}>Add text box</button>
              <div className="stk-head">
                <span className="ttl" style={{ fontSize: 34 }}>Stickers</span>
              </div>
              <div className="paper bank">
                <div className="tape p" style={{ top: -12, left: '46%', transform: 'rotate(2deg)' }} />
                {STICKERS.map((sticker) => (
                  <button
                    type="button"
                    key={sticker.id}
                    className="stk"
                    draggable
                    aria-label={`${sticker.label} sticker`}
                    onDragStart={(e) => {
                      stickerDragged.current = true
                      e.dataTransfer.setData('text/plain', `sticker:${sticker.id}`)
                      e.dataTransfer.effectAllowed = 'copy'
                    }}
                    onClick={() => {
                      if (stickerDragged.current) {
                        stickerDragged.current = false
                        return
                      }
                      addSticker(sticker.id, 18 + (elements.length % 4) * 12, 18)
                    }}
                  >
                    <Sticker name={sticker.id} />
                  </button>
                ))}
              </div>
              <div className="stk-foot">
                <span className="hand" style={{ color: '#3b2a14' }}>← drag a sticker onto your page</span>
                <button type="button" className="btn g" onClick={() => setElements((prev) => prev.filter((el) => el.kind !== 'sticker'))}>
                  Clear stickers
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {photoOpen && (
        <div className="photo-back" onMouseDown={() => setPhotoOpen(false)}>
          <div
            className="paper photo-pop"
            role="dialog"
            aria-modal="true"
            aria-label="Add images"
            tabIndex={-1}
            ref={photoDialog}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="x" aria-label="Close" onClick={() => setPhotoOpen(false)}>×</button>
            <label className="photo-rect">
              <CameraIcon />
              <span>upload photos</span>
              <input type="file" accept="image/*" multiple onChange={onFiles} />
            </label>
            <p className="hand photo-cap">or paste in a photo with control + V</p>
            {error && <div className="err" style={{ marginTop: 14, marginBottom: 0 }}>{error}</div>}
          </div>
        </div>
      )}
      <div className="submit-row">
        <button type="button" className="btn" style={{ fontSize: 20, padding: '12px 36px' }} disabled={busy} onClick={submit}>
          {busy ? 'Saving…' : entry ? 'Update entry' : 'Submit entry'}
        </button>
      </div>
    </>
  )
}
