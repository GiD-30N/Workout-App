// GET /api/cron — call every 10 minutes (cron-job.org). Sends today's reminder
// to everyone whose training time has arrived and who hasn't trained yet.
import { hasRedis, redis } from './_lib.js'
import { vapid, send, messageFor, localNow, recapFor } from './_push.js'

export default async function handler(req, res) {
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const secret = process.env.CRON_SECRET
  const given = req.query?.key || String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (secret && given !== secret) return res.status(401).json({ error: 'unauthorized' })
  // one run at a time
  if (!(await redis(['SET', 'push:lock', '1', 'NX', 'EX', '240']))) return res.json({ skipped: 'busy' })
  let sent = 0, removed = 0, checked = 0
  try {
    await vapid()
    const all = (await redis(['HGETALL', 'push:subs'])) || []
    for (let i = 0; i < all.length; i += 2) {
      const id = all[i]
      let rec
      try { rec = JSON.parse(all[i + 1]) } catch { continue }
      checked++
      const now = localNow(rec.tz)
      const [h, m] = rec.time.split(':').map(Number)
      // Sunday recap from 18:00 (local), once
      if (rec.uid && now.dow === 0 && now.minutes >= 18 * 60 && now.minutes < 18 * 60 + 120 && rec.recapSent !== now.ymd) {
        rec.recapSent = now.ymd
        try {
          const saved = JSON.parse((await redis(['GET', `athlete12:user:${rec.uid}`])) || 'null')
          const msg = recapFor(rec, saved?.data, now)
          if (msg) { await send(rec.sub, { ...msg, url: '/' }); sent++ }
        } catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410) { await redis(['HDEL', 'push:subs', id]); removed++; continue }
          console.error('recap failed', e.statusCode || e.message)
        }
        await redis(['HSET', 'push:subs', id, JSON.stringify(rec)])
      }
      const due = now.minutes >= h * 60 + m && now.minutes < h * 60 + m + 90
      if (!due || rec.lastSent === now.ymd || rec.doneDay === now.ymd) continue
      const msg = messageFor(rec, now)
      rec.lastSent = now.ymd
      if (msg) {
        try { await send(rec.sub, { ...msg, url: '/' }); sent++ }
        catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410) { await redis(['HDEL', 'push:subs', id]); removed++; continue }
          console.error('push failed', e.statusCode)
        }
      }
      await redis(['HSET', 'push:subs', id, JSON.stringify(rec)])
    }
  } finally {
    await redis(['DEL', 'push:lock'])
  }
  return res.json({ ok: true, checked, sent, removed })
}
