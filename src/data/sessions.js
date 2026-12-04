// Each exercise stores one value per phase: [Phase 1, Phase 2, Phase 3].
// sets  = number of set checkboxes shown in workout mode
// rest  = rest-timer length in seconds after each set
// hold  = (optional) seconds per set for timed holds — starts a hold timer
// interval = (optional) work/rest timer config per phase
// lib   = id in library.js for the how-to card

export const SESSIONS = {
  lowerA: {
    id: 'lowerA',
    title: 'Lower A',
    subtitle: 'Strength',
    focus: 'Quads, glutes, adductors, calves',
    tag: 'Build',
    minutes: '50–60',
    pelvic: 'full',
    exercises: [
      { ladder: 'squat', lib: 'squat', type: 'Build', names: ['Tempo squat', '1.5-rep squat', 'Shrimp squat or assisted pistol'], dose: ['3 × 12–20, tempo 3-1-1', '4 × 10–15', '4 × 5–8/leg'], sets: [3, 4, 4], rest: [90, 90, 120] },
      { ladder: 'split', lib: 'splitSquat', type: 'Build', names: ['Split squat', 'Bulgarian split squat', 'Deficit Bulgarian split squat'], dose: ['3 × 8–12/leg', '3 × 8–12/leg, tempo 3-1-1', '4 × 8–12/leg, 1.5 reps'], sets: [3, 3, 4], rest: [90, 90, 90] },
      { lib: 'cossack', type: 'Build + Mobility', names: ['Cossack squat', 'Cossack squat', 'Cossack squat, 2 s pause'], dose: ['2 × 6/side', '3 × 8/side', '3 × 8/side, 2 s pause'], sets: [2, 3, 3], rest: [60, 60, 60] },
      { lib: 'wallSit', type: 'Endure', names: ['Wall sit', 'Wall sit', 'Wall sit'], dose: ['3 × 30–45 s', '3 × 45–60 s', '3 × 60–90 s'], sets: [3, 3, 3], rest: [60, 60, 60], hold: [40, 50, 75] },
      { lib: 'calf', type: 'Build', names: ['Single-leg calf raise on a step', 'Single-leg calf raise, 2 s pause at top', 'Single-leg calf raise, 2 s stretch at bottom'], dose: ['3 × 12–15/leg', '4 × 12–20/leg', '4 × 15–20/leg'], sets: [3, 4, 4], rest: [50, 50, 50] },
      { lib: 'plank', type: 'Build (core)', names: ['Side plank', 'Side plank', 'Side plank, top leg raised'], dose: ['3 × 20–30 s/side', '3 × 30–45 s/side', '3 × 30–45 s/side'], sets: [3, 3, 3], rest: [45, 45, 45], hold: [25, 40, 40] },
      { lib: 'pelvic', type: 'Prehab', names: ['Pelvic floor: full set', 'Pelvic floor: full set', 'Pelvic floor: full set'], dose: ['See Guide → Pelvic floor', 'See Guide → Pelvic floor', 'See Guide → Pelvic floor'], sets: [1, 1, 1], rest: [0, 0, 0] },
    ],
  },
  upperA: {
    id: 'upperA',
    title: 'Upper A',
    subtitle: 'Push',
    focus: 'Chest, shoulders, triceps, core',
    tag: 'Build',
    minutes: '50–60',
    pelvic: null,
    exercises: [
      { ladder: 'push', lib: 'pushup', type: 'Build', names: ['Push-up', 'Decline push-up (feet on bed)', 'Archer push-up'], dose: ['3 × 8–15', '4 × 8–12', '4 × 5–8/side'], sets: [3, 4, 4], rest: [90, 120, 120] },
      { ladder: 'pike', lib: 'pike', type: 'Build (shoulders)', names: ['Pike push-up', 'Feet-elevated pike push-up', 'Wall handstand push-up negatives'], dose: ['3 × 6–10', '4 × 6–10', '4 × 3–5 (5 s lowering)'], sets: [3, 4, 4], rest: [120, 120, 120] },
      { lib: 'pushup', type: 'Build → Power', names: ['Wide push-up', 'Deficit push-up (hands on two chairs)', 'Clap push-up'], dose: ['3 × 10–15', '3 × 8–12, tempo 3-1-1', '4 × 4–6 explosive'], sets: [3, 3, 4], rest: [90, 90, 120] },
      { ladder: 'dips', lib: 'dips', type: 'Build (triceps)', names: ['Chair dips, knees bent', 'Chair dips, legs straight', 'Chair dips, feet elevated'], dose: ['3 × 8–12', '3 × 10–15', '3 × 10–15, tempo 3-0-1'], sets: [3, 3, 3], rest: [90, 90, 90] },
      { ladder: 'diamond', lib: 'pushup', type: 'Build (triceps)', names: ['Diamond push-up', 'Diamond push-up', 'Diamond push-up, tempo 3-1-1'], dose: ['3 × 6–10 (knees allowed)', '3 × 8–12', '3 × 8–12'], sets: [3, 3, 3], rest: [75, 75, 75] },
      { ladder: 'plank', lib: 'plank', type: 'Build (core)', names: ['Plank', 'Long-lever plank', 'RKC plank (max tension)'], dose: ['3 × 30–45 s', '3 × 45–60 s', '3 × 20–30 s'], sets: [3, 3, 3], rest: [45, 45, 45], hold: [40, 50, 25] },
      { ladder: 'abs', lib: 'hollow', type: 'Build (core)', names: ['Dead bug', 'Hollow hold', 'Hollow rocks'], dose: ['3 × 8/side', '3 × 20–30 s', '3 × 15–20'], sets: [3, 3, 3], rest: [45, 45, 45] },
    ],
  },
  athletic: {
    id: 'athletic',
    title: 'Athletic',
    subtitle: 'Speed & Power',
    focus: 'Sprints, agility, jumps, intervals',
    tag: 'Power + Endure',
    minutes: '50–60',
    pelvic: null,
    intro:
      'Outdoors on a flat field or quiet road. Do the warm-up plus the sprint drills (Guide → Football). Jumps and sprints first while fresh, conditioning last. Rest fully between sprint reps — quality over fatigue.',
    noSpace:
      'No space outdoors? Replace sprints, shuttles and intervals with: high knees 6 × 15 s fast / 45 s rest, fast feet in place 6 × 10 s, then burpee intervals (P1: 8 × 20 s on / 40 s off · P2: 10 × 30/30 · P3: 12 × 30/30 with tuck jumps).',
    exercises: [
      { lib: 'drills', type: 'Technique', names: ['Sprint drills', 'Sprint drills', 'Sprint drills'], dose: ['A-march, A-skip, B-skip, wall drive, 2 build-ups', 'Same, 8–10 min', 'Same, 8–10 min'], sets: [1, 1, 1], rest: [0, 0, 0] },
      { lib: 'pogo', type: 'Power', names: ['Pogo hops', 'Pogo hops', 'Single-leg pogos'], dose: ['3 × 15', '3 × 20', '3 × 10/leg'], sets: [3, 3, 3], rest: [60, 60, 60] },
      { lib: 'jumps', type: 'Power', names: ['Standing broad jump', 'Standing broad jump', '3 consecutive broad jumps'], dose: ['3 × 3', '4 × 3', '4 × 3 (each rep = 3 jumps)'], sets: [3, 4, 4], rest: [90, 90, 90] },
      { lib: 'lateralBound', type: 'Power + Balance', names: ['Lateral bound (stick 2 s)', 'Lateral bound', 'Continuous lateral bounds'], dose: ['3 × 4/side', '3 × 5/side', '3 × 6/side'], sets: [3, 3, 3], rest: [75, 75, 75] },
      { lib: 'jumps', type: 'Power', names: ['Squat jump', 'Tuck jump', 'Alternating split-squat jump'], dose: ['3 × 5', '3 × 5', '3 × 6/leg'], sets: [3, 3, 3], rest: [90, 90, 90] },
      { lib: 'sprint', type: 'Power (speed)', names: ['Acceleration sprints', 'Acceleration sprints', 'Sprints + flying 20s'], dose: ['6 × 10 m at 90%', '6 × 20 m at 95%', '4 × 20 m + 4 flying 20 m'], sets: [6, 6, 8], rest: [75, 90, 90] },
      { lib: 'shuttle', type: 'Power (agility)', names: ['5-10-5 shuttle', '5-10-5 shuttle', 'Reactive shuttle (friend points)'], dose: ['4 reps at 80%', '6 reps at 95%', '6 reps reactive'], sets: [4, 6, 6], rest: [75, 75, 75] },
      {
        lib: 'intervals', type: 'Endure',
        names: ['Short intervals 15/45', 'Norwegian 4×4', 'Repeated-sprint sets'],
        dose: ['8 × (15 s fast run / 45 s walk)', '4 × 4 min at RPE 8, 3 min easy jog between', '2 sets of 6 × 30 m sprint, starting every 25 s, 4 min between sets'],
        sets: [1, 1, 1], rest: [0, 0, 0],
        interval: [
          { sets: 1, rounds: 8, work: 15, rest: 45, setRest: 0, workLabel: 'Fast run', restLabel: 'Walk' },
          { sets: 1, rounds: 4, work: 240, rest: 180, setRest: 0, workLabel: 'Hard — RPE 8', restLabel: 'Easy jog' },
          { sets: 2, rounds: 6, work: 25, rest: 0, setRest: 240, workLabel: 'Sprint 30 m + walk back', restLabel: 'Recover' },
        ],
      },
    ],
  },
  upperB: {
    id: 'upperB',
    title: 'Upper B',
    subtitle: 'Pull & Arms',
    focus: 'Back, rear delts, biceps, core',
    tag: 'Build',
    minutes: '45–55',
    pelvic: 'full',
    intro: 'Table rows: use a heavy, sturdy table that won’t tip (test it first). Never a plastic table.',
    exercises: [
      { ladder: 'row', lib: 'tableRow', type: 'Build (back)', names: ['Table row, knees bent', 'Table row, legs straight', 'Table row, feet elevated'], dose: ['3 × 6–10', '4 × 8–12, 3 s lowering', '4 × 8–12, 3 s lowering'], sets: [3, 4, 4], rest: [120, 120, 120] },
      { lib: 'towelRow', type: 'Build (back + biceps)', names: ['Towel door row', 'Underhand table row', 'Underhand row, 3 s hold at top'], dose: ['3 × 10–12', '3 × 8–12', '3 × 8–10'], sets: [3, 3, 3], rest: [90, 90, 90] },
      { lib: 'ytw', type: 'Build (rear delts)', names: ['Prone Y-T-W raise', 'Prone Y-T-W raise', 'Prone Y-T-W raise, 2 s hold'], dose: ['2 × 6 each letter', '3 × 8 each', '3 × 10 each'], sets: [2, 3, 3], rest: [45, 45, 45] },
      { lib: 'snowAngel', type: 'Build (upper back)', names: ['Reverse snow angel', 'Reverse snow angel', 'Reverse snow angel, slow'], dose: ['3 × 10', '3 × 12', '3 × 15'], sets: [3, 3, 3], rest: [45, 45, 45] },
      { lib: 'towelCurl', type: 'Build (biceps)', names: ['Towel curl iso at 90°', '3-position towel iso', 'Self-resisted one-arm curl'], dose: ['3 × 20 s hold', '3 × (10 s low, mid, high)', '3 × 8/arm, 4 s each way'], sets: [3, 3, 3], rest: [60, 60, 60], hold: [20, 30, 0] },
      { lib: 'superman', type: 'Build (lower back)', names: ['Superman hold', 'Back extension, 2 s hold', 'Back extension + hold'], dose: ['3 × 20 s', '3 × 12', '3 × 15 + 30 s hold'], sets: [3, 3, 3], rest: [45, 45, 45], hold: [20, 0, 0] },
      { ladder: 'legraise', lib: 'legRaise', type: 'Build (abs)', names: ['Lying leg raise', 'Slow leg raise (3 s down)', 'V-up'], dose: ['3 × 8–12', '3 × 12–15', '3 × 10–12'], sets: [3, 3, 3], rest: [60, 60, 60] },
      { lib: 'pelvic', type: 'Prehab', names: ['Pelvic floor: full set', 'Pelvic floor: full set', 'Pelvic floor: full set'], dose: ['See Guide → Pelvic floor', 'See Guide → Pelvic floor', 'See Guide → Pelvic floor'], sets: [1, 1, 1], rest: [0, 0, 0] },
    ],
  },
  lowerB: {
    id: 'lowerB',
    title: 'Lower B',
    subtitle: 'Posterior Chain',
    focus: 'Hamstrings, glutes, single-leg, injury-proofing',
    tag: 'Build + Prehab',
    minutes: '50–60',
    pelvic: null,
    intro: 'Hamstring and injury-proofing day. Nordic curls and Copenhagen planks are two of the best-evidenced exercises against football hamstring and groin injuries.',
    exercises: [
      { ladder: 'bridge', lib: 'bridge', type: 'Build', names: ['Glute bridge, 2 s squeeze', 'Single-leg glute bridge', 'Single-leg hip thrust (shoulders on sofa)'], dose: ['3 × 15', '3 × 10–12/leg', '4 × 10–12/leg'], sets: [3, 3, 4], rest: [75, 75, 75] },
      { ladder: 'nordic', lib: 'nordic', type: 'Build + Prehab', names: ['Nordic curl negatives', 'Nordic hamstring curl', 'Nordic curl, 5 s lowering'], dose: ['2 × 3–5', '3 × 4–6', '3 × 6–8'], sets: [2, 3, 3], rest: [120, 120, 120] },
      { lib: 'sldl', type: 'Build + Balance', names: ['Single-leg RDL (fingertips on wall)', 'Single-leg RDL, tempo 3-1-1', 'Single-leg RDL (backpack if available)'], dose: ['3 × 8/leg', '3 × 10/leg', '3 × 12/leg'], sets: [3, 3, 3], rest: [60, 60, 60] },
      { lib: 'stepUp', type: 'Build', names: ['Step-up (knee-height chair or stair)', 'Step-up, 3 s lowering', 'Explosive step-up'], dose: ['3 × 8–10/leg', '3 × 10–12/leg', '3 × 8/leg'], sets: [3, 3, 3], rest: [75, 75, 75] },
      { lib: 'copenhagen', type: 'Prehab (groin)', names: ['Copenhagen plank, knee on chair', 'Copenhagen plank, knee on chair', 'Copenhagen plank, foot on chair'], dose: ['3 × 15 s/side', '3 × 20–30 s/side', '3 × 20–30 s/side'], sets: [3, 3, 3], rest: [45, 45, 45], hold: [15, 25, 25] },
      { lib: 'calf', type: 'Build + Prehab', names: ['Bent-knee calf raise + tibialis raise', 'Bent-knee calf raise + tibialis raise', 'Single-leg bent-knee calf raise + tibialis raise'], dose: ['3 × 15–20 each', '3 × 20 each', '3 × 15/leg + 3 × 20 tib'], sets: [3, 3, 3], rest: [45, 45, 45] },
      { lib: 'balance', type: 'Prehab', names: ['Single-leg balance', 'Single-leg balance, eyes closed', 'Balance on pillow with head turns'], dose: ['3 × 30 s/leg', '3 × 30 s/leg', '3 × 30 s/leg'], sets: [3, 3, 3], rest: [15, 15, 15], hold: [30, 30, 30] },
    ],
  },
  engine: {
    id: 'engine',
    title: 'Engine',
    subtitle: 'Run & Mobility',
    focus: 'Easy aerobic run, mobility flow, core',
    tag: 'Endure + Mobility',
    minutes: '50–70',
    pelvic: 'relax',
    intro: 'Run on grass or a dirt track when you can — easier on shins than tar. In the heat, run early morning or after 6 pm and carry water.',
    exercises: [
      {
        lib: 'zone2', type: 'Endure',
        names: ['Zone 2 run', 'Zone 2 run', 'Zone 2 run, last 10 min at RPE 6'],
        dose: ['25–35 min (walk breaks fine)', '35–45 min continuous', '40–45 min'],
        sets: [1, 1, 1], rest: [0, 0, 0],
        interval: [
          { sets: 1, rounds: 1, work: 30 * 60, rest: 0, setRest: 0, workLabel: 'Easy run — talk in full sentences', restLabel: '' },
          { sets: 1, rounds: 1, work: 40 * 60, rest: 0, setRest: 0, workLabel: 'Easy run — talk in full sentences', restLabel: '' },
          { sets: 1, rounds: 1, work: 42 * 60, rest: 0, setRest: 0, workLabel: 'Easy, last 10 min at RPE 6', restLabel: '' },
        ],
      },
      { lib: 'mobility', type: 'Mobility', names: ['Mobility flow', 'Mobility flow', 'Mobility flow'], dose: ['15 min (Guide → Recovery)', '15 min', '15 min'], sets: [1, 1, 1], rest: [0, 0, 0] },
      { lib: 'birdDog', type: 'Build (core control)', names: ['Bird dog', 'Bird dog + plank shoulder taps', 'Bird dog + bear crawl'], dose: ['3 × 8/side', '3 × 8/side + 3 × 20 taps', '3 × 8/side + 3 × 15 m crawl'], sets: [3, 3, 3], rest: [45, 45, 45] },
      { lib: 'pelvicRelax', type: 'Prehab', names: ['Pelvic floor: relaxation & breathing', 'Pelvic floor: relaxation & breathing', 'Pelvic floor: relaxation & breathing'], dose: ['~5 min', '~5 min', '~5 min'], sets: [1, 1, 1], rest: [0, 0, 0] },
    ],
  },
  rest: {
    id: 'rest',
    title: 'Rest',
    subtitle: 'Recover',
    focus: 'Full rest. Optional 20–30 min walk + 10 min stretching.',
    tag: 'Recovery',
    minutes: '—',
    pelvic: null,
    exercises: [],
  },
}

