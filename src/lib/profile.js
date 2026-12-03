// The user's profile (set at sign-up, editable in Help).
export const GOALS = [
  { id: 'muscle', label: 'Build muscle', desc: 'Get bigger and stronger', kcal: 350, protein: 1.8, rest: -300 },
  { id: 'fatloss', label: 'Lose fat', desc: 'Get leaner, keep muscle', kcal: -450, protein: 2.0, rest: -150 },
  { id: 'fitness', label: 'Get fitter', desc: 'Stamina, strength, health', kcal: 0, protein: 1.6, rest: -200 },
  { id: 'sport', label: 'Play better', desc: 'Speed, power, match fitness', kcal: 200, protein: 1.7, rest: -250 },
]
export const SPORTS = ['Football', 'Basketball', 'Running', 'Other sport', 'No sport']

export const goalOf = (profile) => GOALS.find((g) => g.id === profile?.goal) || GOALS[0]

// Mifflin–St Jeor resting energy × 1.65 for ~6 training sessions a week
export function maintenance(profile, kg) {
  const { sex, age, heightCm } = profile || {}
  if (!age || !heightCm || !sex) return null
  const bmr = 10 * kg + 6.25 * heightCm - 5 * age + (sex === 'female' ? -161 : 5)
  return bmr * 1.65
}

export const ftInToCm = (ft, inch) => Math.round((Number(ft) || 0) * 30.48 + (Number(inch) || 0) * 2.54)
export const cmToFtIn = (cm) => { const t = (cm || 0) / 2.54; return [Math.floor(t / 12), Math.round(t % 12)] }
