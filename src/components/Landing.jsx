import { useState } from 'react'
import Icon3D from './Icons3D'
import { InstallLink } from './Install'
import ExerciseDemo from './ExerciseDemo'

// First screen for new visitors (e.g. coming from a shared link).
const STEPS = [
  ['target', 'Take a quick test', 'Push-ups, squats, plank, a run and a few more. About an hour, once.'],
  ['chart', 'Start at your level', 'Your results pick the right version of every core exercise — knee push-ups or archer push-ups, box squats or pistols.'],
  ['bolt', 'Level up as you go', 'Log your reps; hit your targets twice and the app moves you to the harder version. 12 weeks, three phases.'],
]

const FEATURES = [
  ['stopwatch', 'Guided workouts', 'One step at a time with timers, rest countdowns and a Skip button.'],
  ['dumbbell', 'No equipment', 'Just your body, a chair, a table and a wall.'],
  ['football', 'Athletic', 'Sprints, agility, jumps and match-fitness for any sport.'],
  ['bowl', 'Food that fits', 'Calorie and protein targets, with Nigerian foods built in.'],
  ['calendar', 'Progress you can see', 'Tests every 4 weeks, charts, photos, streaks and badges.'],
  ['phone', 'Works like an app', 'Add it to your home screen. Works offline. Free.'],
]

export default function Landing({ onSignup, onLogin }) {
  const [more, setMore] = useState(false)
  return (
    <div className="landing">
      <header className="row between" style={{ padding: 'calc(var(--safe-top) + 14px) 20px 0' }}>
        <div className="row" style={{ gap: 8 }}>
          <Icon3D name="bolt" size={30} />
          <span className="h3" style={{ fontFamily: 'var(--display)', fontSize: 22, letterSpacing: '0.03em' }}>ATHLETE 12</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn ghost sm" onClick={onLogin}>Log in</button>
          <button className="btn primary sm" onClick={onSignup}>Sign up</button>
        </div>
      </header>

      <section style={{ padding: '26px 20px 8px' }}>
        <div className="eyebrow accent">12-week home programme</div>
        <h1 className="display" style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 52, lineHeight: 0.92, textTransform: 'uppercase', margin: '10px 0 14px' }}>
          Get fit at home.<br /><span className="accent">No gym.</span>
        </h1>
        <p className="muted" style={{ fontSize: 16, margin: 0 }}>
          A bodyweight plan that starts at your level and grows with you.
        </p>
        <div className="landing-demo">
          <ExerciseDemo lib="pushup" name="Push-up" />
        </div>
        <button className="btn primary block" style={{ height: 58, fontSize: 18 }} onClick={onSignup}>Get started free</button>
        <div style={{ textAlign: 'center', marginTop: 10 }}><InstallLink /></div>
        <p className="muted small" style={{ textAlign: 'center', marginTop: 12 }}>
          Already a member? <button onClick={onLogin} style={{ background: 'none', border: 0, padding: 0, color: 'var(--accent)', fontWeight: 700, font: 'inherit' }}>Log in</button>
        </p>
      </section>

      <div style={{ padding: '6px 20px 0', textAlign: 'center' }}>
        <button className="btn ghost sm" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Hide' : 'How it works'}</button>
      </div>
      {more && (
        <>
          <section style={{ padding: '18px 20px 0' }}>
            <div className="h2" style={{ marginBottom: 12 }}>How it works</div>
            <div className="stack">
              {STEPS.map(([ic, t, d], i) => (
                <div key={t} className="card row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ position: 'relative' }}>
                    <Icon3D name={ic} size={46} />
                    <span className="step-num">{i + 1}</span>
                  </div>
                  <div>
                    <div className="h3">{t}</div>
                    <div className="muted small">{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section style={{ padding: '22px 20px 0' }}>
            <div className="h2" style={{ marginBottom: 12 }}>What’s inside</div>
            <div className="feature-grid">
              {FEATURES.map(([ic, t, d]) => (
                <div key={t} className="card tight">
                  <Icon3D name={ic} size={36} />
                  <div className="h3" style={{ marginTop: 6 }}>{t}</div>
                  <div className="muted tiny">{d}</div>
                </div>
              ))}
            </div>
          </section>

          <div style={{ padding: '16px 20px 0', textAlign: 'center' }}>
            <button className="btn ghost sm" onClick={() => setMore(false)}>Hide</button>
          </div>
        </>
      )}

      <section style={{ padding: '22px 20px calc(var(--safe-bottom) + 30px)' }}>
        <p className="muted tiny" style={{ marginTop: 14, textAlign: 'center' }}>
          Not medical advice. Injured, pregnant or have a health condition? Check with a doctor first.
        </p>
        <p className="muted tiny" style={{ textAlign: 'center' }}>Athlete 12 · made by Gideon</p>
      </section>
    </div>
  )
}
