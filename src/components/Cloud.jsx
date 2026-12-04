import { useState, useEffect, useRef } from 'react'
import { pushSupported, isHomeScreenApp, isIOS, enablePush, updatePush, disablePush, testPush, pushErrorText } from '../lib/push'
import { useStore } from '../lib/store'
import { pushBackup, pullBackup, syncErrorText, codeFromPassphrase, passphraseProblem, keyFor } from '../lib/sync'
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
        const blob = new Blob([buildIcs({ start, time: r.time, alert: r.alert, profile: state.profile })], { type: 'text/calendar' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'athlete12.ics'
        a.click()
      })
  }

  const push = state.settings?.push || {}
  const setPush = (patch) => update((s) => ({ settings: { ...(s.settings || {}), push: { ...(s.settings?.push || {}), ...patch } } }))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const canPush = pushSupported() && (!isIOS() || isHomeScreenApp())

  // keep the server's copy of the time / start date up to date
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!push.on) return
    const t = setTimeout(() => updatePush({ time: r.time, startDate: state.startDate, profile: state.profile }).catch(() => {}), 800)
    return () => clearTimeout(t)
  }, [r.time, state.startDate, push.on, state.profile?.days, state.profile?.level, String(state.profile?.trainDays)])

  const run = async (fn, ok) => {
    setBusy(true); setMsg('')
    try { await fn(); if (ok) setMsg(ok) } catch (e) { setMsg(pushErrorText(e)) } finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="bell" size={46} />
        <div>
          <div className="h3">Phone notifications</div>
          <div className="muted small">A notification at your training time with today’s session. Skipped on rest days and once you’ve trained, plus a short recap on Sunday evenings.</div>
        </div>
      </div>
      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Training time</div>
        <input type="time" className="input" value={r.time} onChange={(e) => set({ time: e.target.value })} />
      </div>
      {!canPush ? (
        <div className="card muted small">
          {isIOS() && !isHomeScreenApp()
            ? <>To get notifications, open Athlete 12 from your <b>Home Screen</b> icon (Share → Add to Home Screen), then come back here.</>
            : isIOS() ? <>This browser can’t show notifications. Update your iPhone to iOS 16.4 or newer, or use Calendar reminders below.</> : <>This browser can’t show notifications. Try Chrome, or use Calendar reminders below.</>}
        </div>
      ) : push.on ? (
        <>
          <div className="row">
            <button className="btn block" disabled={busy} onClick={() => run(() => testPush({ startDate: state.startDate, profile: state.profile }), 'Sent — it should arrive in a few seconds.')}>Send a test</button>
            <button className="btn ghost block" disabled={busy} onClick={() => run(async () => { await disablePush(); setPush({ on: false }) }, 'Notifications turned off.')}>Turn off</button>
          </div>
          <div className="muted tiny">On · training days at {r.time} (your phone’s time zone).</div>
        </>
      ) : (
        <button className="btn primary block" disabled={busy} onClick={() => run(async () => { await enablePush({ time: r.time, startDate: state.startDate, profile: state.profile }); setPush({ on: true, since: new Date().toISOString() }) }, 'Done! You’ll get a notification at your training time.')}>{busy ? 'Turning on…' : 'Turn on notifications'}</button>
      )}
      {msg && <div className="small" style={{ color: 'var(--accent)' }}>{msg}</div>}

      <div className="divider" />
      <div className="row">
        <Icon3D name="calendar" size={46} />
        <div>
          <div className="h3">Or: {isIOS() ? 'iPhone Calendar' : 'your calendar'}</div>
          <div className="muted small">Puts all your sessions in your {isIOS() ? 'iPhone' : 'phone’s'} calendar, with an alert before each one.</div>
        </div>
      </div>
      <div className="row">
        <div className="grow">
          <div className="eyebrow" style={{ marginBottom: 6 }}>Alert</div>
          <select className="input" value={r.alert} onChange={(e) => set({ alert: +e.target.value })}>
            {[0, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m ? `${m} min before` : 'At start time'}</option>)}
          </select>
        </div>
      </div>
      <button className="btn primary block" onClick={addToCalendar}>Add to Calendar</button>
      <div className="muted tiny">
        {isIOS() ? <>iPhone shows the sessions — tap <b>Add All</b>.</> : <>Open the downloaded file with your Calendar app (e.g. Google Calendar) to import it.</>} Uses your training days, with retests in weeks 4, 8 and 12. Changed your time or days? Delete the old “Athlete 12” events first, then add again.
        {r.addedAt && <><br />Last added {fmtDateTime(r.addedAt)}.</>}
      </div>
    </div>
  )
}

