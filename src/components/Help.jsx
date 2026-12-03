import { useRef, useState } from 'react'
import { useStore, STORAGE_KEY } from '../lib/store'
import { GUIDES } from '../data/guides'
import { ymd } from '../lib/date'
import { Icon, Md, Sheet } from './ui'
import Icon3D from './Icons3D'
import { IPhoneTimerSetup } from './IPhoneTimer'
import { Reminders, CloudBackup } from './Cloud'
import ProfileForm from './ProfileForm'
import { AccountPanel } from './Account'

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
          <div className="eyebrow">Guides & settings</div>
          <div className="h1">Help</div>
        </div>
      </div>

      <button className="card tap" style={{ marginBottom: 12, borderColor: 'var(--accent)' }} onClick={onReplay}>
        <div className="row">
          <Icon3D name="bolt" size={42} />
          <div className="grow">
            <div className="h3">Replay the introduction</div>
            <div className="muted small">How the app works, terms, install steps, start date</div>
          </div>
          <Icon name="play" />
        </div>
      </button>

      <div className="stack">
        {GUIDES.map((g) => (
          <button key={g.id} className="card tap tight" onClick={() => setGuideId(g.id)}>
            <div className="row">
              <Icon3D name={g.icon} size={36} />
              <span className="h3 grow">{g.title}</span>
              <Icon name="chevron" size={18} />
            </div>
          </button>
        ))}
      </div>

      <div className="section-title"><span className="h2">iPhone lock-screen timer</span></div>
      <button className="card tap" onClick={() => setSetup(true)}>
        <div className="row">
          <Icon3D name="phone" size={42} />
          <div className="grow">
            <div className="h3">{state.settings?.shortcutReady ? 'Enabled' : 'Set up (1 minute)'}</div>
            <div className="muted small">Starts your iPhone Clock timer automatically for rests, so it rings even when locked.</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {setup && <Sheet onClose={() => setSetup(false)}><IPhoneTimerSetup /></Sheet>}

      <div className="section-title"><span className="h2">Account</span></div>
      <button className="card tap" onClick={() => setSheet('account')}>
        <div className="row">
          <Icon3D name="phone" size={42} />
          <div className="grow">
            <div className="h3">{state.settings?.account?.token ? state.settings.account.email : 'Log in with email'}</div>
            <div className="muted small">{state.settings?.account?.token ? 'Backing up automatically' : 'Save your progress and use it on any phone'}</div>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </button>
      {sheet === 'account' && <Sheet onClose={() => setSheet(null)}><AccountPanel /></Sheet>}

      <div className="section-title"><span className="h2">Your profile</span></div>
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

      <div className="section-title"><span className="h2">Reminders & backup</span></div>
      <div className="stack">
        <button className="card tap" onClick={() => setSheet('rem')}>
          <div className="row">
            <Icon3D name="bell" size={42} />
            <div className="grow">
              <div className="h3">Workout reminders</div>
              <div className="muted small">{state.settings?.push?.on ? `Notifications on · ${state.settings?.reminders?.time || '06:30'}` : state.settings?.reminders?.addedAt ? `Added to Calendar · ${state.settings.reminders.time}` : 'Get a notification at your training time'}</div>
            </div>
            <Icon name="chevron" size={18} />
          </div>
        </button>
        <button className="card tap" onClick={() => setSheet('cloud')}>
          <div className="row">
            <Icon3D name="help" size={42} />
            <div className="grow">
              <div className="h3">Passphrase backup</div>
              <div className="muted small">{state.settings?.syncCode ? 'On · backs up automatically' : 'Older option — logging in with email is easier'}</div>
            </div>
            <Icon name="chevron" size={18} />
          </div>
        </button>
      </div>
      {sheet === 'rem' && <Sheet onClose={() => setSheet(null)}><Reminders /></Sheet>}
      {sheet === 'cloud' && <Sheet onClose={() => setSheet(null)}><CloudBackup /></Sheet>}

      <div className="section-title"><span className="h2">Your data</span></div>
      <div className="card stack">
        <div className="small muted">Stored on this phone (and in the cloud if you turn on cloud backup). You can also save a backup file now and then.</div>
        <div className="row">
          <button className="btn grow" onClick={exportData}>Back up data</button>
          <button className="btn grow" onClick={() => fileRef.current?.click()}>Restore</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
        </div>
        {msg && <div className="small accent">{msg}</div>}
        {confirmReset ? (
          <div className="row">
            <button className="btn grow" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button className="btn danger grow" onClick={() => { localStorage.removeItem(STORAGE_KEY); location.reload() }}>Erase everything</button>
          </div>
        ) : (
          <button className="btn ghost danger" onClick={() => setConfirmReset(true)}>Reset all data</button>
        )}
      </div>

      <div className="section-title"><span className="h2">Install on iPhone</span></div>
      <div className="card small">
        Open the site in <b>Safari</b> → tap <b>Share</b> → <b>Add to Home Screen</b> → <b>Add</b>. It opens full-screen and works offline.
      </div>
      <p className="muted tiny" style={{ textAlign: 'center', marginTop: 22 }}>Athlete 12 · made by Gideon</p>
    </div>
  )
}

