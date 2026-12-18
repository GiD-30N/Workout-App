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
import { DeleteAccount, LogoutButton } from './Account'

export default function Help({ guideId, setGuideId, onReplay }) {
  const { state, replaceAll } = useStore()
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [setup, setSetup] = useState(false)
  const [sheet, setSheet] = useState(null)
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
          <Icon name="back" size={18} /> Settings
        </button>
        <Icon3D name={guide.icon} size={56} style={{ float: 'right' }} />
        <div className="eyebrow">Guide</div>
        <div className="h1" style={{ fontSize: 34, marginBottom: 16 }}>{guide.title}</div>
        <Md>{guide.md}</Md>
      </div>
    )
  }

  const acc = state.settings?.account
  const p = state.profile || {}
  const sc = scheduleOf(p)
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const close = () => { setSheet(null); setMsg(''); setConfirmReset(false) }
  const detailsSub = [p.age && `${p.age} yrs`, p.heightCm && `${p.heightCm} cm`, p.weightKg && `${p.weightKg} kg`].filter(Boolean).join(' · ') || 'Add your age, height and weight'
  const remSub = state.settings?.push?.on ? `Notifications on · ${state.settings?.reminders?.time || '06:30'}` : state.settings?.reminders?.addedAt ? `In your calendar · ${state.settings.reminders.time}` : 'Off'

  const Row = ({ icon, title, sub, onClick, danger }) => (
    <button className={`set-row ${danger ? 'danger' : ''}`} onClick={onClick}>
      <Icon3D name={icon} size={30} />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t">{title}</div>
        {sub && <div className="s" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>}
      </div>
      <Icon name="chevron" size={16} />
    </button>
  )
  const Group = ({ label, children }) => (
    <div className="set-group">
      <div className="set-label">{label}</div>
      <div className="set-card">{children}</div>
    </div>
  )
  const SheetTitle = ({ children }) => <div className="h2" style={{ marginBottom: 12 }}>{children}</div>

  return (
    <div className="screen">
      <div className="eyebrow">Athlete 12</div>
      <div className="h1" style={{ marginBottom: 4 }}>Settings</div>

      {acc?.token && (
        <div className="card tight row" style={{ marginTop: 10 }}>
          <Icon3D name="phone" size={40} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="h3" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name || acc.email}</div>
            <div className="muted tiny" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name ? `${acc.email} · ` : ''}progress saves automatically</div>
          </div>
        </div>
      )}

      <Group label="Training">
        <Row icon="target" title="Your details" sub={detailsSub} onClick={() => setSheet('profile')} />
        <Row icon="calendar" title="Training schedule" sub={`${sc.days} days a week · ${sc.trainDays.map((d) => DAY[d]).join(', ')}`} onClick={() => setSheet('schedule')} />
        <Row icon="bell" title="Workout reminders" sub={remSub} onClick={() => setSheet('rem')} />
        {isIOS() && <Row icon="stopwatch" title="Lock-screen timer" sub={state.settings?.clockTimers ? 'On · timers also ring on the Clock app' : state.settings?.shortcutReady ? 'Off · timers stay in the app' : 'Optional · set up in about a minute'} onClick={() => setSetup(true)} />}
        {isAndroid() && <Row icon="stopwatch" title="Timer alerts" sub="Get alerted when a rest ends" onClick={() => setSheet('alerts')} />}
      </Group>

      <Group label="Help">
        <Row icon="book" title="How to use the app" sub="Guides, terms and tips" onClick={() => setSheet('guides')} />
        <Row icon="bolt" title="Replay intro" sub="Your details, training days and start date" onClick={onReplay} />
        <Row icon="help" title="Send feedback" sub="Report a bug or share an idea" onClick={() => setSheet('feedback')} />
        <Row icon="phone" title="Install the app" sub="Add it to your home screen" onClick={() => setSheet('install')} />
      </Group>

      <Group label="Account & data">
        <Row icon="chart" title="Your data" sub="Download, import or start over" onClick={() => setSheet('data')} />
        {acc?.token && <Row icon="trash" title="Delete account" sub="Remove your account for good" danger onClick={() => setSheet('delete')} />}
      </Group>

      <div style={{ marginTop: 22 }}><LogoutButton /></div>
      <div className="muted tiny" style={{ textAlign: 'center', marginTop: 14 }}>Athlete 12 · made by Gideon</div>

      {sheet === 'profile' && <Sheet onClose={close}><SheetTitle>Your details</SheetTitle><ProfileForm /><button className="btn primary block" style={{ marginTop: 14 }} onClick={close}>Done</button></Sheet>}
      {sheet === 'schedule' && <Sheet onClose={close}><SheetTitle>Training schedule</SheetTitle><ScheduleForm /><button className="btn primary block" style={{ marginTop: 14 }} disabled={(p.trainDays?.length ?? sc.days) !== sc.days} onClick={close}>Done</button></Sheet>}
      {sheet === 'rem' && <Sheet onClose={close}><Reminders /></Sheet>}
      {sheet === 'alerts' && <Sheet onClose={close}><AndroidTimerAlerts /></Sheet>}
      {setup && <Sheet onClose={() => setSetup(false)}><IPhoneTimerSetup /></Sheet>}
      {sheet === 'guides' && (
        <Sheet onClose={close}>
          <SheetTitle>How to use the app</SheetTitle>
          <div className="set-card">
            {GUIDES.map((g) => <Row key={g.id} icon={g.icon} title={g.title} onClick={() => { close(); setGuideId(g.id) }} />)}
          </div>
        </Sheet>
      )}
      {sheet === 'feedback' && <Sheet onClose={close}><SheetTitle>Send feedback</SheetTitle><FeedbackForm /></Sheet>}
      {sheet === 'install' && <Sheet onClose={close}><SheetTitle>Install the app</SheetTitle><InstallCard /></Sheet>}
      {sheet === 'delete' && acc?.token && <Sheet onClose={close}><SheetTitle>Delete account</SheetTitle><DeleteAccount acc={acc} replaceAll={replaceAll} onCancel={close} /></Sheet>}
      {sheet === 'data' && (
        <Sheet onClose={close}>
          <SheetTitle>Your data</SheetTitle>
          <div className="stack">
            <div className="small muted">Your progress saves to your account automatically. You can also keep your own copy.</div>
            <div className="row">
              <button className="btn grow" onClick={exportData}>Download a copy</button>
              <button className="btn grow" onClick={() => fileRef.current?.click()}>Import a copy</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
            </div>
            {msg && <div className="small accent">{msg}</div>}
            {confirmReset ? (
              <div className="card tight stack">
                <div className="small"><b>Start the programme over?</b> Your workouts, tests, levels, weights and food log are cleared. Your account and details stay.</div>
                <div className="row">
                  <button className="btn grow" onClick={() => setConfirmReset(false)}>Cancel</button>
                  <button className="btn danger grow" onClick={() => {
                    replaceAll({ settings: state.settings, profile: state.profile, firstOpenAt: state.firstOpenAt, opens: state.opens })
                    close(); window.scrollTo(0, 0)
                  }}>Start over</button>
                </div>
              </div>
            ) : (
              <button className="btn ghost danger" onClick={() => setConfirmReset(true)}>Start the programme over</button>
            )}
          </div>
        </Sheet>
      )}
    </div>
  )
}
