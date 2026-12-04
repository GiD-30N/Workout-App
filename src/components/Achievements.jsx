import { useState } from 'react'
import { METRICS, TEST_POINTS } from '../data/tests'
import { BADGES } from '../lib/achievements'
import { toNum } from './TestForm'
import { fmtDate } from '../lib/date'
import Icon3D from './Icons3D'

// ---------- test charts ----------
export function TestCharts({ tests }) {
  const count = (m) => TEST_POINTS.filter((p) => toNum(tests[p.id]?.[m.id], m.time) != null).length
  const withData = METRICS.filter((m) => count(m) > 0).sort((a, b) => count(b) - count(a))
  const [sel, setSel] = useState(null)
  if (!withData.length) return <div className="card empty small">Charts appear after your Day 0 test.</div>
  const m = withData.find((x) => x.id === sel) || withData[0]
  const pts = TEST_POINTS.map((p, i) => ({ i, label: p.label.replace('Week ', 'Wk '), v: toNum(tests[p.id]?.[m.id], m.time), raw: tests[p.id]?.[m.id] }))
  const vals = pts.filter((p) => p.v != null).map((p) => p.v)
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  const pad = (hi - lo || Math.abs(hi) * 0.2 || 1) * 0.25
  const W = 320, H = 150, L = 14, R = 14, T = 24, B = 28
  const x = (i) => L + (i * (W - L - R)) / 3
  const y = (v) => T + (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - T - B)
  const line = pts.filter((p) => p.v != null)
  const d = line.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.v)}`).join(' ')
  const first = line[0]
  const last = line[line.length - 1]
  const delta = line.length > 1 ? last.v - first.v : null
  const good = delta == null ? null : m.better === 'up' ? delta > 0 : delta < 0

  return (
    <div className="card">
      <div className="chips" style={{ marginBottom: 10 }}>
        {withData.map((x2) => (
          <button key={x2.id} className={`chip ${x2.id === m.id ? 'on' : ''}`} onClick={() => setSel(x2.id)}>{x2.label}</button>
        ))}
      </div>
      <div className="row between">
        <span className="h3">{m.label} <span className="muted tiny">({m.unit}{m.better === 'down' ? ', lower is better' : ''})</span></span>
        {delta != null && (
          <span className="small" style={{ color: good ? 'var(--accent)' : 'var(--orange)', fontWeight: 700 }}>
            {m.time ? `${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta))} s` : `${delta > 0 ? '+' : ''}${Math.round(delta * 100) / 100}`}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', marginTop: 6 }}>
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={T - 6} y2={H - B} stroke="var(--line)" strokeDasharray="2 4" />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{pts[i].label}</text>
          </g>
        ))}
        {line.length > 1 && <path d={d} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
        {line.map((p) => (
          <g key={p.i}>
            <circle cx={x(p.i)} cy={y(p.v)} r="5.5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="3" />
            <text x={x(p.i)} y={y(p.v) - 11} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">{p.raw}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ---------- streak + badges ----------
export function StreakCard({ streak }) {
  return (
    <div className="card row">
      <Icon3D name="bolt" size={46} />
      <div className="grow">
        <div className="row" style={{ alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 34, lineHeight: 1 }}>{streak.current}</span>
          <span className="h3">session streak</span>
        </div>
        <div className="muted tiny">Best: {streak.best} · rest days never break your streak</div>
      </div>
    </div>
  )
}

export function BadgeGrid({ unlocked, dates = {} }) {
  const ids = new Set(unlocked.map((b) => b.id))
  return (
    <div className="badges">
      {BADGES.map((b) => {
        const on = ids.has(b.id)
        return (
          <div key={b.id} className={`badge-tile ${on ? 'on' : ''}`}>
            <Icon3D name={b.icon} size={38} dim={!on} />
            <div className="bt">{b.title}</div>
            <div className="bd">{on && dates[b.id] ? fmtDate(dates[b.id], { day: 'numeric', month: 'short' }) : b.desc}</div>
          </div>
        )
      })}
    </div>
  )
}
