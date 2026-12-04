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

## Email setup (one time)

Sign-up confirmation and password-reset codes go through [EmailJS](https://www.emailjs.com) (free: 200 emails/month), sending from a connected Gmail (athlete12app) — no app password or 2-Step Verification needed. Until email is set up, sign-up works without a code and password reset is off.

1. EmailJS → **Email Services** → Add → Gmail → connect athlete12app → note the **Service ID**.
2. **Email Templates** → Create: To Email `{{to_email}}`, From Name `Athlete 12`, Subject `{{subject}}`, Content (code editor) `{{{message_html}}}` → note the **Template ID**.
3. **Account** → General: **Public Key**; Security: create a **Private Key** and turn on *Allow EmailJS API for non-browser applications*.
4. Vercel env vars: `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, then redeploy.

(Gmail app password also works: `GMAIL_USER` + `GMAIL_APP_PASSWORD`.)

## Owner stats & feedback

Set `ADMIN_EMAIL` in Vercel to your login email (comma-separate several). That account is the **master admin** and can open **/admin**; it can also give other emails admin access from the Admins tab (they can view and delete normal users, not admins). It (e.g. `https://your-site.vercel.app/admin`) to see sign-ups, activity, schedules, and messages sent with **Help → Send feedback** (`api/feedback.js`, `api/stats.js`).

## Reminder notifications setup (one time)

Phones get a notification at their training time (iPhone: app opened from the Home Screen, iOS 16.4+). The VAPID keys are generated automatically and stored in Redis.

Something has to check every few minutes who is due. Vercel's free cron only runs once a day, so use [cron-job.org](https://cron-job.org) (free):

- URL: `https://YOUR-DOMAIN/api/cron?key=YOUR_CRON_SECRET`
- Schedule: every 10 minutes
- Vercel env var `CRON_SECRET` = the same secret (recommended, so strangers can't trigger it)

Also sends a short recap on Sunday evenings (from 18:00 local) with sessions done vs planned.

Files: `api/push.js` (key, subscribe, unsubscribe, test, done), `api/cron.js` (sends due reminders), `api/_push.js` (message for the day), `public/push-sw.js` (shows the notification), `src/lib/push.js` (client).

## Android

The app detects the phone. Android users get Chrome install steps (plus a one-tap **Install app** button when Chrome offers it), no iPhone-Shortcut timer section, a long vibration when timers end, and a notification if a rest/hold timer ends while the app is in the background (`useBackgroundTimerAlert` in `src/lib/device.js`, after the user taps **Allow timer alerts** in Help).

## Data

Everything is saved in the browser's `localStorage` under the key `athlete12:v1`. Use **Help → Back up data** to export a JSON file, and **Restore** to import it on a new phone.
