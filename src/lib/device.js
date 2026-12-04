// Which phone is this? Used to show the right instructions.
import { useEffect, useState } from 'react'

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isAndroid = () => /Android/i.test(navigator.userAgent)
export const isInstalled = () => window.navigator.standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches
export const phoneName = () => (isIOS() ? 'iPhone' : isAndroid() ? 'Android phone' : 'phone')

// Android/Chrome: one-tap install. The browser fires 'beforeinstallprompt' early,
// so main.jsx keeps it on window.__a12Install until a button uses it.
export function useInstallPrompt() {
  const [prompt, setPrompt] = useState(() => window.__a12Install || null)
  const [installed, setInstalled] = useState(isInstalled())
  useEffect(() => {
    const ready = () => setPrompt(window.__a12Install || null)
    const done = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('a12-install-ready', ready)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('a12-install-ready', ready); window.removeEventListener('appinstalled', done) }
  }, [])
  const install = async () => {
    if (!prompt) return false
    prompt.prompt()
    const { outcome } = await prompt.userChoice.catch(() => ({}))
    window.__a12Install = null
    setPrompt(null)
    if (outcome === 'accepted') setInstalled(true)
    return outcome === 'accepted'
  }
  return { canInstall: !!prompt && !installed, installed, install }
}

// When a rest/hold timer ends while the app is in the background, show a
// notification (Android; iPhone uses the Clock timer instead). Needs
// notification permission — given in Help or by turning on reminders.
export function useBackgroundTimerAlert(timer) {
  const endAt = timer && timer.pausedLeft == null && !timer.iphone && !timer.sent ? timer.endAt : null
  const kind = timer?.kind
  useEffect(() => {
    if (!endAt || isIOS() || !('serviceWorker' in navigator) || typeof Notification === 'undefined') return
    const wait = endAt - Date.now()
    if (wait <= 0) return
    const id = setTimeout(() => {
      if (document.visibilityState !== 'hidden' || Notification.permission !== 'granted') return
      navigator.serviceWorker.ready.then((reg) => reg.showNotification('Time’s up ⏱', {
        body: kind === 'hold' ? 'Hold done — tap to log it.' : 'Rest over — time for your next set.',
        tag: 'a12-timer', renotify: true, vibrate: [500, 200, 500, 200, 800], icon: '/icon-192.png', data: { url: '/' },
      })).catch(() => {})
    }, wait)
    return () => clearTimeout(id)
  }, [endAt, kind])
}
