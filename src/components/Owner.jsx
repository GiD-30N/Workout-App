import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { fmtDateTime } from '../lib/date'
import { GOALS } from '../lib/profile'
import { SESSIONS } from '../data/sessions'
import { METRICS } from '../data/tests'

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

const adminApi = async (state, method, payload, query = '') => {
  const r = await fetch(`/api/stats${query}`, {
    method, headers: { 'Content-Type': 'application/json', ...authHeader(state) },
    body: method === 'POST' ? JSON.stringify(payload) : undefined,
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `http_${r.status}`)
  return j
}
const LEVEL = { new: 'New to training', some: 'Some experience', fit: 'Already fit' }
const mins = (s) => (s ? `${Math.round(s / 60)} min` : '')

function UserDetail({ id, onBack, onDeleted }) {
  const { state } = useStore()
  const [u, setU] = useState(null)
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState('')
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { adminApi(state, 'GET', null, `?user=${id}`).then(setU).catch(() => setErr('Couldn’t load this user.')) }, [id])
  const del = async () => {
    setBusy(true); setErr('')
    try { await adminApi(state, 'POST', { action: 'deleteUser', id, confirm }); onDeleted() } catch (e) {
      setErr({ confirm_mismatch: 'The email doesn’t match.', cant_delete_self: 'You can’t delete your own account here.', cant_delete_master: 'The master admin can’t be deleted.', master_only: 'Only the master admin can delete an admin.' }[e.message] || 'Couldn’t delete. Try again.')
    } finally { setBusy(false) }
  }
  if (!u) return <div className="stack"><button className="btn ghost sm" onClick={onBack}>← Users</button><div className="muted small">{err || 'Loading…'}</div></div>
  const p = u.profile || {}
  const d0 = u.tests?.d0 || {}
  const rows = [
    ['Name', p.name], ['Sex', p.sex], ['Age', p.age], ['Weight', p.weightKg && `${p.weightKg} kg`], ['Height', p.heightCm && `${p.heightCm} cm`],
    ['Goal', GOALS.find((g) => g.id === p.goal)?.label], ['Level', LEVEL[p.level]], ['Days a week', p.days || '6 (default)'],
    ['Start date', u.startDate], ['Joined', u.joined && fmtDateTime(u.joined)], ['Last saved', u.lastSaved && fmtDateTime(u.lastSaved)],
  ].filter(([, v]) => v)
  return (
    <div className="stack">
      <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={onBack}>← Users</button>
      <div><div className="h2" style={{ wordBreak: 'break-all' }}>{u.email}</div><div className="muted small">{u.workouts - u.matches} workouts · {u.matches} matches{u.onboarded ? '' : ' · setup not finished'}</div></div>
      <div className="card" style={{ padding: '4px 14px' }}>
        <div className="list">{rows.map(([k, v]) => <div className="li small" key={k}><span className="muted grow">{k}</span><span>{v}</span></div>)}</div>
      </div>
      <div className="card tight">
        <div className="h3" style={{ marginBottom: 6 }}>Day 0 test</div>
        {Object.keys(d0).filter((k) => k !== '_at').length ? METRICS.filter((t) => d0[t.id] != null && d0[t.id] !== '').map((t) => (
          <div className="row between small" key={t.id}><span className="muted">{t.label}</span><span>{d0[t.id]} {t.unit || ''}</span></div>
        )) : <div className="muted small">Not done yet.</div>}
      </div>
      <div className="card tight">
        <div className="h3" style={{ marginBottom: 6 }}>Recent workouts</div>
        {u.recent.length ? u.recent.map((w, i) => (
          <div className="row between small" key={i} style={{ padding: '3px 0' }}>
            <span>{SESSIONS[w.sessionId]?.title || (w.sessionId === 'match' ? 'Football match' : w.sessionId === 'test' ? 'Fitness test' : w.sessionId)}</span>
            <span className="muted">{fmtDateTime(w.startedAt)}{w.durationSec ? ` · ${mins(w.durationSec)}` : ''}</span>
          </div>
        )) : <div className="muted small">No workouts yet.</div>}
      </div>
      {!asking ? (
        <button className="btn block" style={{ color: '#ff5c5c', borderColor: 'rgba(255,92,92,.4)' }} onClick={() => setAsking(true)}>Delete this user</button>
      ) : (
        <div className="card tight stack" style={{ borderColor: 'rgba(255,92,92,.5)' }}>
          <div className="small"><b>Delete {u.email}?</b> Their account and all saved progress are removed for good. This can’t be undone.</div>
          <input className="input" placeholder="Type their email to confirm" autoCapitalize="off" autoCorrect="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div className="row">
            <button className="btn block" style={{ background: '#ff5c5c', color: '#1a0303', borderColor: '#ff5c5c' }} disabled={busy || confirm.trim().toLowerCase() !== u.email} onClick={del}>{busy ? 'Deleting…' : 'Delete forever'}</button>
            <button className="btn ghost block" onClick={() => { setAsking(false); setConfirm('') }}>Cancel</button>
          </div>
        </div>
      )}
      {err && <div className="small" style={{ color: '#ff5c5c' }}>{err}</div>}
    </div>
  )
}

