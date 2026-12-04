import { useStore } from '../lib/store'
import { LEVELS, DEFAULT_DAYS, SESSIONS } from '../data/sessions'
import { scheduleOf, FOUNDATION_WEEKS } from '../lib/programme'

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Experience level, training days per week, and which weekdays. Saves as you tap.
export default function ScheduleForm() {
  const { state, update } = useStore()
  const p = state.profile || {}
  const set = (patch) => update((s) => ({ profile: { ...(s.profile || {}), ...patch } }))
  const sch = scheduleOf(p)
  const chosen = Array.isArray(p.trainDays) ? p.trainDays : sch.trainDays
  const need = sch.days - chosen.length

  const pickLevel = (lv) => {
    const days = p.days && p.level ? p.days : lv.days
    set({ level: lv.id, days, trainDays: DEFAULT_DAYS[days] })
  }
  const pickDays = (n) => set({ days: n, trainDays: DEFAULT_DAYS[n] })
  const toggleDay = (d) => {
    let next = chosen.includes(d) ? chosen.filter((x) => x !== d) : [...chosen, d]
    if (next.length > sch.days) next = next.slice(next.length - sch.days) // keep the newest taps
    set({ trainDays: next })
  }

  return (
    <div className="stack">
      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>How fit are you right now?</div>
        <div className="stack" style={{ gap: 8 }}>
          {LEVELS.map((lv) => (
            <button key={lv.id} className={`option ${p.level === lv.id ? 'on' : ''}`} onClick={() => pickLevel(lv)}>
              <span style={{ textAlign: 'left' }}><b>{lv.label}</b><br /><span className="muted tiny">{lv.desc}</span></span>
            </button>
          ))}
        </div>
        {p.level === 'new' && (
          <div className="muted tiny" style={{ marginTop: 6 }}>You’ll start with {FOUNDATION_WEEKS} easy Starter weeks to learn the movements, then the 12 weeks begin.</div>
        )}
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Training days per week</div>
        <div className="seg">
          {[3, 4, 5, 6].map((n) => <button key={n} className={sch.days === n ? 'on' : ''} onClick={() => pickDays(n)}>{n}</button>)}
        </div>
        <div className="muted tiny" style={{ marginTop: 6 }}>
          {{ 3: '3 full-body workouts — every muscle twice a week. Great for beginners and busy weeks.', 4: 'Lower, upper, athletic and full-body days.', 5: 'Lower and upper splits plus an athletic day.', 6: 'The full plan, including a stamina & mobility day.' }[sch.days]}
          {p.level === 'new' && sch.days > 4 && <> <b style={{ color: 'var(--orange)' }}>Tip: 3 days is plenty when you’re starting out.</b></>}
        </div>
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Which days?</div>
        <div className="row" style={{ gap: 6 }}>
          {DAY_ORDER.map((d) => (
            <button key={d} className={`chip ${chosen.includes(d) ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: '10px 0' }} onClick={() => toggleDay(d)}>{SHORT[d]}</button>
          ))}
        </div>
        <div className="tiny" style={{ marginTop: 6, color: need > 0 ? 'var(--orange)' : 'var(--muted)' }}>
          {need > 0 ? `Pick ${need} more day${need === 1 ? '' : 's'}.` : 'Try to leave a rest day between hard days when you can.'}
        </div>
        {need === 0 && (
          <div className="card tight" style={{ marginTop: 8 }}>
            {sch.trainDays.map((d, i) => (
              <div key={d} className="row small" style={{ padding: '3px 0' }}>
                <span className="muted" style={{ width: 40 }}>{SHORT[d]}</span>
                <span>{SESSIONS[sch.sessions[i]].title} · <span className="muted">{SESSIONS[sch.sessions[i]].subtitle}</span></span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
