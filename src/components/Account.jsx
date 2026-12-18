import { useState, useEffect, useRef } from 'react'
import { useStore } from '../lib/store'
import { authApi, pullAccount, pushAccount, hasProgress, authErrorText } from '../lib/sync'
import { fmtDateTime } from '../lib/date'
import { disablePush } from '../lib/push'
import { listPhotos, deletePhoto } from '../lib/photos'
import Icon3D from './Icons3D'

const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

// "Continue with Google" button. Renders nothing until VITE_GOOGLE_CLIENT_ID is set.
function GoogleSignIn({ onCredential }) {
  const ref = useRef(null)
  const cb = useRef(onCredential)
  cb.current = onCredential
  useEffect(() => {
    if (!GOOGLE_ID || !ref.current) return
    let cancelled = false
    const draw = () => {
      if (cancelled || !window.google?.accounts?.id || !ref.current) return
      window.google.accounts.id.initialize({ client_id: GOOGLE_ID, callback: (r) => cb.current(r.credential) })
      ref.current.innerHTML = ''
      window.google.accounts.id.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: Math.min(400, ref.current.offsetWidth || 320) })
    }
    if (window.google?.accounts?.id) draw()
    else {
      let s = document.querySelector('script[data-gsi]')
      if (!s) { s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.dataset.gsi = '1'; document.head.appendChild(s) }
      s.addEventListener('load', draw)
    }
    return () => { cancelled = true }
  }, [])
  if (!GOOGLE_ID) return null
  return <div ref={ref} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
}

function PasswordInput({ value, onChange, placeholder = 'Password', autoComplete = 'current-password' }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <input className="input" type={show ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder}
        value={value} onChange={(e) => onChange(e.target.value)} style={{ paddingRight: 64 }} />
      <button type="button" className="btn ghost sm" onClick={() => setShow(!show)}
        style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)' }}>{show ? 'Hide' : 'Show'}</button>
    </div>
  )
}

const CodeInput = ({ value, onChange }) => (
  <input className="input" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={value}
    onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }} />
)

// Common email typos → suggestion ("gmial.com" → "gmail.com")
const DOMAIN_FIXES = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmaill.com': 'gmail.com', 'gnail.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'outlok.com': 'outlook.com', 'icloud.co': 'icloud.com' }
const suggestEmail = (e) => { const [u, d] = String(e).trim().toLowerCase().split('@'); return d && DOMAIN_FIXES[d] ? `${u}@${DOMAIN_FIXES[d]}` : null }

const Link = ({ children, onClick }) => (
  <button type="button" onClick={onClick} style={{ background: 'none', border: 0, padding: 0, color: 'var(--accent)', fontWeight: 700, font: 'inherit', cursor: 'pointer' }}>{children}</button>
)

