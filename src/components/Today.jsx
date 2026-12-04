import { useState } from 'react'
import { useStore } from '../lib/store'
import { dayPlan, buildSession, testPointForWeek, workoutsInWeek, TOTAL_WEEKS, weekSessions, scheduleOf, FOUNDATION_WEEKS, isTraining } from '../lib/programme'
import { SESSIONS, PHASES } from '../data/sessions'
import { TEST_POINTS } from '../data/tests'
import { fmtDate, fmtDuration, mondayOf } from '../lib/date'
import { unlockAudio } from '../lib/sound'
import { Icon, Sheet, Badge, useTick } from './ui'
import Icon3D from './Icons3D'

const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0]
const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Today({ onStartWorkout, onResume, onGo }) {
  const { state, update } = useStore()
  const [preview, setPreview] = useState(null)
  const [swap, setSwap] = useState(false)
  const [match, setMatch] = useState(false)
  const [matchMin, setMatchMin] = useState('90')
  useTick(30000)

  const now = new Date()
  const plan = dayPlan(state.startDate, now, state.profile)
  const found = plan.status === 'active' ? plan.foundation : null
  const active = state.active

  const start = (sessionId, extra = {}) => {
    unlockAudio()
    const week = plan.status === 'active' ? plan.week : 1
    update(() => ({ active: { sessionId, week, foundation: found || null, startedAt: new Date().toISOString(), done: {}, checks: {}, ...extra } }))
    onStartWorkout()
  }

  const logMatch = () => {
    const mins = Math.max(1, parseInt(matchMin, 10) || 90)
    const end = new Date()
    const startAt = new Date(end - mins * 60000)
    const rec = {
      id: startAt.toISOString(), sessionId: 'match', title: 'Football match', week: plan.week ?? null, phase: plan.phase ?? null,
      startedAt: startAt.toISOString(), endedAt: end.toISOString(), durationSec: mins * 60, setsDone: 0, setsTotal: 0, energy: null, notes: '',
    }
    update((s) => ({ workouts: [...s.workouts, rec] }))
    setMatch(false)
  }

  // which weekdays this week have a logged workout
  const weekDone = new Set()
  const thisMonday = mondayOf(now)
  state.workouts.filter(isTraining).forEach((w) => {
    const d = new Date(w.startedAt)
    if (mondayOf(d).getTime() === thisMonday.getTime()) weekDone.add(d.getDay())
  })
  const todayDone = state.workouts.some((w) => new Date(w.startedAt).toDateString() === now.toDateString() && isTraining(w))
  const d0Empty = !state.tests.d0 || Object.keys(state.tests.d0).filter((k) => k !== '_at').length === 0

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">{state.profile?.name ? `${now.getHours() < 12 ? 'Morning' : now.getHours() < 17 ? 'Afternoon' : 'Evening'}, ${state.profile.name} · ` : ''}{fmtDate(now.toISOString(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <div className="h1">Today</div>
        </div>
        {plan.status === 'active' && <span className="chip accent">{found ? `Starter ${found}/${FOUNDATION_WEEKS}` : `Week ${plan.week}/${TOTAL_WEEKS}`}</span>}
      </div>

      {active && (
        <button className="card tap" style={{ borderColor: 'var(--accent)', marginBottom: 14 }} onClick={onResume}>
          <div className="row between">
            <div>
              <div className="eyebrow accent">Workout in progress</div>
              <div className="h3">{active.sessionId === 'test' ? 'Test session' : `${SESSIONS[active.sessionId]?.title} · ${SESSIONS[active.sessionId]?.subtitle}`}</div>
              <div className="muted small">{fmtDuration((Date.now() - new Date(active.startedAt)) / 1000)} elapsed — tap to resume</div>
            </div>
            <Icon name="chevron" />
          </div>
        </button>
      )}

      {plan.status === 'upcoming' && (
        <div className="hero">
          <Icon3D name="calendar" size={54} style={{ float: 'right' }} />
          <div className="eyebrow">Programme starts</div>
          <div className="big">In {plan.daysUntil} day{plan.daysUntil > 1 ? 's' : ''}</div>
          {d0Empty ? (
            <>
              <div className="muted">Week 1 begins {fmtDate(state.startDate + 'T00:00')}. Use the time to do your Day 0 test.</div>
              <TestButtons start={start} disabled={!!active} beginner={state.profile?.level === 'new'} />
            </>
          ) : (
            <>
              <div className="muted">Day 0 test done ✓ Your exercises are set to your level. Week 1 begins {fmtDate(state.startDate + 'T00:00')}.</div>
              <button className="btn block" style={{ marginTop: 16 }} onClick={() => setPreview(weekSessions(state.profile, null).find((x) => x !== 'rest'))}>Preview your first session</button>
            </>
          )}
        </div>
      )}

      {plan.status === 'complete' && (
        <div className="hero">
          <Icon3D name="target" size={54} style={{ float: 'right' }} />
          <div className="eyebrow">12 weeks done</div>
          <div className="big">Complete</div>
          <div className="muted">Check your Week 12 results in Progress. Next: one easy week, then run Phases 2–3 again with your new numbers.</div>
          <button className="btn primary block" style={{ marginTop: 16 }} onClick={() => onGo('progress')}>See progress</button>
        </div>
      )}

      {plan.status === 'active' && (() => {
        const sid = plan.sessionId
        if (sid === 'test') {
          const point = testPointForWeek(plan.week)
          const label = TEST_POINTS.find((p) => p.id === point)?.label
          return (
            <div className="hero">
              <Icon3D name="stopwatch" size={54} style={{ float: 'right' }} />
              <div className="eyebrow">Week {plan.week} · Test day</div>
              <div className="big">{label} test</div>
              <div className="sub">Measure your progress</div>
              <p className="muted small">Warm up, then re-take the Day 0 tests in the same order and conditions. Targets are shown for each.</p>
              <button className="btn primary block" onClick={() => start('test', { point })} disabled={!!active}>
                <Icon name="play" size={18} /> Start test session
              </button>
            </div>
          )
        }
        const s = buildSession(sid, plan.week, state.levels, state.profile, { foundation: found })
        return (
          <div className="hero">
            <div className="eyebrow">{found ? `Starter week ${found} of ${FOUNDATION_WEEKS} · easy start` : `Week ${plan.week} · Phase ${plan.phase} — ${PHASES[plan.phase].name}`}</div>
            <div className="big">{s.title}</div>
            <div className="sub">{s.subtitle}</div>
            <p className="muted small" style={{ margin: '8px 0 14px' }}>
              {s.focus}{s.minutes !== '—' && ` · ${s.minutes} min`}{s.exercises.length > 0 && ` · ${s.exercises.length} exercises`}
              {s.glutes && <><br /><span className="accent">+ Glute & flexibility focus</span></>}
            </p>
            {plan.note && <p className="small" style={{ marginTop: -6 }}>{plan.note}</p>}
            {sid !== 'rest' ? (
              <div className="row">
                <button className="btn primary grow" onClick={() => start(sid)} disabled={!!active}>
                  <Icon name="play" size={18} /> {todayDone ? 'Train again' : 'Start workout'}
                </button>
                <button className="btn" onClick={() => setPreview(sid)}>Preview</button>
              </div>
            ) : (
              <div className="small muted">Optional: 20–30 min walk + mobility flow (Help → Recovery). Eat well, sleep 8+ hours.</div>
            )}
            {todayDone && <div className="chip accent" style={{ marginTop: 10 }}><Icon name="check" size={14} /> Logged today</div>}
          </div>
        )
      })()}

      {plan.status === 'active' && (
        <>
          <div className="section-title"><span className="h2">This week</span><span className="muted small">{plan.info.rir}</span></div>
          <div className="weekstrip">
            {DOW_ORDER.map((d) => {
              const sid = weekSessions(state.profile, plan.info)[d]
              const label = sid === 'test' ? 'Test' : SESSIONS[sid].title.replace('Upper ', 'Up ').replace('Lower ', 'Lo ').replace('Full body ', 'Full ')
              return (
                <div key={d} className={`wday ${d === now.getDay() ? 'today' : ''} ${weekDone.has(d) ? 'done' : ''}`}>
                  <div className="d">{SHORT[d]}</div>
                  <div className="s">{weekDone.has(d) ? '✓' : label}</div>
                </div>
              )
            })}
          </div>
          <div className="card tight small" style={{ marginTop: 10 }}>
            <span className="accent" style={{ fontWeight: 700 }}>{found ? 'Starter week' : `Week ${plan.week}`}: </span>{plan.info.note}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <div className="progress grow"><i style={{ width: `${(plan.rawWeek / (TOTAL_WEEKS + plan.schedule.foundationWeeks)) * 100}%` }} /></div>
            <span className="muted tiny">{workoutsInWeek(state.workouts, state.startDate, plan.rawWeek).filter(isTraining).length} of {plan.schedule.days} sessions this week</span>
          </div>
        </>
      )}

      {state.levelNews && (
        <div className="card" style={{ marginTop: 14, borderColor: 'rgba(198,255,61,0.45)' }}>
          <div className="row between"><span className="eyebrow accent">Your levels</span><button className="muted tiny" onClick={() => update(() => ({ levelNews: null }))}>Dismiss</button></div>
          {state.levelNews.items.map((n, k) => (
            <div key={k} className="small" style={{ marginTop: 6 }}>
              {n.dir === 'up' ? '⬆️ Level up! Next time: ' : n.dir === 'down' ? '⬇️ Next time, build up on: ' : '✅ Top of the range on '}<b>{n.name}</b>{n.dir === 'almost' ? ' — do it once more to move up' : ''}
            </div>
          ))}
        </div>
      )}

      {d0Empty && plan.status === 'active' && (
        <button className="card tap" style={{ marginTop: 14 }} onClick={() => start('test', { point: 'd0', quick: state.profile?.level === 'new' })} disabled={!!active}>
          <div className="row between">
            <div>
              <div className="h3">Log your Day 0 test</div>
              <div className="muted small">Your baseline — needed to measure progress.</div>
            </div>
            <Icon name="chevron" />
          </div>
        </button>
      )}

      {plan.status === 'active' && (
        <>
          <div className="section-title"><span className="h2">Other options</span></div>
          <div className="stack">
            <button className="card tap" onClick={() => setSwap(true)} disabled={!!active}>
              <div className="row"><Icon3D name="calendar" size={38} /><div className="grow"><div className="h3">Do a different session</div><div className="muted small">Swapped days, missed sessions</div></div><Icon name="chevron" /></div>
            </button>
            <button className="card tap" onClick={() => setMatch(true)}>
              <div className="row"><Icon3D name="football" size={38} /><div className="grow"><div className="h3">Log a football match</div><div className="muted small">Keep a record of your games</div></div><Icon name="chevron" /></div>
            </button>
          </div>
        </>
      )}

      {preview && <SessionPreview sessionId={preview} week={plan.week || 1} foundation={found} onClose={() => setPreview(null)} />}

      {swap && (
        <Sheet onClose={() => setSwap(false)}>
          <div className="h2" style={{ marginBottom: 6 }}>Choose a session</div>
          <p className="muted small">Never train legs the day before a match.</p>
          <div className="stack">
            {scheduleOf(state.profile).sessions.map((id) => (
              <button key={id} className="card tap tight" onClick={() => { setSwap(false); start(id) }}>
                <div className="row between">
                  <div><div className="h3">{SESSIONS[id].title} · {SESSIONS[id].subtitle}</div><div className="muted tiny">{SESSIONS[id].focus}</div></div>
                  <Icon name="play" size={18} />
                </div>
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {match && (
        <Sheet onClose={() => setMatch(false)}>
          <div className="h2">Log a match</div>
          <p className="muted small">Logged as ending now. The day after a match: mobility and a walk only.</p>
          <div className="eyebrow" style={{ margin: '12px 0 6px' }}>Minutes played</div>
          <input className="input" inputMode="numeric" value={matchMin} onChange={(e) => setMatchMin(e.target.value)} />
          <button className="btn primary block" style={{ marginTop: 14 }} onClick={logMatch}>Save match</button>
        </Sheet>
      )}
    </div>
  )
}

// Day 0 test: quick (~15 min) or full (60–75 min). Beginners get quick first.
function TestButtons({ start, disabled, beginner }) {
  const quick = <button key="q" className={`btn ${beginner ? 'primary' : ''} block`} onClick={() => start('test', { point: 'd0', quick: true })} disabled={disabled}><Icon name="play" size={18} /> Quick test · 15 min</button>
  const full = <button key="f" className={`btn ${beginner ? '' : 'primary'} block`} onClick={() => start('test', { point: 'd0' })} disabled={disabled}><Icon name="play" size={18} /> Full test · 60–75 min</button>
  return <div className="stack" style={{ marginTop: 16, gap: 8 }}>{beginner ? [quick, full] : [full, quick]}</div>
}

export function SessionPreview({ sessionId, week, foundation, onClose }) {
  const { state } = useStore()
  const s = buildSession(sessionId, week, state.levels, state.profile, { foundation })
  return (
    <Sheet onClose={onClose}>
      <div className="eyebrow">Week {week} · Phase {s.phase}</div>
      <div className="h2">{s.title} · {s.subtitle}</div>
      <p className="muted small">{s.focus}</p>
      <div className="list">
        {s.exercises.map((e, i) => (
          <div className="li" key={i} style={{ alignItems: 'flex-start' }}>
            <span className="num">{i + 1}</span>
            <div className="grow">
              <div className="h3">{e.name}</div>
              <div className="small accent">{e.dose}</div>
              {e.ladder && <div className="tiny muted">Level {e.level + 1} of {e.levels} · {e.why}</div>}
              <div className="row" style={{ marginTop: 4 }}><Badge type={e.type} />{e.rest > 0 && <span className="muted tiny">Rest {e.rest} s</span>}</div>
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
