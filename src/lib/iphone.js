// Hands a countdown to the iPhone's own Clock timer via an iOS Shortcut.
// The Clock timer rings on the lock screen, which a web page cannot do.
// Requires a one-time Shortcut (see Help → iPhone lock-screen timer).

export const DEFAULT_SHORTCUT = 'Athlete Timer'

export function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

// Every timer phase of at least this many seconds is handed to the iPhone Clock.
export const AUTO_MIN_INTERVAL_PHASE = 5

// Returns true if the timer was handed to the iPhone.
// Rests are the exception: they stay in the app unless the Clock option is on,
// because a Clock timer can't be cancelled when you skip. Holds, planks and interval phases still use the Clock.
export function autoIPhoneTimer(settings, seconds, kind = '') {
  if (!settings?.shortcutReady) return false
  if (kind === 'rest' && !settings?.clockTimers) return false
  if (seconds < 5) return false
  runIPhoneTimer(seconds, settings.shortcutName || DEFAULT_SHORTCUT)
  return true
}

export function runIPhoneTimer(seconds, name = DEFAULT_SHORTCUT) {
  const secs = Math.max(1, Math.round(seconds))
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${secs}`
  window.location.href = url
}
