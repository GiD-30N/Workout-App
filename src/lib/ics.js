// Builds an .ics calendar file with one event per training day, following the user's schedule.
// Times are "floating" (no time zone), so the phone uses its own local time.
import { SESSIONS } from '../data/sessions.js'
import { dayPlan, totalWeeks } from './programme.js'

const pad = (n) => String(n).padStart(2, '0')
const stamp = (d, hh, mm) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`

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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Athlete 12//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Athlete 12']
  const mon = mondayOf(startDate)
  const weeks = totalWeeks(profile)
  for (let w = 0; w < weeks; w++) {
    for (let i = 0; i < 7; i++) {
      const day = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + w * 7 + i)
      if (day < startDate) continue
      const dow = day.getDay()
      const plan = dayPlan(start, new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12), profile)
      if (plan.status !== 'active') continue
      const sid = plan.sessionId
      const isTest = sid === 'test'
      if (sid === 'rest') continue
      const info = plan.info
      const wk = plan.foundation ? `Starter week ${plan.foundation}` : `Week ${plan.week}`
      const s = SESSIONS[sid]
      const title = isTest ? `Athlete 12 · ${wk} test` : `Athlete 12 · ${s.title} (${s.subtitle})`
      const mins = isTest ? 75 : 60
      const end = new Date(day.getTime())
      end.setHours(hh, mm + mins)
      lines.push(
        'BEGIN:VEVENT',
        `UID:athlete12-${start}-w${w + 1}-d${dow}@athlete12`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${stamp(day, hh, mm)}`,
        `DTEND:${stamp(end, end.getHours(), end.getMinutes())}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${wk} · Phase ${info.phase}. ${isTest ? 'Re-take your fitness tests.' : s.focus}. Open Athlete 12 and tap Start workout.`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${title}`,
        `TRIGGER:-PT${Math.max(0, alert)}M`,
        'END:VALARM',
        'END:VEVENT',
      )
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
