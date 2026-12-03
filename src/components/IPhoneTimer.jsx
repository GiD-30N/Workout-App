import { useStore } from '../lib/store'
import { DEFAULT_SHORTCUT, runIPhoneTimer, isIOS } from '../lib/iphone'
import Icon3D from './Icons3D'

// One-time setup guide for the iOS Shortcut that starts the Clock timer
export function IPhoneTimerSetup({ onReady }) {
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
          <div className="muted small">Hands the countdown to your iPhone’s Clock timer, which rings even when the phone is locked.</div>
        </div>
      </div>

      <div className="card tight small">
        <div className="eyebrow" style={{ marginBottom: 6 }}>One-time setup · about 1 minute</div>
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          <li>Open the <b>Shortcuts</b> app and tap <b>+</b> to make a new shortcut.</li>
          <li>Rename it to exactly <b>{name}</b> (tap the name at the top).</li>
          <li>Search actions for <b>Get Numbers from Input</b> and add it. Set its input to <b>Shortcut Input</b>. If iOS asks what it receives, allow <b>Text</b>.</li>
          <li>Add the action <b>Start Timer</b> (Clock). Tap its time value, choose the variable <b>Numbers</b>, then set the unit to <b>seconds</b>.</li>
          <li>Tap <b>Done</b>. Come back here and tap <b>Test (5 s)</b>. The first time, iOS asks for permission — tap <b>Allow</b>.</li>
        </ol>
        <div className="muted tiny" style={{ marginTop: 8 }}>Labels can differ slightly between iOS versions. After the timer starts, tap <b>◀ Athlete 12</b> at the top-left to come back.</div>
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Shortcut name</div>
        <input className="input" value={name} onChange={(e) => setSettings({ shortcutName: e.target.value })} />
      </div>

      {!isIOS() && <div className="tiny muted">This only works on an iPhone or iPad.</div>}

      <div className="row">
        <button className="btn grow" onClick={() => runIPhoneTimer(5, name)}>Test (5 s)</button>
        <button className={`btn grow ${ready ? '' : 'primary'}`} onClick={() => { setSettings({ shortcutReady: true }); onReady && onReady() }}>
          {ready ? '✓ It works' : 'It works — enable'}
        </button>
      </div>
      {ready && (
        <div className="card tight">
          <div className="h3">When to use the iPhone timer</div>
          <div className="seg" style={{ marginTop: 8 }}>
            <button className={state.settings?.autoIPhone !== false ? 'on' : ''} onClick={() => setSettings({ autoIPhone: true })}>Automatic</button>
            <button className={state.settings?.autoIPhone === false ? 'on' : ''} onClick={() => setSettings({ autoIPhone: false })}>Button only</button>
          </div>
          <div className="muted tiny" style={{ marginTop: 8 }}>
            Automatic: every rest and hold, plus interval phases of 1 minute or more (4×4 rounds, rests between sprint sets, runs), starts your Clock timer by itself. Short 15–45 s intervals stay in the app — keep the screen on for those.
          </div>
          <button className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setSettings({ shortcutReady: false })}>Turn off the iPhone timer</button>
        </div>
      )}
    </div>
  )
}

// Button shown on timers
export function IPhoneButton({ seconds, onNeedSetup, onSent, sent }) {
  const { state } = useStore()
  const ready = state.settings?.shortcutReady
  const name = state.settings?.shortcutName || DEFAULT_SHORTCUT
  return (
    <button
      className="btn sm"
      style={sent ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : null}
      onClick={() => {
        if (!ready) return onNeedSetup()
        runIPhoneTimer(seconds, name)
        onSent && onSent()
      }}
    >
      <Icon3D name="phone" size={20} />
      {sent ? 'Set ✓' : 'iPhone'}
    </button>
  )
}
