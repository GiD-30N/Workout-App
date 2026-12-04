import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { fmtDateTime } from '../lib/date'
import { GOALS } from '../lib/profile'

const authHeader = (state) => (state.settings?.account?.token ? { Authorization: `Bearer ${state.settings.account.token}` } : {})

// Anyone can send feedback; it's saved for the app owner.
export function FeedbackForm({ onSent }) {
  const { state } = useStore()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const send = async () => {
    setBusy(true); setStatus('')
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeader(state) }, body: JSON.stringify({ message: msg, page: 'help' }) })
      if (!r.ok) throw new Error()
      setMsg(''); setStatus('Thanks! Your message was sent.'); onSent && onSent()
    } catch { setStatus('Couldn’t send — check your internet and try again.') } finally { setBusy(false) }
  }
  return (
    <div className="stack">
      <textarea className="input" rows={5} maxLength={2000} placeholder="Found a bug, have an idea, or a question? Tell us." value={msg} onChange={(e) => setMsg(e.target.value)} style={{ resize: 'vertical' }} />
      <button className="btn primary block" disabled={busy || msg.trim().length < 3} onClick={send}>{busy ? 'Sending…' : 'Send'}</button>
      {status && <div className="small accent">{status}</div>}
    </div>
  )
}

const Stat = ({ n, label }) => (
  <div className="card tight" style={{ textAlign: 'center' }}>
    <div className="h1" style={{ margin: 0 }}>{n}</div>
    <div className="muted tiny">{label}</div>
  </div>
)
const Bars = ({ title, data }) => {
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1
  return (
    <div className="card tight">
      <div className="h3" style={{ marginBottom: 6 }}>{title}</div>
      {Object.entries(data).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
        <div key={k} style={{ marginBottom: 6 }}>
          <div className="row between small"><span>{k}</span><span className="muted">{v}</span></div>
          <div className="progress"><i style={{ width: `${(v / total) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  )
}

// Owner-only dashboard
export function OwnerStats() {
  const { state } = useStore()
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const [tab, setTab] = useState('stats')
  useEffect(() => {
    fetch('/api/stats', { headers: authHeader(state) })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setD).catch(() => setErr('Couldn’t load stats.'))
  }, [])
  if (err) return <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>
  if (!d) return <div className="muted small">Loading…</div>
  return (
    <div className="stack">
      <div className="seg">
        <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>Stats</button>
        <button className={tab === 'users' ? 'on' : ''} onClick={() => setTab('users')}>Users</button>
        <button className={tab === 'fb' ? 'on' : ''} onClick={() => setTab('fb')}>Feedback ({d.feedback.length})</button>
      </div>
      {tab === 'stats' && (
        <>
          <div className="feature-grid">
            <Stat n={d.users} label="accounts" />
            <Stat n={d.new7} label="new this week" />
            <Stat n={d.active7} label="trained this week" />
            <Stat n={d.workouts7} label="workouts this week" />
            <Stat n={d.tested} label="did Day 0 test" />
            <Stat n={d.pushSubs} label="notifications on" />
          </div>
          <Bars title="Training days" data={d.days} />
          <Bars title="Fitness level" data={d.levels} />
          <Bars title="Goal" data={Object.fromEntries(Object.entries(d.goals).map(([k, v]) => [GOALS.find((g) => g.id === k)?.label || k, v]))} />
          <div className="muted tiny">{d.workoutsTotal} workouts logged in total · {d.onboarded} finished setup.</div>
        </>
      )}
      {tab === 'users' && (
        <div className="card" style={{ padding: '4px 14px' }}>
          <div className="list">
            {d.recent.map((u) => (
              <div className="li" key={u.email} style={{ alignItems: 'flex-start' }}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</div>
                  <div className="muted tiny">Joined {u.joined ? fmtDateTime(u.joined) : '—'}{u.last ? ` · last workout ${fmtDateTime(u.last)}` : ''}</div>
                </div>
                <span className="chip">{u.workouts}</span>
              </div>
            ))}
            {!d.recent.length && <div className="muted small" style={{ padding: 10 }}>No accounts yet.</div>}
          </div>
        </div>
      )}
      {tab === 'fb' && (
        <div className="stack">
          {d.feedback.map((f, i) => (
            <div className="card tight" key={i}>
              <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{f.message}</div>
              <div className="muted tiny" style={{ marginTop: 6 }}>{f.email || 'Not logged in'} · {fmtDateTime(f.at)}</div>
            </div>
          ))}
          {!d.feedback.length && <div className="muted small">No feedback yet.</div>}
        </div>
      )}
    </div>
  )
}

// /admin — a separate page, not linked anywhere in the app.
// Log in with the owner account; anyone else just sees "Page not found".
export function AdminPage({ AuthForm }) {
  const { state, replaceAll } = useStore()
  const email = state.settings?.account?.email
  const token = state.settings?.account?.token
  const [allowed, setAllowed] = useState(null)
  useEffect(() => {
    if (!token) return
    fetch('/api/stats', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setAllowed(r.ok ? true : r.status === 404 || r.status === 403 ? false : `error ${r.status}`))
      .catch(() => setAllowed('offline'))
  }, [token])

  const wrap = (children) => (
    <div className="admin-theme">
      <div className="admin-bar">
        <span className="admin-badge">ADMIN</span>
        <span className="small">Owner area · not the athlete app</span>
      </div>
      <div className="screen" style={{ maxWidth: 560, margin: '0 auto', paddingTop: 18 }}>{children}</div>
    </div>
  )
  if (!token) return wrap(<AuthForm initial="login" admin />)
  if (allowed === null) return wrap(<div className="muted small">Loading…</div>)
  if (allowed !== true) return wrap(
    <div style={{ textAlign: 'center', paddingTop: 60 }}>
      <div className="h1">{allowed === false ? 'Page not found' : 'Couldn’t load'}</div>
      {allowed !== false && <p className="muted small">{allowed === 'offline' ? 'Check your internet and refresh.' : `The server had a problem (${allowed}). Try again in a minute.`}</p>}
      <p className="muted small" style={{ marginTop: 14 }}>Signed in as <b>{email}</b></p>
      <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
        <button className="btn" onClick={() => replaceAll({})}>Use another account</button>
        <a className="btn ghost" href="/">Go to the app</a>
      </div>
    </div>,
  )
  return wrap(
    <>
      <div className="row between" style={{ marginBottom: 14 }}>
        <div><div className="eyebrow">Athlete 12</div><div className="h1">Admin</div></div>
        <a className="btn ghost sm" href="/">Open app</a>
      </div>
      <OwnerStats />
    </>,
  )
}
