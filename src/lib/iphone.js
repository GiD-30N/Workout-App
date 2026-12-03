// Hands a countdown to the iPhone's own Clock timer via an iOS Shortcut.
// The Clock timer rings on the lock screen, which a web page cannot do.
// Requires a one-time Shortcut (see Help → iPhone lock-screen timer).

export const DEFAULT_SHORTCUT = 'Athlete Timer'

export function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

// Phases shorter than this are not handed off automatically:
// the app switch would eat most of a 15–45 s interval.
export const AUTO_MIN_INTERVAL_PHASE = 60

// Returns true if the timer was handed to the iPhone
export function autoIPhoneTimer(settings, seconds) {
  if (!settings?.shortcutReady || settings.autoIPhone === false) return false
  if (seconds < 5) return false
  runIPhoneTimer(seconds, settings.shortcutName || DEFAULT_SHORTCUT)
  return true
}

export function runIPhoneTimer(seconds, name = DEFAULT_SHORTCUT) {
  const secs = Math.max(1, Math.round(seconds))
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${secs}`
  window.location.href = url
}
