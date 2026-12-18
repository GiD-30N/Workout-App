import { useEffect, useMemo, useRef, useState } from 'react'
import { beep } from '../lib/sound'
import { fmtDuration } from '../lib/date'
import { Icon, useTick } from './ui'
import { IPhoneStatus } from './IPhoneTimer'
import { useStore } from '../lib/store'
import { autoIPhoneTimer, AUTO_MIN_INTERVAL_PHASE } from '../lib/iphone'

// Bottom card for rest periods and timed holds.
// Uses an end timestamp, so it stays correct if the phone locks.
export function RestTimer({ timer, onFinish, onAdd, onSkip, onNeedSetup }) {
  useTick(250)
  const fired = useRef(false)
  const left = Math.max(0, (timer.endAt - Date.now()) / 1000)

  useEffect(() => {
    fired.current = false
  }, [timer.endAt])

  useEffect(() => {
    if (left <= 0 && !fired.current) {
      fired.current = true
      beep(timer.kind === 'hold' ? 2 : 3, timer.kind === 'hold' ? 660 : 880)
      onFinish()
    }
  })

  const pct = Math.min(100, (1 - left / timer.total) * 100)
  return (
    <div className={`timer ${timer.kind}`}>
      <div className="row between">
        <div>
          <div className="eyebrow" style={{ color: timer.kind === 'hold' ? 'var(--orange)' : 'var(--accent)' }}>
            {timer.kind === 'hold' ? 'Hold' : 'Rest'}
          </div>
          <div className="t">{fmtDuration(Math.ceil(left))}</div>
          <div className="muted tiny">{timer.label}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <IPhoneStatus sent={timer.iphone} onNeedSetup={onNeedSetup} />
          {timer.kind === 'rest' && <button className="btn sm" onClick={onAdd}>+15</button>}
          <button className="btn sm" onClick={onSkip}>{timer.kind === 'hold' ? 'Done' : 'Skip'}</button>
        </div>
      </div>
      <div className="ring"><i style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

function buildPhases(cfg) {
  const phases = [{ kind: 'ready', label: 'Get ready', dur: 5 }]
  for (let s = 0; s < cfg.sets; s++) {
    for (let r = 0; r < cfg.rounds; r++) {
      const tag = `${cfg.sets > 1 ? `Set ${s + 1} · ` : ''}${cfg.rounds > 1 ? `Round ${r + 1}/${cfg.rounds}` : ''}`
      phases.push({ kind: 'work', label: cfg.workLabel, tag, dur: cfg.work })
      if (cfg.rest > 0 && r < cfg.rounds - 1) phases.push({ kind: 'rest', label: cfg.restLabel, tag, dur: cfg.rest })
    }
    if (s < cfg.sets - 1 && cfg.setRest > 0) phases.push({ kind: 'rest', label: 'Rest between sets', tag: `After set ${s + 1}`, dur: cfg.setRest })
  }
  return phases
}

// Full-screen work/rest interval timer (intervals, 4×4, repeated sprints, runs)
export function IntervalTimer({ cfg, title, onClose, onComplete, onNeedSetup, saved, onSave }) {
  const phases = useMemo(() => buildPhases(cfg), [cfg])
  const total = phases.reduce((a, p) => a + p.dur, 0)
  // When `saved`/`onSave` are given (guided mode) the timer survives leaving the app
  const [localStart] = useState(() => Date.now())
  const [localPausedAt, setLocalPausedAt] = useState(null)
  const [localPausedMs, setLocalPausedMs] = useState(0)
  const startAt = saved?.startAt ?? localStart
  const pausedAt = saved ? saved.pausedAt : localPausedAt
  const pausedMs = saved ? saved.pausedMs || 0 : localPausedMs
  const setPausedAt = (v) => (onSave ? onSave({ pausedAt: v }) : setLocalPausedAt(v))
  const setPausedMs = (fn) => (onSave ? onSave({ pausedMs: fn(pausedMs) }) : setLocalPausedMs(fn))
  const lastIdx = useRef(-1)
  const [sentIdx, setSentIdx] = useState(null)
  const { state } = useStore()
  const iphoneOn = !!state.settings?.shortcutReady
  useTick(250)

  const now = pausedAt ?? Date.now()
  const elapsed = (now - startAt - pausedMs) / 1000
  let acc = 0
  let idx = phases.length
  for (let k = 0; k < phases.length; k++) {
    if (elapsed < acc + phases[k].dur) { idx = k; break }
    acc += phases[k].dur
  }
  const done = idx >= phases.length
  const cur = phases[Math.min(idx, phases.length - 1)]
  const left = done ? 0 : acc + cur.dur - elapsed

  useEffect(() => {
    if (idx !== lastIdx.current) {
      lastIdx.current = idx
      if (done) beep(3, 990)
      else {
        beep(1, phases[idx].kind === 'work' ? 990 : 660)
        // Hand long phases (4×4 rounds, set rests, runs) to the iPhone Clock automatically
        // Don't re-send a phase that was already handed over (e.g. after iOS reloads the app)
        const already = saved ? saved.sentIdx === idx : false
        if (!already && phases[idx].dur >= AUTO_MIN_INTERVAL_PHASE && phases[idx].kind !== 'ready' && !pausedAt && document.visibilityState === 'visible') {
          if (autoIPhoneTimer(state.settings, left)) {
            setSentIdx(idx)
            onSave && onSave({ sentIdx: idx })
          }
        } else if (already) setSentIdx(idx)
      }
    }
  }, [idx, done, phases, left, pausedAt, state.settings, saved, onSave])

  const togglePause = () => {
    if (pausedAt) {
      setPausedMs((m) => m + (Date.now() - pausedAt))
      setPausedAt(null)
    } else setPausedAt(Date.now())
  }

  return (
    <div className={`fullscreen ${done ? '' : cur.kind}`}>
      <div className="row between">
        <div>
          <div className="eyebrow">{title}</div>
          <div className="muted small">Total {fmtDuration(total)} · elapsed {fmtDuration(Math.min(elapsed, total))}</div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
        {done ? (
          <>
            <div className="h1 accent">Done</div>
            <div className="muted">Nice work. Walk it off.</div>
          </>
        ) : (
          <>
            <div className="eyebrow" style={{ color: cur.kind === 'work' ? 'var(--accent)' : cur.kind === 'rest' ? 'var(--blue)' : 'var(--muted)', fontSize: 14 }}>
              {cur.kind === 'work' ? 'Work' : cur.kind === 'rest' ? 'Rest' : 'Ready'}
            </div>
            <div className="giant">{fmtDuration(Math.ceil(left))}</div>
            <div className="h2" style={{ textAlign: 'center' }}>{cur.label}</div>
            {cur.tag && <div className="muted">{cur.tag}</div>}
            {pausedAt && <div className="chip accent">Paused</div>}
            <div style={{ marginTop: 10 }}>
              <IPhoneStatus sent={sentIdx === idx} onNeedSetup={onNeedSetup} />
            </div>
          </>
        )}
      </div>
      <div className="ring" style={{ marginBottom: 16 }}><i style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} /></div>
      {done ? (
        <button className="btn primary block" onClick={onComplete}>Mark complete</button>
      ) : (
        <div className="row">
          <button className="btn grow" onClick={togglePause}>{pausedAt ? 'Resume' : 'Pause'}</button>
          <button className="btn grow" onClick={onComplete}>Finish early</button>
        </div>
      )}
      <p className="muted tiny" style={{ textAlign: 'center', marginTop: 10 }}>
        {iphoneOn ? 'Each phase starts your iPhone timer automatically, so it rings even when locked. Come back to the app to start the next phase.' : 'The timer keeps counting if you leave the app.'}
      </p>
    </div>
  )
}
