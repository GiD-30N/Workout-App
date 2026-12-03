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
