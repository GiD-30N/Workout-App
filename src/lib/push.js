// Phone notifications for workout reminders (Web Push).
// iPhone: only works when the app is opened from the Home Screen (iOS 16.4+).

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const isHomeScreenApp = () => window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return 'Africa/Lagos' } }

const b64ToBytes = (s) => {
  const raw = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

// the account is linked so the weekly recap can count your workouts
const token = () => { try { return JSON.parse(localStorage.getItem('athlete12:v1'))?.settings?.account?.token } catch { return null } }

async function api(payload) {
  const t = token()
  const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(payload) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `http_${r.status}`)
  return j
}

async function currentSub() {
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

// Must be called straight from a tap (iPhone requires it)
const schedOf = (p = {}) => ({ days: p.days, trainDays: p.trainDays, level: p.level })

export async function enablePush({ time, startDate, profile }) {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'denied' : 'dismissed')
  const { publicKey } = await api({ action: 'key' })
  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) })
  await api({ action: 'subscribe', subscription: sub.toJSON(), time, tz: tz(), startDate, schedule: schedOf(profile) })
}

export async function updatePush({ time, startDate, profile }) {
  const sub = await currentSub()
  if (!sub) throw new Error('no_subscription')
  await api({ action: 'subscribe', subscription: sub.toJSON(), time, tz: tz(), startDate, schedule: schedOf(profile) })
}

export async function disablePush() {
  const sub = await currentSub()
  if (!sub) return
  await api({ action: 'unsubscribe', subscription: sub.toJSON() }).catch(() => {})
  await sub.unsubscribe()
}

export async function testPush({ startDate, profile }) {
  const sub = await currentSub()
  if (!sub) throw new Error('no_subscription')
  await api({ action: 'test', subscription: sub.toJSON(), tz: tz(), startDate, schedule: schedOf(profile) })
}

// Tell the server today's workout is done, so today's reminder is skipped
export async function markDoneToday(day) {
  if (!pushSupported()) return
  const sub = await currentSub().catch(() => null)
  if (sub) await api({ action: 'done', subscription: sub.toJSON(), day }).catch(() => {})
}

export const pushErrorText = (e) => ({
  denied: 'Notifications are blocked. Turn them on in Settings → Notifications → Athlete 12, then try again.',
  dismissed: 'You didn’t allow notifications. Tap the button again and choose Allow.',
  not_configured: 'The server isn’t set up for notifications yet (the database is missing).',
  no_subscription: 'Notifications aren’t on for this phone yet.',
  too_many: 'Too many tries — wait a few minutes.',
  gone: 'This phone’s notification link expired. Turn notifications off and on again.',
})[e?.message] || 'Something went wrong. Check your internet and try again.'
