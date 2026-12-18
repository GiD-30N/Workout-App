import { useStore } from '../lib/store'
import { DEFAULT_SHORTCUT, runIPhoneTimer, isIOS } from '../lib/iphone'
import Icon3D from './Icons3D'

// One-time setup for the iOS Shortcut that starts the Clock timer.
// After the test, everything runs automatically.
export function IPhoneTimerSetup() {
  const { state, update } = useStore()
  const name = state.settings?.shortcutName || DEFAULT_SHORTCUT
  const ready = state.settings?.shortcutReady
  const setSettings = (patch) => update((s) => ({ settings: { ...(s.settings || {}), ...patch } }))

  return (
    <div className="stack">
      <div className="row">
        <Icon3D name="phone" size={46} />
        <div>
          <div className="h3">Ring on the lock screen</div>
          <div className="muted small">Your rests start your iPhone’s Clock timer automatically, so it rings even when the phone is locked.</div>
        </div>
      </div>

      <div className="card tight small">
        <div className="eyebrow" style={{ marginBottom: 6 }}>One-time setup · about 1 minute</div>
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          <li>Open the <b>Shortcuts</b> app and tap <b>+</b> to make a new shortcut.</li>
          <li>Rename it to exactly <b>{name}</b> (tap the name at the top).</li>
          <li>Search actions for <b>Get Numbers from Input</b> and add it. Set its input to <b>Shortcut Input</b>. If iOS asks what it receives, allow <b>Text</b>.</li>
          <li>Add the action <b>Start Timer</b> (Clock). Tap its time value, choose the variable <b>Numbers</b>, then set the unit to <b>seconds</b>.</li>
          <li>Tap <b>Done</b>, come back here and tap <b>Test &amp; turn on</b>. The first time, iOS asks for permission — tap <b>Allow</b>. That’s it: from then on it’s automatic.</li>
        </ol>
        <div className="muted tiny" style={{ marginTop: 8 }}>Labels can differ slightly between iOS versions. When the timer starts, tap <b>◀ Athlete 12</b> at the top-left to come back.</div>
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Shortcut name</div>
        <input className="input" value={name} onChange={(e) => setSettings({ shortcutName: e.target.value })} />
      </div>

      {!isIOS() && <div className="tiny muted">This only works on an iPhone or iPad.</div>}

      <button className="btn primary block" onClick={() => { setSettings({ shortcutReady: true }); runIPhoneTimer(5, name) }}>
        {ready ? 'Test again (5 s)' : 'Test & turn on (5 s)'}
      </button>

      {ready && (
        <div className="card tight">
          <div className="small accent" style={{ fontWeight: 650 }}>✓ On — fully automatic</div>
          <div className="muted tiny">
            {state.settings?.clockTimers
              ? 'Every timer also starts your iPhone Clock timer, so it rings even when you leave the app. Skip in the app can’t cancel a Clock timer, so cancel it in the Clock app yourself.'
              : 'Timers run inside the app only. Skip and stop cancel them straight away. Turn on the Clock option below if you want your iPhone to ring when you leave the app.'}
          </div>
          <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setSettings({ clockTimers: !state.settings?.clockTimers })}>
            {state.settings?.clockTimers ? 'Use the Clock for all timers: On' : 'Use the Clock for all timers: Off'}
          </button>
          <button className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setSettings({ shortcutReady: false })}>Turn off</button>
        </div>
      )}
    </div>
  )
}

// Status on timers: shows it went to the iPhone; a one-time setup link if not set up yet
export function IPhoneStatus({ sent, onNeedSetup }) {
  const { state } = useStore()
  if (!state.settings?.shortcutReady) {
    if (!isIOS()) return null
    return (
      <button className="btn sm" onClick={onNeedSetup}>
        <Icon3D name="phone" size={20} /> Set up
      </button>
    )
  }
  return (
    <span className="chip" style={sent ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : null}>
      <Icon3D name="phone" size={16} /> {sent ? 'On iPhone' : 'In app'}
    </span>
  )
}
