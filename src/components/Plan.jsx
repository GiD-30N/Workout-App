import { useState } from 'react'
import { useStore } from '../lib/store'
import { dayPlan, phaseOfWeek, weekSessions, scheduleOf, FOUNDATION_WEEKS } from '../lib/programme'
import { SESSIONS, WEEKS, PHASES, WEEKDAY_NAMES } from '../data/sessions'
import { Icon } from './ui'
import { SessionPreview } from './Today'

const ORDER = [1, 2, 3, 4, 5, 6, 0]

export default function Plan() {
  const { state } = useStore()
  const today = dayPlan(state.startDate, new Date(), state.profile)
  const sch = scheduleOf(state.profile)
  const week7 = weekSessions(state.profile)
  const curWeek = today.status === 'active' ? today.week : null
  const [phase, setPhase] = useState(curWeek ? phaseOfWeek(curWeek) : 1)
  const [preview, setPreview] = useState(null)
  const weekFor = (p) => (curWeek && phaseOfWeek(curWeek) === p ? curWeek : { 1: 1, 2: 5, 3: 9 }[p])

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">{sch.days} days a week · {sch.foundationWeeks ? `${FOUNDATION_WEEKS} easy weeks + ` : ''}12 weeks</div>
          <div className="h1">Plan</div>
        </div>
      </div>

      {sch.foundationWeeks > 0 && (
        <div className="card tight" style={{ marginBottom: 12, borderColor: today.foundation ? 'var(--accent)' : undefined }}>
          <div className="h3">First: {FOUNDATION_WEEKS} Starter weeks</div>
          <div className="muted small">The same sessions in an easy form: at most 2 sets, one step easier, no jumping or sprinting yet. Learn the movements, then week 1 begins.</div>
        </div>
      )}
      <div className="seg" style={{ marginBottom: 12 }}>
        {[1, 2, 3].map((p) => (
          <button key={p} className={phase === p ? 'on' : ''} onClick={() => setPhase(p)}>Phase {p}</button>
        ))}
      </div>
      <div className="card tight" style={{ marginBottom: 14 }}>
        <div className="h3">{PHASES[phase].name} · Weeks {phase * 4 - 3}–{phase * 4}</div>
        <div className="muted small">{PHASES[phase].desc}</div>
      </div>

      <div className="stack">
        {ORDER.map((d) => {
          const s = SESSIONS[week7[d]]
          const isToday = today.status === 'active' && today.dow === d && today.phase === phase
          return (
            <button key={d} className="card tap tight" style={isToday ? { borderColor: 'var(--accent)' } : null} disabled={s.id === 'rest'} onClick={() => setPreview(s.id)}>
              <div className="row">
                <div style={{ width: 44 }} className="muted small">{WEEKDAY_NAMES[d].slice(0, 3)}</div>
                <div className="grow">
                  <div className="h3">{s.title} · {s.subtitle}</div>
                  <div className="muted tiny">{s.focus}</div>
                </div>
                {s.pelvic && <span className="badge prehab">PF</span>}
                {s.id !== 'rest' && <Icon name="chevron" size={18} />}
              </div>
            </button>
          )
        })}
      </div>
      <p className="muted tiny" style={{ marginTop: 8 }}>PF = pelvic floor set that day. Tap a session to see this phase’s exercises.</p>

      <div className="section-title"><span className="h2">12-week progression</span></div>
      <div className="card" style={{ padding: '4px 16px' }}>
        <div className="list">
          {WEEKS.map((w) => (
            <div className="li" key={w.week} style={{ alignItems: 'flex-start', ...(curWeek === w.week ? { background: 'var(--accent-soft)', margin: '0 -16px', padding: '12px 16px' } : null) }}>
              <span className="num" style={curWeek === w.week ? { color: 'var(--accent)' } : null}>{w.week}</span>
              <div className="grow">
                <div className="row wrap" style={{ gap: 6 }}>
                  <span className="tiny muted">Phase {w.phase}</span>
                  <span className="badge">{w.rir}</span>
                  {w.test && <span className="badge power">Test</span>}
                  {curWeek === w.week && <span className="badge build">Now</span>}
                </div>
                <div className="small" style={{ marginTop: 2 }}>{w.note}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {preview && <SessionPreview sessionId={preview} week={weekFor(phase)} onClose={() => setPreview(null)} />}
    </div>
  )
}