// JS getDay(): 0 = Sunday … 6 = Saturday
export const WEEKDAY_SESSION = ['rest', 'lowerA', 'upperA', 'athletic', 'upperB', 'lowerB', 'engine']
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Warm-up and cool-down: secs = timed step (Start → rings → next); no secs = tap Done
export const WARMUP = [
  { text: 'Jog in place or rope-less skipping', cue: 'Ease up to a light sweat.', secs: 120, demo: 'zone2' },
  { text: 'Arm circles', cue: '10 forward, then 10 back. Big, controlled circles.', secs: 30 },
  { text: 'Cat-cow', cue: 'On hands and knees, round then arch your back. 8 slow reps.', secs: 40, demo: 'mobility' },
  { text: "World's greatest stretch", cue: 'Lunge, elbow to instep, rotate your arm to the sky. 4 per side.', secs: 60 },
  { text: 'Leg swings', cue: '10 front-to-back and 10 side-to-side per leg. Hold a wall.', secs: 60, demo: 'balance' },
  { text: 'Squats and glute bridges', cue: '10 bodyweight squats, then 10 glute bridges.', secs: 60, demo: 'squat' },
  { text: 'Inchworm to push-up', cue: 'Walk hands out, 1 push-up, walk back. 5 reps.', secs: 45, demo: 'pushup' },
  { text: 'One easy set of the first exercise', cue: 'Half effort — just rehearse the movement.' },
]