// Sign up · Log in · Verify email · Forgot password · Reset password
export function AuthForm({ initial = 'signup', admin = false }) {
  const { state, update, replaceAll } = useStore()
  const [mode, setMode] = useState(initial) // signup (emails) | signup2 (passwords) | login | verify | forgot | reset | choose
  const [email, setEmail] = useState(state.settings?.account?.email || '')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [email2, setEmail2] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [found, setFound] = useState(null)
  const [auth, setAuth] = useState(null)
  const [showHelp, setShowHelp] = useState(false)

  const go = (m) => { setShowHelp(false); setMode(m); setErr(''); setNote(''); setCode(''); if (m === 'login' || m === 'signup') { setPw(''); setPw2(''); setEmail2('') } }
  const run = async (fn) => {
    setBusy(true); setErr('')
    try { await fn() } catch (e) {
      if (e.message === 'unverified') { setMode('verify'); setNote('Confirm your email first — we’ve sent you a new code.') }
      else setErr(authErrorText(e))
    } finally { setBusy(false) }
  }

  // Logged in → bring in the account's saved progress (or save this phone's)
  const finish = async ({ token, email: em }) => {
    const account = { email: em, token, since: new Date().toISOString() }
    setAuth(account)
    let existing = null
    try { existing = await pullAccount(token) } catch (e) { if (e.message !== 'not_found') throw e }
    if (!existing?.data) existing = null
    if (existing && hasProgress(state) && hasProgress(existing.data)) { setFound(existing); setMode('choose'); return }
    if (existing) {
      replaceAll({ ...existing.data, active: state.active, settings: { ...(existing.data.settings || {}), account, lastSyncAt: existing.updatedAt } })
      return
    }
    const updatedAt = await pushAccount(token, state)
    update((s) => ({ settings: { ...(s.settings || {}), account, lastSyncAt: updatedAt } }))
  }

  const norm = (e) => e.trim().toLowerCase()
  const emailMismatch = email2 && norm(email) !== norm(email2)
  const emailOk = email.includes('@') && norm(email) === norm(email2)
  const pwMismatch = pw2 && pw !== pw2
  const pwOk = pw.length >= 8 && pw === pw2

  const submit = (e) => {
    e.preventDefault()
    if (busy) return
    if (mode === 'signup') {
      if (!emailOk) return setErr(!email.includes('@') ? 'Enter your email.' : 'The emails don’t match.')
      setErr(''); setMode('signup2') // step 2: passwords
    } else if (mode === 'signup2') {
      if (!pwOk) return setErr(pw.length < 8 ? 'Use a password with at least 8 characters.' : 'The passwords don’t match.')
      run(async () => { const r = await authApi('signup', { email, password: pw }); if (r.token) await finish(r); else { setMode('verify'); setNote('') } })
    } else if (mode === 'login') {
      run(async () => {
        const r = await authApi('login', { email, password: pw, from: admin ? 'admin' : undefined })
        if (r.code) { setCode(''); setMode('login2'); setNote('') } else await finish(r)
      })
    } else if (mode === 'login2') {
      run(async () => finish(await authApi('login2', { email, code })))
    } else if (mode === 'verify') {
      run(async () => finish(await authApi('verify', { email, code })))
    } else if (mode === 'forgot') {
      run(async () => { await authApi('forgot', { email }); setPw(''); setPw2(''); setMode('reset') })
    } else if (mode === 'reset') {
      if (!pwOk) return setErr(pw.length < 8 ? 'Use a password with at least 8 characters.' : 'The passwords don’t match.')
      run(async () => finish(await authApi('reset', { email, code, password: pw })))
    }
  }
  const resend = (purpose) => run(async () => { await authApi('resend', { email, purpose }); setNote('New code sent.') })

  if (mode === 'choose') {
    return (
      <div className="stack">
        <div className="h3">This account already has progress</div>
        <div className="muted small">Saved {fmtDateTime(found.updatedAt)} · {(found.data.workouts || []).length} workouts. This phone has {(state.workouts || []).length} workouts. Which do you want to keep?</div>
        <button className="btn primary block" onClick={() => replaceAll({ ...found.data, active: state.active, settings: { ...(found.data.settings || {}), account: auth, lastSyncAt: found.updatedAt } })}>Use my account’s progress</button>
        <button className="btn block" disabled={busy} onClick={() => run(async () => {
          const at = await pushAccount(auth.token, state)
          update((s) => ({ settings: { ...(s.settings || {}), account: auth, lastSyncAt: at } }))
        })}>Keep this phone’s progress</button>
      </div>
    )
  }

  const title = admin
    ? { signup: 'Create admin account', signup2: 'Choose a password', login: 'Admin sign in', login2: 'Enter your code', verify: 'Check your email', forgot: 'Forgot password?', reset: 'New password' }[mode]
    : { signup: 'Create your account', signup2: 'Choose a password', login: 'Log in', login2: 'Enter your code', verify: 'Check your email', forgot: 'Forgot password?', reset: 'New password' }[mode]
  const help = {
    signup: admin ? 'Only do this once, with the email set as ADMIN_EMAIL in Vercel. Your own training account should use a different email.' : 'Your workouts, tests and streaks save to your account automatically, so you can track your progress and log in on any phone.',
    signup2: 'At least 8 characters. Use something you don’t use on other sites.',
    login2: 'Admin accounts sign in in two steps: your password, then a code sent to your email. Even if someone learns your password, they can’t get in without your inbox.',
    login: admin ? 'Owner access only. Use the admin email (ADMIN_EMAIL in Vercel), not your training account.' : 'Use the email and password you signed up with. Forgot it? Tap “Forgot password?” below.',
    verify: 'We emailed you a 6-digit code to confirm it’s your email. Check spam if it’s not there.',
    forgot: 'We’ll email you a code to set a new password.',
    reset: 'Enter the code from your email, then choose a new password.',
  }[mode]
  const inline = { login2: <>Your password was right. We emailed a sign-in code to <b>{email}</b>.</>, signup: <span className="tiny">Step 1 of 2</span>, signup2: <span className="tiny">Step 2 of 2 · for <b>{email.trim()}</b></span>, verify: <>Code sent to <b>{email}</b></>, reset: <>Code sent to <b>{email}</b></> }[mode]

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div>
        <div className="row between" style={{ alignItems: 'center' }}>
          <div className="h1">{title}</div>
          <button type="button" className="help-dot" aria-label="What is this?" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}>?</button>
        </div>
        {showHelp && <div className="card tight small muted" style={{ marginTop: 8 }}>{help}</div>}
        {inline && <p className="muted small" style={{ margin: '6px 0 0' }}>{inline}</p>}
      </div>

      {(mode === 'signup' || mode === 'login') && !admin && GOOGLE_ID && (
        <>
          <GoogleSignIn onCredential={(credential) => run(async () => finish(await authApi('google', { credential })))} />
          <div className="small muted" style={{ textAlign: 'center' }}>or with email</div>
        </>
      )}
      {(mode === 'signup' || mode === 'login' || mode === 'forgot') && (
        <input className="input" type="email" inputMode="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      )}
      {mode === 'signup' && (
        <>
          <input className="input" type="email" inputMode="email" autoComplete="off" placeholder="Confirm email" value={email2} onChange={(e) => setEmail2(e.target.value)} />
          {emailMismatch && <div className="tiny" style={{ color: 'var(--orange)' }}>The emails don’t match.</div>}
          {suggestEmail(email) && (
            <button type="button" className="card tap tight small" style={{ borderColor: 'var(--accent)', textAlign: 'left' }} onClick={() => { const f = suggestEmail(email); setEmail(f); setEmail2(f) }}>
              Did you mean <b>{suggestEmail(email)}</b>? <span className="accent">Tap to use it</span>
            </button>
          )}
        </>
      )}
      {mode === 'login' && <PasswordInput value={pw} onChange={setPw} />}
      {(mode === 'verify' || mode === 'reset' || mode === 'login2') && <CodeInput value={code} onChange={setCode} />}
      {(mode === 'signup2' || mode === 'reset') && (
        <>
          <PasswordInput value={pw} onChange={setPw} placeholder={mode === 'reset' ? 'New password' : 'Password'} autoComplete="new-password" />
          <PasswordInput value={pw2} onChange={setPw2} placeholder="Confirm password" autoComplete="new-password" />
          <div className={`tiny ${pwMismatch ? '' : 'muted'}`} style={pwMismatch ? { color: 'var(--orange)' } : undefined}>
            {pwMismatch ? 'The passwords don’t match.' : 'At least 8 characters.'}
          </div>
        </>
      )}

      {err && <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>}
      {note && <div className="small accent">{note}</div>}

      <button className="btn primary block" type="submit" style={{ height: 54 }} disabled={busy || !email.includes('@')
        || (mode === 'signup' && !emailOk) || (mode === 'login' && !pw) || ((mode === 'verify' || mode === 'reset' || mode === 'login2') && code.length !== 6) || ((mode === 'signup2' || mode === 'reset') && !pwOk)}>
        {busy ? 'Please wait…' : { signup: 'Next', signup2: 'Create account', login: 'Log in', login2: 'Sign in', verify: 'Confirm email', forgot: 'Send reset code', reset: 'Save new password' }[mode]}
      </button>

      <div className="small muted" style={{ textAlign: 'center' }}>
        {mode === 'signup' && <>Already have an account? <Link onClick={() => go('login')}>Log in</Link></>}
        {mode === 'signup2' && <Link onClick={() => { setMode('signup'); setErr('') }}>← Back to email</Link>}
        {mode === 'login' && <><Link onClick={() => go('forgot')}>Forgot password?</Link><br /><br />{admin ? <span className="tiny">First time here? <Link onClick={() => go('signup')}>Set up the admin account</Link></span> : <>Don’t have an account? <Link onClick={() => go('signup')}>Sign up</Link></>}</>}
        {mode === 'verify' && <>Didn’t get it? <Link onClick={() => resend('verify')}>Send a new code</Link> · <Link onClick={() => go('signup')}>Change email</Link></>}
        {mode === 'login2' && <>Didn’t get it? <Link onClick={() => run(async () => { await authApi('login', { email, password: pw, from: admin ? 'admin' : undefined }); setNote('New code sent.') })}>Send a new code</Link> · <Link onClick={() => go('login')}>Back</Link></>}
        {mode === 'forgot' && <>Remembered it? <Link onClick={() => go('login')}>Log in</Link></>}
        {mode === 'reset' && <>Didn’t get it? <Link onClick={() => resend('reset')}>Send a new code</Link> · <Link onClick={() => go('login')}>Back to log in</Link></>}
      </div>
    </form>
  )
}

