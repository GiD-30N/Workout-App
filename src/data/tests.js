// Test metrics. better: 'up' = higher is better, 'down' = lower is better
export const TEST_POINTS = [
  { id: 'd0', label: 'Day 0' },
  { id: 'w4', label: 'Week 4' },
  { id: 'w8', label: 'Week 8' },
  { id: 'w12', label: 'Week 12' },
]

export const METRICS = [
  { id: 'weight', label: 'Bodyweight', unit: 'kg', better: 'up', how: 'Morning, after the toilet, before food', ms: ['+1 to 2 kg', '+2.5 to 4 kg', '+3.5 to 6 kg'] },
  { id: 'chest', label: 'Chest', unit: 'cm', better: 'up', how: 'Tape at nipple line, arms relaxed, after a normal breath out', ms: ['+1 cm', '+2 to 3 cm', '+3 to 5 cm'] },
  { id: 'armRelaxed', label: 'Arm (relaxed)', unit: 'cm', better: 'up', how: 'Biggest point of right upper arm', ms: ['—', '—', '—'] },
  { id: 'armFlexed', label: 'Arm (flexed)', unit: 'cm', better: 'up', how: 'Biggest point, fully flexed', ms: ['+0.5 cm', '+1 cm', '+1.5 to 2 cm'] },
  { id: 'waist', label: 'Waist', unit: 'cm', better: 'down', how: 'At the navel, relaxed, after a normal breath out', ms: ['within +1 cm', 'within +1.5 cm', 'within +2 cm'] },
  { id: 'pushups', label: 'Max push-ups', unit: 'reps', better: 'up', how: 'Chest to fist height, body straight, no rest at top', ms: ['+30–50%', '~2× baseline', '2–3× baseline or 40+'] },
  { id: 'squats', label: 'Max squats', unit: 'reps', better: 'up', how: 'Thighs parallel, stop when form breaks', ms: ['+30%', 'Bulgarian 15/leg', '5+ shrimp/pistols per leg'] },
  { id: 'bulgarian', label: 'Bulgarian split squats', unit: 'reps/leg', better: 'up', how: 'Max per leg, clean form', ms: ['—', '15/leg', '—'] },
  { id: 'plank', label: 'Plank hold', unit: 's', better: 'up', how: 'Forearms, stop when hips sag', ms: ['60–90 s', '90–120 s', '2 min, then harder version'] },
  { id: 'rows', label: 'Table rows', unit: 'reps', better: 'up', how: 'Knees bent, chest to edge', ms: ['+3 reps', '12+ straight-legged', '10+ feet elevated'] },
  { id: 'wallsit', label: 'Wall sit', unit: 's', better: 'up', how: 'Thighs parallel', ms: ['—', '—', '—'] },
  { id: 'run', label: '2.4 km run', unit: 'min:s', better: 'down', time: true, how: 'As fast as you can, steady pace', ms: ['−30 s', '−60 s', '−90 s or more'] },
  { id: 'sprint', label: '30 m sprint', unit: 's', better: 'down', how: 'Standing start, friend times on phone', ms: ['−0.05 s', '−0.1 s', '−0.15 to 0.25 s'] },
  { id: 'jump', label: 'Broad jump', unit: 'm', better: 'up', how: 'Two feet, land and hold', ms: ['—', '—', '—'] },
  { id: 'hrDrop', label: 'HR drop 60 s after intervals', unit: 'bpm', better: 'up', how: 'Pulse right after last interval vs 60 s later', ms: ['—', '—', 'bigger drop'] },
  { id: 'rhr', label: 'Resting heart rate', unit: 'bpm', better: 'down', how: 'On waking, before getting up, 60 s count', ms: ['−2 bpm', '−4 bpm', '−5 to 8 bpm'] },
]

export const LEVELS = [
  { id: 'pushups', beg: 15, adv: 30, better: 'up' },
  { id: 'squats', beg: 30, adv: 50, better: 'up' },
  { id: 'plank', beg: 45, adv: 90, better: 'up' },
  { id: 'rows', beg: 5, adv: 12, better: 'up' },
  { id: 'wallsit', beg: 45, adv: 90, better: 'up' },
  { id: 'sprint', beg: 5.0, adv: 4.5, better: 'down' },
  { id: 'jump', beg: 2.0, adv: 2.4, better: 'up' },
  { id: 'rhr', beg: 75, adv: 60, better: 'down' },
]
