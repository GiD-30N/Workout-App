// Builds an .ics calendar file for the user's schedule.
// Each session type on the same weekday becomes ONE repeating event (RRULE weekly),
// so iPhone shows a single series you can delete with one tap instead of ~70 events.
// Test days are single events (they change each time), and the repeat skips those weeks.
// Times are "floating" (no time zone), so the phone uses its own local time.
import { SESSIONS } from '../data/sessions.js'
import { dayPlan, totalWeeks } from './programme.js'

const pad = (n) => String(n).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
const stamp = (d, hh, mm) => `${ymd(d)}T${pad(hh)}${pad(mm)}00`
const at = (d, hh, mm) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm)

function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

export function buildIcs({ start, time = '06:30', alert = 10, profile = {} }) {
  const [y, m, dd] = start.split('-').map(Number)
  const startDate = new Date(y, m - 1, dd)
  const [hh, mm] = time.split(':').map(Number)
  const now = new Date()
  const dtstamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`
  // RFC 5545: a DISPLAY alarm needs its own DESCRIPTION.
  const alarm = (text) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${text}`,
    `TRIGGER:-PT${Math.max(0, alert)}M`,
    'END:VALARM',
  ]
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Athlete 12//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Athlete 12']
  const mon = mondayOf(startDate)
  const weeks = totalWeeks(profile)

  // Collect every training day, grouped into one series per (session, weekday).
  const series = new Map()
  const tests = []
  for (let w = 0; w < weeks; w++) {
    for (let i = 0; i < 7; i++) {
      const day = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + w * 7 + i)
      if (day < startDate) continue
      const dow = day.getDay()
      const plan = dayPlan(start, new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12), profile)
      if (plan.status !== 'active') continue
      const sid = plan.sessionId
      if (sid === 'rest') continue
      if (sid === 'test') {
        tests.push({ day, w, plan })
        continue
      }
      const key = `${sid}|${dow}`
      if (!series.has(key)) series.set(key, { sid, dow, days: [] })
      series.get(key).days.push(day)
    }
  }

  const dtstampLine = `DTSTAMP:${dtstamp}`

  // One repeating event per session type and weekday.
  for (const { sid, dow, days } of series.values()) {
    const s = SESSIONS[sid]
    const title = `Athlete 12 · ${s.title} (${s.subtitle})`
    const first = days[0]
    const last = days[days.length - 1]
    const taken = new Set(days.map(ymd))
    // Weeks in the range with no session (e.g. the test replaced it) are skipped with EXDATE.
    const gaps = []
    for (let d = new Date(first); d <= last; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) {
      if (!taken.has(ymd(d))) gaps.push(d)
    }
    lines.push(
      'BEGIN:VEVENT',
      `UID:athlete12-${start}-${sid}-d${dow}@athlete12`,
      dtstampLine,
      `DTSTART:${stamp(first, hh, mm)}`,
      `DTEND:${stamp(first, hh, mm + 60)}`,
      `RRULE:FREQ=WEEKLY;UNTIL=${ymd(last)}T235959`,
      ...gaps.map((g) => `EXDATE:${stamp(g, hh, mm)}`),
      `SUMMARY:${title}`,
      `DESCRIPTION:${s.focus}. Open Athlete 12 and tap Start workout.`,
      ...alarm(title),
      'END:VEVENT',
    )
  }

  // Test days: one event each, because the test replaces that session.
  for (const { day, w, plan } of tests) {
    const wk = plan.foundation ? `Starter week ${plan.foundation}` : `Week ${plan.week}`
    const end = at(day, hh, mm + 75)
    lines.push(
      'BEGIN:VEVENT',
      `UID:athlete12-${start}-w${w + 1}-test@athlete12`,
      dtstampLine,
      `DTSTART:${stamp(day, hh, mm)}`,
      `DTEND:${stamp(end, end.getHours(), end.getMinutes())}`,
      `SUMMARY:Athlete 12 · ${wk} test`,
      `DESCRIPTION:${wk} · Phase ${plan.info.phase}. Re-take your fitness tests. Open Athlete 12 and tap Start workout.`,
      ...alarm(`Athlete 12 · ${wk} test`),
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
