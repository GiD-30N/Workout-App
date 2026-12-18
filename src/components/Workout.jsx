import { useState } from 'react'
import { useStore } from '../lib/store'
import { buildSession } from '../lib/programme'
import { WARMUP, COOLDOWN } from '../data/sessions'
import { TEST_POINTS } from '../data/tests'
import { fmtDuration, fmtTime, fmtRest } from '../lib/date'
import { unlockAudio } from '../lib/sound'
import { autoIPhoneTimer } from '../lib/iphone'
import { IPhoneNote } from './IPhoneNote'
import { Icon, Badge, Sheet, useTick } from './ui'
import { RestTimer, IntervalTimer } from './Timers'
import TestForm from './TestForm'
import { IPhoneTimerSetup } from './IPhoneTimer'
import GuidedPlayer from './GuidedPlayer'
import { useWakeLock, wakeLockSupported } from '../lib/wakelock'
import { applyPerformance, manualChange } from '../lib/levels'

function Checklist({ title, items, checks = [], onToggle }) {
  const [open, setOpen] = useState(true)
  const doneCount = checks.filter(Boolean).length
  return (
    <div className="card">
      <button className="row between" style={{ width: '100%' }} onClick={() => setOpen(!open)}>
        <span className="h3">{title}</span>
        <span className="muted small">{doneCount}/{items.length} {open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div style={{ marginTop: 6 }}>
          {items.map((it, k) => (
            <button key={k} className="checkrow" onClick={() => onToggle(k)}>
              <span className={`checkbox ${checks[k] ? 'on' : ''}`}>{checks[k] && <Icon name="check" size={14} stroke={3} />}</span>
              <span className={`small ${checks[k] ? 'muted' : ''}`}>{it.text}{it.secs ? ` — ${fmtRest(it.secs)}` : ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Workout({ onOpenLib, onExit }) {
  const { state, update } = useStore()
  const active = state.active
  const [timer, setTimer] = useState(null)
  const [interval, setIntervalCfg] = useState(null)
  const [finishing, setFinishing] = useState(false)
  const [energy, setEnergy] = useState(3)
  const [notes, setNotes] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [setup, setSetup] = useState(false)
  useTick(1000)
  useWakeLock(!!active)

  if (!active) return null
  const isTest = active.sessionId === 'test'
  const plan = isTest ? null : buildSession(active.sessionId, active.week, state.levels, state.profile, { foundation: active.foundation })
  const elapsed = (Date.now() - new Date(active.startedAt)) / 1000
  const done = active.done || {}
  const guided = active.view !== 'list'

  const setsTotal = plan ? plan.exercises.reduce((a, e) => a + e.sets, 0) : 0
  const setsDone = Object.keys(done).length

  const patchActive = (fn) => update((s) => ({ active: { ...s.active, ...fn(s.active) } }))
  const mark = (key, on = true) =>
    patchActive((a) => {
      const d = { ...(a.done || {}) }
      if (on) d[key] = new Date().toISOString()
      else delete d[key]
      return { done: d }
    })

  const startRest = (ex) => {
    if (ex.rest > 0) {
      const sent = autoIPhoneTimer(state.settings, ex.rest, 'rest')
      setTimer({ kind: 'rest', endAt: Date.now() + ex.rest * 1000, total: ex.rest, label: `After ${ex.name}`, iphone: sent })
    }
    else setTimer(null)
  }

  const tapSet = (ex, ei, si) => {
    unlockAudio()
    const key = `${ei}-${si}`
    if (done[key]) return mark(key, false)
    if (ex.interval) return setIntervalCfg({ cfg: ex.interval, title: ex.name, key })
    if (ex.hold > 0) {
      const sent = autoIPhoneTimer(state.settings, ex.hold)
      setTimer({ kind: 'hold', endAt: Date.now() + ex.hold * 1000, total: ex.hold, label: `${ex.name} — set ${si + 1}`, key, ex, iphone: sent })
      return
    }
    mark(key)
    startRest(ex)
  }

  const onTimerFinish = () => {
    if (timer?.kind === 'hold') {
      mark(timer.key)
      startRest(timer.ex)
    } else setTimer(null)
  }

  const toggleCheck = (list, k) =>
    patchActive((a) => {
      const arr = [...((a.checks && a.checks[list]) || [])]
      arr[k] = !arr[k]
      return { checks: { ...(a.checks || {}), [list]: arr } }
    })

  const finish = () => {
    const endedAt = new Date().toISOString()
    const title = isTest ? `${TEST_POINTS.find((p) => p.id === active.point)?.label} test` : `${plan.title} · ${plan.subtitle}`
    const rec = {
      id: active.startedAt,
      sessionId: active.sessionId,
      point: active.point || null,
      quick: active.quick || null,
      title,
      week: active.week,
      foundation: active.foundation || null,
      phase: plan?.phase ?? null,
      startedAt: active.startedAt,
      endedAt,
      durationSec: Math.round((new Date(endedAt) - new Date(active.startedAt)) / 1000),
      setsDone,
      setsTotal,
      energy,
      notes,
      setLog: done,
    }
    // Performance on each personal-level exercise → automatic level changes
    const perf = {}
    if (plan) {
      plan.exercises.forEach((ex, ei) => {
        if (!ex.ladder || ex.foundation) return // foundation reps don't move your levels
        const keys = Array.from({ length: ex.sets }, (_, si) => `${ei}-${si}`)
        perf[ex.ladder] = {
          idx: ex.level, sets: ex.sets, min: ex.min, max: ex.max, hold: !!ex.hold,
          reps: keys.map((k) => active.reps?.[k]).filter((r) => r != null),
          done: keys.filter((k) => done[k]).length,
        }
      })
      rec.perf = perf
    }
    update((s) => {
      const { levels, news } = applyPerformance(s.levels || {}, perf)
      return { workouts: [...s.workouts, rec], active: null, levels, levelNews: news.length ? { at: endedAt, items: news } : s.levelNews }
    })
    onExit()
  }

  const discard = () => {
    update(() => ({ active: null }))
    onExit()
  }

  return (
    <div className="screen" style={{ paddingBottom: timer ? 190 : 'calc(var(--safe-bottom) + 40px)' }}>
      <div className="wk-head">
        <div className="row between">
          <div className="grow">
            <div className="eyebrow">{isTest ? 'Test session' : `Week ${active.week} · Phase ${plan.phase}`}</div>
            <div className="h2">{isTest ? TEST_POINTS.find((p) => p.id === active.point)?.label + ' test' : `${plan.title} · ${plan.subtitle}`}</div>
            <div className="muted tiny">Started {fmtTime(active.startedAt)}{!isTest && ` · ${setsDone}/${setsTotal} sets`}{wakeLockSupported() && ' · screen stays on'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="clock">{fmtDuration(elapsed)}</div>
            <div className="muted tiny">elapsed</div>
          </div>
        </div>
        {!isTest && <div className="progress" style={{ marginTop: 10 }}><i style={{ width: `${setsTotal ? (setsDone / setsTotal) * 100 : 0}%` }} /></div>}
      </div>

      <div className="seg" style={{ marginBottom: 14 }}>
        <button className={guided ? 'on' : ''} onClick={() => patchActive(() => ({ view: 'guided' }))}>Guided</button>
        <button className={!guided ? 'on' : ''} onClick={() => patchActive(() => ({ view: 'list' }))}>Full list</button>
      </div>

      {guided ? (
        <div className="stack">
          <GuidedPlayer plan={plan} isTest={isTest} point={active.point} onOpenLib={onOpenLib} onFinish={() => setFinishing(true)} onNeedSetup={() => setSetup(true)} onLevel={(id, d) => update((s) => ({ levels: manualChange(s.levels || {}, id, d) }))} />
          <div className="row" style={{ marginTop: 6 }}>
            <button className="btn ghost grow" onClick={() => setFinishing(true)}>Finish now</button>
            <button className="btn ghost grow" onClick={onExit}>Minimise</button>
            {confirmDiscard ? (
              <button className="btn danger grow" onClick={discard}>Confirm</button>
            ) : (
              <button className="btn ghost danger grow" onClick={() => setConfirmDiscard(true)}>Discard</button>
            )}
          </div>
        </div>
      ) : (
      <div className="stack">
        <Checklist title="Warm-up · 10 min" items={WARMUP} checks={active.checks?.warmup} onToggle={(k) => toggleCheck('warmup', k)} />

        {plan?.intro && <div className="card tight small muted">{plan.intro}</div>}
        {plan?.lighter && <div className="card tight small"><b className="accent">Lighter test week:</b> sets are already reduced to 2/3.</div>}

        {isTest ? (
          <>
            <div className="card tight small muted">Do the tests fresh, in this order, after the warm-up. Values save as you type.</div>
            <TestForm point={active.point} />
          </>
        ) : (
          plan.exercises.map((ex, ei) => {
            const exDone = Array.from({ length: ex.sets }).every((_, si) => done[`${ei}-${si}`])
            return (
              <div className={`card ex ${exDone ? 'complete' : ''}`} key={ei}>
                <div className="row between" style={{ alignItems: 'flex-start' }}>
                  <div className="grow">
                    <div className="row wrap" style={{ gap: 6, marginBottom: 4 }}>
                      <span className="muted tiny">{ei + 1}</span>
                      <Badge type={ex.type} />
                    </div>
                    <div className="h3" style={{ fontSize: 17 }}>{ex.name}</div>
                    <div className="small accent" style={{ fontWeight: 600 }}>{ex.dose}</div>
                    <div className="muted tiny">
                      {ex.rest > 0 && `Rest ${fmtRest(ex.rest)}`}
                      {ex.hold > 0 && ` · ${ex.hold} s hold timer`}
                    </div>
                  </div>
                  <button className="icon-btn" onClick={() => onOpenLib(ex.lib)} aria-label="How to"><Icon name="info" size={20} /></button>
                </div>
                <div className="sets">
                  {ex.interval ? (
                    <button className={`set ${done[`${ei}-0`] ? 'done' : ''}`} style={{ flex: 1 }} onClick={() => tapSet(ex, ei, 0)}>
                      {done[`${ei}-0`] ? <><Icon name="check" size={16} stroke={3} /> Done</> : <><Icon name="play" size={16} /> Start timer</>}
                    </button>
                  ) : (
                    Array.from({ length: ex.sets }).map((_, si) => {
                      const k = `${ei}-${si}`
                      return (
                        <button key={si} className={`set ${done[k] ? 'done' : ''}`} onClick={() => tapSet(ex, ei, si)}>
                          {done[k] ? <Icon name="check" size={16} stroke={3} /> : ex.hold > 0 ? <Icon name="clock" size={15} /> : null}
                          {ex.sets > 1 ? `Set ${si + 1}` : 'Done'}
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })
        )}

        <Checklist title="Cool-down · 5–8 min" items={plan?.cooldown || COOLDOWN} checks={active.checks?.cooldown} onToggle={(k) => toggleCheck('cooldown', k)} />

        <button className="btn primary block" onClick={() => setFinishing(true)}>{isTest ? 'Finish test' : 'Finish workout'}</button>
        {confirmDiscard ? (
          <div className="row">
            <button className="btn grow" onClick={() => setConfirmDiscard(false)}>Keep going</button>
            <button className="btn danger grow" onClick={discard}>Yes, discard</button>
          </div>
        ) : (
          <div className="row">
            <button className="btn ghost grow" onClick={onExit}>Minimise</button>
            <button className="btn ghost danger grow" onClick={() => setConfirmDiscard(true)}>Discard</button>
          </div>
        )}
      </div>
      )}

      {timer && (
        <RestTimer
          timer={timer}
          onFinish={onTimerFinish}
          onSkip={onTimerFinish}
          onAdd={() => setTimer((t) => ({ ...t, endAt: t.endAt + 15000, total: t.total + 15, iphone: false }))}
          onNeedSetup={() => setSetup(true)}
        />
      )}
      {interval && (
        <IntervalTimer
          cfg={interval.cfg}
          title={interval.title}
          onClose={() => setIntervalCfg(null)}
          onComplete={() => { mark(interval.key); setIntervalCfg(null) }}
          onNeedSetup={() => setSetup(true)}
        />
      )}
      {setup && (
        <div style={{ position: 'relative', zIndex: 70 }}>
          <Sheet onClose={() => setSetup(false)}>
            <IPhoneTimerSetup />
          </Sheet>
        </div>
      )}
      {active && <IPhoneNote />}
      {finishing && (
        <Sheet onClose={() => setFinishing(false)}>
          <div className="h2">{isTest ? 'Finish test' : 'Finish workout'}</div>
          <p className="muted small">
            {fmtTime(active.startedAt)} → {fmtTime(new Date().toISOString())} · {fmtDuration(elapsed)}
            {!isTest && ` · ${setsDone}/${setsTotal} sets`}
          </p>
          <div className="eyebrow" style={{ margin: '14px 0 8px' }}>Energy level</div>
          <div className="seg">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} className={energy === n ? 'on' : ''} onClick={() => setEnergy(n)}>{n}</button>
            ))}
          </div>
          <div className="row between tiny muted" style={{ marginTop: 4 }}><span>Drained</span><span>Excellent</span></div>
          <div className="eyebrow" style={{ margin: '14px 0 8px' }}>Notes</div>
          <textarea className="input" placeholder="Pain, wins, variations used…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button className="btn primary block" style={{ marginTop: 16 }} onClick={finish}>{isTest ? 'Save test' : 'Save workout'}</button>
        </Sheet>
      )}
    </div>
  )
}
