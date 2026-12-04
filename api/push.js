// POST /api/push  { action: 'key' | 'subscribe' | 'unsubscribe' | 'test', ... }
import { hasRedis, redis, body, hashId, allow, ipOf, userFromReq } from './_lib.js'
import { vapid, send, messageFor, localNow } from './_push.js'

const cleanSchedule = (s = {}) => ({
  days: [3, 4, 5, 6].includes(s?.days) ? s.days : undefined,
  trainDays: Array.isArray(s?.trainDays) ? s.trainDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 7) : undefined,
  level: ['new', 'some', 'fit'].includes(s?.level) ? s.level : undefined,
})

export default async function handler(req, res) {
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  if (req.method !== 'POST') return res.status(405).end()
  const b = body(req)
  try {
    const publicKey = await vapid()
    if (b.action === 'key') return res.json({ publicKey })

    const sub = b.subscription
    if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint)) return res.status(400).json({ error: 'bad_subscription' })
    const id = hashId(sub.endpoint)

    if (b.action === 'unsubscribe') {
      await redis(['HDEL', 'push:subs', id])
      return res.json({ ok: true })
    }
    if (b.action === 'subscribe') {
      if (!(await allow(`rl:push:${ipOf(req)}`, 30, 3600))) return res.status(429).json({ error: 'too_many' })
      const time = /^\d{1,2}:\d{2}$/.test(b.time || '') ? b.time : '06:30'
      const old = JSON.parse((await redis(['HGET', 'push:subs', id])) || '{}')
      const rec = { sub, time, tz: String(b.tz || 'Africa/Lagos').slice(0, 60), startDate: /^\d{4}-\d{2}-\d{2}$/.test(b.startDate || '') ? b.startDate : null, lastSent: old.lastSent || null, doneDay: old.doneDay || null, schedule: cleanSchedule(b.schedule), uid: userFromReq(req)?.sub || old.uid || null, recapSent: old.recapSent || null }
      await redis(['HSET', 'push:subs', id, JSON.stringify(rec)])
      return res.json({ ok: true })
    }
    if (b.action === 'done') {
      // the app tells us today's workout is finished, so no reminder is needed today
      const old = await redis(['HGET', 'push:subs', id])
      if (old) { const rec = JSON.parse(old); rec.doneDay = String(b.day || '').slice(0, 10); await redis(['HSET', 'push:subs', id, JSON.stringify(rec)]) }
      return res.json({ ok: true })
    }
    if (b.action === 'test') {
      if (!(await allow(`rl:pushtest:${id}`, 5, 600))) return res.status(429).json({ error: 'too_many' })
      const msg = messageFor({ startDate: b.startDate, schedule: cleanSchedule(b.schedule), uid: userFromReq(req)?.sub || old.uid || null, recapSent: old.recapSent || null }, localNow(b.tz)) || { title: 'Athlete 12', body: 'Rest day today — reminders are working ✅' }
      await send(sub, { ...msg, url: '/' })
      return res.json({ ok: true })
    }
    return res.status(400).json({ error: 'bad_action' })
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) return res.status(410).json({ error: 'gone' })
    console.error(e)
    return res.status(500).json({ error: 'failed' })
  }
}
