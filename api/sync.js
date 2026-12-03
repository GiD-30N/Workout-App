// Cloud backup for Athlete 12, stored in Upstash Redis (free tier).
// Connect it in Vercel → Storage → Upstash for Redis; the env vars are added for you.
//   GET  /api/sync?code=XXXX      → { data, updatedAt }
//   POST /api/sync  { code, data } → { ok, updatedAt }
// The sync code is a long random secret — anyone with it can read that backup.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const MAX = 900_000

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) })
  if (!r.ok) throw new Error(`redis ${r.status}`)
  return (await r.json()).result
}

const validCode = (c) => typeof c === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(c)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'not_configured' })
  try {
    if (req.method === 'GET') {
      const code = req.query?.code
      if (!validCode(code)) return res.status(400).json({ error: 'bad_code' })
      const raw = await redis(['GET', `athlete12:${code}`])
      if (!raw) return res.status(404).json({ error: 'not_found' })
      return res.status(200).json(JSON.parse(raw))
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      if (!validCode(body?.code) || typeof body?.data !== 'object') return res.status(400).json({ error: 'bad_request' })
      const updatedAt = new Date().toISOString()
      const payload = JSON.stringify({ data: body.data, updatedAt })
      if (payload.length > MAX) return res.status(413).json({ error: 'too_large' })
      await redis(['SET', `athlete12:${body.code}`, payload])
      return res.status(200).json({ ok: true, updatedAt })
    }
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method' })
  } catch {
    return res.status(502).json({ error: 'storage_error' })
  }
}
