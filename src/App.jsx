import { useEffect, useMemo, useState } from 'react'
import { useStore } from './lib/store'
import Icon3D from './components/Icons3D'
import Onboarding from './components/Onboarding'
import Today from './components/Today'
import Workout from './components/Workout'
import Plan from './components/Plan'
import Library, { ExerciseSheet } from './components/Library'
import Progress from './components/Progress'
import Help from './components/Help'
import Food from './components/Food'
import { computeStats, unlockedBadges } from './lib/achievements'
import { targets } from './lib/nutrition'
import { syncLevels } from './lib/levels'
import { dayPlan } from './lib/programme'

const TABS = [
  ['today', 'Today', 'sun'],
  ['plan', 'Plan', 'calendar'],
  ['food', 'Food', 'bowl'],
  ['library', 'Library', 'dumbbell'],
  ['progress', 'Progress', 'chart'],
  ['help', 'Help', 'help'],
]

export default function App() {
  const { state, update } = useStore()
  const [toast, setToast] = useState(null)

  // Personal levels follow the Day 0 test, and step up each phase if no reps were logged
  const phaseNow = (() => { const d = dayPlan(state.startDate); return d.status === 'active' ? d.phase : 1 })()
  useEffect(() => {
    const next = syncLevels(state.levels, state.tests, phaseNow, state.workouts)
    if (next !== state.levels) update(() => ({ levels: next }))
  }, [state.levels, state.tests, phaseNow, state.workouts, update])

  // Badges: record the first time each one unlocks and celebrate it
  const unlocked = useMemo(() => unlockedBadges(computeStats(state, targets(state).protein)), [state])
  useEffect(() => {
    const fresh = unlocked.filter((b) => !(state.badgeDates || {})[b.id])
    if (!fresh.length) return
    const now = new Date().toISOString()
    update((s) => ({ badgeDates: { ...(s.badgeDates || {}), ...Object.fromEntries(fresh.map((b) => [b.id, now])) } }))
    setToast(fresh.length === 1 ? fresh[0] : { icon: 'target', title: `${fresh.length} badges unlocked`, desc: 'See them in Progress' })
  }, [unlocked, state.badgeDates, update])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(id)
  }, [toast])
  const [tab, setTab] = useState('today')
  const [inWorkout, setInWorkout] = useState(!!state.active)
  const [replay, setReplay] = useState(false)
  const [libId, setLibId] = useState(null)
  const [guideId, setGuideId] = useState(null)

  useEffect(() => { window.scrollTo(0, 0) }, [tab, inWorkout, guideId])

  if (!state.onboardedAt || replay) {
    return <Onboarding replay={replay} onDone={() => setReplay(false)} />
  }

  const openGuide = (id) => {
    setLibId(null)
    setInWorkout(false)
    setTab('help')
    setGuideId(id)
  }

  const showWorkout = inWorkout && state.active

  return (
    <div className="app">
      {showWorkout ? (
        <Workout onOpenLib={setLibId} onExit={() => setInWorkout(false)} />
      ) : (
        <>
          {tab === 'today' && <Today onStartWorkout={() => setInWorkout(true)} onResume={() => setInWorkout(true)} onGo={setTab} />}
          {tab === 'plan' && <Plan />}
          {tab === 'food' && <Food />}
          {tab === 'library' && <Library onOpen={setLibId} />}
          {tab === 'progress' && <Progress unlocked={unlocked} />}
          {tab === 'help' && <Help guideId={guideId} setGuideId={setGuideId} onReplay={() => setReplay(true)} />}

          <nav className="tabbar">
            {TABS.map(([id, label, icon]) => (
              <button key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => { setTab(id); if (id === 'help') setGuideId(null) }}>
                <Icon3D name={icon} size={28} dim={tab !== id} />
                {label}
              </button>
            ))}
          </nav>
        </>
      )}
      {toast && (
        <button className="toast" onClick={() => { setToast(null); setInWorkout(false); setTab('progress') }}>
          <Icon3D name={toast.icon} size={42} />
          <span style={{ textAlign: 'left' }}><span className="eyebrow accent">Badge unlocked</span><br /><b>{toast.title}</b><br /><span className="muted tiny">{toast.desc}</span></span>
        </button>
      )}
      {libId && <ExerciseSheet id={libId} onClose={() => setLibId(null)} onGuide={showWorkout ? null : openGuide} />}
    </div>
  )
}
