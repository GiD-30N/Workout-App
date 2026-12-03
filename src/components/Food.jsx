import { useState } from 'react'
import { useStore } from '../lib/store'
import { FOODS, FOOD_GROUPS } from '../data/foods'
import { targets, dayTotals } from '../lib/nutrition'
import { ymd, parseYmd, fmtDate } from '../lib/date'
import { Icon, Sheet } from './ui'
import Icon3D from './Icons3D'

function Ring({ value, target, color, label, unit }) {
  const r = 42
  const c = 2 * Math.PI * r
  const pct = Math.min(1, target ? value / target : 0)
  return (
    <div style={{ textAlign: 'center', flex: 1 }}>
      <svg viewBox="0 0 110 110" width="120" height="120">
        <circle cx="55" cy="55" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="12" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 55 55)" style={{ transition: 'stroke-dasharray .4s ease' }} />
        <text x="55" y="53" textAnchor="middle" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="26" fill="var(--text)">{Math.round(value)}</text>
        <text x="55" y="70" textAnchor="middle" fontSize="10" fill="var(--muted)">of {target} {unit}</text>
      </svg>
      <div className="small" style={{ fontWeight: 700, marginTop: -4 }}>{label}</div>
      <div className="muted tiny">{value >= target ? '✓ target hit' : `${Math.round(target - value)} ${unit} to go`}</div>
    </div>
  )
}

