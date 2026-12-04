// Web push helpers shared by /api/push and /api/cron (not a route).
import * as webpush from 'web-push'
import { redis } from './_lib.js'
import { dayPlan } from '../src/lib/programme.js'
import { SESSIONS } from '../src/data/sessions.js'

// VAPID keys are made once and kept in the database, so there is nothing to set up.
export async function vapid() {
  let pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY
  if (!pub || !priv) {
    const stored = await redis(['GET', 'push:vapid'])
    if (stored) ({ pub, priv } = JSON.parse(stored))
    else {
      const k = webpush.generateVAPIDKeys()
      await redis(['SET', 'push:vapid', JSON.stringify({ pub: k.publicKey, priv: k.privateKey }), 'NX'])
      ;({ pub, priv } = JSON.parse(await redis(['GET', 'push:vapid'])))
    }
  }
  const mail = (process.env.MAIL_FROM || '').match(/[^<\s]+@[^>\s]+/)?.[0] || 'athlete12@example.com'
  webpush.setVapidDetails(`mailto:${mail}`, pub, priv)
  return pub
}

export const send = (sub, payload) => webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 3600, urgency: 'high' })

// The date and time where the user is
export function localNow(tz, now = new Date()) {
  let parts
  try { parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now) }
  catch { return localNow('Africa/Lagos', now) }
  const g = (t) => parts.find((p) => p.type === t).value
  return { ymd: `${g('year')}-${g('month')}-${g('day')}`, minutes: +g('hour') * 60 + +g('minute'), y: +g('year'), m: +g('month'), d: +g('day') }
}

// What the notification says today, or null for no reminder
export function messageFor(rec, local) {
  const date = new Date(local.y, local.m - 1, local.d, 12)
  if (!rec.startDate) return { title: 'Athlete 12', body: 'Time to train 💪 Open the app to start.' }
  const plan = dayPlan(rec.startDate, date, rec.schedule || {})
  if (plan.status === 'upcoming') return plan.daysUntil === 1 ? { title: 'Athlete 12 starts tomorrow', body: 'Day 0 test first — about 25 minutes.' } : null
  if (plan.status !== 'active') return null
  if (plan.sessionId === 'rest') return null
  const s = SESSIONS[plan.sessionId]
  if (plan.sessionId === 'test') return { title: `Week ${plan.week} test day`, body: 'Retest day — see how far you’ve come.' }
  if (plan.foundation) return { title: `Starter week ${plan.foundation}: ${s.title}`, body: 'Easy version today, about 30–40 min. Tap to start.' }
  return { title: `Week ${plan.week}: ${s.title} · ${s.subtitle}`, body: `${s.minutes} min · ${s.focus}. Tap to start.` }
}
