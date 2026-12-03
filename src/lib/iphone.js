// Hands a countdown to the iPhone's own Clock timer via an iOS Shortcut.
// The Clock timer rings on the lock screen, which a web page cannot do.
// Requires a one-time Shortcut (see Help → iPhone lock-screen timer).

export const DEFAULT_SHORTCUT = 'Athlete Timer'

export function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function runIPhoneTimer(seconds, name = DEFAULT_SHORTCUT) {
  const secs = Math.max(1, Math.round(seconds))
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${secs}`
  window.location.href = url
}
