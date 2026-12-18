// Hands a countdown to the iPhone's own Clock timer via an iOS Shortcut.
// The Clock timer rings on the lock screen, which a web page cannot do.
// Opt-in only: timers run inside the app by default. Turning on the Clock option sends every timer here.
// Requires a one-time Shortcut (see Help → Lock-screen timer).

export const DEFAULT_SHORTCUT = 'Athlete Timer'

export function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

// Interval phases shorter than this stay in the app even when the Clock option is on.
export const AUTO_MIN_INTERVAL_PHASE = 5

// Returns true if the timer was handed to the iPhone Clock.
// Only when the Clock option is on. A Clock timer can't be cancelled from the app when you skip,
// so the app keeps every timer by default.
export function autoIPhoneTimer(settings, seconds) {
  if (!settings?.shortcutReady || !settings?.clockTimers) return false
  if (seconds < 5) return false
  runIPhoneTimer(seconds, settings.shortcutName || DEFAULT_SHORTCUT)
  return true
}

export function runIPhoneTimer(seconds, name = DEFAULT_SHORTCUT) {
  const secs = Math.max(1, Math.round(seconds))
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${secs}`
  window.location.href = url
}
