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
import { redis, hasRedis, body, ipOf, signToken, hashId, allow, userFromReq, deleteAccount, emailLimit, emailsUsed, countEmail, roleOf, logSecurity } from './_lib.js'
import { codeEmail, welcomeEmail } from './_email.js'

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
// Admin sessions: proven with an emailed code (mfa), and shorter (7 days)
const adminTokenFor = (id, email, mfa = true) => ({ token: signToken({ sub: id, email, mfa, exp: Date.now() + 7 * DAY }), email })

const siteUrl = () => process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
const sendEmail = (to, code, purpose) => deliver(to, codeEmail(code, purpose, siteUrl()))

export async function deliver(to, { subject, html, text, code = '' }) {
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
    await countEmail()
    return
  }
  {
    const mailer = process.env.MAIL_TEST
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } })
    try {
      const out = await mailer.sendMail({ from: { name: 'Athlete 12', address: process.env.GMAIL_USER }, to, subject, text, html })
      await countEmail()
      return out
    } catch (e) {
      console.error('gmail', e.code, e.responseCode, e.message)
      throw new Error(`mail ${e.code || e.responseCode}`)
    }
  }
  throw new Error('mail not_configured')
}

// Creates and emails a code. Throws {status, error} on rate limits.
const outOfEmails = async () => (await emailsUsed()) >= emailLimit()

