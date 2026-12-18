import { SESSIONS, WEEKS, COOLDOWN, GLUTE_COOLDOWN, gluteSessionExercises, SPLITS, DEFAULT_DAYS } from '../data/sessions.js'
import { weekNumber, daysUntil } from './date.js'
import { LADDERS } from '../data/ladders.js'

export const TOTAL_WEEKS = 12

export function phaseOfWeek(week) {
  if (week <= 4) return 1
  if (week <= 8) return 2
  return 3
}

export const testPointForWeek = (week) => ({ 4: 'w4', 8: 'w8', 12: 'w12' })[week] || null

// ---------- the user's schedule ----------
// profile.days: 3–6 training days a week · profile.trainDays: which weekdays (0 = Sun)
// profile.level: 'new' gets 2 easy Foundation weeks before week 1
export const FOUNDATION_WEEKS = 2
const monFirst = (d) => (d === 0 ? 7 : d)
export function scheduleOf(profile = {}) {
  const days = [3, 4, 5, 6].includes(profile.days) ? profile.days : 6
  let trainDays = Array.isArray(profile.trainDays) && profile.trainDays.length === days ? [...profile.trainDays] : DEFAULT_DAYS[days]
  trainDays = trainDays.sort((x, y) => monFirst(x) - monFirst(y))
  return { days, trainDays, sessions: SPLITS[days], foundationWeeks: profile.level === 'new' ? FOUNDATION_WEEKS : 0 }
}
export const totalWeeks = (profile) => TOTAL_WEEKS + scheduleOf(profile).foundationWeeks

// Session for each weekday (index 0 = Sunday) in a given programme week
export function weekSessions(profile, info) {
  const sch = scheduleOf(profile)
  const out = Array(7).fill('rest')
  sch.trainDays.forEach((d, i) => { out[d] = sch.sessions[i] })
  // test weeks: the last training day becomes test day
  if (info?.test) out[sch.trainDays[sch.trainDays.length - 1]] = 'test'
  return out
}

// What should happen on a given date?
export function dayPlan(startDate, date = new Date(), profile = {}) {
  if (!startDate) return { status: 'unset' }
  const until = daysUntil(startDate, date)
  if (until > 0) return { status: 'upcoming', daysUntil: until }
  const sch = scheduleOf(profile)
  const rawWeek = weekNumber(startDate, date)
  const foundation = rawWeek <= sch.foundationWeeks ? rawWeek : null
  const week = foundation ? 1 : rawWeek - sch.foundationWeeks
  if (week > TOTAL_WEEKS) return { status: 'complete', week, rawWeek }
  const phase = phaseOfWeek(week)
  const info = foundation
    ? { week: 1, phase: 1, foundation, note: foundation === 1 ? 'learn each movement with easy versions. Stop with 3–4 reps left in the tank.' : 'Same easy versions, a little smoother and steadier. Week 1 starts next week.', rir: 'RIR 3–4' }
    : WEEKS[week - 1]
  const dow = date.getDay()
  // The start day is the Day 0 test day: no workout that day, so the first session is the next training day.
  const day0 = until === 0
  const sessionId = day0 ? 'rest' : weekSessions(profile, info)[dow]
  const note = day0
    ? 'Day 0 test day: do your baseline test today. Your first workout is your next training day.'
    : sessionId === 'test' ? 'Test day: retest instead of training, so you can see your progress.' : null
  return { status: 'active', week, rawWeek, foundation, phase, info, dow, sessionId, note, schedule: sch }
}

// Build the exact exercise list for a session in a given week
// Extra instructions in the phase dose after the rep range, e.g. ", tempo 3-1-1"
const extraOf = (dose = '') => { const m = dose.match(/,\s*(.+)$/); return m ? `, ${m[1]}` : '' }

// Build the exact exercise list for a session in a given week.
// `levels` (from state.levels) picks each core movement's personal variation.
// Glute focus: on by default for women, anyone can switch it in their profile
const GLUTE_PLAN_IDS = { lowerA: 1, upperA: 1, upperB: 1, lowerB: 1, engine: 1, fullA: 1, fullB: 1, fullB4: 1, fullC: 1 }
export const gluteFocus = (profile = {}) => profile.glutes ?? profile.sex === 'female'
export const cooldownFor = (profile) => (gluteFocus(profile) ? [...COOLDOWN.slice(0, -1), ...GLUTE_COOLDOWN, COOLDOWN[COOLDOWN.length - 1]] : COOLDOWN)

