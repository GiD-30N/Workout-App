// Short beeps for timers. iOS only allows audio after a tap,
// so call unlockAudio() from a click handler before timers start.
let ctx = null

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    // audio not available
  }
}

export function beep(times = 1, freq = 880) {
  if (!ctx) return
  for (let i = 0; i < times; i++) {
    const t = ctx.currentTime + i * 0.22
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    o.connect(g)
    g.connect(ctx.destination)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    o.start(t)
    o.stop(t + 0.2)
  }
  // Android can vibrate (iPhone can't from a website): long buzz when a timer ends
  if (navigator.vibrate) navigator.vibrate(times > 1 ? [450, 150, 450, 150, 700] : 200)
}