function FeedbackList({ items, onChange }) {
  const { state } = useStore()
  const act = async (payload) => {
    try { const j = await adminApi(state, 'POST', { action: 'feedback', ...payload }); onChange(j.feedback, j.unread) } catch { /* keep list */ }
  }
  const unread = items.filter((f) => !f.read).length
  return (
    <div className="stack">
      {unread > 0 && <button className="btn ghost sm" style={{ alignSelf: 'flex-end' }} onClick={() => act({ op: 'readAll' })}>Mark all as read</button>}
      {items.map((f) => (
        <div className="card tight" key={f.id} style={{ opacity: f.read ? 0.6 : 1, borderColor: f.read ? undefined : 'var(--accent)' }}>
          <div className="row between" style={{ marginBottom: 4 }}>
            <span className="muted tiny">{f.email || 'Not logged in'} · {fmtDateTime(f.at)}</span>
            {!f.read && <span className="chip accent tiny">New</span>}
          </div>
          <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{f.message}</div>
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <button className="btn ghost sm" onClick={() => act({ id: f.id, op: f.read ? 'unread' : 'read' })}>{f.read ? 'Mark unread' : 'Mark read'}</button>
            <button className="btn ghost sm" style={{ color: '#ff5c5c' }} onClick={() => act({ id: f.id, op: 'delete' })}>Delete</button>
          </div>
        </div>
      ))}
      {!items.length && <div className="muted small">No feedback yet.</div>}
    </div>
  )
}

