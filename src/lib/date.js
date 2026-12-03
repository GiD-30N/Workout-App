const DAY = 24 * 60 * 60 * 1000

export const pad = (n) => String(n).padStart(2, '0')

// Local YYYY-MM-DD (not UTC, so Lagos midnight is midnight)
export function ymd(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseYmd(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (x.getDay() + 6) % 7 // Monday = 0
  x.setDate(x.getDate() - dow)
  return x
}

export function nextMonday(d = new Date()) {
  const m = mondayOf(d)
  if (ymd(m) === ymd(d)) return m
  m.setDate(m.getDate() + 7)
  return m
}

// Week 1 = the Monday-to-Sunday week that contains the start date
export function weekNumber(startYmd, date = new Date()) {
  if (!startYmd) return null
  const start = parseYmd(startYmd)
  const diff = Math.round((mondayOf(date) - mondayOf(start)) / DAY)
  return Math.floor(diff / 7) + 1
}

export function daysUntil(startYmd, date = new Date()) {
  const start = parseYmd(startYmd)
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((start - today) / DAY)
}

export function fmtDuration(sec) {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h) return `${h}:${pad(m)}:${pad(s)}`
  return `${m}:${pad(s)}`
}

export function fmtRest(sec) {
  if (sec < 60 || sec % 60 === 15 || sec % 60 === 45) return `${sec} s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m} min ${s} s` : `${m} min`
}

export function fmtMinutes(sec) {
  const m = Math.round(sec / 60)
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} h ${m % 60} min`
}

export function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function fmtDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(iso).toLocaleDateString([], opts)
}

export function fmtDateTime(iso) {
  return `${fmtDate(iso)} · ${fmtTime(iso)}`
}