export const COOLDOWN = [
  { text: 'Walk and breathe', cue: 'In 4 s through the nose, out 6 s. Let your heart rate come down.', secs: 120, demo: 'pelvicRelax' },
  { text: 'Doorway chest stretch', cue: 'Forearms on a door frame, step through gently.', secs: 40 },
  { text: 'Kneeling hip flexor stretch', cue: '40 s per side — switch at halfway.', secs: 80 },
  { text: 'Lying hamstring stretch', cue: '40 s per side — switch at halfway.', secs: 80 },
  { text: 'Wall calf stretch', cue: '40 s per side — switch at halfway.', secs: 80 },
  { text: "Child's pose", cue: 'Knees wide, arms long, breathe into your lower back.', secs: 40 },
]

export const WEEKS = [
  { week: 1, phase: 1, note: 'Learn every movement. Bottom of each rep range. Nordics only 2 × 3.', rir: 'RIR 3' },
  { week: 2, phase: 1, note: 'Add 1–2 reps per set where form is perfect.', rir: 'RIR 2–3' },
  { week: 3, phase: 1, note: 'Reach the top of the rep ranges. Wednesday sprints at full 90%.', rir: 'RIR 2' },
  { week: 4, phase: 1, test: true, note: 'Mon–Thu: 2/3 of the usual sets. Fri: rest. Sat: Week 4 tests instead of the run.', rir: 'RIR 3' },
  { week: 5, phase: 2, note: 'Switch to Phase 2 variations. Norwegian 4×4 starts as 3 rounds.', rir: 'RIR 2' },
  { week: 6, phase: 2, note: 'Full 4 rounds of 4×4. Add reps toward the top of ranges.', rir: 'RIR 1–2' },
  { week: 7, phase: 2, note: 'Hardest week of Phase 2. Slowest tempos, top of rep ranges.', rir: 'RIR 1' },
  { week: 8, phase: 2, test: true, note: 'Mon–Thu at 2/3 of sets. Fri: rest. Sat: Week 8 tests.', rir: 'RIR 3' },
  { week: 9, phase: 3, note: 'Switch to Phase 3 variations. Repeated-sprint sets start as 1 set.', rir: 'RIR 2' },
  { week: 10, phase: 3, note: 'Full repeated-sprint sets. Push explosive reps hard.', rir: 'RIR 1–2' },
  { week: 11, phase: 3, note: 'Peak week. Last set of each Build exercise can go to RIR 0.', rir: 'RIR 0–1' },
  { week: 12, phase: 3, test: true, note: 'Mon–Thu at 2/3 of sets. Fri: rest. Sat: final tests.', rir: 'RIR 3' },
]

