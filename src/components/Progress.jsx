import { useState } from 'react'
import { useStore } from '../lib/store'
import { TOTAL_WEEKS, workoutsInWeek, dayPlan, isTraining } from '../lib/programme'
import { TEST_POINTS, METRICS } from '../data/tests'
import { fmtDate, fmtTime, fmtDuration, fmtMinutes, fmtDateTime } from '../lib/date'
import { Sheet, Icon } from './ui'
import Icon3D from './Icons3D'
import TestForm, { levelFromTests, toNum } from './TestForm'
import Photos from './Photos'
import { TestCharts, StreakCard, BadgeGrid } from './Achievements'
import { streaks, BADGES } from '../lib/achievements'

function Sparkline({ points }) {
  if (points.length < 2) return <div className="muted small" style={{ padding: '10px 0' }}>Log at least two weigh-ins to see your trend.</div>
  const W = 320, H = 90, P = 8
  const xs = points.map((p) => new Date(p.at).getTime())
  const ys = points.map((p) => p.kg)
  const x0 = Math.min(...xs), x1 = Math.max(...xs)
  const y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5
  const px = (x) => P + ((x - x0) / (x1 - x0 || 1)) * (W - 2 * P)
  const py = (y) => H - P - ((y - y0) / (y1 - y0 || 1)) * (H - 2 * P)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${px(xs[i]).toFixed(1)},${py(p.kg).toFixed(1)}`).join(' ')
  const last = points[points.length - 1]
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <path d={`${d} L${px(xs[xs.length - 1])},${H} L${px(xs[0])},${H} Z`} fill="rgba(198,255,61,0.10)" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={px(xs[xs.length - 1])} cy={py(last.kg)} r="4" fill="var(--accent)" />
    </svg>
  )
}

export default function Progress({ unlocked = [] }) {
  const { state, update } = useStore()
  const [kg, setKg] = useState('')
  const [point, setPoint] = useState('d0')
  const [showOpens, setShowOpens] = useState(false)
  const [detail, setDetail] = useState(null)

  const training = state.workouts.filter(isTraining)
  const totalSec = state.workouts.reduce((a, w) => a + (w.durationSec || 0), 0)
  const plan = dayPlan(state.startDate, new Date(), state.profile)
  const weights = [...state.weights].sort((a, b) => new Date(a.at) - new Date(b.at))
  const firstW = weights[0]?.kg
  const lastW = weights[weights.length - 1]?.kg
  const level = levelFromTests(state.tests.d0)

  const addWeight = () => {
    const v = parseFloat(kg.replace(',', '.'))
    if (!v) return
    update((s) => ({ weights: [...s.weights, { at: new Date().toISOString(), kg: v }] }))
    setKg('')
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">{plan.status === 'active' ? (plan.foundation ? `Starter week ${plan.foundation}` : `Week ${plan.week} of ${TOTAL_WEEKS}`) : 'Your record'}</div>
          <div className="h1">Progress</div>
        </div>
        {level && <span className="chip accent" title="Your fitness level from your Day 0 test">Fitness: {level}</span>}
      </div>

      <div className="kpis">
        <div className="kpi"><div className="v">{training.length}</div><div className="l">Workouts</div></div>
        <div className="kpi"><div className="v">{Math.round(totalSec / 3600 * 10) / 10}</div><div className="l">Hours</div></div>
        <div className="kpi"><div className="v">{lastW && firstW ? `${lastW - firstW >= 0 ? '+' : ''}${(lastW - firstW).toFixed(1)}` : '—'}</div><div className="l">kg change</div></div>
      </div>

      <div style={{ marginTop: 10 }}><StreakCard streak={streaks(state.workouts, state.startDate, state.profile)} /></div>

      {/* Bodyweight */}
      <div className="section-title"><span className="row"><Icon3D name="chart" size={30} /><span className="h2">Bodyweight</span></span>{lastW && <span className="muted small">Latest {lastW} kg</span>}</div>
      <div className="card">
        <Sparkline points={weights} />
        <div className="row" style={{ marginTop: 10 }}>
          <input className="input grow" inputMode="decimal" placeholder="Today’s weight (kg)" value={kg} onChange={(e) => setKg(e.target.value)} />
          <button className="btn primary" onClick={addWeight} disabled={!kg}>Log</button>
        </div>
        <div className="muted tiny" style={{ marginTop: 6 }}>Morning, after the toilet, before food. Aim: +0.25–0.5 kg/week.</div>
      </div>

      {/* Tests */}
      <div className="section-title"><span className="row"><Icon3D name="target" size={30} /><span className="h2">Tests</span></span><span className="muted small">Day 0 · 4 · 8 · 12</span></div>
      <div className="seg" style={{ marginBottom: 12 }}>
        {TEST_POINTS.map((p) => (
          <button key={p.id} className={point === p.id ? 'on' : ''} onClick={() => setPoint(p.id)}>{p.label.replace('Week ', 'Wk ')}</button>
        ))}
      </div>
      <TestCharts tests={state.tests} />
      <div style={{ height: 10 }} />
      <TestSummary tests={state.tests} />
      <details className="card" style={{ marginTop: 10 }}>
        <summary className="h3" style={{ cursor: 'pointer' }}>Enter {TEST_POINTS.find((p) => p.id === point).label} results</summary>
        <div style={{ marginTop: 12 }}><TestForm point={point} /></div>
      </details>

      {/* Photos */}
      <div className="section-title"><span className="row"><Icon3D name="phone" size={30} /><span className="h2">Progress photos</span></span></div>
      <Photos />

      {/* Badges */}
      <div className="section-title"><span className="row"><Icon3D name="bolt" size={30} /><span className="h2">Badges</span></span><span className="muted small">{unlocked.length}/{BADGES.length}</span></div>
      <BadgeGrid unlocked={unlocked} dates={state.badgeDates} />

      {/* Weekly log */}
      <div className="section-title"><span className="row"><Icon3D name="calendar" size={30} /><span className="h2">Weekly log</span></span></div>
      <div className="card" style={{ padding: '6px 12px' }}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Wk</th><th>Sessions</th><th>Time</th><th>Energy</th><th>Avg kg</th></tr></thead>
            <tbody>
              {Array.from({ length: TOTAL_WEEKS }).map((_, i) => {
                const wk = i + 1
                const ws = state.startDate ? workoutsInWeek(state.workouts, state.startDate, wk) : []
                const tr = ws.filter((w) => w.sessionId !== 'match')
                const en = ws.filter((w) => w.energy).map((w) => w.energy)
                const wkKg = state.startDate ? state.weights.filter((w) => workoutsInWeek([{ startedAt: w.at }], state.startDate, wk).length) : []
                const avgKg = wkKg.length ? (wkKg.reduce((a, w) => a + w.kg, 0) / wkKg.length).toFixed(1) : '—'
                const cur = plan.status === 'active' && plan.week === wk
                return (
                  <tr key={wk} style={cur ? { color: 'var(--accent)' } : null}>
                    <td><b>{wk}</b></td>
                    <td><span className="row" style={{ gap: 4 }}>{tr.length}/6{ws.length > tr.length && <Icon3D name="football" size={14} />}</span></td>
                    <td>{ws.length ? fmtMinutes(ws.reduce((a, w) => a + w.durationSec, 0)) : '—'}</td>
                    <td>{en.length ? (en.reduce((a, b) => a + b, 0) / en.length).toFixed(1) : '—'}</td>
                    <td>{avgKg}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      {plan.status === 'active' && (
        <div style={{ marginTop: 10 }}>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Week {plan.week} notes</div>
          <textarea className="input" placeholder="Pain, wins, changes, sleep…" value={state.weekNotes[plan.week] || ''}
            onChange={(e) => update((s) => ({ weekNotes: { ...s.weekNotes, [plan.week]: e.target.value } }))} />
        </div>
      )}

      {/* History */}
      <div className="section-title"><span className="row"><Icon3D name="dumbbell" size={30} /><span className="h2">Workout history</span></span><span className="muted small">{state.workouts.length}</span></div>
      {state.workouts.length === 0 ? (
        <div className="card empty">No workouts yet. Your first one will appear here with its start and end time.</div>
      ) : (
        <div className="stack">
          {[...state.workouts].reverse().slice(0, 40).map((w) => (
            <button key={w.id} className="card tap tight" onClick={() => setDetail(w)}>
              <div className="row between">
                <div className="grow">
                  <div className="h3">{w.title}</div>
                  <div className="muted tiny">{fmtDate(w.startedAt)} · {fmtTime(w.startedAt)} → {fmtTime(w.endedAt)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700 }}>{fmtDuration(w.durationSec)}</div>
                  <div className="muted tiny">{w.setsTotal ? `${w.setsDone}/${w.setsTotal} sets` : w.week ? `Week ${w.week}` : ''}{w.energy ? ` · energy ${w.energy}/5` : ''}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* App usage */}
      <div className="section-title"><span className="h2">App usage</span></div>
      <button className="card tap" onClick={() => setShowOpens(true)}>
        <div className="row">
          <Icon3D name="stopwatch" size={40} />
          <div className="grow">
            <div className="h3">Opened {state.opens.length} time{state.opens.length === 1 ? '' : 's'}</div>
            <div className="muted small">
              {state.firstOpenAt && `First used ${fmtDateTime(state.firstOpenAt)}`}
              {state.startDate && ` · Day 1: ${fmtDate(state.startDate + 'T00:00')}`}
            </div>
          </div>
          <Icon name="chevron" />
        </div>
      </button>

      {showOpens && (
        <Sheet onClose={() => setShowOpens(false)}>
          <div className="h2">App opens</div>
          <p className="muted small">Logged when you open the app or come back after 10+ minutes away.</p>
          <div className="list">
            {[...state.opens].reverse().slice(0, 200).map((o) => (
              <div className="li small" key={o}><Icon name="clock" size={16} /> {fmtDateTime(o)}</div>
            ))}
          </div>
        </Sheet>
      )}

      {detail && (
        <Sheet onClose={() => setDetail(null)}>
          <div className="eyebrow">{detail.week ? `Week ${detail.week}` : ''}{detail.phase ? ` · Phase ${detail.phase}` : ''}</div>
          <div className="h2">{detail.title}</div>
          <div className="card tight" style={{ marginTop: 12 }}>
            <div className="row between small"><span className="muted">Started</span><b>{fmtDateTime(detail.startedAt)}</b></div>
            <div className="row between small"><span className="muted">Ended</span><b>{fmtDateTime(detail.endedAt)}</b></div>
            <div className="row between small"><span className="muted">Duration</span><b>{fmtDuration(detail.durationSec)}</b></div>
            {detail.setsTotal > 0 && <div className="row between small"><span className="muted">Sets</span><b>{detail.setsDone}/{detail.setsTotal}</b></div>}
            {detail.energy && <div className="row between small"><span className="muted">Energy</span><b>{detail.energy}/5</b></div>}
          </div>
          {detail.notes && <p className="small" style={{ marginTop: 12 }}>{detail.notes}</p>}
          <button className="btn ghost danger block" style={{ marginTop: 12 }} onClick={() => {
            update((s) => ({ workouts: s.workouts.filter((w) => w.id !== detail.id) }))
            setDetail(null)
          }}>Delete this entry</button>
        </Sheet>
      )}
    </div>
  )
}

function TestSummary({ tests }) {
  const has = TEST_POINTS.filter((p) => tests[p.id] && Object.keys(tests[p.id]).some((k) => k !== '_at' && tests[p.id][k] !== ''))
  if (!has.length) return <div className="card empty small">No test results yet. Do the Day 0 test first — it’s your baseline.</div>
  return (
    <div className="card" style={{ padding: '6px 12px' }}>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Metric</th>{TEST_POINTS.map((p) => <th key={p.id}>{p.label.replace('Week ', 'W')}</th>)}</tr>
          </thead>
          <tbody>
            {METRICS.map((m) => {
              const vals = TEST_POINTS.map((p) => tests[p.id]?.[m.id] ?? '')
              if (vals.every((v) => v === '')) return null
              const base = toNum(vals[0], m.time)
              return (
                <tr key={m.id}>
                  <td className="small">{m.label}<div className="muted tiny">{m.unit}</div></td>
                  {vals.map((v, i) => {
                    const n = toNum(v, m.time)
                    const better = i > 0 && base != null && n != null && (m.better === 'up' ? n > base : n < base)
                    return <td key={i} style={better ? { color: 'var(--accent)', fontWeight: 700 } : null}>{v || '—'}</td>
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
