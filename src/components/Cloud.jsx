import { useState } from 'react'
import { useStore } from '../lib/store'
import { newSyncCode, normaliseCode, pushBackup, pullBackup, syncErrorText } from '../lib/sync'
import { buildIcs } from '../lib/ics'
import { fmtDateTime, ymd, nextMonday } from '../lib/date'
import Icon3D from './Icons3D'

// ---------- workout reminders (Calendar) ----------
export function Reminders() {
  const { state, update } = useStore()
  const r = state.settings?.reminders || { time: '06:30', alert: 10 }
  const set = (patch) => update((s) => ({ settings: { ...(s.settings || {}), reminders: { ...r, ...patch } } }))
  const start = state.startDate || ymd(nextMonday())

  const addToCalendar = () => {
    const q = new URLSearchParams({ start, time: r.time, alert: String(r.alert) })
    set({ addedAt: new Date().toISOString() })
    // On the live site the server sends the file so iPhone shows "Add All".
    // Locally (no server), fall back to downloading the same file.
    fetch(`/api/reminders?${q}`, { method: 'HEAD' })
      .then((res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('calendar')) window.location.href = `/api/reminders?${q}`
        else throw new Error('no api')
      })
      .catch(() => {
        const blob = new Blob([buildIcs({ start, time: r.time, alert: r.alert })], { type: 'text/calendar' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'athlete12.ics'
        a.click()
      })
  }

  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="calendar" size={46} />
        <div>
          <div className="h3">Workout reminders</div>
          <div className="muted small">Puts all 12 weeks of sessions in your iPhone Calendar, with an alert before each one.</div>
        </div>
      </div>
      <div className="row">
        <div className="grow">
          <div className="eyebrow" style={{ marginBottom: 6 }}>Training time</div>
          <input type="time" className="input" value={r.time} onChange={(e) => set({ time: e.target.value })} />
        </div>
        <div className="grow">
          <div className="eyebrow" style={{ marginBottom: 6 }}>Alert</div>
          <select className="input" value={r.alert} onChange={(e) => set({ alert: +e.target.value })}>
            {[0, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m ? `${m} min before` : 'At start time'}</option>)}
          </select>
        </div>
      </div>
      <button className="btn primary block" onClick={addToCalendar}>Add to Calendar</button>
      <div className="muted tiny">
        iPhone shows the sessions — tap <b>Add All</b>. Mon–Sat for 12 weeks from your start date, with test days in Weeks 4, 8 and 12. Changed your time? Delete the old “Athlete 12” events in Calendar first, then add again.
        {r.addedAt && <><br />Last added {fmtDateTime(r.addedAt)}.</>}
      </div>
    </div>
  )
}

// ---------- cloud backup & sync ----------
export function CloudBackup() {
  const { state, update, replaceAll } = useStore()
  const code = state.settings?.syncCode
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [input, setInput] = useState('')
  const [notConfigured, setNotConfigured] = useState(false)
  const setSettings = (patch) => update((s) => ({ settings: { ...(s.settings || {}), ...patch } }))

  const run = async (fn) => {
    setBusy(true); setMsg(''); setErr('')
    try { await fn() } catch (e) {
      setErr(syncErrorText(e))
      if (e?.message === 'not_configured') setNotConfigured(true)
    } finally { setBusy(false) }
  }

  const turnOn = () => run(async () => {
    const c = newSyncCode()
    const at = await pushBackup(c, state)
    setSettings({ syncCode: c, lastSyncAt: at })
    setMsg('Cloud backup is on. Save your code somewhere safe.')
  })

  const backupNow = () => run(async () => {
    const at = await pushBackup(code, state)
    setSettings({ lastSyncAt: at })
    setMsg('Backed up.')
  })

  const restore = () => run(async () => {
    const c = normaliseCode(input)
    const { data, updatedAt } = await pullBackup(c)
    replaceAll({ ...data, active: state.active, settings: { ...(data.settings || {}), syncCode: c, lastSyncAt: updatedAt } })
    setMsg(`Restored backup from ${fmtDateTime(updatedAt)}.`)
    setInput('')
  })

  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="phone" size={46} />
        <div>
          <div className="h3">Cloud backup & sync</div>
          <div className="muted small">Your workouts, tests, weights and food log are saved online automatically. Progress photos stay on this phone only.</div>
        </div>
      </div>

      {code ? (
        <>
          <div className="card tight">
            <div className="eyebrow">Your sync code</div>
            <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 17, fontWeight: 700, letterSpacing: 1, margin: '4px 0' }}>{code}</div>
            <div className="muted tiny">Enter this on a new phone to get everything back. Keep it private — anyone with it can read your backup.</div>
            <button className="btn sm" style={{ marginTop: 8 }} onClick={() => navigator.clipboard?.writeText(code).then(() => setMsg('Code copied.'))}>Copy code</button>
          </div>
          <div className="muted small">{state.settings?.lastSyncAt ? `Last backup ${fmtDateTime(state.settings.lastSyncAt)} · backs up automatically after changes` : 'Not backed up yet'}</div>
          <button className="btn block" onClick={backupNow} disabled={busy}>{busy ? 'Working…' : 'Back up now'}</button>
          <button className="btn ghost sm" onClick={() => setSettings({ syncCode: null })}>Turn off on this phone</button>
        </>
      ) : (
        <button className="btn primary block" onClick={turnOn} disabled={busy}>{busy ? 'Working…' : 'Turn on cloud backup'}</button>
      )}

      <div className="card tight">
        <div className="eyebrow" style={{ marginBottom: 6 }}>New phone? Restore from a code</div>
        <div className="row">
          <input className="input grow" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" value={input} onChange={(e) => setInput(e.target.value)} autoCapitalize="characters" />
          <button className="btn" onClick={restore} disabled={busy || normaliseCode(input).length < 16}>Restore</button>
        </div>
        <div className="muted tiny" style={{ marginTop: 6 }}>Replaces the data on this phone with the backup.</div>
      </div>

      {msg && <div className="small accent">{msg}</div>}
      {err && <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>}

      {notConfigured && (
        <div className="card tight small">
          <b>One-time setup (Vercel, ~2 min):</b>
          <ol style={{ margin: '6px 0 0', paddingLeft: 18 }}>
            <li>Open your project on vercel.com → <b>Storage</b> tab.</li>
            <li>Tap <b>Create Database</b> → <b>Upstash for Redis</b> (free) → create and <b>Connect</b> it to this project.</li>
            <li>Go to <b>Deployments</b> → on the latest one tap <b>⋯ → Redeploy</b>.</li>
            <li>Come back here and tap <b>Turn on cloud backup</b>.</li>
          </ol>
        </div>
      )}
    </div>
  )
}
