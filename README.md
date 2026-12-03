# Athlete 12

A 12-week bodyweight athletic programme as an installable web app (PWA). It's built with React and Vite and deployed on Vercel.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Deploy on Vercel

1. Go to vercel.com → **Add New → Project** → import `GiD-30N/Workout-App`.
2. Vercel detects Vite automatically (build: `npm run build`, output: `dist`). Click **Deploy**.
3. Every push to `main` redeploys.

## Install on iPhone

Open the Vercel URL in **Safari** → **Share** → **Add to Home Screen**. It opens full-screen and works offline.

## How the code is organised

```
src/
  data/            ← all programme content, no UI
    sessions.js    ← the 6 sessions, exercises per phase (sets, reps, rest, timers), weeks table
    library.js     ← how-to cards for every exercise
    guides.js      ← long-form guides in Markdown (football, pelvic floor, nutrition…)
    tests.js       ← fitness-test metrics, units, milestone targets, level thresholds
    ladders.js     ← difficulty ladders (easiest → hardest) for 12 core movements + start rules from the Day 0 test
  lib/
    store.js       ← app state in localStorage + logs every app open
    programme.js   ← "what do I do today?": start date → week → phase → session (+ your personal variations)
    levels.js      ← adaptive levels: start from the test, move up/down from logged reps, manual easier/harder
    date.js        ← date and time helpers (local time, durations)
    sound.js       ← timer beeps (iOS needs a tap before audio works)
  components/
    Onboarding.jsx ← first-run intro (replayable from Help)
    Today.jsx      ← today's session, week strip, swap session, log a match
    Workout.jsx    ← live workout screen: clock, Guided / Full list switch, finish
    GuidedPlayer.jsx ← one step at a time: Start → timer → rings → next; Done for rep sets; auto rests; Skip/Back; guided tests
    Timers.jsx     ← rest/hold timer card + full-screen interval timer
    TestForm.jsx   ← Day 0 / Week 4 / 8 / 12 test entry
    Plan.jsx       ← weekly timetable per phase + 12-week progression
    Library.jsx    ← searchable exercise library + detail sheet
    Progress.jsx   ← weight chart, tests, weekly log, workout history, app opens
    Help.jsx       ← guides, replay intro, iPhone timer, reminders, cloud backup
    Food.jsx       ← protein & calorie tracker with Nigerian quick-add foods
    Photos.jsx     ← progress photos (IndexedDB, on-device only)
    Achievements.jsx ← test charts, streak card, badge grid
    ExerciseDemo.jsx ← renders the animated demos (clay-shaded figure, auto-framed camera)
  demo/
    rig.js         ← body model at 188 cm proportions, 2-bone IK with pole vectors, contact helpers
    anims.js       ← keyframes for ~45 exercise variations + name → animation matching
api/
  reminders.js     ← serves an .ics calendar file of all sessions (Vercel function)
  sync.js          ← cloud backup in Upstash Redis, keyed by a secret sync code
    ui.jsx         ← shared bits: icons, bottom sheet, markdown, badges
```

### Key ideas worth learning from this codebase

- **Data is separate from UI.** To change the programme (for example, reps for Phase 2), edit `src/data/sessions.js`. You don't need to touch any component.
- **Week and phase are calculated, not stored.** `dayPlan()` in `lib/programme.js` works out today's week from `startDate`, so the app never gets out of sync.
- **Timers use end timestamps.** They store `endAt` instead of counting down with `setInterval`, so they stay correct if the phone locks or the tab sleeps.
- **Time tracking.** `state.firstOpenAt`, `state.opens[]` (each open, or each return after 10+ minutes away), and every workout's `startedAt`, `endedAt` and `durationSec`.
- **PWA.** `vite-plugin-pwa` generates the manifest and service worker. The iOS meta tags are in `index.html`.

## Cloud backup setup (one time)

Vercel → your project → **Storage** → **Create Database** → **Upstash for Redis** (free) → connect to this project → redeploy. The env vars `KV_REST_API_URL` / `KV_REST_API_TOKEN` are added automatically and `api/sync.js` picks them up.

## Data

Everything is saved in the browser's `localStorage` under the key `athlete12:v1`. Use **Help → Back up data** to export a JSON file, and **Restore** to import it on a new phone.
