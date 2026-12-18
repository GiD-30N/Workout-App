// Branded email for login codes. Built with tables + inline styles so it
// renders the same in Gmail, Apple Mail and Outlook (no external CSS/fonts).
const LIME = '#c6ff3d', INK = '#0b0e13', TEXT = '#1b2430', MUTED = '#6b7785'

export const COPY = {
  login: {
    subject: (c) => `${c} is your Athlete 12 admin sign-in code`,
    preheader: 'Someone is signing in to the Athlete 12 admin panel.',
    title: 'Admin sign-in',
    intro: 'Your password was entered correctly on the Athlete 12 admin panel. Enter this code to finish signing in. If this wasn’t you, change your password.',
    line: 'Your sign-in code is',
  },
  verify: {
    subject: (c) => `${c} is your Athlete 12 confirmation code`,
    preheader: 'Confirm your email to finish creating your account.',
    title: 'Confirm your email',
    intro: 'Welcome to Athlete 12! Enter this code in the app to finish creating your account.',
    line: 'Your confirmation code is',
  },
  reset: {
    subject: (c) => `${c} is your Athlete 12 password reset code`,
    preheader: 'Use this code to set a new password.',
    title: 'Reset your password',
    intro: 'We got a request to reset your Athlete 12 password. Enter this code in the app, then choose a new password.',
    line: 'Your reset code is',
  },
}

