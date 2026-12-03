import { SESSIONS, WEEKDAY_SESSION, WEEKS } from '../data/sessions'
import { weekNumber, daysUntil } from './date'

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
export function buildSession(sessionId, week) {
  const s = SESSIONS[sessionId]
  if (!s) return null
  const phase = phaseOfWeek(week)
  const p = phase - 1
  const info = WEEKS[week - 1]
  const lighter = info?.test // Mon–Thu of test weeks use 2/3 of the sets
  const exercises = s.exercises.map((e) => {
    let sets = e.sets[p]
    if (lighter && sets > 1) sets = Math.max(1, Math.ceil((sets * 2) / 3))
    let interval = e.interval ? { ...e.interval[p] } : null
    if (interval && sessionId === 'athletic') {
      if (week === 5) interval.rounds = 3 // 4×4 starts as 3 rounds
      if (week === 9) interval.sets = 1 // repeated sprints start as 1 set
      if (lighter) interval.rounds = Math.max(1, Math.ceil((interval.rounds * 2) / 3))
    }
    return {
      lib: e.lib,
      type: e.type,
      name: e.names[p],
      dose: e.dose[p] + (lighter && e.sets[p] > 1 ? ` → ${sets} sets this week` : ''),
      sets,
      rest: e.rest[p],
      hold: e.hold ? e.hold[p] : 0,
      interval,
    }
  })
  return { ...s, phase, week, exercises, lighter }
}

export function workoutsInWeek(workouts, startDate, week) {
  return workouts.filter((w) => weekNumber(startDate, new Date(w.startedAt)) === week)
}