export const PHASES = {
  1: { name: 'Foundation', desc: 'Conditioning, mobility, technique and consistency' },
  2: { name: 'Build', desc: 'Progressive overload, muscle, strength and endurance' },
  3: { name: 'Power', desc: 'Explosive power, athletic performance and muscle' },
}

// ---------- Glute focus ----------
// On by default for women (anyone can switch it in their profile).
// Same fitness week — sprints and runs stay — with extra glute work and
// flexibility added to the strength days.
const G = {
  curtsy: { lib: 'curtsy', type: 'Build (glutes)', names: ['Curtsy lunge', 'Curtsy lunge, 3 s lowering', 'Curtsy lunge, 2 s pause at the bottom'], dose: ['3 × 10/leg', '3 × 12/leg', '3 × 12/leg'], sets: [3, 3, 3], rest: [60, 60, 60] },
  sideLeg: { lib: 'sideLeg', type: 'Build (side glutes)', names: ['Side-lying leg raise', 'Side-lying leg raise, 2 s hold at top', 'Side-lying leg raise + 10 pulses'], dose: ['3 × 15/side', '3 × 15/side', '3 × 15/side + 10 pulses'], sets: [3, 3, 3], rest: [45, 45, 45] },
  frog: { lib: 'frogPump', type: 'Build (glutes)', names: ['Frog pump', 'Frog pump, 2 s squeeze', 'Frog pump, 1½ reps'], dose: ['3 × 20', '3 × 25', '3 × 20'], sets: [3, 3, 3], rest: [45, 45, 45] },
  donkey: { lib: 'donkeyKick', type: 'Build (glutes)', names: ['Donkey kick', 'Donkey kick, 2 s squeeze', 'Donkey kick + 10 pulses'], dose: ['3 × 15/leg', '3 × 15/leg', '3 × 15/leg + 10 pulses'], sets: [3, 3, 3], rest: [45, 45, 45] },
  flex: { lib: 'flexibility', type: 'Flexibility', names: ['Hip & leg flexibility', 'Hip & leg flexibility', 'Hip & leg flexibility'], dose: ['10 min (pigeon, butterfly, frog, side-split rock)', '10 min', '12 min, longer holds'], sets: [1, 1, 1], rest: [0, 0, 0] },
}
// replace: first exercise whose first name matches → new one; after: insert after the matching lib
export const GLUTE_PLAN = {
  lowerA: [{ replace: 'Wall sit', with: G.curtsy }, { after: 'curtsy', add: G.sideLeg }],
  upperA: [{ replace: 'Wide push-up', with: G.frog }],
  upperB: [{ after: 'superman', add: G.donkey }],
  lowerB: [{ after: 'copenhagen', add: G.sideLeg }],
  engine: [{ after: 'mobility', add: G.flex }],
  fullA: [{ after: 'splitSquat', add: G.sideLeg }],
  fullB: [{ after: 'bridge', add: G.frog }],
  fullB4: [{ after: 'bridge', add: G.frog }],
  fullC: [{ after: 'nordic', add: G.donkey }],
}
export const GLUTE_COOLDOWN = [
  { text: 'Pigeon stretch', cue: 'Front shin across, back leg long, sink your hips. 40 s per side — switch at halfway.', secs: 80 },
  { text: 'Butterfly stretch', cue: 'Soles together, knees out, sit tall, then lean forward gently.', secs: 40, demo: 'flexibility' },
]
export const gluteSessionExercises = (sessionId, list) => {
  const ops = GLUTE_PLAN[sessionId]
  if (!ops) return list
  let out = [...list]
  for (const op of ops) {
    if (op.replace) {
      const i = out.findIndex((e) => e.names[0] === op.replace)
      if (i >= 0) out[i] = op.with
    } else {
      const i = out.findIndex((e) => e.lib === op.after)
      out.splice(i >= 0 ? i + 1 : out.length, 0, op.add)
    }
  }
  return out
}

