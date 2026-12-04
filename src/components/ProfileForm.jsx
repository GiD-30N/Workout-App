import { useState } from 'react'
import { useStore } from '../lib/store'
import { GOALS, SPORTS, ftInToCm, cmToFtIn, profileIssue } from '../lib/profile'
import { gluteFocus } from '../lib/programme'

// Profile fields; saves as you type. Used at sign-up and in Help.
export default function ProfileForm() {
  const { state, update } = useStore()
  const p = state.profile || {}
  const [unit, setUnit] = useState(p.heightUnit || 'cm')
  const [ft, inch] = cmToFtIn(p.heightCm)
  const set = (patch) => update((s) => ({ profile: { ...(s.profile || {}), ...patch } }))
  const num = (v) => (v === '' ? '' : Number(v))

  return (
    <div className="stack">
      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>First name (optional)</div>
        <input className="input" value={p.name || ''} onChange={(e) => set({ name: e.target.value })} placeholder="What should we call you?" autoComplete="given-name" />
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Sex</div>
        <div className="seg">
          {[['male', 'Male'], ['female', 'Female']].map(([id, l]) => (
            <button key={id} className={p.sex === id ? 'on' : ''} onClick={() => set({ sex: id })}>{l}</button>
          ))}
        </div>
      </div>

      <button className={`option ${gluteFocus(p) ? 'on' : ''}`} onClick={() => set({ glutes: !gluteFocus(p) })} style={{ alignItems: 'center' }}>
        <span className="grow" style={{ textAlign: 'left' }}>
          <b>Glute & flexibility focus</b><br />
          <span className="muted tiny">Extra glute exercises and hip stretches.</span>
        </span>
        <span className={`switch ${gluteFocus(p) ? 'on' : ''}`} aria-hidden="true"><i /></span>
      </button>

      <div className="row">
        <div className="grow">
          <div className="eyebrow" style={{ marginBottom: 6 }}>Age</div>
          <input className="input" inputMode="numeric" value={p.age ?? ''} onChange={(e) => set({ age: num(e.target.value) })} placeholder="e.g. 22" />
          {profileIssue('age', p.age) && <div className="tiny warn-text">{profileIssue('age', p.age)}</div>}
        </div>
        <div className="grow">
          <div className="eyebrow" style={{ marginBottom: 6 }}>Weight (kg)</div>
          <input className="input" inputMode="decimal" value={p.weightKg ?? ''} onChange={(e) => set({ weightKg: num(e.target.value) })} placeholder="e.g. 70" />
          {profileIssue('weightKg', p.weightKg) && <div className="tiny warn-text">{profileIssue('weightKg', p.weightKg)} kg</div>}
        </div>
      </div>

      <div>
        <div className="row between" style={{ marginBottom: 6 }}>
          <span className="eyebrow">Height</span>
          <div className="seg" style={{ width: 120 }}>
            {['cm', 'ft'].map((u) => <button key={u} className={unit === u ? 'on' : ''} onClick={() => { setUnit(u); set({ heightUnit: u }) }}>{u}</button>)}
          </div>
        </div>
        {unit === 'cm' ? (
          <input className="input" inputMode="numeric" value={p.heightCm ?? ''} onChange={(e) => set({ heightCm: num(e.target.value) })} placeholder="e.g. 178" />
        ) : (
          <div className="row">
            <input className="input" inputMode="numeric" defaultValue={p.heightCm ? ft : ''} onChange={(e) => set({ heightCm: ftInToCm(e.target.value, inch) })} placeholder="5 ft" />
            <input className="input" inputMode="numeric" defaultValue={p.heightCm ? inch : ''} onChange={(e) => set({ heightCm: ftInToCm(ft, e.target.value) })} placeholder="10 in" />
          </div>
        )}
        {profileIssue('heightCm', p.heightCm) && <div className="tiny warn-text">{profileIssue('heightCm', p.heightCm)} cm</div>}
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Main goal</div>
        <div className="goal-grid">
          {GOALS.map((g) => (
            <button key={g.id} className={`option ${p.goal === g.id ? 'on' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }} onClick={() => set({ goal: g.id })}>
              <b>{g.label}</b><span className="muted tiny">{g.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Do you play a sport?</div>
        <div className="chips" style={{ flexWrap: 'wrap' }}>
          {SPORTS.map((s) => <button key={s} className={`chip ${p.sport === s ? 'on' : ''}`} onClick={() => set({ sport: s })}>{s}</button>)}
        </div>
      </div>
    </div>
  )
}
