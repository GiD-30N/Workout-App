// Cloud backup for Athlete 12, stored in Upstash Redis.
//   With a login token (Authorization: Bearer …): your account's backup
//   With ?code= / { code } (older passphrase backups): that backup
//   GET  → { data, updatedAt }     POST { data } → { ok, updatedAt }
import { redis, hasRedis, body, userFromReq } from './_lib.js'

const MAX = 900_000
const validCode = (c) => typeof c === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(c)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured' })
  try {
    const user = userFromReq(req)
    const b = req.method === 'POST' ? body(req) : {}
    const code = req.method === 'GET' ? req.query?.code : b.code
    if (String(req.headers.authorization || '').length > 10 && !user) return res.status(401).json({ error: 'signed_out' })
    // deleted accounts are signed out everywhere
    if (user && !Number(await redis(['EXISTS', `user:${user.sub}`]))) return res.status(401).json({ error: 'signed_out' })
    let key
    if (user) key = `athlete12:user:${user.sub}`
    else if (validCode(code)) key = `athlete12:${code}`
    else return res.status(400).json({ error: 'bad_code' })

    if (req.method === 'GET') {
      const raw = await redis(['GET', key])
      if (!raw) return user ? res.status(200).json({ data: null, updatedAt: null }) : res.status(404).json({ error: 'not_found' })
      return res.status(200).json(JSON.parse(raw))
    }
    if (req.method === 'POST') {
      if (typeof b.data !== 'object') return res.status(400).json({ error: 'bad_request' })
      const updatedAt = new Date().toISOString()
      const payload = JSON.stringify({ data: b.data, updatedAt })
      if (payload.length > MAX) return res.status(413).json({ error: 'too_large' })
      await redis(['SET', key, payload])
      return res.status(200).json({ ok: true, updatedAt })
    }
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method' })
  } catch {
    return res.status(502).json({ error: 'storage_error' })
  }
}