// Admins: everyone with access. Only the master can add or remove.
function AdminsTab({ d, setD, openUser }) {
  const { state } = useStore()
  const master = d.me?.role === 'master'
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const act = async (action, em) => {
    setBusy(true); setMsg('')
    try {
      const j = await adminApi(state, 'POST', { action, email: em })
      setD({ ...d, admins: j.admins }); setEmail('')
      setMsg(action === 'addAdmin' ? `${em} can now open /admin (after they sign up or log in with that email).` : `${em} no longer has admin access.`)
    } catch (e) { setMsg({ bad_email: 'That email doesn’t look right.', is_master: 'That’s the master admin.', master_only: 'Only the master admin can do this.' }[e.message] || 'Something went wrong.') } finally { setBusy(false) }
  }
  return (
    <div className="stack">
      <div className="muted small">You’re signed in as <b>{d.me?.email}</b> · {master ? 'Master admin' : 'Admin'}</div>
      <div className="card" style={{ padding: '4px 14px' }}>
        <div className="list">
          {d.admins.map((a) => (
            <div className="li" key={a.email} style={{ alignItems: 'flex-start', gap: 8 }}>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.email}{a.email === d.me?.email ? ' (you)' : ''}</div>
                <div className="muted tiny">{a.hasAccount ? `Account since ${fmtDateTime(a.joined)}` : 'No account yet'}</div>
                {master && a.role !== 'master' && (
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>
                    <button className="btn ghost sm" disabled={busy} onClick={() => act('removeAdmin', a.email)}>Remove access</button>
                    {a.hasAccount && <button className="btn ghost sm" style={{ color: '#ff5c5c' }} onClick={() => openUser(a.id)}>Delete account…</button>}
                  </div>
                )}
              </div>
              <span className="chip" style={a.role === 'master' ? { background: 'var(--accent)', color: 'var(--accent-ink)', borderColor: 'var(--accent)' } : undefined}>{a.role === 'master' ? 'Master' : 'Admin'}</span>
            </div>
          ))}
        </div>
      </div>
      {master ? (
        <div className="card tight stack">
          <div className="h3">Add an admin</div>
          <input className="input" type="email" placeholder="Their email" autoCapitalize="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn primary block" disabled={busy || !email.includes('@')} onClick={() => act('addAdmin', email.trim())}>Give admin access</button>
          <div className="muted tiny">Admins can see stats, users and feedback, and delete normal users. They can’t add or remove admins. The master admin is set in Vercel (ADMIN_EMAIL) and can’t be removed here.</div>
        </div>
      ) : <div className="muted tiny">Only the master admin can add or remove admins.</div>}
      {msg && <div className="small accent">{msg}</div>}
    </div>
  )
}

const SEC = {
  admin_login: ['✅', 'Admin signed in', 'ok'],
  admin_code_sent: ['✉️', 'Sign-in code sent', 'info'],
  admin_2step_skipped: ['⚠️', 'Signed in without code (email unavailable)', 'warn'],
  admin_bad_password: ['🚫', 'Wrong admin password', 'bad'],
  admin_bad_code: ['🚫', 'Wrong sign-in code', 'bad'],
  admin_page_failed: ['👀', 'Failed sign-in on admin page', 'bad'],
  admin_denied: ['👀', 'Non-admin opened /admin', 'bad'],
}
function SecurityTab({ sec }) {
  const items = sec?.items || []
  return (
    <div className="stack">
      <div className="card tight small" style={sec?.alerts24h ? { borderColor: '#ff5c5c' } : undefined}>
        {sec?.alerts24h ? <><b style={{ color: '#ff8a8a' }}>{sec.alerts24h} suspicious event{sec.alerts24h === 1 ? '' : 's'} in the last 24 hours.</b> Check the list below. If you don’t recognise an admin sign-in, change that account’s password and remove its admin access.</> : <>No suspicious activity in the last 24 hours. ✅</>}
      </div>
      <div className="card" style={{ padding: '4px 14px' }}>
        <div className="list">
          {items.map((i, n) => {
            const [ic, label, kind] = SEC[i.type] || ['•', i.type, 'info']
            return (
              <div className="li" key={n} style={{ alignItems: 'flex-start', gap: 10 }}>
                <span style={{ fontSize: 18, lineHeight: '22px' }}>{ic}</span>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="small" style={{ fontWeight: 700, color: kind === 'bad' ? '#ff8a8a' : kind === 'warn' ? '#ffb547' : undefined }}>{label}</div>
                  <div className="muted tiny" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.email || 'no email'} · {i.device} · {fmtDateTime(i.at)}</div>
                </div>
              </div>
            )
          })}
          {!items.length && <div className="muted small" style={{ padding: 10 }}>Nothing recorded yet.</div>}
        </div>
      </div>
      <div className="muted tiny">Records admin sign-ins, wrong passwords or codes on admin accounts, failed sign-ins on the admin page, and normal users opening /admin.</div>
    </div>
  )
}

