import { useStore } from '../lib/store'
import { isIOS } from '../lib/iphone'
import { Sheet } from './ui'

// One-time note for iPhone users: timers run inside the app, so they sound while it is open.
export function IPhoneNote() {
  const { state, update } = useStore()
  if (!isIOS() || state.settings?.timerNoteSeen || state.settings?.clockTimers) return null
  const close = () => update((s) => ({ settings: { ...(s.settings || {}), timerNoteSeen: true } }))
  return (
    <Sheet onClose={close}>
      <h3 className="display" style={{ marginTop: 0 }}>Timers on iPhone</h3>
      <p>Rest, hold and plank timers sound while Athlete 12 is open on your screen.</p>
      <p>If you leave the app during a rest, you will hear it when you come back.</p>
      <p className="muted">Keep the app open during rests for the best timing. If you'd rather your iPhone Clock rings for every timer, turn on the Lock-screen timer in Help.</p>
      <button className="btn primary block" onClick={close}>Got it</button>
    </Sheet>
  )
}
