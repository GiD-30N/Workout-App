import { useEffect } from 'react'

// Keeps the screen on while `active` is true (Screen Wake Lock API).
// iOS releases the lock when the app goes to the background, so we
// re-request it whenever the app becomes visible again.
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock = null
    let cancelled = false
    const request = async () => {
      try {
        if (document.visibilityState !== 'visible') return
        lock = await navigator.wakeLock.request('screen')
        if (cancelled) lock.release()
      } catch {
        // not allowed right now (low battery mode etc.)
      }
    }
    const onVis = () => document.visibilityState === 'visible' && request()
    request()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      lock?.release?.()
    }
  }, [active])
}

export const wakeLockSupported = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator
