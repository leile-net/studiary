import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

export default function AuthPage({ schemaMissing }) {
  const [mode, setMode] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    if (!email.trim() || !password) {
      setError('Enter an email and a password.')
      return
    }
    if (password.length < 6) {
      setError('Use a password of at least 6 characters.')
      return
    }
    setBusy(true)
    const credentials = { email: email.trim(), password }
    const result = mode === 'signup'
      ? await supabase.auth.signUp(credentials)
      : await supabase.auth.signInWithPassword(credentials)
    setBusy(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (mode === 'signup' && !result.data.session) {
      setInfo('Check your email and confirm the account, then log in. If you just created this project, turn off “Confirm email” in Supabase so new accounts can sign in right away.')
    }
  }

  return (
    <div className="auth">
      <div>
        <div className="paper auth-card">
          <div className="tape" style={{ top: -12, left: 'calc(50% - 42px)' }} />
          <div className="tape g" style={{ bottom: -10, right: -24, transform: 'rotate(-40deg)' }} />
          <div className="welcome">welcome to</div>
          <div className="logo static">studiary</div>
          <button type="button" className={`btn ${mode === 'login' ? '' : ''}`} onClick={() => { setMode('login'); setError(''); setInfo('') }}>
            Log in
          </button>
          <button type="button" className="btn g" onClick={() => { setMode('signup'); setError(''); setInfo('') }}>
            Sign up
          </button>
          {mode && (
            <form className="auth-form" onSubmit={submit}>
              <div className="fld">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="fld">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <div className="err">{error}</div>}
              {info && <div className="err">{info}</div>}
              <button type="submit" className="btn" disabled={busy}>
                {busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Log in'}
              </button>
            </form>
          )}
        </div>
        {schemaMissing && (
          <div className="setup">
            The database tables are not in this Supabase project yet. Open the SQL editor and run <code>supabase/schema.sql</code>. Then, under Authentication → Sign In / Providers → Email, turn off Confirm email so a new account can sign in immediately.
          </div>
        )}
      </div>
    </div>
  )
}
