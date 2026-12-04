import { useState } from 'react'
import { LIBRARY } from '../data/library'
import { SESSIONS } from '../data/sessions'
import { GUIDES } from '../data/guides'
import { Icon, Sheet } from './ui'
import ExerciseDemo from './ExerciseDemo'

const GROUPS = ['All', 'Upper', 'Core', 'Legs', 'Glutes', 'Power', 'Endure', 'Mobility', 'Pelvic']

export default function Library({ onOpen }) {
  const [q, setQ] = useState('')
  const [g, setG] = useState('All')
  const items = Object.entries(LIBRARY).filter(([, e]) => {
    if (g !== 'All' && e.group !== g) return false
    const hay = `${e.name} ${e.variants || ''} ${e.muscles}`.toLowerCase()
    return hay.includes(q.toLowerCase())
  })
  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">{Object.keys(LIBRARY).length} movements</div>
          <div className="h1">Library</div>
        </div>
      </div>
      <input className="input" placeholder="Search exercise or muscle…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips" style={{ margin: '12px 0 14px' }}>
        {GROUPS.map((x) => (
          <button key={x} className={`chip ${g === x ? 'on' : ''}`} onClick={() => setG(x)}>{x}</button>
        ))}
      </div>
      <div className="stack">
        {items.map(([id, e]) => (
          <button key={id} className="card tap tight" onClick={() => onOpen(id)}>
            <div className="row">
              <div className="grow">
                <div className="h3">{e.name}</div>
                <div className="muted tiny">{e.muscles}</div>
              </div>
              <Icon name="chevron" size={18} />
            </div>
          </button>
        ))}
        {!items.length && <div className="empty">No matches.</div>}
      </div>
    </div>
  )
}

export function ExerciseSheet({ id, onClose, onGuide }) {
  const e = LIBRARY[id]
  if (!e) return null
  const usedIn = Object.values(SESSIONS).filter((s) => s.exercises.some((x) => x.lib === id))
  const guide = e.guide && GUIDES.find((x) => x.id === e.guide)
  return (
    <Sheet onClose={onClose}>
      <div className="eyebrow">{e.group}</div>
      <div className="h2">{e.name}</div>
      {e.variants && <div className="muted small">{e.variants}</div>}
      <div style={{ marginTop: 12 }}><ExerciseDemo key={id} lib={id} name={e.name} /></div>
      <div className="card tight" style={{ marginTop: 12 }}>
        <div className="eyebrow">Muscles</div>
        <div className="small">{e.muscles}</div>
      </div>
      <div className="eyebrow" style={{ margin: '16px 0 6px' }}>How to do it</div>
      <ol className="md small" style={{ paddingLeft: 20, margin: 0 }}>
        {e.do.map((d, i) => <li key={i} style={{ marginBottom: 6 }}>{d}</li>)}
      </ol>
      {e.easier && (
        <div className="stack" style={{ marginTop: 14 }}>
          <div className="card tight"><div className="eyebrow" style={{ color: 'var(--blue)' }}>Easier (beginner)</div><div className="small">{e.easier}</div></div>
          <div className="card tight"><div className="eyebrow accent">Harder (progression)</div><div className="small">{e.harder}</div></div>
          <div className="card tight"><div className="eyebrow" style={{ color: 'var(--red)' }}>Mistakes to avoid</div><div className="small">{e.avoid}</div></div>
        </div>
      )}
      {usedIn.length > 0 && (
        <p className="muted tiny" style={{ marginTop: 14 }}>
          Used in: {usedIn.map((s) => `${s.title} (${s.subtitle})`).join(', ')}. Sets, reps and rest per phase are shown in the workout.
        </p>
      )}
      {guide && onGuide && (
        <button className="btn block" style={{ marginTop: 10 }} onClick={() => onGuide(guide.id)}>Open guide: {guide.title}</button>
      )}
    </Sheet>
  )
}