// Owner-only dashboard
// Sends one update email to every confirmed user (not admins). Check the count first, then type SEND.
function UpdateEmail({ state }) {
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState('')
  const [info, setInfo] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const check = async () => {
    setMsg(''); setBusy(true)
    try { setInfo(await adminApi(state, 'POST', { action: 'updatePreview' })) } catch { setMsg('Couldn’t check the list.') }
    setBusy(false)
  }
  const send = async () => {
    setBusy(true); setMsg('')
    try {
      const r = await adminApi(state, 'POST', { action: 'updateSend', subject, message, confirm })
      setMsg(`Sent to ${r.sent}${r.failed ? `, ${r.failed} failed` : ''}.`)
      setConfirm(''); setInfo(null)
    } catch (e) {
      const why = {
        over_limit: 'Not enough emails left this month. Wait for next month or upgrade EmailJS.',
        too_many: 'More than 150 users. Sending to that many at once isn’t supported yet.',
        missing_text: 'Add a subject and a message.',
        confirm_mismatch: 'Type SEND to confirm.',
      }
      setMsg(why[e.message] || 'Couldn’t send.')
    }
    setBusy(false)
  }
  if (!open) return <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setOpen(true)}>✉️ Send an update email</button>
  return (
    <div className="card tight stack">
      <b>Send an update email</b>
      <input className="input" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
      <textarea className="input" rows={4} placeholder="Message. Leave a blank line between paragraphs." value={message} onChange={(e) => setMessage(e.target.value)} style={{ resize: 'vertical' }} />
      <button className="btn ghost block" disabled={busy} onClick={check}>{busy ? 'Checking…' : 'Check who gets it'}</button>
      {info && <div className="small">This goes to <b>{info.count}</b> users. {info.remaining} emails left this month.</div>}
      {info && (
        <>
          <input className="input" placeholder="Type SEND to confirm" autoCapitalize="characters" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <button className="btn block" disabled={busy || !subject.trim() || !message.trim() || confirm.trim() !== 'SEND'} onClick={send}>{busy ? 'Sending…' : `Send to ${info.count} users`}</button>
        </>
      )}
      {msg && <div className="small accent">{msg}</div>}
      <button className="btn ghost block" onClick={() => { setOpen(false); setInfo(null); setMsg('') }}>Close</button>
    </div>
  )
}

