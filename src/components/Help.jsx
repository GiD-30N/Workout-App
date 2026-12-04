import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { GUIDES } from '../data/guides'
import { ymd } from '../lib/date'
import { Icon, Md, Sheet } from './ui'
import Icon3D from './Icons3D'
import { IPhoneTimerSetup } from './IPhoneTimer'
import { Reminders } from './Cloud'
import ProfileForm from './ProfileForm'
import ScheduleForm from './ScheduleForm'
import { InstallCard, AndroidTimerAlerts } from './Install'
import { isIOS, isAndroid } from '../lib/device'
import { FeedbackForm } from './Owner'
import { scheduleOf } from '../lib/programme'
import { AccountPanel } from './Account'

export default function Help({ guideId, setGuideId, onReplay }) {
  const { state, replaceAll } = useStore()
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [setup, setSetup] = useState(false)
  const [sheet, setSheet] = useState(null)
  const [showGuides, setShowGuides] = useState(false)
  const fileRef = useRef(null)
  const guide = GUIDES.find((g) => g.id === guideId)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `athlete12-backup-${ymd()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg('Backup downloaded. Save it to Files or iCloud.')
  }

  const importData = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    f.text().then((t) => {
      try {
        const data = JSON.parse(t)
        if (!data || typeof data !== 'object' || !('workouts' in data)) throw new Error('bad')
        replaceAll(data)
        setMsg('Backup restored.')
      } catch {
        setMsg('That file isn’t an Athlete 12 backup.')
      }
    })
    e.target.value = ''
  }

  if (guide) {
    return (
      <div className="screen">
        <button className="row muted small" style={{ marginBottom: 10 }} onClick={() => setGuideId(null)}>
          <Icon name="back" size={18} /> Help
        </button>
        <Icon3D name={guide.icon} size={56} style={{ float: 'right' }} />
        <div className="eyebrow">Guide</div>
        <div className="h1" style={{ fontSize: 34, marginBottom: 16 }}>{guide.title}</div>
        <Md>{guide.md}</Md>
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <div>
          <div className="eyebrow">Settings & guides</div>
          <div className="h1">Help</div>
        </div>
      </div>

      <div className="section-title"><span className="h2">Account</span></div>
      <div className="card"><AccountPanel /></div>

      <div className="section-title"><span className="h2">Settings</span></div>
      <button className="card tap" onClick={() => setSheet('profile')}>
        <div className="row">
          <Icon3D name="target" size={42} />
          <div className="grow">
            <div className="h3">{state.profile?.name ? state.profile.name : 'Your details'}</div>
            <div className="muted small">{state.profile?.age ? `${state.profile.age} yrs · ${state.profile.heightCm || '—'} cm · ${state.profile.weightKg || '—'} kg` : 'Age, height, weight and goal — sets your food targets'}</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {sheet === 'profile' && <Sheet onClose={() => setSheet(null)}><div className="h2" style={{ marginBottom: 12 }}>Your profile</div><ProfileForm /><button className="btn primary block" style={{ marginTop: 14 }} onClick={() => setSheet(null)}>Done</button></Sheet>}

      <button className="card tap" style={{ marginTop: 10 }} onClick={() => setSheet('schedule')}>
        <div className="row">
          <Icon3D name="calendar" size={42} />
          <div className="grow">
            <div className="h3">Training schedule</div>
            <div className="muted small">{(() => { const sc = scheduleOf(state.profile); return `${sc.days} days a week · ${sc.trainDays.map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}` })()}</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {sheet === 'schedule' && <Sheet onClose={() => setSheet(null)}><div className="h2" style={{ marginBottom: 12 }}>Training schedule</div><ScheduleForm /><button className="btn primary block" style={{ marginTop: 14 }} disabled={(state.profile?.trainDays?.length ?? scheduleOf(state.profile).days) !== scheduleOf(state.profile).days} onClick={() => setSheet(null)}>Done</button></Sheet>}
        <button className="card tap" style={{ marginTop: 10 }} onClick={() => setSheet('rem')}>
          <div className="row">
            <Icon3D name="bell" size={42} />
            <div className="grow">
              <div className="h3">Workout reminders</div>
              <div className="muted small">{state.settings?.push?.on ? `Notifications on · ${state.settings?.reminders?.time || '06:30'}` : state.settings?.reminders?.addedAt ? `Added to Calendar · ${state.settings.reminders.time}` : 'Get a notification at your training time'}</div>
            </div>
            <Icon name="chevron" size={18} />
          </div>
        </button>
      {sheet === 'rem' && <Sheet onClose={() => setSheet(null)}><Reminders /></Sheet>}
      {isAndroid() && (
        <>
          <div style={{ marginTop: 10 }}><AndroidTimerAlerts /></div>
        </>
      )}
      {isIOS() && <>
      <button className="card tap" style={{ marginTop: 10 }} onClick={() => setSetup(true)}>
        <div className="row">
          <Icon3D name="phone" size={42} />
          <div className="grow">
            <div className="h3">iPhone lock-screen timer</div>
            <div className="muted small">{state.settings?.shortcutReady ? 'On · rests ring even when locked' : 'Set up in 1 minute so rests ring when locked'}</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {setup && <Sheet onClose={() => setSetup(false)}><IPhoneTimerSetup /></Sheet>}
      </>}
      <button className="card tap" style={{ marginTop: 10 }} onClick={onReplay}>
        <div className="row">
          <Icon3D name="bolt" size={42} />
          <div className="grow">
            <div className="h3">Redo setup</div>
            <div className="muted small">Your details, training days and start date</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>

      <div className="section-title"><span className="h2">Guides</span></div>
      <div className="stack">
        {(showGuides ? GUIDES : GUIDES.slice(0, 3)).map((g) => (
          <button key={g.id} className="card tap tight" onClick={() => setGuideId(g.id)}>
            <div className="row">
              <Icon3D name={g.icon} size={36} />
              <span className="h3 grow">{g.title}</span>
              <Icon name="chevron" size={18} />
            </div>
          </button>
        ))}
        {GUIDES.length > 3 && <button className="btn ghost sm" style={{ alignSelf: 'center' }} onClick={() => setShowGuides(!showGuides)}>{showGuides ? 'Show fewer' : `Show all ${GUIDES.length} guides`}</button>}
      </div>

      <div className="section-title"><span className="h2">Feedback & install</span></div>
      <button className="card tap" onClick={() => setSheet('feedback')}>
        <div className="row">
          <Icon3D name="help" size={42} />
          <div className="grow"><div className="h3">Send feedback</div><div className="muted small">Report a bug, suggest an idea or ask a question</div></div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {sheet === 'feedback' && <Sheet onClose={() => setSheet(null)}><div className="h2" style={{ marginBottom: 12 }}>Send feedback</div><FeedbackForm /></Sheet>}
      <div style={{ marginTop: 10 }} />
      <InstallCard />

      <div className="section-title"><span className="h2">Your data</span></div>
      <div className="card stack">
        <div className="small muted">Your progress saves to your account automatically. You can also download a copy.</div>
        <div className="row">
          <button className="btn grow" onClick={exportData}>Download a copy</button>
          <button className="btn grow" onClick={() => fileRef.current?.click()}>Import a copy</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
        </div>
        {msg && <div className="small accent">{msg}</div>}
        {confirmReset ? (
          <div className="stack">
            <div className="small"><b>Start the programme over?</b> Your workouts, tests, levels, weights and food log are cleared. Your account and details stay.</div>
            <div className="row">
              <button className="btn grow" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className="btn danger grow" onClick={() => {
                const keep = { settings: state.settings, profile: state.profile, firstOpenAt: state.firstOpenAt, opens: state.opens }
                replaceAll(keep); setConfirmReset(false); window.scrollTo(0, 0)
              }}>Start over</button>
            </div>
          </div>
        ) : (
          <button className="btn ghost danger" onClick={() => setConfirmReset(true)}>Start the programme over</button>
        )}
      </div>

      <p className="muted tiny" style={{ textAlign: 'center', marginTop: 22 }}>Athlete 12 · made by Gideon</p>
    </div>
  )
}

