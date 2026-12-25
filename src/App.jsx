import { useCallback, useEffect, useState } from 'react'
import Shell from './components/Shell.jsx'
import { isMissingTable, supabase } from './lib/supabase.js'
import AnalyticsPage from './pages/AnalyticsPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LogPage from './pages/LogPage.jsx'

let textLayoutReady = false

function layoutIsSet(el) {
  return el.w != null || el.h != null || el.font_size != null
}

function missingColumn(error) {
  return error?.code === 'PGRST204' || /column/i.test(error?.message || '')
}

async function canStoreTextLayout() {
  if (textLayoutReady) return true
  const { error } = await supabase.from('entry_elements').select('w, h, font_size').limit(1)
  if (!error) {
    textLayoutReady = true
    return true
  }
  if (missingColumn(error)) return false
  throw error
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [route, setRoute] = useState('home')
  const [sessions, setSessions] = useState([])
  const [locations, setLocations] = useState([])
  const [schemaMissing, setSchemaMissing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [focusId, setFocusId] = useState(null)
  const [revealId, setRevealId] = useState(null)
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setUser(data.session?.user ?? null)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setReady(true)
    })
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let alive = true
    supabase.from('sessions').select('id').limit(1).then(({ error }) => {
      if (alive && isMissingTable(error)) setSchemaMissing(true)
    })
    return () => {
      alive = false
    }
  }, [])

  const clearReveal = useCallback(() => setRevealId(null), [])

  const refresh = useCallback(async () => {
    const [loc, ses, els] = await Promise.all([
      supabase.from('locations').select('*').order('name'),
      supabase.from('sessions').select('*'),
      supabase.from('entry_elements').select('*'),
    ])
    const missing = [loc.error, ses.error, els.error].find(isMissingTable)
    if (missing) {
      setSchemaMissing(true)
      return
    }
    const error = loc.error || ses.error || els.error
    if (error) {
      setLoadError(error.message)
      return
    }
    setSchemaMissing(false)
    setLoadError('')
    const grouped = {}
    for (const element of els.data) {
      ;(grouped[element.session_id] ||= []).push(element)
    }
    for (const id of Object.keys(grouped)) {
      grouped[id].sort((a, b) => a.z_index - b.z_index)
    }
    const nextSessions = ses.data.map((session) => ({ ...session, elements: grouped[session.id] || [] }))
    setLocations(loc.data)
    setSessions(nextSessions)
    setEditing((current) => (current ? nextSessions.find((session) => session.id === current.id) || current : current))
  }, [])

  useEffect(() => {
    if (user) refresh()
    else {
      setSessions([])
      setLocations([])
    }
  }, [user, refresh])

  async function addLocation(name) {
    const existing = locations.find((item) => item.name.toLowerCase() === name.toLowerCase())
    if (existing) return existing
    const { data, error } = await supabase
      .from('locations')
      .insert({ user_id: user.id, name })
      .select()
      .single()
    if (error) throw error
    setLocations((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    return data
  }

  async function updateLocation(id, name) {
    const trimmed = name.trim()
    if (!trimmed) throw new Error('Enter a location name.')
    const current = locations.find((item) => item.id === id)
    if (!current) throw new Error('That location is gone.')
    if (current.name === trimmed) return current
    const clash = locations.find((item) => item.id !== id && item.name.toLowerCase() === trimmed.toLowerCase())
    if (clash) throw new Error('You already have a location with that name.')
    const { data, error } = await supabase
      .from('locations')
      .update({ name: trimmed })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    const matches = sessions.filter((session) => session.location_name.toLowerCase() === current.name.toLowerCase())
    if (matches.length) {
      const renamed = await supabase
        .from('sessions')
        .update({ location_name: trimmed })
        .in('id', matches.map((session) => session.id))
      if (renamed.error) throw renamed.error
      const elementIds = matches.flatMap((session) =>
        (session.elements || []).filter((el) => el.kind === 'location').map((el) => el.id),
      )
      if (elementIds.length) {
        const pins = await supabase
          .from('entry_elements')
          .update({ content: `📍${trimmed}` })
          .in('id', elementIds)
        if (pins.error) throw pins.error
      }
    }
    setLocations((prev) => prev.map((item) => (item.id === id ? data : item)).sort((a, b) => a.name.localeCompare(b.name)))
    await refresh()
    return data
  }

  async function deleteLocation(id) {
    const { error } = await supabase.from('locations').delete().eq('id', id)
    if (error) throw error
    setLocations((prev) => prev.filter((item) => item.id !== id))
  }

  async function elementRows(sessionId, elements) {
    const canStore = await canStoreTextLayout()
    if (!canStore && elements.some(layoutIsSet)) {
      throw new Error('Re-run supabase/schema.sql in the Supabase SQL editor so text box size and font can be saved.')
    }
    return elements.map((el) => {
      const row = {
        session_id: sessionId,
        user_id: user.id,
        kind: el.kind,
        content: el.content || '',
        x: el.x,
        y: el.y,
        rotation: el.rotation || 0,
        z_index: el.z_index || 1,
      }
      if (canStore) {
        row.w = el.w ?? null
        row.h = el.h ?? null
        row.font_size = el.font_size ?? null
      }
      return row
    })
  }

  async function createSession(payload) {
    const { elements, ...fields } = payload
    const { data, error } = await supabase
      .from('sessions')
      .insert({ ...fields, user_id: user.id })
      .select()
      .single()
    if (error) throw error
    if (elements.length) {
      const saved = await supabase.from('entry_elements').insert(await elementRows(data.id, elements))
      if (saved.error) throw saved.error
    }
    await refresh()
    setEditing(null)
    setFocusId(null)
    setRoute('home')
  }

  async function updateSession(id, payload) {
    const { elements, ...fields } = payload
    const { error } = await supabase.from('sessions').update(fields).eq('id', id)
    if (error) throw error
    const removed = await supabase.from('entry_elements').delete().eq('session_id', id)
    if (removed.error) throw removed.error
    if (elements.length) {
      const saved = await supabase.from('entry_elements').insert(await elementRows(id, elements))
      if (saved.error) throw saved.error
    }
    await refresh()
    setEditing(null)
    setFocusId(null)
    setRevealId(id)
    setRoute('home')
  }

  async function deleteSession(id) {
    const { error } = await supabase.from('sessions').delete().eq('id', id)
    if (error) {
      setLoadError(error.message)
      return
    }
    setFocusId((current) => (current === id ? null : current))
    setRevealId((current) => (current === id ? null : current))
    setEditing((current) => (current?.id === id ? null : current))
    await refresh()
  }

  function goHome() {
    setEditing(null)
    setRoute('home')
  }

  if (!ready) return <div className="splash">opening your studiary…</div>
  if (!user) return <AuthPage schemaMissing={schemaMissing} />

  return (
    <Shell
      onHome={goHome}
      onAnalytics={() => setRoute('analytics')}
      onLogout={async () => {
        const { error } = await supabase.auth.signOut()
        if (error) {
          setLoadError(error.message)
          return
        }
        setEditing(null)
        setFocusId(null)
        setRevealId(null)
        setRoute('home')
      }}
    >
      {schemaMissing && (
        <div className="banner">
          Run <code>supabase/schema.sql</code> in the Supabase SQL editor so sessions, locations, and diary pages can be saved.
        </div>
      )}
      {loadError && <div className="err">{loadError}</div>}
      {route === 'home' && (
        <HomePage
          sessions={sessions}
          focusId={focusId}
          revealId={revealId}
          onFocus={setFocusId}
          onRevealed={clearReveal}
          onLog={() => {
            setEditing(null)
            setRoute('log')
          }}
          onEdit={(session) => {
            setEditing(session)
            setRoute('log')
          }}
          onDelete={deleteSession}
        />
      )}
      {route === 'log' && (
        <LogPage
          key={editing?.id || 'new'}
          locations={locations}
          entry={editing}
          onAddLocation={addLocation}
          onUpdateLocation={updateLocation}
          onDeleteLocation={deleteLocation}
          onSubmit={editing ? (payload) => updateSession(editing.id, payload) : createSession}
          onBack={goHome}
        />
      )}
      {route === 'analytics' && <AnalyticsPage sessions={sessions} onBack={goHome} />}
    </Shell>
  )
}
