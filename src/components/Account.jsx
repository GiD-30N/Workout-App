import { useState } from 'react'
import { useStore } from '../lib/store'
import { sendCode, verifyCode, pullAccount, pushAccount, hasProgress, authErrorText } from '../lib/sync'
import { fmtDateTime } from '../lib/date'
import Icon3D from './Icons3D'
import { disablePush } from '../lib/push'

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

// Full-screen sign-in. An account is required to use the app.
export function AuthScreen({ mode = 'new', onBack }) {
  const { state } = useStore()
  const expired = state.settings?.account?.expired
  const copy = {
    new: ['Create your account', 'Your account keeps your workouts, tests, levels and streaks safe, so you can track your growth and get it all back on any phone.'],
    login: ['Welcome back', 'Log in with the email you signed up with. Everything comes back.'],
    gate: expired
      ? ['Log in again', 'Your login expired. Log in with the same email to keep going — nothing on this phone is lost.']
      : ['Create your account to continue', 'Athlete 12 now saves your progress to an account. What’s already on this phone is kept and saved to it.'],
  }[mode]
  return (
    <div className="screen" style={{ paddingTop: 'max(28px, env(safe-area-inset-top))' }}>
      {onBack && <button className="btn ghost sm" onClick={onBack} style={{ marginBottom: 12 }}>← Back</button>}
      <div className="stack">
        <Icon3D name="phone" size={64} />
        <div className="h1">{copy[0]}</div>
        <p className="muted">{copy[1]}</p>
        <LoginForm />
        <div className="muted tiny">No password needed — we email you a 6-digit code.</div>
      </div>
    </div>
  )
}

// Log out: send the latest progress in the background, then clear this phone
// (progress photos stay, labelled with the owner's email)
function logOut(state, replaceAll) {
  const token = state.settings?.account?.token
  if (token) pushAccount(token, state).catch(() => {})
  disablePush().catch(() => {})
  replaceAll({})
  window.scrollTo(0, 0)
}

// Account card content for Help
export function AccountPanel() {
  const { state, replaceAll } = useStore()
  const acc = state.settings?.account
  const [confirm, setConfirm] = useState(false)
  if (!acc?.token) return null
  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="phone" size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="h3" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{acc.email}</div>
          <div className="muted tiny">Your progress saves automatically.</div>
        </div>
      </div>
      {!confirm ? (
        <button className="btn block" style={{ color: 'var(--orange)' }} onClick={() => setConfirm(true)}>Log out</button>
      ) : (
        <div className="stack">
          <div className="small"><b>Log out?</b> Log back in any time to pick up where you left off.</div>
          <div className="row">
            <button className="btn primary block" onClick={() => logOut(state, replaceAll)}>Log out</button>
            <button className="btn ghost block" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