// Card layout shared by every email: header, body rows, footer
function shell({ title, preheader, body, site }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#eef1f4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f4;padding:24px 12px">
 <tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:18px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
   <tr><td style="background:${INK};padding:22px 28px">
     <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="width:34px;height:34px;background:${LIME};border-radius:9px;text-align:center;font-size:20px;line-height:34px">⚡</td>
      <td style="padding-left:12px;font-size:18px;font-weight:800;letter-spacing:2px;color:#ffffff">ATHLETE&nbsp;12</td>
     </tr></table>
   </td></tr>
   <tr><td style="height:4px;background:${LIME};font-size:0;line-height:0">&nbsp;</td></tr>
${body}
   <tr><td style="background:#f6f8fa;padding:16px 28px;font-size:12px;line-height:18px;color:#8b95a1;text-align:center">
     Athlete 12 · Get fit at home, no gym needed<br>${site ? `<a href="${site}" style="color:#5f6b78;text-decoration:underline">${site.replace(/^https?:\/\//, '')}</a> · ` : ''}made by Gideon
   </td></tr>
  </table>
 </td></tr>
</table>
</body></html>`
}

// Sent once, right after someone confirms their account
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// A plain update for everyone. message: paragraphs separated by a blank line.
export function updateEmail({ subject, message, site = '' }) {
  const paras = message.split(/\n\s*\n/).map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:22px;color:#3d4752">${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')
  const body = `   <tr><td style="padding:30px 28px 6px">
     <div style="font-size:24px;font-weight:800;color:${TEXT};margin:0 0 14px">${esc(subject)}</div>${paras}
   </td></tr>
   ${site ? `<tr><td align="center" style="padding:8px 28px 26px"><a href="${site}" style="display:inline-block;background:${LIME};color:${INK};font-weight:800;font-size:16px;text-decoration:none;padding:14px 28px;border-radius:12px">Open Athlete 12</a></td></tr>` : ''}
   <tr><td style="padding:0 28px 28px;font-size:13px;line-height:19px;color:${MUTED}">Questions or ideas? Use <b>Help → Send feedback</b> in the app.</td></tr>
`
  return {
    subject,
    html: shell({ title: esc(subject), preheader: esc(message.slice(0, 90)), body, site }),
    text: `${message}${site ? `\n\n${site}` : ''}`,
  }
}

export function welcomeEmail(site = '') {
  const step = (n, title, text) => `<tr><td style="padding:0 0 14px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td valign="top" style="width:30px"><div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:${LIME};color:${INK};font-weight:800;font-size:13px;text-align:center">${n}</div></td>
      <td style="padding-left:10px;font-size:14px;line-height:20px;color:#3d4752"><b style="color:${TEXT}">${title}</b><br>${text}</td>
    </tr></table></td></tr>`
  const body = `   <tr><td style="padding:30px 28px 6px">
     <div style="font-size:24px;font-weight:800;color:${TEXT};margin:0 0 10px">Welcome to Athlete 12 💪</div>
     <div style="font-size:15px;line-height:22px;color:#3d4752">Your account is ready. Here’s how to get the most out of your 12 weeks:</div>
   </td></tr>
   <tr><td style="padding:18px 28px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
     ${step(1, 'Plan your week', 'Pick your fitness level and the days you can train — 3 to 6 a week.')}
     ${step(2, 'Do your Day 0 test', 'A quick test (about 15 minutes) sets every exercise to your level.')}
     ${step(3, 'Open Today and train', 'Guided workouts with timers and demos. Your progress saves automatically.')}
   </table></td></tr>
   ${site ? `<tr><td align="center" style="padding:8px 28px 22px"><a href="${site}" style="display:inline-block;background:${LIME};color:${INK};font-weight:800;font-size:16px;text-decoration:none;padding:14px 28px;border-radius:12px">Open Athlete 12</a></td></tr>` : ''}
   <tr><td style="padding:0 28px 26px">
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fa;border-radius:12px"><tr><td style="padding:12px 14px;font-size:13px;line-height:19px;color:${MUTED}">
       📱 <b style="color:${TEXT}">Tip:</b> add it to your home screen so it opens like an app — iPhone: Safari → Share → Add to Home Screen. Android: Chrome → ⋮ → Install app.
     </td></tr></table>
   </td></tr>
   <tr><td style="padding:0 28px 28px;font-size:13px;line-height:19px;color:${MUTED}">Questions or ideas? Use <b>Help → Send feedback</b> in the app — every message is read.</td></tr>
`
  return {
    subject: 'Welcome to Athlete 12 💪 Your 12 weeks start now',
    html: shell({ title: 'Welcome to Athlete 12', preheader: 'Your account is ready — here’s how to start.', body, site }),
    text: `Welcome to Athlete 12!\n\nYour account is ready.\n1. Plan your week — pick your fitness level and training days.\n2. Do your Day 0 test (about 15 minutes).\n3. Open Today and train. Progress saves automatically.\n\n${site}\n\nQuestions? Help → Send feedback in the app.`,
  }
}

export function codeEmail(code, purpose, site = '') {
  const t = COPY[purpose]
  const digits = String(code).split('').map((d) =>
    `<td style="padding:0 3px"><div style="width:40px;height:52px;line-height:52px;text-align:center;font-family:'SF Mono',Menlo,Consolas,monospace;font-size:28px;font-weight:700;color:${INK};background:#f3f6ef;border:2px solid ${LIME};border-radius:10px">${d}</div></td>`).join('')
  const html = shell({ title: t.title, preheader: t.preheader, body: `   <tr><td style="padding:30px 28px 8px">
     <div style="font-size:24px;font-weight:800;color:${TEXT};margin:0 0 10px">${t.title}</div>
     <div style="font-size:15px;line-height:22px;color:#3d4752">${t.intro}</div>
   </td></tr>
   <tr><td style="padding:20px 28px 6px">
     <div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};font-weight:700;margin-bottom:10px">${t.line}</div>
     <table role="presentation" cellpadding="0" cellspacing="0" style="margin-left:-3px"><tr>${digits}</tr></table>
   </td></tr>
   <tr><td style="padding:14px 28px 26px">
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fa;border-radius:12px"><tr><td style="padding:12px 14px;font-size:13px;line-height:19px;color:${MUTED}">
       ⏱ The code expires in <b style="color:${TEXT}">10 minutes</b>.<br>🔒 Never share it — Athlete 12 will never ask you for it.
     </td></tr></table>
   </td></tr>
   <tr><td style="padding:0 28px 28px;font-size:13px;line-height:19px;color:${MUTED}">
     Didn’t ask for this? You can safely ignore this email — nothing changes on your account.
   </td></tr>
`, site })
  const text = `${t.title}\n\n${t.intro}\n\n${t.line}: ${code}\n\nThe code expires in 10 minutes. Never share it.\nDidn't ask for this? You can ignore this email.\n\nAthlete 12`
  return { subject: t.subject(code), html, text, code: String(code) }
}
