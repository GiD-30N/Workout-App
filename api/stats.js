// GET /api/stats — owner-only overview. Owner = the email(s) in ADMIN_EMAIL.
//   ?check=1 → { admin: true|false } (any logged-in user)
import { hasRedis, redis, userFromReq } from './_lib.js'

const admins = () => String(process.env.ADMIN_EMAIL || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)
const DAY = 86400000

async function scanKeys(pattern) {
  let cursor = '0'
  const out = []
  do {
    const [next, keys] = await redis(['SCAN', cursor, 'MATCH', pattern, 'COUNT', '500'])
    cursor = String(next)
    out.push(...keys)
  } while (cursor !== '0' && out.length < 20000)
  return out
}
async function mget(keys) {
  const out = []
  for (let i = 0; i < keys.length; i += 100) out.push(...((await redis(['MGET', ...keys.slice(i, i + 100)])) || []))
  return out.map((v) => { try { return JSON.parse(v) } catch { return null } })
}
const tally = (arr) => arr.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const user = userFromReq(req)
  const isAdmin = !!user && admins().includes(String(user.email).toLowerCase())
  if (req.query?.check) return res.json({ admin: isAdmin })
  if (!isAdmin) return res.status(403).json({ error: 'not_admin' })

  const now = Date.now()
  const userKeys = await scanKeys('user:*')
  const users = (await mget(userKeys)).filter(Boolean)
  const dataKeys = userKeys.map((k) => `athlete12:user:${k.slice(5)}`)
  const datas = (await mget(dataKeys)).map((d) => d?.data || null)

  let workoutsTotal = 0, workouts7 = 0, active7 = 0, onboarded = 0, tested = 0
  const days = [], levels = [], goals = [], sexes = []
  const recent = []
  users.forEach((u, i) => {
    const d = datas[i]
    const ws = (d?.workouts || []).filter((w) => w.sessionId !== 'match')
    const last7 = ws.filter((w) => now - new Date(w.startedAt).getTime() < 7 * DAY)
    workoutsTotal += ws.length
    workouts7 += last7.length
    if (last7.length) active7++
    if (d?.onboardedAt) onboarded++
    if (d?.tests?.d0 && Object.keys(d.tests.d0).length) tested++
    const p = d?.profile || {}
    days.push(p.days ? `${p.days} days` : '6 days (default)')
    levels.push({ new: 'New', some: 'Some experience', fit: 'Already fit' }[p.level] || 'Not set')
    goals.push(p.goal || 'Not set')
    sexes.push(p.sex || 'Not set')
    recent.push({ email: u.email, joined: u.createdAt, workouts: ws.length, last: ws.length ? ws[ws.length - 1].startedAt : null })
  })
  recent.sort((a, b) => new Date(b.joined) - new Date(a.joined))

  const feedback = ((await redis(['LRANGE', 'feedback', '0', '49'])) || []).map((v) => { try { return JSON.parse(v) } catch { return null } }).filter(Boolean)
  const pushSubs = Number(await redis(['HLEN', 'push:subs'])) || 0

  return res.json({
    users: users.length,
    new7: users.filter((u) => now - new Date(u.createdAt).getTime() < 7 * DAY).length,
    onboarded, tested, active7, workouts7, workoutsTotal, pushSubs,
    days: tally(days), levels: tally(levels), goals: tally(goals), sexes: tally(sexes),
    recent: recent.slice(0, 30),
    feedback,
  })
}
