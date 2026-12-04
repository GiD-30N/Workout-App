// Client side of cloud backup (see api/sync.js).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I confusion

export function newSyncCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
  return chars.match(/.{1,5}/g).join('-') // XXXXX-XXXXX-XXXXX-XXXXX
}

export const normaliseCode = (c) => c.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')

// What gets uploaded: everything except the workout in progress
export const syncPayload = (state) => {
  const { active, ...rest } = state
  void active
  return rest
}

export async function pushBackup(code, state) {
  const r = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, data: syncPayload(state) }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `http_${r.status}`)
  return j.updatedAt
}

export async function pullBackup(code) {
  const r = await fetch(`/api/sync?code=${encodeURIComponent(code)}`)
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `http_${r.status}`)
  return j
}

export const syncErrorText = (e) =>
  ({
    not_configured: 'Cloud storage isn’t connected yet — see the setup steps below.',
    not_found: 'No backup found for that code. Check it and try again.',
    bad_code: 'That code doesn’t look right.',
    too_large: 'Backup is too large.',
  })[e?.message] || 'Couldn’t reach the cloud. Check your internet and try again.'

// A passphrase you can remember is turned into the private backup key.
// Same passphrase on any phone → same backup. Stronger passphrase = safer.
export async function codeFromPassphrase(pass) {
  const clean = pass.trim().toLowerCase().replace(/\s+/g, ' ')
  const bytes = new TextEncoder().encode(`athlete12|${clean}`)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  return `P-${hex.slice(0, 40)}`
}

export const looksLikeCode = (s) => /^[A-Z0-9]{5}(-[A-Z0-9]{5}){3}$/.test(normaliseCode(s)) || /^P-[A-F0-9]{40}$/.test(normaliseCode(s))

export const passphraseProblem = (p) => {
  const t = p.trim()
  if (t.length < 12) return 'Use at least 12 characters — e.g. three or four words you’ll remember.'
  if (t.split(/\s+/).length < 2 && !/\d/.test(t)) return 'Add another word or some numbers to make it harder to guess.'
  return ''
}

export async function keyFor(input) {
  return looksLikeCode(input) ? normaliseCode(input) : codeFromPassphrase(input)
}

// ---------- account (email login) ----------
async function call(url, opts = {}) {
  const r = await fetch(url, opts)
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e = new Error(j.error || `http_${r.status}`); e.info = j; throw e }
  return j
}
export const authApi = (action, payload) => call('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...payload }) })
export const pullAccount = (token) => call('/api/sync', { headers: { Authorization: `Bearer ${token}` } })
export const pushAccount = (token, state) =>
  call('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ data: syncPayload(state) }) }).then((j) => j.updatedAt)

export const hasProgress = (s) => (s.workouts?.length || 0) > 0 || Object.keys(s.tests || {}).length > 0 || (s.weights?.length || 0) > 0

export const authErrorText = (e) =>
  ({
    bad_email: 'That email doesn’t look right.',
    wait: 'Please wait a few seconds before asking for another code.',
    too_many: 'Too many codes requested. Try again in an hour.',
    expired: 'That code has expired. Ask for a new one.',
    wrong_code: `Wrong code${e?.info?.left != null ? ` — ${e.info.left} tries left` : ''}.`,
    too_many_tries: 'Too many wrong tries. Ask for a new code.',
    email_failed: 'We couldn’t send the email. Try again in a minute.',
    not_configured: 'Accounts aren’t switched on for this app yet.',
    no_email: 'Password reset isn’t switched on yet. If you’re locked out, message the app owner.',
    bad_password: 'Wrong password.',
    weak_password: 'Use a password with at least 8 characters.',
    exists: 'There’s already an account with this email. Log in instead.',
    bad_login: 'Wrong email or password.',
    too_many_logins: 'Too many attempts. Wait 15 minutes, or reset your password.',
    no_account: 'No account found for this email. Sign up first.',
  })[e?.message] || 'Something went wrong. Check your internet and try again.'
