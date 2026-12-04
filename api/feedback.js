// POST { message, page } → saves feedback for the app owner (see /api/stats).
import crypto from 'node:crypto'
import { hasRedis, redis, body, ipOf, allow, userFromReq } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  const b = body(req)
  const message = String(b.message || '').trim().slice(0, 2000)
  if (message.length < 3) return res.status(400).json({ error: 'empty' })
  if (!(await allow(`fb:${ipOf(req)}`, 10, 3600))) return res.status(429).json({ error: 'too_many' })
  const user = userFromReq(req)
  const item = {
    id: crypto.randomBytes(6).toString('hex'),
    read: false,
    at: new Date().toISOString(),
    email: user?.email || null,
    message,
    page: String(b.page || '').slice(0, 40),
    device: String(req.headers['user-agent'] || '').slice(0, 160),
  }
  await redis(['LPUSH', 'feedback', JSON.stringify(item)])
  await redis(['LTRIM', 'feedback', '0', '499'])
  return res.json({ ok: true })
}
