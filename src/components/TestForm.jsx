import { useStore } from '../lib/store'
import { METRICS, TEST_POINTS, LEVELS, metricIssue } from '../data/tests'

const toNum = (v, time) => {
  if (v == null || v === '') return null
  if (time) {
    const [m, s] = String(v).split(':').map(Number)
    if (Number.isNaN(m)) return null
    return m * 60 + (s || 0)
  }
  const n = parseFloat(String(v).replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
export { toNum }

// Estimate starting level from Day 0 results
export function levelFromTests(d0 = {}) {
  const levels = [...LEVELS, { id: 'run', beg: 780, adv: 600, better: 'down', time: true }]
  let score = 0
  let n = 0
  for (const l of levels) {
    const v = toNum(d0[l.id], l.time)
    if (v == null) continue
    n++
    if (l.better === 'up') score += v >= l.adv ? 2 : v >= l.beg ? 1 : 0
    else score += v <= l.adv ? 2 : v <= l.beg ? 1 : 0
  }
  if (!n) return null
  const avg = score / n
  return avg < 0.75 ? 'Beginner' : avg < 1.5 ? 'Intermediate' : 'Advanced'
}

export default function TestForm({ point }) {
  const { state, update } = useStore()
  const values = state.tests[point] || {}
  const idx = TEST_POINTS.findIndex((p) => p.id === point)
  const base = state.tests.d0 || {}

  const set = (id, v) =>
    update((s) => ({ tests: { ...s.tests, [point]: { ...(s.tests[point] || {}), [id]: v, _at: new Date().toISOString() } } }))

  return (
    <div className="stack">
      {METRICS.map((m) => {
        const b = toNum(base[m.id], m.time)
        const v = toNum(values[m.id], m.time)
        let delta = null
        if (point !== 'd0' && b != null && v != null) {
          const d = v - b
          const good = m.better === 'up' ? d >= 0 : d <= 0
          const txt = m.time ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)} s` : `${d > 0 ? '+' : ''}${Math.round(d * 100) / 100} ${m.unit}`
          delta = <span className="tiny" style={{ color: good ? 'var(--accent)' : 'var(--orange)' }}>{txt} vs Day 0</span>
        }
        return (
          <div className="card tight" key={m.id}>
            <div className="row between" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <div className="h3">{m.label} <span className="muted tiny">({m.unit})</span></div>
                <div className="muted tiny">{m.how}</div>
                {idx > 0 && m.ms[idx - 1] !== '—' && <div className="tiny accent">Target: {m.ms[idx - 1]}</div>}
                {delta}
              </div>
              <div style={{ flex: 'none', textAlign: 'right' }}>
                <input
                  className={`cell-input ${metricIssue(m.id, values[m.id]) ? 'warn' : ''}`}
                  style={{ width: 96 }}
                  inputMode={m.time ? 'text' : 'decimal'}
                  placeholder={m.time ? '12:30' : '—'}
                  value={values[m.id] ?? ''}
                  onChange={(e) => set(m.id, e.target.value)}
                />
                {metricIssue(m.id, values[m.id]) && <div className="tiny warn-text">{metricIssue(m.id, values[m.id])}</div>}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
