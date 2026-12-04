import { ymd } from './date'
import { toNum } from '../components/TestForm'
import { weekNumber } from './date'
import { dayPlan, isTraining } from './programme'

const DAY = 864e5


// Training streak, following the user's own schedule: every training session
// adds 1; a planned training day with nothing logged breaks it; rest days
// never do, and today doesn't until it's over.
export function streaks(workouts, startDate, profile = {}) {
  const days = new Set(workouts.filter(isTraining).map((w) => ymd(new Date(w.startedAt))))
  const today = ymd(new Date())
  const walk = (from) => {
    let n = 0
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
    for (let i = 0; i < 400; i++) {
      const key = ymd(d)
      if (days.has(key)) n++
      else if (key === today) { /* today isn't over yet */ }
      else if (startDate) {
        const plan = dayPlan(startDate, d, profile)
        if (plan.status !== 'active') break // before the programme started
        if (plan.sessionId !== 'rest') break // a planned training day was missed
      } else if (d.getDay() !== 0) break
      d.setTime(d.getTime() - DAY)
    }
    return n
  }
  const current = walk(new Date())
  let best = current
  for (const k of days) best = Math.max(best, walk(new Date(k + 'T12:00')))
  return { current, best }
}

function maxTest(tests, id, time) {
  let best = null
  for (const p of Object.values(tests || {})) {
    const v = toNum(p?.[id], time)
    if (v == null) continue
    best = best == null ? v : time ? Math.min(best, v) : Math.max(best, v)
  }
  return best
}

const filled = (t) => t && Object.keys(t).some((k) => k !== '_at' && t[k] !== '')

export const BADGES = [
  { id: 'first', icon: 'dumbbell', title: 'First rep', desc: 'Finish your first workout', test: (s) => s.training.length >= 1 },
  { id: 'day0', icon: 'target', title: 'Baseline set', desc: 'Log your Day 0 test', test: (s) => filled(s.state.tests.d0) },
  { id: 'week', icon: 'calendar', title: 'Full week', desc: '6 sessions in one programme week', test: (s) => s.bestWeek >= 6 },
  { id: 'streak7', icon: 'bolt', title: 'On fire', desc: '7 training sessions in a row', test: (s) => s.streak.best >= 7 },
  { id: 'streak21', icon: 'bolt', title: 'Unstoppable', desc: '21 training sessions in a row', test: (s) => s.streak.best >= 21 },
  { id: 'w10', icon: 'dumbbell', title: '10 workouts', desc: 'Finish 10 workouts', test: (s) => s.training.length >= 10 },
  { id: 'w25', icon: 'dumbbell', title: '25 workouts', desc: 'Finish 25 workouts', test: (s) => s.training.length >= 25 },
  { id: 'w50', icon: 'dumbbell', title: '50 workouts', desc: 'Finish 50 workouts', test: (s) => s.training.length >= 50 },
  { id: 'hours10', icon: 'stopwatch', title: '10 hours in', desc: 'Train for 10 hours in total', test: (s) => s.hours >= 10 },
  { id: 'p1', icon: 'chart', title: 'Foundation done', desc: 'Log your Week 4 test', test: (s) => filled(s.state.tests.w4) },
  { id: 'p2', icon: 'chart', title: 'Builder', desc: 'Log your Week 8 test', test: (s) => filled(s.state.tests.w8) },
  { id: 'p3', icon: 'chart', title: 'Athlete 12', desc: 'Log your Week 12 test', test: (s) => filled(s.state.tests.w12) },
  { id: 'push30', icon: 'bolt', title: '30 push-ups', desc: '30 push-ups in one test', test: (s) => (maxTest(s.state.tests, 'pushups') || 0) >= 30 },
  { id: 'push40', icon: 'bolt', title: '40 push-ups', desc: '40 push-ups in one test', test: (s) => (maxTest(s.state.tests, 'pushups') || 0) >= 40 },
  { id: 'plank2', icon: 'stopwatch', title: 'Iron core', desc: 'Hold a 2-minute plank', test: (s) => (maxTest(s.state.tests, 'plank') || 0) >= 120 },
  { id: 'run11', icon: 'football', title: 'Engine on', desc: '2.4 km under 11:00', test: (s) => { const v = maxTest(s.state.tests, 'run', true); return v != null && v < 660 } },
  { id: 'kg3', icon: 'chart', title: '+3 kg', desc: 'Gain 3 kg from your first weigh-in', test: (s) => s.gain >= 3 },
  { id: 'kg5', icon: 'chart', title: '+5 kg', desc: 'Gain 5 kg from your first weigh-in', test: (s) => s.gain >= 5 },
  { id: 'early', icon: 'sun', title: 'Early bird', desc: 'Start a workout before 7 am', test: (s) => s.training.some((w) => new Date(w.startedAt).getHours() < 7) },
  { id: 'match', icon: 'football', title: 'Match fit', desc: 'Log a football match', test: (s) => s.state.workouts.some((w) => w.sessionId === 'match') },
  { id: 'protein7', icon: 'bowl', title: 'Well fed', desc: 'Hit your protein target on 7 days', test: (s) => s.proteinDays >= 7 },
]

export function computeStats(state, proteinTarget) {
  const training = state.workouts.filter(isTraining)
  const hours = state.workouts.reduce((a, w) => a + (w.durationSec || 0), 0) / 3600
  const ws = [...state.weights].sort((a, b) => new Date(a.at) - new Date(b.at))
  const gain = ws.length >= 2 ? ws[ws.length - 1].kg - ws[0].kg : 0
  const perWeek = {}
  if (state.startDate) training.forEach((w) => { const k = weekNumber(state.startDate, new Date(w.startedAt)); perWeek[k] = (perWeek[k] || 0) + 1 })
  const bestWeek = Math.max(0, ...Object.values(perWeek))
  const proteinDays = proteinTarget
    ? Object.values(state.food || {}).filter((d) => (d.items || []).reduce((a, i) => a + i.protein * i.qty, 0) >= proteinTarget).length
    : 0
  return { state, training, hours, gain, bestWeek, streak: streaks(state.workouts, state.startDate, state.profile), proteinDays }
}

export function unlockedBadges(stats) {
  return BADGES.filter((b) => { try { return b.test(stats) } catch { return false } })
}
