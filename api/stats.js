// Owner-only admin API. Owner = the email(s) in ADMIN_EMAIL. Everyone else gets 404.
//   GET               → overview, users, feedback
//   GET ?user=<id>    → one user's details
//   POST { action: 'deleteUser', id, confirm: email }
//   POST { action: 'feedback', id, op: 'read' | 'unread' | 'delete' } · { action: 'feedback', op: 'readAll' }
import crypto from 'node:crypto'
import { hasRedis, redis, userFromReq, body, deleteAccount } from './_lib.js'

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
const fbId = (f) => f.id || crypto.createHash('sha1').update(`${f.at}|${f.message}`).digest('hex').slice(0, 12)
async function loadFeedback() {
  return ((await redis(['LRANGE', 'feedback', '0', '499'])) || [])
    .map((v) => { try { return JSON.parse(v) } catch { return null } }).filter(Boolean)
    .map((f) => ({ ...f, id: fbId(f), read: !!f.read }))
}
async function saveFeedback(list) {
  await redis(['DEL', 'feedback'])
  if (list.length) await redis(['RPUSH', 'feedback', ...list.map((f) => JSON.stringify(f))])
}
const pickWorkout = (w) => ({ sessionId: w.sessionId, startedAt: w.startedAt, durationSec: w.durationSec, energy: w.energy, week: w.week })

const tally = (arr) => arr.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const user = userFromReq(req)
  const isAdmin = !!user && admins().includes(String(user.email).toLowerCase())
  if (!isAdmin) return res.status(404).json({ error: 'not_found' })

  if (req.method === 'POST') {
    const b = body(req)
    if (b.action === 'deleteUser') {
      const u = JSON.parse((await redis(['GET', `user:${b.id}`])) || 'null')
      if (!u) return res.status(404).json({ error: 'no_user' })
      if (String(b.confirm || '').trim().toLowerCase() !== u.email) return res.status(400).json({ error: 'confirm_mismatch' })
      if (u.email === String(user.email).toLowerCase()) return res.status(400).json({ error: 'cant_delete_self' })
      await deleteAccount(b.id)
      return res.json({ ok: true })
    }
    if (b.action === 'feedback') {
      let list = await loadFeedback()
      if (b.op === 'readAll') list = list.map((f) => ({ ...f, read: true }))
      else if (b.op === 'delete') list = list.filter((f) => f.id !== b.id)
      else if (b.op === 'read' || b.op === 'unread') list = list.map((f) => (f.id === b.id ? { ...f, read: b.op === 'read' } : f))
      else return res.status(400).json({ error: 'bad_op' })
      await saveFeedback(list)
      return res.json({ ok: true, feedback: list.slice(0, 50), unread: list.filter((f) => !f.read).length })
    }
    return res.status(400).json({ error: 'bad_action' })
  }

  if (req.query?.user) {
    const id = String(req.query.user).replace(/[^a-f0-9]/g, '')
    const u = JSON.parse((await redis(['GET', `user:${id}`])) || 'null')
    if (!u) return res.status(404).json({ error: 'no_user' })
    const d = JSON.parse((await redis(['GET', `athlete12:user:${id}`])) || 'null')
    const data = d?.data || {}
    const ws = (data.workouts || [])
    return res.json({
      id, email: u.email, joined: u.createdAt, lastSaved: d?.updatedAt || null,
      profile: data.profile || {}, startDate: data.startDate || null, onboarded: !!data.onboardedAt,
      tests: data.tests || {}, levels: data.levels || {},
      workouts: ws.length, matches: ws.filter((w) => w.sessionId === 'match').length,
      recent: ws.slice(-15).reverse().map(pickWorkout),
      weight: (data.weights || []).slice(-1)[0] || null,
    })
  }

  const now = Date.now()
  const allKeys = await scanKeys('user:*')
  const allUsers = await mget(allKeys)
  // admin accounts aren't athletes: leave them out of every number and list
  const isAthlete = (u) => u && !admins().includes(String(u.email).toLowerCase())
  const userKeys = allKeys.filter((_, i) => isAthlete(allUsers[i]))
  const users = allUsers.filter(isAthlete)
  const datas = (await mget(userKeys.map((k) => `athlete12:user:${k.slice(5)}`))).map((d) => d?.data || null)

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
    recent.push({ id: userKeys[i].slice(5), email: u.email, joined: u.createdAt, workouts: ws.length, last: ws.length ? ws[ws.length - 1].startedAt : null })
  })
  recent.sort((a, b) => new Date(b.joined) - new Date(a.joined))

  const allFeedback = await loadFeedback()
  const feedback = allFeedback.slice(0, 50)
  const pushSubs = Number(await redis(['HLEN', 'push:subs'])) || 0

  return res.json({
    users: users.length,
    new7: users.filter((u) => now - new Date(u.createdAt).getTime() < 7 * DAY).length,
    onboarded, tested, active7, workouts7, workoutsTotal, pushSubs,
    days: tally(days), levels: tally(levels), goals: tally(goals), sexes: tally(sexes),
    recent: recent.slice(0, 100),
    feedback,
    unread: allFeedback.filter((f) => !f.read).length,
  })
}
