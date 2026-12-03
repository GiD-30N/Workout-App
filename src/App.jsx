import { useEffect, useState } from 'react'
import { useStore } from './lib/store'
import Icon3D from './components/Icons3D'
import Onboarding from './components/Onboarding'
import Today from './components/Today'
import Workout from './components/Workout'
import Plan from './components/Plan'
import Library, { ExerciseSheet } from './components/Library'
import Progress from './components/Progress'
import Help from './components/Help'

const TABS = [
  ['today', 'Today', 'sun'],
  ['plan', 'Plan', 'calendar'],
  ['library', 'Library', 'dumbbell'],
  ['progress', 'Progress', 'chart'],
  ['help', 'Help', 'help'],
]

export default function App() {
  const { state } = useStore()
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
          {tab === 'library' && <Library onOpen={setLibId} />}
          {tab === 'progress' && <Progress />}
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
      {libId && <ExerciseSheet id={libId} onClose={() => setLibId(null)} onGuide={showWorkout ? null : openGuide} />}
    </div>
  )
}
