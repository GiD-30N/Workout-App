import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { WARMUP, COOLDOWN } from '../data/sessions'
import { METRICS, TEST_FLOW, QUICK_TEST_FLOW, metricIssue } from '../data/tests'
import { fmtDuration, fmtRest } from '../lib/date'
import { beep, unlockAudio } from '../lib/sound'
import { autoIPhoneTimer } from '../lib/iphone'
import { Icon, Badge, useTick } from './ui'
import { IntervalTimer } from './Timers'
import { IPhoneStatus } from './IPhoneTimer'
import Icon3D from './Icons3D'
import ExerciseDemo from './ExerciseDemo'
import { LADDERS } from '../data/ladders'

// ---------- build the ordered list of steps for a session ----------
function warmSteps(list, section, listKey) {
  return list.map((w, k) => ({
    kind: w.secs ? 'timed' : 'reps', section, title: w.text, cue: w.cue, secs: w.secs, check: [listKey, k], demo: w.demo,
    sub: w.secs ? fmtRest(w.secs) : 'Tap Done when finished',
  }))
}

export function buildSteps(plan, isTest, quick = false) {
  const steps = []
  if (isTest) {
    for (const item of quick ? QUICK_TEST_FLOW : TEST_FLOW) {
      if (item === 'warmup') steps.push(...warmSteps(WARMUP, 'Warm-up', 'warmup'))
      else if (item === 'warmup-short') steps.push(...warmSteps(WARMUP.slice(0, 4), 'Warm-up', 'warmup'))
      else if (item === 'cooldown') steps.push(...warmSteps(plan?.cooldown || COOLDOWN, 'Cool-down', 'cooldown'))
      else if (item === 'cooldown-short') steps.push(...warmSteps(COOLDOWN.slice(0, 3), 'Cool-down', 'cooldown'))
      else {
        steps.push({ ...item, section: 'Test' })
        if (item.rest) steps.push({ kind: 'rest', section: 'Test', title: 'Rest — recover fully', secs: item.rest })
      }
    }
  } else {
    steps.push(...warmSteps(WARMUP, 'Warm-up', 'warmup'))
    plan.exercises.forEach((ex, ei) => {
      const section = `Exercise ${ei + 1} of ${plan.exercises.length}`
      const lastEx = ei === plan.exercises.length - 1
      if (ex.interval) {
        steps.push({ kind: 'interval', section, title: ex.name, sub: ex.dose, ex, key: `${ei}-0`, lib: ex.lib })
        return
      }
      for (let si = 0; si < ex.sets; si++) {
        const setLabel = ex.sets > 1 ? `Set ${si + 1} of ${ex.sets}` : ''
        if (ex.hold > 0) steps.push({ kind: 'hold', section, title: ex.name, setLabel, sub: ex.dose, secs: ex.hold, key: `${ei}-${si}`, ex, lib: ex.lib })
        else steps.push({ kind: 'reps', section, title: ex.name, setLabel, sub: ex.dose, key: `${ei}-${si}`, ex, lib: ex.lib })
        const lastSet = si === ex.sets - 1
        if (ex.rest > 0 && !(lastEx && lastSet)) {
          steps.push({ kind: 'rest', section, title: lastSet ? 'Rest — next exercise coming' : `Rest before set ${si + 2}`, secs: ex.rest })
        }
      }
    })
    steps.push(...warmSteps(plan?.cooldown || COOLDOWN, 'Cool-down', 'cooldown'))
  }
  steps.push({ kind: 'end', section: 'Done', title: 'Session complete' })
  return steps
}

