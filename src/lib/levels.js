// Adaptive levels: where you are on each difficulty ladder, and why.
// state.levels = { push: { idx, by: 'test'|'reps'|'manual'|'phase'|'default', phase, up, down, at, note } }
import { LADDERS, startStep, testValue } from '../data/ladders.js'

const now = () => new Date().toISOString()

// Fill in / refresh levels. Only levels that came from the test or the default
// follow the Day 0 test; anything earned by reps or chosen by hand is kept.
// Also: if a whole phase passed with no logged reps, move up one step.
export function syncLevels(levels = {}, tests = {}, phase = 1, workouts = []) {
  let changed = false
  const out = { ...levels }
  for (const [id, l] of Object.entries(LADDERS)) {
    const cur = out[id]
    const s = startStep(id, tests.d0)
    if (!cur || cur.by === 'default' || cur.by === 'test') {
      const idx = s ?? l.fallback
      const by = s == null ? 'default' : 'test'
      const note = s == null ? 'Standard start — log your Day 0 test to personalise this' : `Set by your Day 0 test: ${testValue(id, tests.d0)}${l.testLabel.startsWith('s') ? '' : ' '}${l.testLabel}`
      if (!cur || cur.idx !== idx || cur.by !== by || cur.note !== note) {
        out[id] = { idx, by, phase: cur?.phase ?? phase, up: 0, down: 0, at: now(), note }
        changed = true
      }
    }
    const lv = out[id]
    if (phase > (lv.phase ?? 1)) {
      const loggedSince = workouts.some((w) => w.perf?.[id]?.reps?.length && w.startedAt > (lv.at || ''))
      const next = { ...lv, phase }
      if (!loggedSince && lv.idx < l.steps.length - 1) {
        next.idx = lv.idx + 1
        next.by = 'phase'
        next.note = `Moved up for Phase ${phase}`
        next.at = now()
        next.up = 0
        next.down = 0
      }
      out[id] = next
      changed = true
    }
  }
  return changed ? out : levels
}

export function manualChange(levels, id, delta) {
  const l = LADDERS[id]
  const cur = levels[id] || { idx: l.fallback }
  const idx = Math.max(0, Math.min(l.steps.length - 1, cur.idx + delta))
  if (idx === cur.idx) return levels
  return { ...levels, [id]: { ...cur, idx, by: 'manual', up: 0, down: 0, at: now(), note: delta > 0 ? 'You chose a harder version' : 'You chose an easier version' } }
}

// After a workout: two sessions in a row at the top of the range → harder;
// two sessions in a row below the range → easier. Holds: all holds completed.
export function applyPerformance(levels, perf = {}) {
  const out = { ...levels }
  const news = []
  for (const [id, p] of Object.entries(perf)) {
    const l = LADDERS[id]
    const cur = out[id]
    if (!l || !cur || cur.idx !== p.idx) continue
    let good = false
    let bad = false
    if (p.hold) good = p.done >= p.sets
    else if (p.reps.length) {
      good = p.reps.length >= p.sets && p.reps.every((r) => r >= p.max)
      bad = p.reps.reduce((a, b) => a + b, 0) / p.reps.length < p.min
    } else continue
    const up = good ? (cur.up || 0) + 1 : 0
    const down = bad ? (cur.down || 0) + 1 : 0
    let next = { ...cur, up, down }
    if (up >= 2 && cur.idx < l.steps.length - 1) {
      next = { ...cur, idx: cur.idx + 1, by: 'reps', up: 0, down: 0, at: now(), note: p.hold ? 'Moved up: you completed every hold twice in a row' : `Moved up: you hit ${p.max}+ reps on every set twice in a row` }
      news.push({ id, dir: 'up', name: l.steps[next.idx].name })
    } else if (down >= 2 && cur.idx > 0) {
      next = { ...cur, idx: cur.idx - 1, by: 'reps', up: 0, down: 0, at: now(), note: `Moved down: you were under ${p.min} reps twice in a row — build up here first` }
      news.push({ id, dir: 'down', name: l.steps[next.idx].name })
    } else if (up === 1 && cur.idx < l.steps.length - 1) {
      news.push({ id, dir: 'almost', name: l.steps[cur.idx].name })
    }
    out[id] = next
  }
  return { levels: out, news }
}
