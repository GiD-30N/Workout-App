import { toNum } from '../components/TestForm'
import { metricIssue } from '../data/tests'
import { dayPlan } from './programme'
import { goalOf, maintenance, profileIssue } from './profile'

export const DEFAULT_WEIGHT = 70

export function currentWeight(state) {
  const ws = [...state.weights].sort((a, b) => new Date(a.at) - new Date(b.at))
  if (ws.length) return { kg: ws[ws.length - 1].kg, known: true }
  const d0 = metricIssue('weight', state.tests?.d0?.weight) ? null : toNum(state.tests?.d0?.weight)
  if (d0) return { kg: d0, known: true }
  if (state.profile?.weightKg && !profileIssue('weightKg', Number(state.profile.weightKg))) return { kg: Number(state.profile.weightKg), known: true }
  return { kg: DEFAULT_WEIGHT, known: false }
}

// With a profile: Mifflin–St Jeor maintenance + the goal's adjustment.
// Without one: the guide's rule of thumb (kg × 39 + 400 surplus, 1.8 g/kg protein).
// Rest days are a little lower, mostly from carbs.
export function targets(state, date = new Date()) {
  const { kg, known } = currentWeight(state)
  const plan = dayPlan(state.startDate, date, state.profile)
  const rest = plan.status === 'active' ? plan.sessionId === 'rest' : date.getDay() === 0
  const goal = goalOf(state.profile)
  const base = maintenance(state.profile, kg)
  const raw = base != null ? base + goal.kcal + (rest ? goal.rest : 0) : kg * 39 + 400 - (rest ? 300 : 0)
  const kcal = Math.round(raw / 50) * 50
  const protein = Math.round(kg * (base != null ? goal.protein : 1.8))
  return { kcal, protein, kg, known, rest, goal: base != null ? goal : null }
}

export function dayTotals(day) {
  const items = day?.items || []
  return items.reduce((a, i) => ({ kcal: a.kcal + i.kcal * i.qty, protein: a.protein + i.protein * i.qty }), { kcal: 0, protein: 0 })
}
