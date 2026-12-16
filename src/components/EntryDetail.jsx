import { useState } from 'react'
import { formatClock, formatDuration, formatSlash } from '../lib/format.js'
import InkScroll from './InkScroll.jsx'
import { PinIcon } from './Icons.jsx'

export default function EntryDetail({ session, onContextMenu }) {
  const images = (session.elements || []).filter((el) => el.kind === 'image')
  const [index, setIndex] = useState(0)
  const photo = images.length ? images[index % images.length] : null
  const notes = session.notes || (session.elements || []).find((el) => el.kind === 'notes')?.content || ''

  return (
    <div className="paper ruled detail" onContextMenu={onContextMenu}>
      <div className="tape g" style={{ top: -12, left: '42%' }} />
      <InkScroll className="detail-scroll">
        <div className="detail-body">
          <div className="detail-copy">
            <div className="d">{formatSlash(session.session_date)}</div>
            <div className="t">
              {formatClock(session.start_time)} – {formatClock(session.end_time)} ({formatDuration(session.duration_minutes)})
            </div>
            <div className="t">
              <PinIcon /> {session.location_name}
            </div>
            <div className="t">Rating: {session.rating}/10</div>
            {notes && (
              <>
                <div className="lb">notes / thoughts:</div>
                <div className="hand">{notes}</div>
              </>
            )}
          </div>
          {photo && (
            <div className="pol" style={{ width: 230, right: 36, top: 36, transform: 'rotate(3deg)' }}>
              <div className="tape" style={{ top: -12, left: 70, transform: 'rotate(-3deg)' }} />
              <img src={photo.content} alt="Study session photo" />
            </div>
          )}
          {images.length > 1 && (
            <div className="photo-nav" style={{ right: 70, bottom: 28 }}>
              <button type="button" className="btn g" aria-label="Previous photo" style={{ padding: '6px 14px' }} onClick={() => setIndex((n) => (n - 1 + images.length) % images.length)}>
                ‹
              </button>
              <button type="button" className="btn g" aria-label="Next photo" style={{ padding: '6px 14px' }} onClick={() => setIndex((n) => (n + 1) % images.length)}>
                ›
              </button>
            </div>
          )}
        </div>
      </InkScroll>
    </div>
  )
}
