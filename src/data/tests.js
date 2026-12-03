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

// Guided order for a test session. 'warmup' / 'cooldown' expand to those steps.
export const TEST_FLOW = [
  { kind: 'info', title: 'What this test is', body: 'This isn’t a workout — it’s a measurement. You do each test once at full effort; your numbers pick the starting version of each core exercise for you. You repeat the same test in Weeks 4, 8 and 12 to see exactly how much you’ve improved. It takes about 60–75 minutes. Rest fully between tests so each result is your real best.' },
  { kind: 'measure', ids: ['weight', 'chest', 'armRelaxed', 'armFlexed', 'waist', 'rhr'], title: 'Body measurements', body: 'Fill in what you can now. Weight and resting heart rate are best taken first thing this morning — enter those if you have them, or add them tomorrow morning in Progress.' },
  'warmup',
  { kind: 'maxreps', id: 'pushups', title: 'Max push-ups', body: 'Chest to fist height, body straight, no resting at the top. Stop when your form breaks, then enter how many you did.', rest: 180 },
  { kind: 'maxreps', id: 'squats', title: 'Max bodyweight squats', body: 'Thighs to parallel, no pausing. Stop when your form breaks.', rest: 180 },
  { kind: 'maxreps', id: 'rows', title: 'Max table rows', body: 'Under a sturdy table, knees bent, chest to the edge every rep.', rest: 120 },
  { kind: 'stopwatch', id: 'plank', title: 'Plank hold', body: 'Forearms down, straight line. Tap Start when you’re in position and Stop when your hips sag.', rest: 120 },
  { kind: 'stopwatch', id: 'wallsit', title: 'Wall sit', body: 'Back on the wall, thighs parallel. Start when in position, Stop when you can’t hold it.', rest: 180 },
  { kind: 'maxreps', id: 'bulgarian', title: 'Bulgarian split squats', body: 'Rear foot on a chair. Max clean reps on each leg — enter your weaker leg’s number.', rest: 180 },
  { kind: 'input', id: 'jump', title: 'Standing broad jump', body: 'Two feet, swing and jump, land and hold. Best of 3. Measure from the start line to your back heel.', placeholder: '2.10', rest: 90 },
  { kind: 'input', id: 'sprint', title: '30 m sprint', body: 'Outside, from a standing start — a friend times you on their phone. Best of 2, with 3 minutes’ rest between.', placeholder: '4.80', rest: 180 },
  { kind: 'stopwatch', id: 'run', format: 'mmss', title: '2.4 km run', body: 'Last test. Run 2.4 km as fast as you can at a steady pace. Tap Start as you set off and Stop at the finish.' },
  'cooldown',
]
