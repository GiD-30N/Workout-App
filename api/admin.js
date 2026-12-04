// One-time database wipe. Open in a browser:
//   /api/admin?key=YOUR_CRON_SECRET&confirm=WIPE-ALL
// Deletes every account, backup, login code and reminder subscription.
// (Keeps only the notification keys, so new subscriptions keep working.)
import { hasRedis, redis } from './_lib.js'

export default async function handler(req, res) {
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const secret = process.env.CRON_SECRET
  if (!secret || req.query?.key !== secret) return res.status(401).json({ error: 'wrong key' })
  if (req.query?.confirm !== 'WIPE-ALL') {
    return res.json({ dryRun: true, message: 'Nothing deleted. Add &confirm=WIPE-ALL to the address to delete everything.' })
  }
  let cursor = '0', deleted = 0
  do {
    const [next, keys] = await redis(['SCAN', cursor, 'COUNT', '500'])
    cursor = String(next)
    const doomed = keys.filter((k) => k !== 'push:vapid')
    if (doomed.length) deleted += Number(await redis(['DEL', ...doomed])) || 0
  } while (cursor !== '0')
  return res.json({ ok: true, deleted, message: `Done — deleted ${deleted} saved items. The database is empty.` })
}
