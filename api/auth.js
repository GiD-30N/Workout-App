// Accounts: email + password, with a 6-digit email code to confirm the email
// and to reset a forgotten password.
//   POST { action: 'signup', email, password }       → emails a code   { ok, verify: true }
//   POST { action: 'verify', email, code }           → confirms email  { token, email }
//   POST { action: 'login',  email, password }       → { token, email }  (or error 'unverified')
//   POST { action: 'resend', email, purpose }        → new code ('verify' | 'reset')
//   POST { action: 'forgot', email }                 → emails a reset code
//   POST { action: 'reset',  email, code, password } → new password      { token, email }
//   POST { action: 'delete', email, password } + login token → deletes the account and its data
// Email: EmailJS (EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY,
// EMAILJS_PRIVATE_KEY) — or GMAIL_USER + GMAIL_APP_PASSWORD (sends through Google).
// Until those are set, sign-up works without the email code and password
// reset is unavailable; codes switch on automatically once email is set up.
import crypto from 'node:crypto'
import nodemailer from 'nodemailer'
import { promisify } from 'node:util'
import { redis, hasRedis, body, ipOf, signToken, hashId, allow, userFromReq, deleteAccount } from './_lib.js'

const scrypt = promisify(crypto.scrypt)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const codeHash = (email, code) => crypto.createHash('sha256').update(`${email}|${code}|${process.env.KV_REST_API_TOKEN || ''}`).digest('hex')
const DAY = 1000 * 60 * 60 * 24
const emailjsReady = () => !!(process.env.EMAILJS_SERVICE_ID && process.env.EMAILJS_TEMPLATE_ID && process.env.EMAILJS_PUBLIC_KEY && process.env.EMAILJS_PRIVATE_KEY)
const emailReady = () => emailjsReady() || !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex')
  const h = await scrypt(pw, salt, 64)
  return `${salt}:${h.toString('hex')}`
}
async function checkPassword(pw, stored) {
  if (!stored) return false
  const [salt, hex] = stored.split(':')
  const h = await scrypt(pw, salt, 64)
  const want = Buffer.from(hex, 'hex')
  return want.length === h.length && crypto.timingSafeEqual(h, want)
}

const getUser = async (id) => JSON.parse((await redis(['GET', `user:${id}`])) || 'null')
const putUser = (id, u) => redis(['SET', `user:${id}`, JSON.stringify(u)])
const tokenFor = (id, email) => ({ token: signToken({ sub: id, email, exp: Date.now() + 180 * DAY }), email })

const TEXT = {
  verify: { subject: (c) => `${c} is your Athlete 12 confirmation code`, line: 'Confirm your email with this code:' },
  reset: { subject: (c) => `${c} is your Athlete 12 password reset code`, line: 'Use this code to set a new password:' },
}

