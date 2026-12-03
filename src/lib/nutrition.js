import { toNum } from '../components/TestForm'
import { dayPlan } from './programme'

export const DEFAULT_WEIGHT = 70

export function currentWeight(state) {
  const ws = [...state.weights].sort((a, b) => new Date(a.at) - new Date(b.at))
  if (ws.length) return { kg: ws[ws.length - 1].kg, known: true }
  const d0 = toNum(state.tests?.d0?.weight)
  if (d0) return { kg: d0, known: true }
  return { kg: DEFAULT_WEIGHT, known: false }
}

// Same rules as the nutrition guide: maintenance ≈ kg × 38–40, +300–500 surplus,
// protein ≈ 1.8 g/kg; rest days ~300 kcal less (from carbs).
export function targets(state, date = new Date()) {
  const { kg, known } = currentWeight(state)
  const plan = dayPlan(state.startDate, date)
  const rest = plan.status === 'active' ? plan.sessionId === 'rest' : date.getDay() === 0
  const kcal = Math.round((kg * 39 + 400 - (rest ? 300 : 0)) / 50) * 50
  const protein = Math.round(kg * 1.8)
  return { kcal, protein, kg, known, rest }
}

export function dayTotals(day) {
  const items = day?.items || []
  return items.reduce((a, i) => ({ kcal: a.kcal + i.kcal * i.qty, protein: a.protein + i.protein * i.qty }), { kcal: 0, protein: 0 })
}
