// Shared helpers for the Vercel functions (files starting with _ are not routes).
import crypto from 'node:crypto'

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const hasRedis = () => !!(URL_ && TOKEN)

export async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) })
  if (!r.ok) throw new Error(`redis ${r.status}`)
  return (await r.json()).result
}

export const body = (req) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {})
export const ipOf = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'

// Login tokens are signed with AUTH_SECRET (falls back to the database token, which is already secret)
const SECRET = () => process.env.AUTH_SECRET || TOKEN || ''
const b64 = (s) => Buffer.from(s).toString('base64url')
export function signToken(payload) {
  const p = b64(JSON.stringify(payload))
  const sig = crypto.createHmac('sha256', SECRET()).update(p).digest('base64url')
  return `${p}.${sig}`
}
export function verifyToken(token) {
  if (!token || !token.includes('.')) return null
  const [p, sig] = token.split('.')
  const good = crypto.createHmac('sha256', SECRET()).update(p).digest('base64url')
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  const data = JSON.parse(Buffer.from(p, 'base64url').toString())
  if (!data.exp || data.exp < Date.now()) return null
  return data
}
export const userFromReq = (req) => verifyToken(String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''))

export const hashId = (s) => crypto.createHash('sha256').update(`athlete12|${s}`).digest('hex').slice(0, 32)

// Simple fixed-window rate limit; returns true if allowed
export async function allow(key, limit, seconds) {
  const n = await redis(['INCR', `rl:${key}`])
  if (n === 1) await redis(['EXPIRE', `rl:${key}`, seconds])
  return n <= limit
}

// Remove an account and everything saved for it (progress, codes, notifications)
export async function deleteAccount(id) {
  await redis(['DEL', `user:${id}`, `athlete12:user:${id}`, `otp:verify:${id}`, `otp:reset:${id}`, `otp:login:${id}`])
  const subs = (await redis(['HGETALL', 'push:subs'])) || []
  for (let i = 0; i < subs.length; i += 2) {
    try { if (JSON.parse(subs[i + 1]).uid === id) await redis(['HDEL', 'push:subs', subs[i]]) } catch { /* skip */ }
  }
}

// Monthly email counter (EmailJS free plan = 200/month; override with EMAIL_MONTHLY_LIMIT)
export const emailLimit = () => Number(process.env.EMAIL_MONTHLY_LIMIT) || 200
const monthKey = () => `mail:count:${new Date().toISOString().slice(0, 7)}`
export async function emailsUsed() { return Number(await redis(['GET', monthKey()])) || 0 }
export async function countEmail() {
  const n = await redis(['INCR', monthKey()])
  if (n === 1) await redis(['EXPIRE', monthKey(), 40 * 86400])
  return n
}

// ---------- admins ----------
// Master admin = ADMIN_EMAIL (Vercel). Other admins = Redis set 'admins' (added by the master).
export const masters = () => String(process.env.ADMIN_EMAIL || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)
export const extraAdmins = async () => ((await redis(['SMEMBERS', 'admins'])) || []).map((e) => String(e).toLowerCase())
export async function roleOf(email) {
  const e = String(email || '').toLowerCase()
  if (!e) return null
  if (masters().includes(e)) return 'master'
  return (await extraAdmins()).includes(e) ? 'admin' : null
}

// ---------- security log (shown in /admin → Security) ----------
const device = (ua = '') => {
  const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Unknown device'
  const br = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : /curl|python|bot|http/i.test(ua) ? 'script/bot' : ''
  return br ? `${os} · ${br}` : os
}
export async function logSecurity(req, type, email = null, note = '') {
  try {
    const ip = ipOf(req)
    if (!(await allow(`seclog:${ip}`, 30, 3600))) return // don't let one source flood the log
    const item = { at: new Date().toISOString(), type, email: email ? String(email).toLowerCase().slice(0, 120) : null, ip, device: device(String(req.headers['user-agent'] || '')), note: String(note).slice(0, 120) }
    await redis(['LPUSH', 'sec:log', JSON.stringify(item)])
    await redis(['LTRIM', 'sec:log', '0', '299'])
  } catch { /* logging must never break a request */ }
}