// ---------- Shorter weeks ----------
// 3 days: three full-body sessions (legs + upper body + core each time, so every
// muscle is trained about twice a week). 4 days: upper/lower split + one athletic
// day. 5–6 days: the original split. Exercises are reused from the sessions above.
const pick = (sid, i) => SESSIONS[sid].exercises[i]
const fullSession = (id, title, subtitle, focus, minutes, list, pelvic = 'full') => {
  SESSIONS[id] = { id, title, subtitle, focus, tag: 'Build', minutes, pelvic, exercises: list }
}
fullSession('fullA', 'Full body A', 'Legs · Push · Core', 'Quads, glutes, chest, shoulders, triceps, core', '50–60', [
  pick('lowerA', 0), pick('upperA', 0), pick('upperB', 0), pick('lowerA', 1), pick('upperA', 5), pick('lowerA', 6),
])
fullSession('fullB', 'Full body B', 'Hips · Pull · Core', 'Glutes, hamstrings, back, biceps, core', '50–60', [
  pick('lowerB', 0), pick('upperA', 3), pick('upperB', 1), pick('lowerB', 3), pick('lowerB', 2), pick('upperB', 6), pick('upperB', 7),
])
fullSession('fullC', 'Full body C', 'Athletic · Power · Engine', 'Speed, jumps, push, pull, hamstrings, stamina', '55–65', [
  pick('athletic', 0), pick('athletic', 2), pick('athletic', 5), pick('upperA', 4), pick('lowerB', 1), pick('upperA', 6), pick('athletic', 7),
], null)
fullSession('fullB4', 'Full body B', 'Hips · Pull · Core', 'Glutes, hamstrings, back, biceps, core', '50–60', [
  pick('lowerB', 0), pick('lowerB', 1), pick('upperB', 0), pick('upperB', 1), pick('lowerB', 3), pick('upperB', 5), pick('upperB', 6), pick('upperB', 7),
])

// Session order for each number of training days (spread over the days the user picks)
export const SPLITS = {
  3: ['fullA', 'fullB', 'fullC'],
  4: ['lowerA', 'upperA', 'athletic', 'fullB4'],
  5: ['lowerA', 'upperA', 'athletic', 'upperB', 'lowerB'],
  6: ['lowerA', 'upperA', 'athletic', 'upperB', 'lowerB', 'engine'],
}
// Suggested days if the user hasn't picked (JS getDay: 0 = Sunday)
export const DEFAULT_DAYS = { 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] }
export const LEVELS = [
  { id: 'new', label: 'New to training', desc: 'Little or no regular exercise lately', days: 3 },
  { id: 'some', label: 'Some experience', desc: 'I train now and then, or used to', days: 4 },
  { id: 'fit', label: 'Already fit', desc: 'I train most weeks', days: 5 },
]
