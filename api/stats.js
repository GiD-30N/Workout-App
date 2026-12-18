// Admin API. Everyone who isn't an admin gets 404.
//   Master admin = the email(s) in ADMIN_EMAIL (Vercel). Can't be removed from here.
//   Other admins = emails the master adds (Redis set 'admins'). They can view
//   everything and delete normal users, but can't touch admins.
//   GET               → overview, users, feedback
//   GET ?user=<id>    → one user's details
//   POST { action: 'deleteUser', id, confirm: email }
//   POST { action: 'feedback', id, op: 'read' | 'unread' | 'delete' } · { action: 'feedback', op: 'readAll' }
//   POST { action: 'addAdmin', email } · { action: 'removeAdmin', email }   (master only)
//   POST { action: 'updatePreview' } → how many confirmed users would get an update email
//   POST { action: 'updateSend', subject, message, confirm: 'SEND' } → emails them (one each)
import crypto from 'node:crypto'
import { hasRedis, redis, userFromReq, body, deleteAccount, hashId, emailsUsed, emailLimit, masters, extraAdmins, roleOf, logSecurity } from './_lib.js'
import { deliver } from './auth.js'
import { updateEmail } from './_email.js'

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

// Everyone with admin access, and whether they have an account yet
async function adminList() {
  const list = [...masters().map((email) => ({ email, role: 'master' })), ...(await extraAdmins()).filter((e) => !masters().includes(e)).map((email) => ({ email, role: 'admin' }))]
  for (const a of list) {
    a.id = hashId(a.email)
    const u = JSON.parse((await redis(['GET', `user:${a.id}`])) || 'null')
    a.hasAccount = !!u
    a.joined = u?.createdAt || null
  }
  return list
}

async function securityFeed() {
  const items = ((await redis(['LRANGE', 'sec:log', '0', '99'])) || []).map((v) => { try { return JSON.parse(v) } catch { return null } }).filter(Boolean)
  const day = Date.now() - 86400000
  const bad = ['admin_bad_password', 'admin_bad_code', 'admin_page_failed', 'admin_denied']
  return { items, alerts24h: items.filter((i) => bad.includes(i.type) && new Date(i.at).getTime() > day).length }
}

const tally = (arr) => arr.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const user = userFromReq(req)
  const myRole = user ? await roleOf(user.email) : null
  if (!myRole) {
    if (user) await logSecurity(req, 'admin_denied', user.email, 'Logged-in non-admin opened /admin')
    return res.status(404).json({ error: 'not_found' })
  }
  // admin sessions must come from a 2-step login (password + emailed code)
  if (!user.mfa) return res.status(401).json({ error: 'mfa_required' })
  const me = String(user.email).toLowerCase()
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

  if (req.method === 'POST') {
    const b = body(req)
    if (b.action === 'deleteUser') {
      const u = JSON.parse((await redis(['GET', `user:${b.id}`])) || 'null')
      if (!u) return res.status(404).json({ error: 'no_user' })
      if (String(b.confirm || '').trim().toLowerCase() !== u.email) return res.status(400).json({ error: 'confirm_mismatch' })
      if (u.email === me) return res.status(400).json({ error: 'cant_delete_self' })
      const targetRole = await roleOf(u.email)
      if (targetRole === 'master') return res.status(403).json({ error: 'cant_delete_master' })
      if (targetRole === 'admin' && myRole !== 'master') return res.status(403).json({ error: 'master_only' })
      if (targetRole === 'admin') await redis(['SREM', 'admins', u.email])
      await deleteAccount(b.id)
      return res.json({ ok: true })
    }
    if (b.action === 'addAdmin' || b.action === 'removeAdmin') {
      if (myRole !== 'master') return res.status(403).json({ error: 'master_only' })
      const email = String(b.email || '').trim().toLowerCase()
      if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'bad_email' })
      if (masters().includes(email)) return res.status(400).json({ error: 'is_master' })
      await redis([b.action === 'addAdmin' ? 'SADD' : 'SREM', 'admins', email])
      return res.json({ ok: true, admins: await adminList() })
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
    if (b.action === 'updatePreview' || b.action === 'updateSend') {
      // Everyone with a confirmed account, excluding admins.
      const admins = new Set([...masters(), ...(await extraAdmins())])
      const users = (await mget(await scanKeys('user:*'))).filter((u) => u && u.email && u.verified !== false)
      const list = [...new Set(users.map((u) => String(u.email).toLowerCase()))].filter((e) => !admins.has(e))
      const remaining = Math.max(0, emailLimit() - (await emailsUsed()))
      if (b.action === 'updatePreview') return res.json({ count: list.length, remaining })
      const subject = String(b.subject || '').trim().slice(0, 150)
      const message = String(b.message || '').trim().slice(0, 4000)
      if (!subject || !message) return res.status(400).json({ error: 'missing_text' })
      if (String(b.confirm || '').trim() !== 'SEND') return res.status(400).json({ error: 'confirm_mismatch' })
      if (list.length > remaining) return res.status(409).json({ error: 'over_limit', count: list.length, remaining })
      if (list.length > 150) return res.status(409).json({ error: 'too_many', count: list.length })
      const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
      const mail = updateEmail({ subject, message, site })
      let sent = 0
      let failed = 0
      for (let i = 0; i < list.length; i += 10) {
        const results = await Promise.allSettled(list.slice(i, i + 10).map((to) => deliver(to, mail)))
        sent += results.filter((r) => r.status === 'fulfilled').length
        failed += results.filter((r) => r.status === 'rejected').length
      }
      return res.json({ ok: true, sent, failed })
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
  const adminSet = [...masters(), ...(await extraAdmins())]
  const isAthlete = (u) => u && !adminSet.includes(String(u.email).toLowerCase())
  // signed up but never entered their email code (often a typo'd address): listed
  // with a badge, but left out of every count
  const isPending = (u) => u.verified === false
  const pendingList = allKeys.map((k, i) => [k, allUsers[i]]).filter(([, u]) => isAthlete(u) && isPending(u))
    .map(([k, u]) => ({ id: k.slice(5), email: u.email, joined: u.createdAt, workouts: 0, last: null, pending: true }))
  const userKeys = allKeys.filter((_, i) => isAthlete(allUsers[i]) && !isPending(allUsers[i]))
  const users = allUsers.filter((u) => isAthlete(u) && !isPending(u))
  const datas = (await mget(userKeys.map((k) => `athlete12:user:${k.slice(5)}`))).map((d) => d?.data || null)

  let workoutsTotal = 0, workouts7 = 0, active7 = 0, onboarded = 0, tested = 0
  const days = [], levels = [], goals = [], sexes = []
  const recent = []
  users.forEach((u, i) => {
    const d = datas[i]
    const ws = (d?.workouts || []).filter((w) => w.sessionId !== 'match' && !(w.sessionId === 'test' && (w.point === 'd0' || !w.point)))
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
    pending: pendingList.sort((a, b) => new Date(b.joined) - new Date(a.joined)).slice(0, 100),
    feedback,
    unread: allFeedback.filter((f) => !f.read).length,
    me: { email: me, role: myRole },
    emails: { used: await emailsUsed(), limit: emailLimit() },
    admins: await adminList(),
    security: await securityFeed(),
  })
}