// Full-screen sign up / log in. An account is required to use the app.
export function AuthScreen({ mode = 'signup', onBack }) {
  const { state } = useStore()
  const expired = state.settings?.account?.expired
  const hasLocal = !!state.onboardedAt
  return (
    <div className="screen" style={{ maxWidth: 480, margin: '0 auto', paddingTop: 'calc(var(--safe-top) + 14px)' }}>
      <div className="row between" style={{ marginBottom: 22 }}>
        <div className="row" style={{ gap: 8 }}>
          <Icon3D name="bolt" size={28} />
          <span className="h3" style={{ fontFamily: 'var(--display)', fontSize: 20, letterSpacing: '0.03em' }}>ATHLETE 12</span>
        </div>
        {onBack && <button className="btn ghost sm" onClick={onBack}>✕</button>}
      </div>
      {(expired || hasLocal) && (
        <div className="card tight small" style={{ marginBottom: 14 }}>
          {expired ? 'Session expired — log in again. Nothing is lost.' : 'Create an account to keep your progress.'}
        </div>
      )}
      <AuthForm key={mode} initial={expired ? 'login' : mode} />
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
// Delete my account: needs the password, removes everything from the server and this phone
export function DeleteAccount({ acc, replaceAll, onCancel }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const go = async () => {
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${acc.token}` }, body: JSON.stringify({ action: 'delete', email: acc.email, password: pw }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'failed')
      try { for (const ph of await listPhotos(acc.email)) await deletePhoto(ph.id) } catch { /* no photos */ }
      disablePush().catch(() => {})
      replaceAll({})
      window.scrollTo(0, 0)
    } catch (e) { setErr(authErrorText(e)) } finally { setBusy(false) }
  }
  return (
    <div className="card tight stack" style={{ borderColor: 'rgba(255,92,92,.5)' }}>
      <div className="small"><b>Delete your account?</b> Your progress, tests and photos are deleted for good. This can’t be undone.</div>
      <PasswordInput value={pw} onChange={setPw} placeholder="Enter your password" />
      {err && <div className="small" style={{ color: '#ff5c5c' }}>{err}</div>}
      <div className="row">
        <button className="btn block" style={{ background: '#ff5c5c', color: '#1a0303', borderColor: '#ff5c5c' }} disabled={busy || !pw} onClick={go}>{busy ? 'Deleting…' : 'Delete forever'}</button>
        <button className="btn ghost block" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}

export function AccountPanel() {
  const { state, replaceAll } = useStore()
  const acc = state.settings?.account
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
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
      {deleting ? (
        <DeleteAccount acc={acc} replaceAll={replaceAll} onCancel={() => setDeleting(false)} />
      ) : !confirm ? (
        <>
          <button className="btn block" style={{ color: 'var(--orange)' }} onClick={() => setConfirm(true)}>Log out</button>
          <button className="muted tiny" style={{ background: 'none', border: 0, padding: 4, alignSelf: 'center' }} onClick={() => setDeleting(true)}>Delete account</button>
        </>
      ) : (
        <div className="stack">
          <div className="small"><b>Log out?</b> {state.active ? <span style={{ color: 'var(--orange)' }}>Your workout in progress will be lost — finish it first if you want to keep it. </span> : null}Log back in any time to pick up where you left off.</div>
          <div className="row">
            <button className="btn primary block" onClick={() => logOut(state, replaceAll)}>Log out</button>
            <button className="btn ghost block" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}

// Log out button with a short confirmation (last item on the Settings screen)
export function LogoutButton() {
  const { state, replaceAll } = useStore()
  const [confirm, setConfirm] = useState(false)
  if (!state.settings?.account?.token) return null
  if (!confirm) return <button className="btn block" style={{ color: 'var(--orange)', height: 52 }} onClick={() => setConfirm(true)}>Log out</button>
  return (
    <div className="card stack">
      <div className="small"><b>Log out?</b> {state.active ? <span style={{ color: 'var(--orange)' }}>Your workout in progress will be lost — finish it first if you want to keep it. </span> : null}Log back in any time to pick up where you left off.</div>
      <div className="row">
        <button className="btn primary block" onClick={() => logOut(state, replaceAll)}>Log out</button>
        <button className="btn ghost block" onClick={() => setConfirm(false)}>Cancel</button>
      </div>
    </div>
  )
}
