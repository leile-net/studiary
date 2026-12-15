import { useCallback, useEffect, useState } from 'react'
import Shell from './components/Shell.jsx'
import { isMissingTable, supabase } from './lib/supabase.js'
import AnalyticsPage from './pages/AnalyticsPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LogPage from './pages/LogPage.jsx'

export default function App() {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [route, setRoute] = useState('home')
  const [sessions, setSessions] = useState([])
  const [locations, setLocations] = useState([])
  const [schemaMissing, setSchemaMissing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [focusId, setFocusId] = useState(null)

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
    setLocations(loc.data)
    setSessions(ses.data.map((session) => ({ ...session, elements: grouped[session.id] || [] })))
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

  async function createSession(payload) {
    const { elements, ...fields } = payload
    const { data, error } = await supabase
      .from('sessions')
      .insert({ ...fields, user_id: user.id })
      .select()
      .single()
    if (error) throw error
    if (elements.length) {
      const rows = elements.map((el) => ({
        session_id: data.id,
        user_id: user.id,
        kind: el.kind,
        content: el.content || '',
        x: el.x,
        y: el.y,
        rotation: el.rotation || 0,
        z_index: el.z_index || 1,
      }))
      const saved = await supabase.from('entry_elements').insert(rows)
      if (saved.error) throw saved.error
    }
    await refresh()
    setFocusId(null)
    setRoute('home')
  }

  if (!ready) return <div className="splash">opening your studiary…</div>
  if (!user) return <AuthPage schemaMissing={schemaMissing} />

  return (
    <Shell onHome={() => setRoute('home')} onAnalytics={() => setRoute('analytics')}>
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
          onFocus={setFocusId}
          onLog={() => setRoute('log')}
        />
      )}
      {route === 'log' && (
        <LogPage locations={locations} onAddLocation={addLocation} onSubmit={createSession} />
      )}
      {route === 'analytics' && <AnalyticsPage sessions={sessions} />}
    </Shell>
  )
}
