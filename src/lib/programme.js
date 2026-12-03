import { SESSIONS, WEEKDAY_SESSION, WEEKS, COOLDOWN, GLUTE_COOLDOWN, gluteSessionExercises } from '../data/sessions.js'
import { weekNumber, daysUntil } from './date.js'
import { LADDERS } from '../data/ladders.js'

export const TOTAL_WEEKS = 12

export function phaseOfWeek(week) {
  if (week <= 4) return 1
  if (week <= 8) return 2
  return 3
}

export const testPointForWeek = (week) => ({ 4: 'w4', 8: 'w8', 12: 'w12' })[week] || null

// What should happen on a given date?
export function dayPlan(startDate, date = new Date()) {
  if (!startDate) return { status: 'unset' }
  const until = daysUntil(startDate, date)
  if (until > 0) return { status: 'upcoming', daysUntil: until }
  const week = weekNumber(startDate, date)
  if (week > TOTAL_WEEKS) return { status: 'complete', week }
  const phase = phaseOfWeek(week)
  const info = WEEKS[week - 1]
  const dow = date.getDay()
  let sessionId = WEEKDAY_SESSION[dow]
  let note = null
  if (info.test && dow === 5) {
    sessionId = 'rest'
    note = 'Test week: Friday is rest so you’re fresh for tomorrow’s tests.'
  }
  if (info.test && dow === 6) sessionId = 'test'
  return { status: 'active', week, phase, info, dow, sessionId, note }
}

// Build the exact exercise list for a session in a given week
// Extra instructions in the phase dose after the rep range, e.g. ", tempo 3-1-1"
const extraOf = (dose = '') => { const m = dose.match(/,\s*(.+)$/); return m ? `, ${m[1]}` : '' }

// Build the exact exercise list for a session in a given week.
// `levels` (from state.levels) picks each core movement's personal variation.
// Glute focus: on by default for women, anyone can switch it in their profile
const GLUTE_PLAN_IDS = { lowerA: 1, upperA: 1, upperB: 1, lowerB: 1, engine: 1 }
export const gluteFocus = (profile = {}) => profile.glutes ?? profile.sex === 'female'
export const cooldownFor = (profile) => (gluteFocus(profile) ? [...COOLDOWN.slice(0, -1), ...GLUTE_COOLDOWN, COOLDOWN[COOLDOWN.length - 1]] : COOLDOWN)

export function buildSession(sessionId, week, levels = {}, profile = {}) {
  const s = SESSIONS[sessionId]
  if (!s) return null
  const phase = phaseOfWeek(week)
  const p = phase - 1
  const info = WEEKS[week - 1]
  const lighter = info?.test // Mon–Thu of test weeks use 2/3 of the sets
  const source = gluteFocus(profile) ? gluteSessionExercises(sessionId, s.exercises) : s.exercises
  const exercises = source.map((e) => {
    let sets = e.sets[p]
    if (lighter && sets > 1) sets = Math.max(1, Math.ceil((sets * 2) / 3))
    let interval = e.interval ? { ...e.interval[p] } : null
    if (interval && sessionId === 'athletic') {
      if (week === 5) interval.rounds = 3 // 4×4 starts as 3 rounds
      if (week === 9) interval.sets = 1 // repeated sprints start as 1 set
      if (lighter) interval.rounds = Math.max(1, Math.ceil((interval.rounds * 2) / 3))
    }
    const lighterNote = lighter && e.sets[p] > 1 ? ` → ${sets} sets this week` : ''
    if (e.ladder) {
      const L = LADDERS[e.ladder]
      const lv = levels[e.ladder] || { idx: L.fallback, by: 'default', note: 'Standard start — log your Day 0 test to personalise this' }
      const idx = Math.max(0, Math.min(L.steps.length - 1, lv.idx))
      const st = L.steps[idx]
      const per = st.per ? `/${st.per}` : ''
      const hold = st.hold ? st.hold[p] : 0
      const extra = hold ? '' : extraOf(e.dose[p]).replace(/,\s*tempo 3-1-1/, st.name.includes('tempo') ? '' : ', tempo 3-1-1')
      const dose = hold ? `${e.sets[p]} × ${hold} s${per}` : `${e.sets[p]} × ${st.reps[0]}–${st.reps[1]}${per}${extra}`
      return {
        lib: e.lib, type: e.type, name: st.name, dose: dose + lighterNote, sets, rest: e.rest[p], hold, interval: null,
        ladder: e.ladder, level: idx, levels: L.steps.length, min: st.reps?.[0] ?? 0, max: st.reps?.[1] ?? 0, why: lv.note, by: lv.by,
      }
    }
    return {
      lib: e.lib,
      type: e.type,
      name: e.names[p],
      dose: e.dose[p] + lighterNote,
      sets,
      rest: e.rest[p],
      hold: e.hold ? e.hold[p] : 0,
      interval,
    }
  })
  return { ...s, phase, week, exercises, lighter, cooldown: cooldownFor(profile), glutes: gluteFocus(profile) && !!GLUTE_PLAN_IDS[sessionId] }
}

export function workoutsInWeek(workouts, startDate, week) {
  return workouts.filter((w) => weekNumber(startDate, new Date(w.startedAt)) === week)
}