async function sendEmail(to, code, purpose) {
  const t = TEXT[purpose]
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;background:#0b0e13;color:#eef2f6;border-radius:16px">
    <div style="font-size:13px;letter-spacing:2px;color:#c6ff3d;font-weight:bold">ATHLETE 12</div>
    <p style="font-size:16px">${t.line}</p>
    <div style="font-size:38px;font-weight:bold;letter-spacing:8px;color:#c6ff3d">${code}</div>
    <p style="font-size:13px;color:#8d99a8">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>
  </div>`
  const subject = t.subject(code)
  const text = `${t.line} ${code} (expires in 10 minutes)`
  if (emailjsReady()) {
    // EmailJS template: To = {{to_email}}, Subject = {{subject}}, Content = {{{message_html}}}
    const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: process.env.EMAILJS_SERVICE_ID,
        template_id: process.env.EMAILJS_TEMPLATE_ID,
        user_id: process.env.EMAILJS_PUBLIC_KEY,
        accessToken: process.env.EMAILJS_PRIVATE_KEY,
        template_params: { to_email: to, subject, code, message: text, message_html: html },
      }),
    })
    if (!r.ok) { console.error('emailjs', r.status, (await r.text()).slice(0, 200)); throw new Error(`mail emailjs ${r.status}`) }
    return
  }
  {
    const mailer = process.env.MAIL_TEST
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } })
    try {
      return await mailer.sendMail({ from: { name: 'Athlete 12', address: process.env.GMAIL_USER }, to, subject, text, html })
    } catch (e) {
      console.error('gmail', e.code, e.responseCode, e.message)
      throw new Error(`mail ${e.code || e.responseCode}`)
    }
  }
  throw new Error('mail not_configured')
}

// Creates and emails a code. Throws {status, error} on rate limits.
async function issueCode(req, id, email, purpose) {
  if (!emailReady()) throw { status: 503, error: 'no_email' }
  if (!(await allow(`send:${id}`, 1, 45))) throw { status: 429, error: 'wait' }
  if (!(await allow(`sendh:${id}`, 6, 3600)) || !(await allow(`ip:${ipOf(req)}`, 30, 3600))) throw { status: 429, error: 'too_many' }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
  await redis(['SET', `otp:${purpose}:${id}`, JSON.stringify({ h: codeHash(email, code), tries: 0 }), 'EX', 600])
  await sendEmail(email, code, purpose)
}

// Checks a code. Throws {status, error, left} when wrong.
async function consumeCode(id, email, code, purpose) {
  const key = `otp:${purpose}:${id}`
  const raw = await redis(['GET', key])
  if (!raw) throw { status: 400, error: 'expired' }
  const otp = JSON.parse(raw)
  if (otp.tries >= 5) { await redis(['DEL', key]); throw { status: 400, error: 'too_many_tries' } }
  const ok = crypto.timingSafeEqual(Buffer.from(codeHash(email, String(code).replace(/\D/g, ''))), Buffer.from(otp.h))
  if (!ok) {
    await redis(['SET', key, JSON.stringify({ ...otp, tries: otp.tries + 1 }), 'KEEPTTL'])
    throw { status: 400, error: 'wrong_code', left: 4 - otp.tries }
  }
  await redis(['DEL', key])
}

const goodPassword = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 200

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured', missing: 'database' })
  const b = body(req)
  const email = String(b.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'bad_email' })
  const id = hashId(email)

  try {
    switch (b.action) {
      case 'signup': {
        if (!goodPassword(b.password)) return res.status(400).json({ error: 'weak_password' })
        const user = await getUser(id)
        if (user?.verified) return res.status(409).json({ error: 'exists' })
        if (!emailReady()) {
          // email not set up yet: account is ready straight away
          if (!(await allow(`signupip:${ipOf(req)}`, 20, 3600))) return res.status(429).json({ error: 'too_many' })
          await putUser(id, { email, pw: await hashPassword(b.password), verified: true, unconfirmed: true, createdAt: new Date().toISOString() })
          return res.json(tokenFor(id, email))
        }
        await putUser(id, { email, pw: await hashPassword(b.password), verified: false, createdAt: user?.createdAt || new Date().toISOString() })
        await issueCode(req, id, email, 'verify')
        return res.json({ ok: true, verify: true })
      }
      case 'verify': {
        const user = await getUser(id)
        if (!user) return res.status(404).json({ error: 'no_account' })
        await consumeCode(id, email, b.code, 'verify')
        await putUser(id, { ...user, verified: true, verifiedAt: new Date().toISOString() })
        return res.json(tokenFor(id, email))
      }
      case 'login': {
        if (!(await allow(`login:${id}`, 10, 900)) || !(await allow(`loginip:${ipOf(req)}`, 60, 900))) return res.status(429).json({ error: 'too_many_logins' })
        const user = await getUser(id)
        if (!user || !(await checkPassword(String(b.password || ''), user.pw))) return res.status(401).json({ error: 'bad_login' })
        if (!user.verified) {
          await issueCode(req, id, email, 'verify').catch(() => {})
          return res.status(403).json({ error: 'unverified' })
        }
        return res.json(tokenFor(id, email))
      }
      case 'resend': {
        const purpose = b.purpose === 'reset' ? 'reset' : 'verify'
        const user = await getUser(id)
        if (user && !(purpose === 'verify' && user.verified)) await issueCode(req, id, email, purpose)
        return res.json({ ok: true })
      }
      case 'forgot': {
        // same answer whether or not the account exists
        if (!emailReady()) return res.status(503).json({ error: 'no_email' })
        const user = await getUser(id)
        if (user) await issueCode(req, id, email, 'reset')
        else if (!(await allow(`send:${id}`, 1, 45))) return res.status(429).json({ error: 'wait' })
        return res.json({ ok: true })
      }
      case 'reset': {
        if (!goodPassword(b.password)) return res.status(400).json({ error: 'weak_password' })
        const user = await getUser(id)
        if (!user) return res.status(400).json({ error: 'expired' })
        await consumeCode(id, email, b.code, 'reset')
        await putUser(id, { ...user, pw: await hashPassword(b.password), verified: true })
        return res.json(tokenFor(id, email))
      }
      case 'delete': {
        const me = userFromReq(req)
        if (!me || me.sub !== id) return res.status(401).json({ error: 'signed_out' })
        if (!(await allow(`del:${id}`, 5, 900))) return res.status(429).json({ error: 'too_many_logins' })
        const user = await getUser(id)
        if (!user || !(await checkPassword(String(b.password || ''), user.pw))) return res.status(401).json({ error: 'bad_password' })
        await deleteAccount(id)
        return res.json({ ok: true })
      }
      default:
        return res.status(400).json({ error: 'bad_action' })
    }
  } catch (e) {
    if (e?.status) return res.status(e.status).json({ error: e.error, left: e.left })
    console.error(e)
    return res.status(502).json({ error: String(e?.message).startsWith('mail') ? 'email_failed' : 'server_error' })
  }
}
