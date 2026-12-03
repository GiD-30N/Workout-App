import { useState } from 'react'
import { useStore } from '../lib/store'
import { sendCode, verifyCode, pullAccount, pushAccount, hasProgress, authErrorText } from '../lib/sync'
import { fmtDateTime } from '../lib/date'
import Icon3D from './Icons3D'

// Email → 6-digit code → logged in. After login, the account's data and the
// phone's data are reconciled (never overwritten without asking).
export function LoginForm({ onDone }) {
  const { state, update, replaceAll } = useStore()
  const [email, setEmail] = useState(state.settings?.account?.email || '')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState('email') // email | code | choose
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [found, setFound] = useState(null)
  const [auth, setAuth] = useState(null)

  const run = async (fn) => {
    setBusy(true); setErr('')
    try { await fn() } catch (e) { setErr(authErrorText(e)) } finally { setBusy(false) }
  }

  const finishWith = (data, account, updatedAt) => {
    replaceAll({ ...data, active: state.active, settings: { ...(data.settings || {}), account, lastSyncAt: updatedAt } })
    onDone && onDone()
  }

  const send = () => run(async () => {
    await sendCode(email)
    setStage('code')
  })

  const verify = () => run(async () => {
    const { token, email: em } = await verifyCode(email, code)
    const account = { email: em, token, since: new Date().toISOString() }
    setAuth(account)
    let existing = null
    try { existing = await pullAccount(token) } catch (e) { if (e.message !== 'not_found') throw e }
    if (!existing?.data) existing = null
    if (existing && hasProgress(state) && hasProgress(existing.data)) {
      setFound(existing)
      setStage('choose')
      return
    }
    if (existing) return finishWith(existing.data, account, existing.updatedAt)
    // new account: keep what's on this phone and back it up
    const updatedAt = await pushAccount(token, state)
    update((s) => ({ settings: { ...(s.settings || {}), account, lastSyncAt: updatedAt } }))
    onDone && onDone()
  })

  if (stage === 'choose') {
    return (
      <div className="stack">
        <div className="h3">This account already has data</div>
        <div className="muted small">Saved {fmtDateTime(found.updatedAt)} · {(found.data.workouts || []).length} workouts. This phone has {(state.workouts || []).length} workouts. Which do you want to keep?</div>
        <button className="btn primary block" disabled={busy} onClick={() => finishWith(found.data, auth, found.updatedAt)}>Use my account’s data</button>
        <button className="btn block" disabled={busy} onClick={() => run(async () => {
          const at = await pushAccount(auth.token, state)
          update((s) => ({ settings: { ...(s.settings || {}), account: auth, lastSyncAt: at } }))
          onDone && onDone()
        })}>Keep this phone’s data</button>
      </div>
    )
  }

  return (
    <div className="stack">
      {stage === 'email' ? (
        <>
          <input className="input" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn primary block" disabled={busy || !email.includes('@')} onClick={send}>{busy ? 'Sending…' : 'Email me a code'}</button>
          <div className="muted tiny">No password. We email you a 6-digit code each time you log in on a new phone.</div>
        </>
      ) : (
        <>
          <div className="small">We sent a code to <b>{email}</b>. Check your inbox (and spam).</div>
          <input className="input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit code" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }} />
          <button className="btn primary block" disabled={busy || code.length !== 6} onClick={verify}>{busy ? 'Checking…' : 'Log in'}</button>
          <div className="row between">
            <button className="btn ghost sm" onClick={() => { setStage('email'); setCode('') }}>Change email</button>
            <button className="btn ghost sm" disabled={busy} onClick={send}>Send a new code</button>
          </div>
        </>
      )}
      {err && <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>}
    </div>
  )
}

// Account card content for Help
export function AccountPanel() {
  const { state, update } = useStore()
  const acc = state.settings?.account
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const loggedIn = acc?.token

  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="phone" size={46} />
        <div>
          <div className="h3">{loggedIn ? 'Your account' : 'Log in to save your progress'}</div>
          <div className="muted small">{loggedIn ? 'Everything backs up automatically. Log in with the same email on any phone to get it back.' : 'Workouts, tests, levels, weights and food are saved to your account. Progress photos stay on your phone.'}</div>
        </div>
      </div>
      {loggedIn ? (
        <>
          <div className="card tight">
            <div className="small"><b>{acc.email}</b></div>
            <div className="muted tiny">{state.settings?.lastSyncAt ? `Last backup ${fmtDateTime(state.settings.lastSyncAt)}` : 'Backing up…'}</div>
          </div>
          <button className="btn block" disabled={busy} onClick={async () => {
            setBusy(true); setMsg('')
            try { const at = await pushAccount(acc.token, state); update((s) => ({ settings: { ...s.settings, lastSyncAt: at } })); setMsg('Backed up.') } catch (e) { setMsg(e.message === 'signed_out' ? 'Please log in again.' : 'Couldn’t back up right now.') } finally { setBusy(false) }
          }}>{busy ? 'Backing up…' : 'Back up now'}</button>
          <button className="btn ghost sm" onClick={() => update((s) => ({ settings: { ...s.settings, account: { email: acc.email, token: null } } }))}>Log out (data stays on this phone)</button>
          {msg && <div className="small accent">{msg}</div>}
        </>
      ) : (
        <>
          {acc?.expired && <div className="small" style={{ color: 'var(--orange)' }}>Your login expired — log in again to keep backing up.</div>}
          <LoginForm onDone={() => setMsg('Logged in.')} />
          {msg && <div className="small accent">{msg}</div>}
        </>
      )}
    </div>
  )
}