// ---------- restore (used here and on the first screen of a fresh install) ----------
export function RestoreForm({ onRestored }) {
  const { state, replaceAll } = useStore()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const restore = async () => {
    setBusy(true); setErr('')
    try {
      const key = await keyFor(input)
      const { data, updatedAt } = await pullBackup(key)
      replaceAll({ ...data, active: state.active, settings: { ...(data.settings || {}), syncCode: key, lastSyncAt: updatedAt } })
      onRestored && onRestored(updatedAt)
    } catch (e) {
      setErr(syncErrorText(e))
    } finally { setBusy(false) }
  }
  return (
    <div className="stack">
      <input className="input" type="password" placeholder="Your backup passphrase (or old sync code)" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="current-password" />
      <button className="btn primary block" onClick={restore} disabled={busy || input.trim().length < 8}>{busy ? 'Restoring…' : 'Restore my data'}</button>
      {err && <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>}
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
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [found, setFound] = useState(null) // existing backup found for this passphrase
  const [notConfigured, setNotConfigured] = useState(false)
  const setSettings = (patch) => update((s) => ({ settings: { ...(s.settings || {}), ...patch } }))

  const run = async (fn) => {
    setBusy(true); setMsg(''); setErr('')
    try { await fn() } catch (e) {
      setErr(syncErrorText(e))
      if (e?.message === 'not_configured') setNotConfigured(true)
    } finally { setBusy(false) }
  }

  const problem = pass ? passphraseProblem(pass) : ''
  const mismatch = pass2 && pass !== pass2

  const turnOn = () => run(async () => {
    const key = await codeFromPassphrase(pass)
    // Never overwrite a backup that already exists for this passphrase without asking
    try {
      const existing = await pullBackup(key)
      setFound({ key, ...existing })
      return
    } catch (e) {
      if (e?.message !== 'not_found') throw e
    }
    const at = await pushBackup(key, state)
    setSettings({ syncCode: key, lastSyncAt: at, syncMode: 'passphrase' })
    setPass(''); setPass2('')
    setMsg('Cloud backup is on. Remember your passphrase — it’s the only way to get your data back.')
  })

  const useFound = () => {
    replaceAll({ ...found.data, active: state.active, settings: { ...(found.data.settings || {}), syncCode: found.key, lastSyncAt: found.updatedAt, syncMode: 'passphrase' } })
    setFound(null); setPass(''); setPass2('')
    setMsg(`Restored your backup from ${fmtDateTime(found.updatedAt)}. Backup is on.`)
  }
  const overwrite = () => run(async () => {
    const at = await pushBackup(found.key, state)
    setSettings({ syncCode: found.key, lastSyncAt: at, syncMode: 'passphrase' })
    setFound(null); setPass(''); setPass2('')
    setMsg('Backup replaced with the data on this phone. Backup is on.')
  })

  const backupNow = () => run(async () => {
    const at = await pushBackup(code, state)
    setSettings({ lastSyncAt: at })
    setMsg('Backed up.')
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
            <div className="small accent" style={{ fontWeight: 650 }}>✓ Backup is on</div>
            <div className="muted small">{state.settings?.lastSyncAt ? `Last backup ${fmtDateTime(state.settings.lastSyncAt)}` : 'Not backed up yet'} · backs up automatically a few seconds after every change.</div>
            <div className="muted tiny" style={{ marginTop: 6 }}>
              {state.settings?.syncMode === 'passphrase' ? 'To get your data on a new phone or after reinstalling: open the app and tap “Restore my data” with your passphrase.' : <>Your sync code: <b style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{code}</b></>}
            </div>
          </div>
          <button className="btn block" onClick={backupNow} disabled={busy}>{busy ? 'Working…' : 'Back up now'}</button>
          <button className="btn ghost sm" onClick={() => setSettings({ syncCode: null, syncMode: null })}>Turn off on this phone</button>
        </>
      ) : found ? (
        <div className="card tight stack">
          <div className="h3">A backup already exists for this passphrase</div>
          <div className="muted small">Saved {fmtDateTime(found.updatedAt)} · {(found.data.workouts || []).length} workouts. Which data do you want to keep?</div>
          <button className="btn primary block" onClick={useFound} disabled={busy}>Use the backup (recommended)</button>
          <button className="btn block" onClick={overwrite} disabled={busy}>Replace it with this phone’s data</button>
          <button className="btn ghost sm" onClick={() => setFound(null)}>Cancel</button>
        </div>
      ) : (
        <div className="card tight stack">
          <div className="eyebrow">Choose a backup passphrase</div>
          <div className="muted tiny">Something only you would know and won’t forget — e.g. three or four words. It’s the key to your backup, so anyone who knows it could read your fitness data.</div>
          <input className="input" type="password" placeholder="Passphrase" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" />
          <input className="input" type="password" placeholder="Type it again" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" />
          {problem && <div className="tiny" style={{ color: 'var(--orange)' }}>{problem}</div>}
          {mismatch && <div className="tiny" style={{ color: 'var(--orange)' }}>The two don’t match yet.</div>}
          <button className="btn primary block" onClick={turnOn} disabled={busy || !pass || !!problem || pass !== pass2}>{busy ? 'Working…' : 'Turn on cloud backup'}</button>
        </div>
      )}

      {!code && !found && (
        <div className="card tight">
          <div className="eyebrow" style={{ marginBottom: 6 }}>New phone or reinstalled? Restore</div>
          <RestoreForm onRestored={(at) => setMsg(`Restored your backup from ${fmtDateTime(at)}.`)} />
        </div>
      )}

      {msg && <div className="small accent">{msg}</div>}
      {err && <div className="small" style={{ color: 'var(--orange)' }}>{err}</div>}

      {notConfigured && (
        <div className="card tight small">
          <b>Cloud storage isn’t connected yet.</b> In Vercel: project → <b>Storage</b> → create <b>Upstash for Redis</b> (free) → <b>Connect</b> to Workout-App → <b>Deployments</b> → latest → <b>⋯ Redeploy</b>.
        </div>
      )}
    </div>
  )
}
