// GET /api/reminders?start=2026-12-07&time=06:30&alert=10&days=1,2,3,4,5,6
// Returns an .ics file — iPhone shows "Add All" to put the sessions in Calendar.
import { buildIcs } from '../src/lib/ics.js'

export default function handler(req, res) {
  const { start, time = '06:30', alert = '10', days } = req.query || {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '') || !/^\d{1,2}:\d{2}$/.test(time)) {
    res.status(400).send('Bad start or time')
    return
  }
  const dayList = days ? String(days).split(',').map(Number).filter((n) => n >= 0 && n <= 6) : undefined
  const ics = buildIcs({ start, time, alert: Math.min(120, parseInt(alert, 10) || 0), days: dayList })
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition', 'inline; filename="athlete12.ics"')
  res.status(200).send(ics)
}
