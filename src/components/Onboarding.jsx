import { useState } from 'react'
import { useStore } from '../lib/store'
import { nextMonday, ymd, parseYmd, fmtDate } from '../lib/date'
import { Icon, HelpHeading } from './ui'
import Icon3D from './Icons3D'
import ProfileForm from './ProfileForm'
import ScheduleForm from './ScheduleForm'
import { isIOS } from '../lib/device'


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

  const startFor = () => ({ keep: state.startDate, today, monday, custom })[choice]

  const finish = () => {
    const now = new Date().toISOString()
    update((s) => ({ startDate: startFor(), onboardedAt: s.onboardedAt || now }))
    onDone()
  }

  const big = { fontSize: 44 }
  const slides = [
    <>
      <div className="row between"><div className="eyebrow">Athlete 12</div><Icon3D name="bolt" size={56} /></div>
      <div className="display" style={{ marginTop: 0 }}>Bigger.<br />Faster.<br /><span className="accent">Fitter.</span></div>
      <Feature ic={<Icon3D name="dumbbell" size={42} />} title="Starts at your level">Then gets harder as you get stronger.</Feature>
      <Feature ic={<Icon3D name="stopwatch" size={42} />} title="Guided workouts">Timers, rest countdowns, demos.</Feature>
      <Feature ic={<Icon3D name="chart" size={42} />} title="See your progress">Tests, charts, streaks and badges.</Feature>
    </>,
    <>
      <HelpHeading eyebrow="Step 1 of 3" title="About you" style={big}
        help="Used to set your daily calorie and protein targets and your training focus. Only you can see it, and you can change it any time in Help." />
      <ProfileForm />
      {!(state.profile?.age && state.profile?.weightKg && state.profile?.heightCm) && <p className="muted small" style={{ marginTop: 10 }}>Add your age, weight and height for personal food targets — or skip for now.</p>}
    </>,
    <>
      <HelpHeading eyebrow="Step 2 of 3" title="Your week" style={big}
        help={<>12 weeks in 3 phases: weeks 1–4 Foundation, 5–8 Build, 9–12 Power. The last training day of weeks 4, 8 and 12 is a retest so you can see your progress. Change your days any time in Help.</>} />
      <ScheduleForm />
      {!state.profile?.level && <p className="small" style={{ color: 'var(--orange)', marginTop: 10 }}>Pick how fit you are to continue.</p>}
    </>,
    <>
      <HelpHeading eyebrow={replay ? 'Start date' : 'Step 3 of 3'} title="When do you start?" style={big}
        help={<>Before your first week, do the <b>Day 0 fitness test</b> from Today (push-ups, squats, plank, a run and a few more). Your results pick the right version of every exercise for you.<br /><br />Tip: {isIOS() ? <>in Safari tap <b>Share → Add to Home Screen</b></> : <>in Chrome tap <b>⋮ → Install app</b></>} so it opens like an app.</>} />
      <div className="stack">
        {state.startDate && (
          <button className={`option ${choice === 'keep' ? 'on' : ''}`} onClick={() => setChoice('keep')}>
            <span><b>Keep current</b><br /><span className="muted small">{fmtDate(parseYmd(state.startDate))}</span></span>
            {choice === 'keep' && <Icon name="check" />}
          </button>
        )}
        {today !== monday && (
          <button className={`option ${choice === 'monday' ? 'on' : ''}`} onClick={() => setChoice('monday')}>
            <span><b>Next Monday</b><br /><span className="muted small">{fmtDate(parseYmd(monday))}</span></span>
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
      <p className="muted small" style={{ marginTop: 12 }}>First: a short fitness test from <b>Today</b>.</p>
    </>,
  ]

  const last = i === slides.length - 1

  return (
    <div className="onb">
      <div className="row">
        <div className="dots grow">{slides.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        {replay ? (
          <button className="icon-btn" onClick={onDone} aria-label="Close"><Icon name="close" /></button>
        ) : (
          null
        )}
      </div>
      <div className="onb-body" key={i}>{slides[i]}</div>
      <div className="row" style={{ marginTop: 20 }}>
        {i > 0 && <button className="btn" onClick={() => setI(i - 1)} aria-label="Back"><Icon name="back" /></button>}
        <button className="btn primary grow" onClick={() => (last ? finish() : setI(i + 1))} disabled={(last && choice === 'custom' && !custom) || (i === 2 && !state.profile?.level)}>
          {last ? (replay ? 'Save' : 'Let’s go') : i === 0 ? 'Get started' : 'Next'}
        </button>
      </div>
    </div>
  )
}
