// Email login with a 6-digit code.
//   POST { action: 'send', email }          → emails a code (valid 10 min)
//   POST { action: 'verify', email, code }  → { token, email }
// Needs BREVO_API_KEY and MAIL_FROM (a sender address verified in Brevo).
import crypto from 'node:crypto'
import { redis, hasRedis, body, ipOf, signToken, hashId, allow } from './_lib.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const codeHash = (email, code) => crypto.createHash('sha256').update(`${email}|${code}|${process.env.KV_REST_API_TOKEN || ''}`).digest('hex')

async function sendEmail(to, code) {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;background:#0b0e13;color:#eef2f6;border-radius:16px">
    <div style="font-size:13px;letter-spacing:2px;color:#c6ff3d;font-weight:bold">ATHLETE 12</div>
    <p style="font-size:16px">Your login code is:</p>
    <div style="font-size:38px;font-weight:bold;letter-spacing:8px;color:#c6ff3d">${code}</div>
    <p style="font-size:13px;color:#8d99a8">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>
  </div>`
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: (process.env.MAIL_FROM.match(/[^<\s]+@[^>\s]+/) || [process.env.MAIL_FROM])[0].trim(), name: 'Athlete 12' },
      to: [{ email: to }],
      subject: `${code} is your Athlete 12 code`,
      htmlContent: html,
      textContent: `Your Athlete 12 login code is ${code}. It expires in 10 minutes.`,
    }),
  })
  if (!r.ok) throw new Error(`brevo ${r.status}`)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured', missing: 'database' })
  const b = body(req)
  const email = String(b.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'bad_email' })
  const id = hashId(email)

  try {
    if (b.action === 'send') {
      if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM) return res.status(503).json({ error: 'not_configured', missing: 'email' })
      if (!(await allow(`send:${id}`, 1, 45))) return res.status(429).json({ error: 'wait' })
      if (!(await allow(`sendh:${id}`, 6, 3600)) || !(await allow(`ip:${ipOf(req)}`, 30, 3600))) return res.status(429).json({ error: 'too_many' })
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
      await redis(['SET', `otp:${id}`, JSON.stringify({ h: codeHash(email, code), tries: 0 }), 'EX', 600])
      await sendEmail(email, code)
      return res.status(200).json({ ok: true })
    }
    if (b.action === 'verify') {
      const code = String(b.code || '').replace(/\D/g, '')
      const raw = await redis(['GET', `otp:${id}`])
      if (!raw) return res.status(400).json({ error: 'expired' })
      const otp = JSON.parse(raw)
      if (otp.tries >= 5) { await redis(['DEL', `otp:${id}`]); return res.status(400).json({ error: 'too_many_tries' }) }
      const ok = crypto.timingSafeEqual(Buffer.from(codeHash(email, code)), Buffer.from(otp.h))
      if (!ok) {
        await redis(['SET', `otp:${id}`, JSON.stringify({ ...otp, tries: otp.tries + 1 }), 'KEEPTTL'])
        return res.status(400).json({ error: 'wrong_code', left: 4 - otp.tries })
      }
      await redis(['DEL', `otp:${id}`])
      const token = signToken({ sub: id, email, exp: Date.now() + 1000 * 60 * 60 * 24 * 180 })
      return res.status(200).json({ token, email })
    }
    return res.status(400).json({ error: 'bad_action' })
  } catch (e) {
    console.error(e)
    return res.status(502).json({ error: e.message?.startsWith('brevo') ? 'email_failed' : 'server_error' })
  }
}
