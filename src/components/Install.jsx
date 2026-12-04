import { useState } from 'react'
import { isIOS, isAndroid, useInstallPrompt } from '../lib/device'

// Install instructions for this phone (one-tap button on Android when Chrome allows it)
export function InstallCard() {
  const { canInstall, installed, install } = useInstallPrompt()
  if (installed) return <div className="card small">Installed ✓ — open Athlete 12 from your home screen icon.</div>
  if (isIOS()) return (
    <div className="card small">Open the site in <b>Safari</b> → tap <b>Share</b> → <b>Add to Home Screen</b> → <b>Add</b>. It opens full-screen like an app.</div>
  )
  return (
    <div className="card small stack">
      {canInstall && <button className="btn primary block" onClick={install}>Install app</button>}
      <div className={canInstall ? 'muted tiny' : ''}>
        {canInstall ? 'Or: ' : ''}open the site in <b>Chrome</b> → tap <b>⋮</b> (top right) → <b>Install app</b> or <b>Add to Home screen</b>.
        {!isAndroid() && ' On a computer, look for the install icon in the address bar.'}
      </div>
    </div>
  )
}

// Small "Install app" link for the landing page (Android/Chrome only, when available)
export function InstallLink() {
  const { canInstall, install } = useInstallPrompt()
  const [hide, setHide] = useState(false)
  if (!canInstall || hide) return null
  return <button className="btn ghost sm" onClick={async () => { if (await install()) setHide(true) }}>⬇ Install app</button>
}

// Android: allow notifications so timers can alert you when the app is in the background
export function AndroidTimerAlerts() {
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  return (
    <div className="card">
      <div className="h3">Timer alerts</div>
      <div className="muted small" style={{ margin: '4px 0 10px' }}>Rest timers keep counting if you leave the app, the screen stays on during workouts, and your phone vibrates when time’s up. Allow notifications to also get an alert when the app is in the background.</div>
      {perm === 'granted' ? <div className="small accent">Notifications on ✓</div>
        : perm === 'denied' ? <div className="small muted">Notifications are blocked. Turn them on in Chrome → Site settings → Notifications.</div>
        : perm === 'unsupported' ? <div className="small muted">This browser can’t show notifications.</div>
        : <button className="btn primary block" onClick={async () => setPerm(await Notification.requestPermission())}>Allow timer alerts</button>}
    </div>
  )
}
