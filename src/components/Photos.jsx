import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { listPhotos, savePhoto, deletePhoto, shrinkImage } from '../lib/photos'
import { weekNumber, fmtDate } from '../lib/date'
import { Sheet } from './ui'
import Icon3D from './Icons3D'

const POSES = [
  ['front', 'Front'],
  ['side', 'Side'],
  ['back', 'Back'],
]

function useUrls(photos) {
  const urls = useMemo(() => Object.fromEntries(photos.map((p) => [p.id, URL.createObjectURL(p.blob)])), [photos])
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls])
  return urls
}

export default function Photos() {
  const { state } = useStore()
  const [photos, setPhotos] = useState([])
  const [pose, setPose] = useState('front')
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState(null)
  const [a, setA] = useState(null)
  const [b, setB] = useState(null)
  const fileRef = useRef(null)
  const pending = useRef('front')
  const urls = useUrls(photos)

  const reload = () => listPhotos(state.settings?.account?.email).then(setPhotos).catch(() => setPhotos([]))
  useEffect(() => { reload() }, [])

  const add = (p) => {
    pending.current = p
    fileRef.current?.click()
  }

  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const blob = await shrinkImage(f)
      const at = new Date().toISOString()
      await savePhoto({ id: at + Math.random().toString(36).slice(2, 6), owner: state.settings?.account?.email, at, pose: pending.current, week: state.startDate ? weekNumber(state.startDate) : null, blob })
      setPose(pending.current)
      await reload()
    } finally {
      setBusy(false)
    }
  }

  const ofPose = photos.filter((p) => p.pose === pose)
  const left = ofPose.find((p) => p.id === a) || ofPose[0]
  const right = ofPose.find((p) => p.id === b) || ofPose[ofPose.length - 1]
  const label = (p) => `${fmtDate(p.at, { day: 'numeric', month: 'short' })}${p.week && p.week > 0 ? ` · Wk ${p.week}` : ''}`

  return (
    <div className="card">
      <div className="muted small" style={{ marginBottom: 10 }}>
        Take them every 4 weeks: same spot, same light, same time of day. Stored only on this phone — never uploaded.
      </div>
      <div className="row" style={{ gap: 6 }}>
        {POSES.map(([id, l]) => (
          <button key={id} className="btn sm grow" onClick={() => add(id)} disabled={busy}>+ {l}</button>
        ))}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

      {photos.length > 0 && (
        <>
          <div className="seg" style={{ margin: '14px 0 10px' }}>
            {POSES.map(([id, l]) => (
              <button key={id} className={pose === id ? 'on' : ''} onClick={() => { setPose(id); setA(null); setB(null) }}>
                {l} ({photos.filter((p) => p.pose === id).length})
              </button>
            ))}
          </div>

          {ofPose.length === 0 ? (
            <div className="empty small">No {pose} photos yet.</div>
          ) : (
            <>
              <div className="compare">
                {[left, right].map((p, k) => (
                  <div key={k} className="compare-col">
                    <button className="photo" onClick={() => setView(p)}>
                      <img src={urls[p.id]} alt={`${p.pose} ${label(p)}`} />
                    </button>
                    <select className="input" style={{ height: 36, fontSize: 13, marginTop: 6 }} value={p.id} onChange={(e) => (k === 0 ? setA : setB)(e.target.value)}>
                      {ofPose.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              {ofPose.length === 1 && <div className="muted tiny" style={{ marginTop: 8 }}>Add another {pose} photo later to compare before and after.</div>}
            </>
          )}
        </>
      )}

      {photos.length === 0 && (
        <div className="row" style={{ marginTop: 12 }}>
          <Icon3D name="target" size={34} />
          <span className="muted small">Start with front and side photos on Day 0 — you’ll be glad you did at Week 12.</span>
        </div>
      )}

      {view && (
        <Sheet onClose={() => setView(null)}>
          <img src={urls[view.id]} alt="" style={{ width: '100%', borderRadius: 14, display: 'block' }} />
          <div className="row between" style={{ marginTop: 10 }}>
            <span className="small muted">{view.pose} · {label(view)}</span>
            <button className="btn sm danger" onClick={async () => { await deletePhoto(view.id); setView(null); setA(null); setB(null); reload() }}>Delete</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