// ---------- countdown (timed items, holds, rests) ----------
function Countdown({ step, stepIndex, autoStart, onDone, onNeedSetup }) {
  // Timer state is saved with the workout (state.active.timer), so leaving the app,
  // locking the phone or iOS reloading the page never resets it.
  const { state, update } = useStore()
  const saved = state.active?.timer?.step === stepIndex ? state.active.timer : null
  const endAt = saved?.endAt ?? null
  const pausedLeft = saved?.pausedLeft ?? null
  const total = saved?.total ?? step.secs
  const sent = !!saved?.sent
  const fired = useRef(false)
  useTick(250, !!endAt)

  const setTimer = (t) => update((s) => ({ active: s.active ? { ...s.active, timer: t ? { step: stepIndex, ...t } : null } : s.active }))

  const start = (secs = step.secs) => {
    unlockAudio()
    // Every timer goes to the iPhone Clock (if set up), so it rings even when locked
    const handed = autoIPhoneTimer(state.settings, secs, step.kind === 'rest' ? 'rest' : '')
    setTimer({ endAt: Date.now() + secs * 1000, pausedLeft: null, total: secs, sent: handed })
  }

  useEffect(() => {
    if (autoStart && !saved) start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const left = pausedLeft ?? (endAt ? Math.max(0, (endAt - Date.now()) / 1000) : step.secs)

  useEffect(() => {
    if (endAt && pausedLeft == null && left <= 0 && !fired.current) {
      fired.current = true
      beep(step.kind === 'rest' ? 3 : 2, step.kind === 'rest' ? 880 : 660)
      onDone()
    }
  })

  const pct = Math.min(100, (1 - left / total) * 100)
  const color = step.kind === 'rest' ? 'var(--blue)' : step.kind === 'hold' ? 'var(--orange)' : 'var(--accent)'

  return (
    <>
      <div className="giant" style={{ fontSize: 80, color: endAt ? 'var(--text)' : 'var(--muted)' }}>{fmtDuration(Math.ceil(left))}</div>
      <div className="ring" style={{ margin: '14px 0 18px' }}><i style={{ width: `${pct}%`, background: color }} /></div>
      {!endAt ? (
        <button className="btn primary block" style={{ height: 60, fontSize: 18 }} onClick={() => start()}>
          <Icon name="play" size={20} /> Start
        </button>
      ) : (
        <div className="row">
          <button className="btn grow" onClick={() => {
            if (pausedLeft != null) setTimer({ ...saved, endAt: Date.now() + pausedLeft * 1000, pausedLeft: null })
            else setTimer({ ...saved, pausedLeft: left })
          }}>{pausedLeft != null ? 'Resume' : 'Pause'}</button>
          {step.kind === 'rest' && (
            <button className="btn grow" onClick={() => setTimer({ ...saved, endAt: endAt + 15000, total: total + 15 })}>+15 s</button>
          )}
          <IPhoneStatus sent={sent} onNeedSetup={onNeedSetup} />
        </div>
      )}
    </>
  )
}

// ---------- count-up stopwatch (test holds and run) ----------
const toMmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

function Stopwatch({ step, value, onValue }) {
  const [startAt, setStartAt] = useState(null)
  const [stopped, setStopped] = useState(null)
  useTick(200, !!startAt && stopped == null)
  const secs = startAt ? ((stopped ?? Date.now()) - startAt) / 1000 : 0
  return (
    <>
      <div className="giant" style={{ fontSize: 88, color: startAt ? 'var(--text)' : 'var(--muted)' }}>{fmtDuration(Math.floor(secs))}</div>
      {!startAt && <button className="btn primary block" style={{ height: 60, fontSize: 18, marginTop: 14 }} onClick={() => { unlockAudio(); setStartAt(Date.now()) }}><Icon name="play" size={20} /> Start</button>}
      {startAt && stopped == null && (
        <button className="btn block" style={{ height: 60, fontSize: 18, marginTop: 14, borderColor: 'var(--orange)', color: 'var(--orange)' }} onClick={() => {
          const now = Date.now()
          setStopped(now)
          const s = (now - startAt) / 1000
          onValue(step.format === 'mmss' ? toMmss(s) : String(Math.round(s)))
          beep(1, 660)
        }}>Stop</button>
      )}
      {(stopped != null || value) && (
        <div className="row" style={{ marginTop: 14 }}>
          <span className="muted small grow">Result ({step.format === 'mmss' ? 'min:s' : 'seconds'}) — edit if needed</span>
          <input className="cell-input" style={{ width: 110 }} value={value} onChange={(e) => onValue(e.target.value)} />
        </div>
      )}
    </>
  )
}

// ---------- personal level line + easier / harder ----------
function LevelLine({ ex, onChange }) {
  return (
    <div className="level-line">
      <div className="level-dots">
        {Array.from({ length: ex.levels }).map((_, k) => <i key={k} className={k <= ex.level ? 'on' : ''} />)}
        <span className="tiny muted" style={{ marginLeft: 6 }}>Level {ex.level + 1} of {ex.levels}</span>
      </div>
      <div className="tiny muted" style={{ margin: '2px 0 6px' }}>{ex.why}</div>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn sm" disabled={ex.level === 0} onClick={() => onChange && onChange(ex.ladder, -1)}>Easier</button>
        <button className="btn sm" disabled={ex.level >= ex.levels - 1} onClick={() => onChange && onChange(ex.ladder, 1)}>Harder</button>
      </div>
    </div>
  )
}

// ---------- reps you actually did (drives automatic level changes) ----------
function RepCounter({ step, active, workouts, onDone }) {
  const ex = step.ex
  const initial = (() => {
    const [ei, si] = step.key.split('-').map(Number)
    const prev = active.reps?.[`${ei}-${si - 1}`]
    if (prev != null) return prev
    for (let k = workouts.length - 1; k >= 0; k--) {
      const p = workouts[k].perf?.[ex.ladder]
      if (p && p.idx === ex.level && p.reps?.length) return p.reps[Math.min(si, p.reps.length - 1)]
    }
    return ex.min
  })()
  const [n, setN] = useState(initial)
  const inRange = n >= ex.max ? 'top' : n < ex.min ? 'low' : 'mid'
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ justifyContent: 'center', gap: 18 }}>
        <button className="icon-btn" style={{ width: 54, height: 54, fontSize: 26 }} onClick={() => setN((v) => Math.max(0, v - 1))} aria-label="One fewer">−</button>
        <div style={{ textAlign: 'center', minWidth: 90 }}>
          <div className="giant" style={{ fontSize: 64 }}>{n}</div>
          <div className="tiny muted">reps done · target {ex.min}–{ex.max}</div>
        </div>
        <button className="icon-btn" style={{ width: 54, height: 54, fontSize: 26 }} onClick={() => setN((v) => v + 1)} aria-label="One more">+</button>
      </div>
      <div className="tiny" style={{ textAlign: 'center', color: inRange === 'top' ? 'var(--accent)' : inRange === 'low' ? 'var(--orange)' : 'var(--muted)' }}>
        {inRange === 'top' ? 'Top of the range — keep this up and you’ll move up a level' : inRange === 'low' ? 'Below the range — that’s fine, log it honestly' : 'In the range — aim for the top number'}
      </div>
      <button className="btn primary block" style={{ height: 60, fontSize: 18 }} onClick={() => onDone(n)}>
        <Icon name="check" size={22} stroke={3} /> Done — {n} reps
      </button>
    </div>
  )
}