async function issueCode(req, id, email, purpose) {
  if (!emailReady() || (await outOfEmails())) throw { status: 503, error: 'no_email' }
  if (!(await allow(`send:${purpose}:${id}`, 1, 45))) throw { status: 429, error: 'wait' }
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

// Google sign-in. Google has already confirmed the email, so no code is sent.
// Admins are refused here: they keep the password plus emailed code.
async function googleSignIn(req, res, b) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) return res.status(503).json({ error: 'not_configured', missing: 'google' })
  if (!(await allow(`google:${ipOf(req)}`, 30, 900))) return res.status(429).json({ error: 'too_many_logins' })
  const credential = String(b.credential || '')
  if (!credential || credential.length > 4000) return res.status(400).json({ error: 'bad_google' })
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`)
  if (!r.ok) return res.status(401).json({ error: 'bad_google' })
  const info = await r.json()
  const issuerOk = info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com'
  if (info.aud !== clientId || !issuerOk || String(info.email_verified) !== 'true' || !info.email) return res.status(401).json({ error: 'bad_google' })
  const email = String(info.email).trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'bad_email' })
  if (await roleOf(email)) return res.status(403).json({ error: 'admin_password' })
  const id = hashId(email)
  const user = await getUser(id)
  await putUser(id, { ...user, email, verified: true, verifiedAt: user?.verifiedAt || new Date().toISOString(), createdAt: user?.createdAt || new Date().toISOString(), google: true })
  // welcome email, once — a failure here never blocks sign-in
  if (!user?.welcomed && emailReady() && (await emailsUsed()) < emailLimit() - 50) {
    try { await deliver(email, welcomeEmail(siteUrl())); await putUser(id, { ...(await getUser(id)), welcomed: true }) } catch (e) { console.error('welcome email failed', e.message) }
  }
  return res.json(tokenFor(id, email))
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  if (!hasRedis()) return res.status(503).json({ error: 'not_configured', missing: 'database' })
  const b = body(req)
  if (b.action === 'google') return googleSignIn(req, res, b)
  const email = String(b.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'bad_email' })
  const id = hashId(email)

  try {
    switch (b.action) {
      case 'signup': {
        if (!goodPassword(b.password)) return res.status(400).json({ error: 'weak_password' })
        const user = await getUser(id)
        if (user?.verified) return res.status(409).json({ error: 'exists' })
        const pw = await hashPassword(b.password)
        // no email right now (not set up, monthly limit reached, or sending failed):
        // the account is ready straight away instead of blocking the sign-up
        const instant = async () => {
          if (!(await allow(`signupip:${ipOf(req)}`, 20, 3600))) return res.status(429).json({ error: 'too_many' })
          await putUser(id, { email, pw, verified: true, unconfirmed: true, createdAt: user?.createdAt || new Date().toISOString() })
          return res.json(tokenFor(id, email))
        }
        if (!emailReady() || (await outOfEmails())) return instant()
        await putUser(id, { email, pw, verified: false, createdAt: user?.createdAt || new Date().toISOString() })
        try {
          await issueCode(req, id, email, 'verify')
        } catch (e) {
          if (e?.status === 429) throw e // real rate limit: ask them to wait
          console.error('sign-up email failed, continuing without code', e?.error || e?.message)
          return instant()
        }
        return res.json({ ok: true, verify: true })
      }
      case 'verify': {
        const user = await getUser(id)
        if (!user) return res.status(404).json({ error: 'no_account' })
        await consumeCode(id, email, b.code, 'verify')
        await putUser(id, { ...user, verified: true, verifiedAt: new Date().toISOString() })
        // welcome email, once — a failure here never blocks the sign-up
        if (!user.welcomed && emailReady() && (await emailsUsed()) < emailLimit() - 50) {
          try { await deliver(email, welcomeEmail(siteUrl())); await putUser(id, { ...user, verified: true, verifiedAt: new Date().toISOString(), welcomed: true }) } catch (e) { console.error('welcome email failed', e.message) }
        }
        return res.json((await roleOf(email)) ? adminTokenFor(id, email) : tokenFor(id, email))
      }
      case 'login': {
        if (!(await allow(`login:${id}`, 10, 900)) || !(await allow(`loginip:${ipOf(req)}`, 60, 900))) return res.status(429).json({ error: 'too_many_logins' })
        const user = await getUser(id)
        const role = await roleOf(email)
        const fromAdmin = b.from === 'admin'
        if (!user || !(await checkPassword(String(b.password || ''), user.pw))) {
          if (role) await logSecurity(req, 'admin_bad_password', email, 'Wrong password for an admin account')
          else if (fromAdmin) await logSecurity(req, 'admin_page_failed', email, user ? 'Wrong password on the admin page' : 'Unknown email on the admin page')
          return res.status(401).json({ error: 'bad_login' })
        }
        if (!user.verified) {
          await issueCode(req, id, email, 'verify').catch(() => {})
          return res.status(403).json({ error: 'unverified' })
        }
        if (role) {
          // 2-step: password was right, now prove access to the inbox
          try {
            await issueCode(req, id, email, 'login')
            await logSecurity(req, 'admin_code_sent', email, 'Password correct, code emailed')
            return res.json({ ok: true, code: true })
          } catch (e) {
            if (e?.status === 429) throw e
            // email unavailable: let the admin in, but flag it
            await logSecurity(req, 'admin_2step_skipped', email, 'Email unavailable — signed in with password only')
            return res.json(adminTokenFor(id, email, 'skipped'))
          }
        }
        if (fromAdmin) await logSecurity(req, 'admin_page_failed', email, 'Non-admin account tried the admin page')
        return res.json(tokenFor(id, email))
      }
      case 'login2': {
        // second step of an admin login: the emailed code
        if (!(await roleOf(email))) return res.status(400).json({ error: 'expired' })
        try { await consumeCode(id, email, b.code, 'login') } catch (e) {
          await logSecurity(req, 'admin_bad_code', email, e?.error === 'wrong_code' ? 'Wrong login code' : 'Expired or too many tries')
          throw e
        }
        await logSecurity(req, 'admin_login', email, 'Signed in with password + code')
        return res.json(adminTokenFor(id, email))
      }
      case 'resend': {
        const purpose = b.purpose === 'reset' ? 'reset' : 'verify'
        const user = await getUser(id)
        if (user && !(purpose === 'verify' && user.verified)) await issueCode(req, id, email, purpose)
        return res.json({ ok: true })
      }
      case 'forgot': {
        // same answer whether or not the account exists
        if (!emailReady() || (await outOfEmails())) return res.status(503).json({ error: 'no_email' })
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
        return res.json((await roleOf(email)) ? adminTokenFor(id, email) : tokenFor(id, email))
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