// Foundation weeks (beginners): at most 2 sets, one step easier, no jumping or sprinting yet
const FOUNDATION_SKIP = new Set(['nordic', 'pogo', 'jumps', 'lateralBound', 'sprint', 'shuttle'])

export function buildSession(sessionId, week, levels = {}, profile = {}, opts = {}) {
  const s = SESSIONS[sessionId]
  if (!s) return null
  const phase = phaseOfWeek(week)
  const p = phase - 1
  const info = WEEKS[week - 1]
  const found = !!opts.foundation
  const lighter = !found && info?.test // test weeks use 2/3 of the sets
  let source = gluteFocus(profile) ? gluteSessionExercises(sessionId, s.exercises) : s.exercises
  if (found) source = source.filter((e) => !FOUNDATION_SKIP.has(e.lib))
  const exercises = source.map((e) => {
    let sets = e.sets[p]
    if (found) sets = Math.min(sets, 2)
    if (lighter && sets > 1) sets = Math.max(1, Math.ceil((sets * 2) / 3))
    let interval = e.interval ? { ...e.interval[p] } : null
    if (interval && sessionId === 'athletic') {
      if (week === 5) interval.rounds = 3 // 4×4 starts as 3 rounds
      if (week === 9) interval.sets = 1 // repeated sprints start as 1 set
      if (lighter) interval.rounds = Math.max(1, Math.ceil((interval.rounds * 2) / 3))
    }
    if (interval && found) {
      interval.rounds = Math.min(interval.rounds, 5)
      interval.sets = 1
    }
    const lighterNote = lighter && e.sets[p] > 1 ? ` → ${sets} sets this week` : ''
    if (e.ladder) {
      const L = LADDERS[e.ladder]
      const lv = levels[e.ladder] || { idx: L.fallback, by: 'default', note: 'Standard start — log your Day 0 test to personalise this' }
      const idx = Math.max(0, Math.min(L.steps.length - 1, lv.idx - (found ? 1 : 0)))
      const st = L.steps[idx]
      const per = st.per ? `/${st.per}` : ''
      const hold = st.hold ? st.hold[p] : 0
      const extra = hold ? '' : extraOf(e.dose[p]).replace(/,\s*tempo 3-1-1/, st.name.includes('tempo') ? '' : ', tempo 3-1-1')
      const dose = hold ? `${e.sets[p]} × ${hold} s${per}` : `${e.sets[p]} × ${st.reps[0]}–${st.reps[1]}${per}${extra}`
      return {
        lib: e.lib, type: e.type, name: st.name, dose: (found ? dose.replace(/^\d+ ×/, `${sets} ×`) : dose) + lighterNote, sets, rest: e.rest[p], hold, interval: null, foundation: found,
        ladder: e.ladder, level: idx, levels: L.steps.length, min: st.reps?.[0] ?? 0, max: st.reps?.[1] ?? 0, why: lv.note, by: lv.by,
      }
    }
    return {
      lib: e.lib,
      type: e.type,
      name: e.names[p],
      dose: (found ? e.dose[p].replace(/^\d+ ×/, `${sets} ×`) : e.dose[p]) + lighterNote,
      sets,
      rest: e.rest[p],
      hold: e.hold ? e.hold[p] : 0,
      interval,
    }
  })
  return { ...s, phase, week, exercises, lighter, foundation: found, minutes: found ? '30–40' : s.minutes, cooldown: cooldownFor(profile), glutes: gluteFocus(profile) && !!GLUTE_PLAN_IDS[sessionId] }
}

// A real training session: not a football match and not the Day 0 baseline test
// (retests in weeks 4/8/12 replace a training day, so they do count).
export const isTraining = (w) => w.sessionId !== 'match' && !(w.sessionId === 'test' && (w.point === 'd0' || !w.point))

export function workoutsInWeek(workouts, startDate, week) {
  return workouts.filter((w) => weekNumber(startDate, new Date(w.startedAt)) === week)
}