export function OwnerStats() {
  const { state } = useStore()
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const [tab, setTab] = useState('stats')
  const [userId, setUserId] = useState(null)
  const [note, setNote] = useState('')
  const load = () => adminApi(state, 'GET').then(setD).catch(() => setErr('Couldn’t load stats.'))
  useEffect(() => { load() }, [])
  if (err) return <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>
  if (!d) return <div className="muted small">Loading…</div>
  if (userId) return <UserDetail id={userId} onBack={() => setUserId(null)} onDeleted={() => { setUserId(null); setNote('User deleted.'); load() }} />
  return (
    <div className="stack">
      <div className="seg">
        <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>Stats</button>
        <button className={tab === 'users' ? 'on' : ''} onClick={() => setTab('users')}>Users</button>
        <button className={tab === 'fb' ? 'on' : ''} onClick={() => setTab('fb')}>Feedback{d.unread ? <span className="alert-dot" style={{ background: 'var(--accent)' }} aria-label={`${d.unread} unread`} /> : null}</button>
        <button className={tab === 'admins' ? 'on' : ''} onClick={() => setTab('admins')}>Admins</button>
        <button className={tab === 'sec' ? 'on' : ''} onClick={() => setTab('sec')}>Security{d.security?.alerts24h ? <span className="alert-dot" aria-label={`${d.security.alerts24h} alerts`} /> : null}</button>
      </div>
      {note && <div className="small accent">{note}</div>}
      {tab === 'stats' && (
        <>
          {d.emails && d.emails.used >= d.emails.limit * 0.8 && (
            <div className="card tight small" style={{ borderColor: '#ff8a5c' }}>
              <b>{d.emails.used >= d.emails.limit ? 'Email limit reached.' : 'Emails almost used up.'}</b> {d.emails.used} of {d.emails.limit} this month.
              {' '}{d.emails.used >= d.emails.limit ? 'Sign-ups still work (without the code), but password reset is off until next month.' : 'Welcome emails pause at ' + (d.emails.limit - 50) + ' to keep the rest for codes.'} Upgrade your EmailJS plan for more.
            </div>
          )}
          <div className="feature-grid">
            <Stat n={d.users} label="accounts" />
            <Stat n={d.new7} label="new this week" />
            <Stat n={d.active7} label="trained this week" />
            <Stat n={d.workouts7} label="workouts this week" />
            <Stat n={d.tested} label="did Day 0 test" />
            <Stat n={d.unread} label="unread feedback" />
            {d.emails && <Stat n={`${d.emails.used}/${d.emails.limit}`} label="emails this month" />}
          </div>
          <Bars title="Training days" data={d.days} />
          <Bars title="Fitness level" data={d.levels} />
          <Bars title="Goal" data={Object.fromEntries(Object.entries(d.goals).map(([k, v]) => [GOALS.find((g) => g.id === k)?.label || k, v]))} />
          <div className="muted tiny">{d.workoutsTotal} workouts logged in total · {d.onboarded} finished setup · {d.pushSubs} with notifications on.</div>
          <UpdateEmail state={state} />
        </>
      )}
      {tab === 'users' && (
        <div className="card" style={{ padding: '4px 14px' }}>
          <div className="list">
            {d.recent.map((u) => (
              <button className="li" key={u.id} onClick={() => { setNote(''); setUserId(u.id) }} style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, color: 'inherit', alignItems: 'flex-start' }}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</div>
                  <div className="muted tiny">Joined {u.joined ? fmtDateTime(u.joined) : '—'}{u.last ? ` · last workout ${fmtDateTime(u.last)}` : ''}</div>
                </div>
                <span className="chip">{u.workouts}</span>
              </button>
            ))}
            {!d.recent.length && <div className="muted small" style={{ padding: 10 }}>No accounts yet.</div>}
          </div>
        </div>
      )}
      {tab === 'users' && d.pending?.length > 0 && (
        <>
          <div className="muted small" style={{ marginTop: 4 }}>Never confirmed their email — often a typo’d address. Not counted in your stats.</div>
          <div className="card" style={{ padding: '4px 14px' }}>
            <div className="list">
              {d.pending.map((u) => (
                <button className="li" key={u.id} onClick={() => { setNote(''); setUserId(u.id) }} style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, color: 'inherit', alignItems: 'flex-start', opacity: 0.75 }}>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</div>
                    <div className="muted tiny">Tried {u.joined ? fmtDateTime(u.joined) : '—'}</div>
                  </div>
                  <span className="chip tiny" style={{ color: '#ffb37a', borderColor: 'rgba(255,138,61,.5)' }}>Unconfirmed</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {tab === 'sec' && <SecurityTab sec={d.security} />}
      {tab === 'admins' && <AdminsTab d={d} setD={setD} openUser={(id) => { setNote(''); setUserId(id) }} />}
      {tab === 'fb' && <FeedbackList items={d.feedback} onChange={(feedback, unread) => setD({ ...d, feedback, unread })} />}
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
      .then((r) => setAllowed(r.ok ? true : r.status === 401 ? 'relogin' : r.status === 404 || r.status === 403 ? false : `error ${r.status}`))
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
  if (allowed === 'relogin') return wrap(
    <>
      <div className="card tight small" style={{ marginBottom: 14 }}>For security, admin sign-in now takes two steps: your password, then a code sent to your email. Please sign in again.</div>
      <AuthForm key="relogin" initial="login" admin />
    </>,
  )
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
        <button className="btn ghost sm" onClick={() => replaceAll({})}>Log out</button>
      </div>
      <OwnerStats />
    </>,
  )
}
