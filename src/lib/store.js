import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createElement } from 'react'

const KEY = 'athlete12:v1'
const OPEN_GAP_MS = 10 * 60 * 1000 // a new "open" is logged after 10 min away
const MAX_OPENS = 1000

const EMPTY = {
  version: 1,
  startDate: null, // 'YYYY-MM-DD' — Week 1 is the Mon–Sun week containing it
  onboardedAt: null, // ISO — first time onboarding was completed
  firstOpenAt: null, // ISO — very first time the app was opened
  opens: [], // ISO timestamps of each app open
  active: null, // the workout in progress
  workouts: [], // finished workouts
  tests: {}, // { d0: { pushups: '22', ... }, w4: {...} }
  weights: [], // [{ at: ISO, kg: number }]
  weekNotes: {}, // { 1: 'text' }
  settings: { shortcutName: 'Athlete Timer', shortcutReady: false, autoIPhone: true },
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...EMPTY }
    return { ...EMPTY, ...JSON.parse(raw) }
  } catch {
    return { ...EMPTY }
  }
}

function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // storage full or blocked — nothing else we can do
  }
}

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    save(state)
  }, [state])

  const update = useCallback((fn) => setState((s) => ({ ...s, ...fn(s) })), [])

  // Log app opens: on load, and when returning after 10+ minutes away
  useEffect(() => {
    const logOpen = () => {
      setState((s) => {
        const now = new Date()
        const last = s.opens[s.opens.length - 1]
        if (last && now - new Date(last) < OPEN_GAP_MS) return s
        const iso = now.toISOString()
        const next = { ...s, opens: [...s.opens, iso].slice(-MAX_OPENS), firstOpenAt: s.firstOpenAt || iso }
        save(next)
        return next
      })
    }
    logOpen()
    const onVis = () => document.visibilityState === 'visible' && logOpen()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const replaceAll = useCallback((next) => {
    const merged = { ...EMPTY, ...next }
    save(merged)
    setState(merged)
  }, [])

  return createElement(StoreCtx.Provider, { value: { state, update, replaceAll } }, children)
}

export function useStore() {
  return useContext(StoreCtx)
}

export const STORAGE_KEY = KEY
