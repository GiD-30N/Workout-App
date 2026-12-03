import { useState } from 'react'
import { useStore } from '../lib/store'
import { nextMonday, ymd, parseYmd, fmtDate } from '../lib/date'
import { Icon } from './ui'
import Icon3D from './Icons3D'
import { Sheet } from './ui'
import { RestoreForm } from './Cloud'
import { LoginForm } from './Account'
import ProfileForm from './ProfileForm'

const WEEK = [
  ['Mon', 'Lower A', 'Strength'],
  ['Tue', 'Upper A', 'Push'],
  ['Wed', 'Athletic', 'Speed & power'],
  ['Thu', 'Upper B', 'Pull & arms'],
  ['Fri', 'Lower B', 'Posterior chain'],
  ['Sat', 'Engine', 'Run & mobility'],
  ['Sun', 'Rest', 'Recover'],
]

function Feature({ ic, title, children }) {
  return (
    <div className="feature">
      <div className={`ic ${typeof ic === 'string' ? 'n' : ''}`}>{ic}</div>
      <div>
        <div className="h3">{title}</div>
        <div className="muted small">{children}</div>
      </div>
    </div>
  )
}

export default function Onboarding({ onDone, replay = false }) {
  const { state, update } = useStore()
  const [i, setI] = useState(0)
  const today = ymd()
  const monday = ymd(nextMonday())
  const [choice, setChoice] = useState(state.startDate ? 'keep' : today === monday ? 'today' : 'monday')
  const [custom, setCustom] = useState(state.startDate || today)
  const [restoring, setRestoring] = useState(false)

  const startFor = () => ({ keep: state.startDate, today, monday, custom })[choice]

  const finish = () => {
    const now = new Date().toISOString()
    update((s) => ({ startDate: startFor(), onboardedAt: s.onboardedAt || now }))
    onDone()
  }

  const slides = [
    <>
      <div className="row between"><div className="eyebrow">Athlete 12</div><Icon3D name="bolt" size={56} /></div>
      <div className="display" style={{ marginTop: 0 }}>Bigger.<br />Faster.<br /><span className="accent">Fitter.</span></div>
      <p className="muted">A 12-week bodyweight programme for muscle, athletic performance and stamina that adapts to you. No gym, no equipment — just your body, a chair, a wall and a table.</p>
      <Feature ic={<Icon3D name="dumbbell" size={42} />} title="Starts at your level">A quick fitness test picks your starting version of every core exercise — then it gets harder as you get stronger.</Feature>
      <Feature ic={<Icon3D name="bolt" size={42} />} title="Athletic, not just big">Sprints, agility, jumps and match-fitness intervals for any sport.</Feature>
      <Feature ic={<Icon3D name="stopwatch" size={42} />} title="Everything tracked">Start date, every workout’s start and end time, rest timers and every time you open the app.</Feature>
      {!replay && (
        <button className="card tap" style={{ marginTop: 10 }} onClick={() => setRestoring(true)}>
          <div className="row"><Icon3D name="phone" size={34} /><div className="grow"><div className="h3">Used Athlete 12 before?</div><div className="muted small">Log in to get your data back</div></div></div>
        </button>
      )}
    </>,
    <>
      <div className="eyebrow">About you</div>
      <div className="display" style={{ fontSize: 44 }}>Tell us about you</div>
      <p className="muted small">This sets your daily calorie and protein targets. You can change it any time in Help.</p>
      <ProfileForm />
    </>,
    <>
      <div className="eyebrow">Reality check</div>
      <div className="display" style={{ fontSize: 44 }}>What 12 weeks can do</div>
      <p>Realistically: <b className="accent">+3–6 kg</b>, mostly muscle if you eat in a surplus. Clearly stronger, faster over 10–30 m, quicker recovery between sprints.</p>
      <p className="muted small">Honest limits: bodyweight builds legs and back slower than weights — so the plan uses single-leg work, slow tempos and table rows. A doorway pull-up bar is the one upgrade worth buying later.</p>
      <p className="muted small"><b style={{ color: 'var(--text)' }}>Food decides everything.</b> Without a calorie surplus you’ll get fitter but not bigger. The nutrition guide is in Help.</p>
    </>,
    <>
      <div className="eyebrow">Your week</div>
      <div className="display" style={{ fontSize: 44 }}>6 days on, 1 off</div>
      <div className="list card" style={{ padding: '4px 16px' }}>
        {WEEK.map(([d, t, s]) => (
          <div className="li" key={d}>
            <span className="muted small" style={{ width: 34 }}>{d}</span>
            <span className="h3 grow">{t}</span>
            <span className="muted small">{s}</span>
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>Weeks 1–4 Foundation → 5–8 Build → 9–12 Power. Weeks 4, 8 and 12 are lighter and end with a Saturday test.</p>
    </>,
    <>
      <div className="eyebrow">Every morning</div>
      <div className="display" style={{ fontSize: 44 }}>Open. Tap. Train.</div>
      <Feature ic="1" title="Today tells you what to do">Your week, phase and session are worked out from your start date.</Feature>
      <Feature ic="2" title="Start workout">The session clock starts. Do the warm-up, then tap each set as you finish it.</Feature>
      <Feature ic="3" title="Rest timer runs itself">Each set starts the right rest for that exercise. Holds and intervals have their own timers.</Feature>
      <Feature ic="4" title="Finish & rate">Start time, end time and duration are saved with your energy rating.</Feature>
      <p className="muted small">Tap <b>ⓘ</b> on any exercise for how to do it, easier and harder versions, and mistakes to avoid.</p>
    </>,
    <>
      <div className="eyebrow">Language</div>
      <div className="display" style={{ fontSize: 44 }}>Know the terms</div>
      <div className="list card" style={{ padding: '4px 16px' }}>
        {[
          ['3 × 8–12', '3 sets of 8–12 reps. Start low in the range, work up.'],
          ['/side, /leg', 'That number on each side.'],
          ['RIR 2', 'Stop with 2 clean reps left in the tank.'],
          ['Tempo 3-1-1', '3 s down, 1 s pause, 1 s up. Slow = your weights.'],
          ['RPE 8', 'Effort out of 10. 10 is all-out.'],
          ['Form rule', 'If form breaks, the set is over.'],
        ].map(([k, v]) => (
          <div className="li" key={k} style={{ alignItems: 'flex-start' }}>
            <span className="h3 accent" style={{ width: 96, flex: 'none' }}>{k}</span>
            <span className="small muted">{v}</span>
          </div>
        ))}
      </div>
    </>,
    <>
      <div className="row between"><div className="eyebrow">Install</div><Icon3D name="phone" size={52} /></div>
      <div className="display" style={{ fontSize: 44 }}>Put it on your home screen</div>
      <div className="card stack">
        <div className="row"><span className="num">1</span><span>Open this site in <b>Safari</b> on your iPhone.</span></div>
        <div className="row"><span className="num">2</span><span>Tap the <b>Share</b> button (square with an arrow).</span></div>
        <div className="row"><span className="num">3</span><span>Scroll and tap <b>Add to Home Screen</b>, then <b>Add</b>.</span></div>
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>It then opens full-screen like an app and works offline. Your data stays on your phone — use Help → Back up data now and then.</p>
      <p className="muted small">Want timers to ring on the lock screen? Do the one-minute iPhone timer setup in <b>Help</b> — after that it’s fully automatic.</p>
    </>,
    <>
      <div className="eyebrow">{replay ? 'Start date' : 'Last step'}</div>
      <div className="display" style={{ fontSize: 44 }}>When is Day 1?</div>
      <p className="muted small">Week 1 is the Monday–Sunday week containing your start date. Starting on a Monday is cleanest.</p>
      <div className="stack">
        {state.startDate && (
          <button className={`option ${choice === 'keep' ? 'on' : ''}`} onClick={() => setChoice('keep')}>
            <span><b>Keep current</b><br /><span className="muted small">{fmtDate(parseYmd(state.startDate))}</span></span>
            {choice === 'keep' && <Icon name="check" />}
          </button>
        )}
        {today !== monday && (
          <button className={`option ${choice === 'monday' ? 'on' : ''}`} onClick={() => setChoice('monday')}>
            <span><b>Next Monday</b><br /><span className="muted small">{fmtDate(parseYmd(monday))} — do the Day 0 test before then</span></span>
            {choice === 'monday' && <Icon name="check" />}
          </button>
        )}
        <button className={`option ${choice === 'today' ? 'on' : ''}`} onClick={() => setChoice('today')}>
          <span><b>Today</b><br /><span className="muted small">{fmtDate(new Date())}</span></span>
          {choice === 'today' && <Icon name="check" />}
        </button>
        <button className={`option ${choice === 'custom' ? 'on' : ''}`} onClick={() => setChoice('custom')}>
          <span className="grow"><b>Pick a date</b>
            {choice === 'custom' && <input type="date" className="input" style={{ marginTop: 8 }} value={custom} onChange={(e) => setCustom(e.target.value)} onClick={(e) => e.stopPropagation()} />}
          </span>
          {choice === 'custom' && <Icon name="check" />}
        </button>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="h3">Before Week 1: Day 0 fitness test</div>
        <div className="muted small">Push-ups, squats, plank, table rows, wall sit, 2.4 km run, 30 m sprint, broad jump, resting heart rate, plus weight and measurements. Start it from <b>Today</b> — your results pick the starting version of each exercise for you.</div>
      </div>
    </>,
  ]

  const last = i === slides.length - 1

  return (
    <div className="onb">
      {restoring && (
        <Sheet onClose={() => setRestoring(false)}>
          <div className="h2" style={{ marginBottom: 6 }}>Log in</div>
          <p className="muted small">Use the email you signed up with. Everything comes back: start date, workouts, tests, levels, weights and food log.</p>
          <LoginForm onDone={() => { setRestoring(false); onDone() }} />
          <details style={{ marginTop: 16 }}>
            <summary className="muted small">I used a backup passphrase instead</summary>
            <div style={{ marginTop: 10 }}><RestoreForm onRestored={() => { setRestoring(false); onDone() }} /></div>
          </details>
        </Sheet>
      )}
      <div className="row">
        <div className="dots grow">{slides.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        {replay ? (
          <button className="icon-btn" onClick={onDone} aria-label="Close"><Icon name="close" /></button>
        ) : (
          !last && <button className="muted small" onClick={() => setI(slides.length - 1)} style={{ padding: '0 4px' }}>Skip</button>
        )}
      </div>
      <div className="onb-body" key={i}>{slides[i]}</div>
      <div className="row" style={{ marginTop: 20 }}>
        {i > 0 && <button className="btn" onClick={() => setI(i - 1)} aria-label="Back"><Icon name="back" /></button>}
        <button className="btn primary grow" onClick={() => (last ? finish() : setI(i + 1))} disabled={last && choice === 'custom' && !custom}>
          {last ? (replay ? 'Save' : 'Start the programme') : 'Next'}
        </button>
      </div>
    </div>
  )
}