// ---------- the player ----------
export default function GuidedPlayer({ plan, isTest, point, onOpenLib, onFinish, onNeedSetup, onLevel }) {
  const { state, update } = useStore()
  const active = state.active
  const steps = useMemo(() => buildSteps(plan, isTest, !!active?.quick), [plan, isTest, active?.quick])
  const i = Math.min(active.step || 0, steps.length - 1)
  const step = steps[i]
  const interval = state.active?.interval?.step === i
  const setIntervalOpen = (on) => patch(() => ({ interval: on ? { step: i, startAt: Date.now(), pausedAt: null, pausedMs: 0 } : null }))
  const testVals = (isTest && state.tests[point]) || {}

  const patch = (fn) => update((s) => ({ active: { ...s.active, ...fn(s.active) } }))
  const go = (n) => patch(() => ({ step: Math.max(0, Math.min(steps.length - 1, n)), timer: null }))

  const complete = (reps) => {
    patch((a) => {
      const next = { step: i + 1, timer: null }
      if (reps != null && step.key) next.reps = { ...(a.reps || {}), [step.key]: reps }
      if (step.key) next.done = { ...(a.done || {}), [step.key]: new Date().toISOString() }
      if (step.check) {
        const [list, k] = step.check
        const arr = [...((a.checks && a.checks[list]) || [])]
        arr[k] = true
        next.checks = { ...(a.checks || {}), [list]: arr }
      }
      return next
    })
  }

  const setTest = (id, v) =>
    update((s) => ({ tests: { ...s.tests, [point]: { ...(s.tests[point] || {}), [id]: v, _at: new Date().toISOString() } } }))

  // what's next (skip rests)
  const nextReal = steps.slice(i + 1).find((s) => s.kind !== 'rest')
  const progress = (i / (steps.length - 1)) * 100

  const header = (
    <div className="row between" style={{ marginBottom: 10 }}>
      <span className="eyebrow" style={{ color: step.kind === 'rest' ? 'var(--blue)' : 'var(--accent)' }}>
        {step.kind === 'rest' ? 'Rest' : step.section}
      </span>
      <span className="muted tiny">Step {i + 1} / {steps.length}</span>
    </div>
  )

  let body
  switch (step.kind) {
    case 'timed':
    case 'hold':
    case 'rest':
      body = (
        <Countdown key={i} step={step} stepIndex={i} autoStart={step.kind === 'rest'} onNeedSetup={onNeedSetup} onDone={() => (step.kind === 'rest' ? go(i + 1) : complete())} />
      )
      break
    case 'reps':
      body = step.ex?.ladder ? (
        <RepCounter key={i} step={step} active={active} workouts={state.workouts} onDone={(n) => { unlockAudio(); complete(n) }} />
      ) : (
        <button className="btn primary block" style={{ height: 64, fontSize: 19, marginTop: 6 }} onClick={() => { unlockAudio(); complete() }}>
          <Icon name="check" size={22} stroke={3} /> Done
        </button>
      )
      break
    case 'interval':
      body = (
        <button className="btn primary block" style={{ height: 64, fontSize: 19 }} onClick={() => { unlockAudio(); setIntervalOpen(true) }}>
          <Icon name="play" size={20} /> Start interval timer
        </button>
      )
      break
    case 'info':
      body = (
        <>
          <p style={{ marginTop: 0 }}>{step.body}</p>
          <button className="btn primary block" onClick={() => go(i + 1)}>Got it — start</button>
        </>
      )
      break
    case 'measure':
      body = (
        <div className="stack" style={{ gap: 8 }}>
          {step.ids.map((id) => {
            const m = METRICS.find((x) => x.id === id)
            return (
              <div className="row" key={id}>
                <span className="small grow">{m.label} <span className="muted tiny">({m.unit})</span>{metricIssue(id, testVals[id]) && <span className="tiny warn-text" style={{ display: 'block' }}>{metricIssue(id, testVals[id])}</span>}</span>
                <input className={`cell-input ${metricIssue(id, testVals[id]) ? 'warn' : ''}`} style={{ width: 100 }} inputMode="decimal" value={testVals[id] ?? ''} onChange={(e) => setTest(id, e.target.value)} />
              </div>
            )
          })}
          <button className="btn primary block" style={{ marginTop: 6 }} onClick={() => go(i + 1)}>Next</button>
        </div>
      )
      break
    case 'maxreps':
    case 'input':
      body = (
        <div className="stack">
          <div className="row">
            <span className="small grow">{step.kind === 'maxreps' ? 'How many clean reps?' : `Result (${METRICS.find((m) => m.id === step.id)?.unit})`}</span>
            <input className={`cell-input ${metricIssue(step.id, testVals[step.id]) ? 'warn' : ''}`} style={{ width: 110, height: 48, fontSize: 20 }} inputMode="decimal" placeholder={step.placeholder || '0'}
              value={testVals[step.id] ?? ''} onChange={(e) => setTest(step.id, e.target.value)} />
          </div>
          {metricIssue(step.id, testVals[step.id]) && <div className="tiny warn-text">{metricIssue(step.id, testVals[step.id])}</div>}
          <button className="btn primary block" onClick={() => go(i + 1)} disabled={!testVals[step.id] || !!metricIssue(step.id, testVals[step.id])}>Save &amp; next</button>
        </div>
      )
      break
    case 'stopwatch':
      body = (
        <>
          <Stopwatch key={i} step={step} value={testVals[step.id] ?? ''} onValue={(v) => setTest(step.id, v)} />
          <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => go(i + 1)} disabled={!testVals[step.id]}>Save &amp; next</button>
        </>
      )
      break
    case 'end':
      body = (
        <div style={{ textAlign: 'center' }}>
          <Icon3D name="target" size={84} />
          <p className="muted">{isTest ? 'Results saved — see them in Progress → Tests.' : 'Every step done. Save it to your log.'}</p>
          {isTest && point === 'd0' && state.levels && (
            <div className="card tight" style={{ textAlign: 'left', marginBottom: 12 }}>
              <div className="eyebrow accent" style={{ marginBottom: 6 }}>Your starting levels</div>
              {Object.entries(LADDERS).map(([id, l]) => {
                const lv = state.levels[id]
                if (!lv) return null
                return (
                  <div key={id} className="row between small" style={{ padding: '3px 0' }}>
                    <span className="muted">{l.label}</span>
                    <span style={{ textAlign: 'right' }}><b>{l.steps[lv.idx].name}</b> <span className="muted tiny">({lv.idx + 1}/{l.steps.length})</span></span>
                  </div>
                )
              })}
              <div className="muted tiny" style={{ marginTop: 6 }}>Log your reps in each workout and these move up as you get stronger.</div>
            </div>
          )}
          <button className="btn primary block" onClick={onFinish}>Finish &amp; save</button>
        </div>
      )
      break
    default:
      body = null
  }

  return (
    <div className="stack">
      <div className="progress"><i style={{ width: `${progress}%` }} /></div>

      <div className="card" style={{ padding: 20, borderColor: step.kind === 'rest' ? 'rgba(92,200,255,0.4)' : 'var(--line)' }}>
        {header}
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            {step.ex && <div style={{ marginBottom: 6 }}><Badge type={step.ex.type} /></div>}
            <div className="h2" style={{ fontSize: 28 }}>{step.title}</div>
            {step.setLabel && <div className="h3 accent" style={{ marginTop: 2 }}>{step.setLabel}</div>}
            {step.sub && step.kind !== 'rest' && <div className="small accent" style={{ fontWeight: 600 }}>{step.sub}</div>}
            {step.cue && <div className="muted small" style={{ marginTop: 4 }}>{step.cue}</div>}
            {step.body && step.kind !== 'info' && <div className="muted small" style={{ marginTop: 4 }}>{step.body}</div>}
            {step.ex?.ladder && step.kind !== 'rest' && <LevelLine ex={step.ex} onChange={onLevel} />}
          </div>
          {step.lib && <button className="icon-btn" onClick={() => onOpenLib(step.lib)} aria-label="How to"><Icon name="info" size={20} /></button>}
        </div>
        <div style={{ marginTop: 18 }}>{body}</div>
        {(step.lib || step.demo) && step.kind !== 'rest' && <ExerciseDemo key={step.lib || step.demo} lib={step.lib || step.demo} name={step.title} />}
      </div>

      {step.kind !== 'end' && (
        <div className="row">
          <button className="btn grow" onClick={() => go(i - 1)} disabled={i === 0}><Icon name="back" size={18} /> Back</button>
          <button className="btn grow" onClick={() => go(i + 1)}>Skip <Icon name="chevron" size={18} /></button>
        </div>
      )}

      {nextReal && step.kind !== 'end' && (
        <div className="card tight row">
          <span className="eyebrow">Up next</span>
          <span className="small grow" style={{ textAlign: 'right' }}>{nextReal.title}{nextReal.setLabel ? ` · ${nextReal.setLabel}` : ''}</span>
        </div>
      )}

      {interval && (
        <IntervalTimer
          cfg={step.ex.interval}
          title={step.title}
          onClose={() => setIntervalOpen(false)}
          saved={state.active.interval}
          onSave={(t) => patch((a) => ({ interval: { ...a.interval, ...t } }))}
          onComplete={() => { patch(() => ({ interval: null })); complete() }}
          onNeedSetup={onNeedSetup}
        />
      )}
    </div>
  )
}