export default function Food() {
  const { state, update } = useStore()
  const [date, setDate] = useState(ymd())
  const [group, setGroup] = useState('Protein')
  const [flash, setFlash] = useState(null)
  const [custom, setCustom] = useState(false)
  const [cf, setCf] = useState({ name: '', portion: '', kcal: '', protein: '' })

  const d = parseYmd(date)
  const t = targets(state, d)
  const day = state.food?.[date] || { items: [] }
  const tot = dayTotals(day)
  const isToday = date === ymd()
  const foods = [...(state.customFoods || []).map((f) => ({ ...f, g: 'Mine' })), ...FOODS]
  const groups = (state.customFoods || []).length ? ['Mine', ...FOOD_GROUPS] : FOOD_GROUPS

  const setDay = (fn) => update((s) => ({ food: { ...(s.food || {}), [date]: fn(s.food?.[date] || { items: [] }) } }))
  const add = (f) => {
    setDay((dd) => {
      const items = [...dd.items]
      const k = items.findIndex((i) => i.foodId === f.id)
      if (k >= 0) items[k] = { ...items[k], qty: items[k].qty + 1 }
      else items.push({ foodId: f.id, name: f.name, portion: f.portion, kcal: f.kcal, protein: f.protein, qty: 1, at: new Date().toISOString() })
      return { ...dd, items }
    })
    setFlash(f.name)
    setTimeout(() => setFlash(null), 1200)
  }
  const setQty = (k, q) => setDay((dd) => ({ ...dd, items: q <= 0 ? dd.items.filter((_, i) => i !== k) : dd.items.map((it, i) => (i === k ? { ...it, qty: q } : it)) }))
  const shift = (n) => { const x = parseYmd(date); x.setDate(x.getDate() + n); setDate(ymd(x)) }

  // last 7 days
  const week = Array.from({ length: 7 }).map((_, i) => {
    const x = new Date(); x.setDate(x.getDate() - (6 - i))
    const k = ymd(x)
    const tt = dayTotals(state.food?.[k])
    return { k, d: x, ...tt, t: targets(state, x) }
  })

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">{t.rest ? 'Rest day targets' : 'Training day targets'}</div>
          <div className="h1">Food</div>
        </div>
        <Icon3D name="bowl" size={48} />
      </div>

      <div className="row between" style={{ marginBottom: 10 }}>
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous day"><Icon name="back" /></button>
        <span className="h3">{isToday ? 'Today' : fmtDate(d.toISOString(), { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        <button className="icon-btn" onClick={() => shift(1)} disabled={isToday} aria-label="Next day"><Icon name="chevron" /></button>
      </div>

      <div className="card row" style={{ justifyContent: 'space-around', padding: '14px 8px' }}>
        <Ring value={tot.kcal} target={t.kcal} color="var(--orange)" label="Calories" unit="kcal" />
        <Ring value={tot.protein} target={t.protein} color="var(--accent)" label="Protein" unit="g" />
      </div>
      <div className="muted tiny" style={{ margin: '6px 2px 0' }}>
        {t.known ? `Based on ${t.kg} kg` : 'Based on 70 kg until you add your weight'}{t.goal ? ` and your goal (${t.goal.label.toLowerCase()})` : ' — add your age, height and goal in Help → Your profile for a personal target'}. Food values are approximate.
      </div>

      <div className="section-title"><span className="h2">Quick add</span>{flash && <span className="small accent">+ {flash}</span>}</div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {groups.map((g) => <button key={g} className={`chip ${group === g ? 'on' : ''}`} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      <div className="food-grid">
        {foods.filter((f) => f.g === group).map((f) => (
          <button key={f.id} className="food-btn" onClick={() => add(f)}>
            <span className="fn">{f.name}</span>
            <span className="fp">{f.portion}</span>
            <span className="fm"><b className="accent">{f.protein} g</b> · {f.kcal} kcal</span>
          </button>
        ))}
        <button className="food-btn" style={{ borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }} onClick={() => setCustom(true)}>
          <span className="fn">+ Custom food</span>
        </button>
      </div>

      <div className="section-title"><span className="h2">{isToday ? 'Eaten today' : 'Eaten'}</span><span className="muted small">{day.items.length} items</span></div>
      {day.items.length === 0 ? (
        <div className="card empty small">Tap foods above to log them. Tap again to add another serving.</div>
      ) : (
        <div className="card" style={{ padding: '4px 14px' }}>
          <div className="list">
            {day.items.map((it, k) => (
              <div className="li" key={it.foodId + k}>
                <div className="grow">
                  <div className="small" style={{ fontWeight: 650 }}>{it.name}</div>
                  <div className="muted tiny">{it.portion} · {Math.round(it.protein * it.qty)} g protein · {Math.round(it.kcal * it.qty)} kcal</div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQty(k, it.qty - 0.5)}>−</button>
                  <span style={{ minWidth: 26, textAlign: 'center', fontWeight: 700 }}>{it.qty}</span>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQty(k, it.qty + 0.5)}>+</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="section-title"><span className="h2">Last 7 days</span><span className="muted small">protein vs target</span></div>
      <div className="card">
        <div className="week-bars">
          {week.map((w) => {
            const pct = Math.min(1, w.protein / w.t.protein)
            const hit = w.protein >= w.t.protein
            return (
              <button key={w.k} className="wb" onClick={() => setDate(w.k)}>
                <div className="wb-track"><i style={{ height: `${pct * 100}%`, background: hit ? 'var(--accent)' : 'var(--blue)' }} /></div>
                <div className="tiny" style={{ color: w.k === date ? 'var(--accent)' : 'var(--muted)' }}>{w.d.toLocaleDateString([], { weekday: 'narrow' })}</div>
              </button>
            )
          })}
        </div>
        <div className="muted tiny" style={{ marginTop: 6 }}>Green = protein target hit. Tap a day to see or edit it.</div>
      </div>

      {custom && (
        <Sheet onClose={() => setCustom(false)}>
          <div className="h2" style={{ marginBottom: 10 }}>Custom food</div>
          <div className="stack">
            <input className="input" placeholder="Name (e.g. Mum's ofada stew)" value={cf.name} onChange={(e) => setCf({ ...cf, name: e.target.value })} />
            <input className="input" placeholder="Portion (e.g. 1 plate)" value={cf.portion} onChange={(e) => setCf({ ...cf, portion: e.target.value })} />
            <div className="row">
              <input className="input" inputMode="numeric" placeholder="kcal" value={cf.kcal} onChange={(e) => setCf({ ...cf, kcal: e.target.value })} />
              <input className="input" inputMode="numeric" placeholder="Protein g" value={cf.protein} onChange={(e) => setCf({ ...cf, protein: e.target.value })} />
            </div>
            <button className="btn primary block" disabled={!cf.name || !cf.kcal} onClick={() => {
              const f = { id: 'c' + Date.now(), name: cf.name, portion: cf.portion || '1 serving', kcal: +cf.kcal || 0, protein: +cf.protein || 0 }
              update((s) => ({ customFoods: [...(s.customFoods || []), f] }))
              add(f)
              setCf({ name: '', portion: '', kcal: '', protein: '' })
              setGroup('Mine')
              setCustom(false)
            }}>Save & add</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
