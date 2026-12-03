import { useEffect, useId, useRef, useState } from 'react'

/*
  Animated exercise demos.
  A side-view figure is driven by keyframe poses. Arms and legs are solved with
  2-bone inverse kinematics (IK), so you only say where hands and feet go and the
  elbows/knees work themselves out with fixed limb lengths.

  Coordinates: viewBox 0 -12 220 152, ground at y = 126, figure faces right.
  Angles: 0 = straight down, 90 = right, 180 = up, -90 = left.
*/

const L = { torso: 40, thigh: 27, shin: 27, upper: 21, fore: 19, neck: 13, head: 8 }
const G = 126
const dir = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)]

function ik(start, target, a, b, s) {
  const dx = target[0] - start[0]
  const dy = target[1] - start[1]
  const d = Math.hypot(dx, dy) || 0.001
  const dc = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.01)
  const ux = dx / d
  const uy = dy / d
  const cosA = (a * a + dc * dc - b * b) / (2 * a * dc)
  const A = Math.acos(Math.max(-1, Math.min(1, cosA))) * s
  const joint = [start[0] + a * (ux * Math.cos(A) - uy * Math.sin(A)), start[1] + a * (ux * Math.sin(A) + uy * Math.cos(A))]
  const end = [start[0] + ux * dc, start[1] + uy * dc]
  return [joint, end]
}

// ---------- shared poses ----------
const STAND = { hip: [110, 72], t: 180, hn: [113, 112], hf: [107, 112], fn: [113, G], ff: [107, G] }
const SQUAT_LOW = { hip: [94, 100], t: 148, hn: [148, 66], hf: [144, 68], fn: [113, G], ff: [107, G] }

// Each animation: keys (poses), ms per cycle, props to draw, loop: 'pingpong' | 'cycle'
const ANIMS = {
  squat: { ms: 2600, keys: [STAND, SQUAT_LOW] },
  pushup: {
    ms: 2400,
    keys: [
      { hip: [112, 99], t: 116, hn: [149, G - 2], hf: [145, G - 2], fn: [62, G - 2], ff: [60, G - 2], tn: 160, tf: 160 },
      { hip: [114, 111], t: 99, hn: [149, G - 2], hf: [145, G - 2], fn: [62, G - 2], ff: [60, G - 2], tn: 160, tf: 160 },
    ],
  },
  pike: {
    ms: 2600,
    keys: [
      { hip: [108, 72], t: 50, hn: [160, G - 2], hf: [156, G - 2], fn: [90, G], ff: [86, G] },
      { hip: [110, 80], t: 34, hn: [160, G - 2], hf: [156, G - 2], fn: [90, G], ff: [86, G] },
    ],
  },
  dips: {
    ms: 2400,
    props: [{ r: [58, 88, 44, 6] }, { r: [62, 94, 6, 32] }, { r: [94, 94, 6, 32] }],
    keys: [
      { hip: [104, 88], t: 180, hn: [100, 88], hf: [96, 88], fn: [146, G], ff: [142, G], es: 1 },
      { hip: [103, 110], t: 176, hn: [100, 88], hf: [96, 88], fn: [146, G], ff: [142, G], es: 1 },
    ],
  },
  row: {
    ms: 2600,
    props: [{ r: [118, 54, 90, 7] }, { r: [196, 61, 7, 65] }],
    keys: [
      { hip: [112, 112], t: 107, hn: [152, 61], hf: [148, 61], fn: [74, G], ff: [70, G], ks: -1, es: -1 },
      { hip: [114, 92], t: 114, hn: [152, 61], hf: [148, 61], fn: [74, G], ff: [70, G], ks: -1, es: -1 },
    ],
  },
  prone: {
    ms: 2600,
    keys: [
      { hip: [100, 118], t: 90, hn: [178, 121], hf: [176, 122], fn: [46, 122], ff: [44, 123], tn: 180, tf: 180 },
      { hip: [100, 118], t: 94, hn: [180, 104], hf: [178, 102], fn: [46, 122], ff: [44, 123], tn: 180, tf: 180 },
    ],
  },
  superman: {
    ms: 2600,
    keys: [
      { hip: [100, 119], t: 90, hn: [178, 121], hf: [176, 122], fn: [46, 122], ff: [44, 123], tn: 180, tf: 180 },
      { hip: [100, 119], t: 98, c: 3, hn: [180, 102], hf: [178, 100], fn: [48, 108], ff: [46, 106], tn: 180, tf: 180 },
    ],
  },
  curl: {
    ms: 2400,
    props: [{ line: [106, 126, 118, 126], w: 3, col: '#ffb547' }],
    keys: [
      { ...STAND, hn: [114, 72], hf: [108, 72], es: 1 },
      { ...STAND, hn: [124, 44], hf: [118, 44], es: 1 },
    ],
  },
  plank: {
    ms: 3200,
    keys: [
      { hip: [112, 107], t: 96, hn: [172, G - 1], hf: [168, G - 1], fn: [62, G - 2], ff: [60, G - 2], tn: 160, tf: 160, es: 1 },
      { hip: [112, 105], t: 95, hn: [172, G - 1], hf: [168, G - 1], fn: [62, G - 2], ff: [60, G - 2], tn: 160, tf: 160, es: 1 },
    ],
  },
  copenhagen: {
    ms: 3200,
    props: [{ r: [34, 92, 44, 6] }, { r: [38, 98, 6, 28] }, { r: [70, 98, 6, 28] }],
    keys: [
      { hip: [112, 103], t: 98, hn: [172, G - 1], hf: [168, G - 1], fn: [62, 90], ff: [64, 118], tn: 160, tf: 160, es: 1 },
      { hip: [112, 99], t: 99, hn: [172, G - 1], hf: [168, G - 1], fn: [62, 90], ff: [64, 104], tn: 160, tf: 160, es: 1 },
    ],
  },
  deadbug: {
    ms: 3000,
    keys: [
      { hip: [104, 118], t: -90, hn: [64, 80], hf: [62, 80], fn: [130, 91], ff: [128, 91], ks: 1, es: 1 },
      { hip: [104, 118], t: -90, hn: [24, 112], hf: [62, 80], fn: [130, 91], ff: [156, 117], ks: 1, es: 1 },
    ],
  },
  legraise: {
    ms: 3000,
    keys: [
      { hip: [104, 119], t: -90, hn: [92, 123], hf: [90, 123], fn: [160, 121], ff: [158, 121], es: 1, ks: 1, tn: 180, tf: 180 },
      { hip: [104, 119], t: -90, hn: [92, 123], hf: [90, 123], fn: [108, 66], ff: [106, 66], es: 1, ks: 1, tn: 100, tf: 100 },
    ],
  },
  birddog: {
    ms: 3000,
    keys: [
      { hip: [90, 86], t: 90, hn: [130, G - 1], hf: [126, G - 1], fn: [64, G - 2], ff: [62, G - 2], ks: 1, tn: 180, tf: 180 },
      { hip: [90, 86], t: 90, hn: [172, 82], hf: [126, G - 1], fn: [64, G - 2], ff: [38, 82], ks: 1, tn: 180, tf: 180 },
    ],
  },
  catcow: {
    ms: 3600,
    keys: [
      { hip: [90, 86], t: 90, c: 9, head: 30, hn: [130, G - 1], hf: [126, G - 1], fn: [64, G - 2], ff: [62, G - 2], ks: 1, tn: 180, tf: 180 },
      { hip: [90, 88], t: 90, c: -7, head: -25, hn: [130, G - 1], hf: [126, G - 1], fn: [64, G - 2], ff: [62, G - 2], ks: 1, tn: 180, tf: 180 },
    ],
  },
  split: {
    ms: 2800,
    props: [{ r: [44, 92, 40, 6] }, { r: [48, 98, 6, 28] }, { r: [78, 98, 6, 28] }],
    keys: [
      { hip: [104, 76], t: 182, hn: [104, 112], hf: [100, 112], fn: [132, G], ff: [70, 90], tf: 200 },
      { hip: [100, 100], t: 168, hn: [104, 136], hf: [100, 136], fn: [132, G], ff: [70, 90], tf: 200 },
    ],
  },
  wallsit: {
    ms: 3400,
    props: [{ r: [70, -12, 12, 138] }],
    keys: [
      { hip: [90, 98], t: 180, hn: [92, 98], hf: [90, 98], fn: [118, G], ff: [114, G] },
      { hip: [90, 97], t: 180, hn: [92, 97], hf: [90, 97], fn: [118, G], ff: [114, G] },
    ],
  },
  calf: {
    ms: 2000,
    props: [{ r: [96, 116, 50, 10] }],
    keys: [
      { hip: [110, 62], t: 180, hn: [113, 102], hf: [107, 102], fn: [107, 117], ff: [104, 117], tn: 110, tf: 110 },
      { hip: [110, 52], t: 180, hn: [113, 92], hf: [107, 92], fn: [110, 107], ff: [107, 107], tn: 40, tf: 40 },
    ],
  },
  bridge: {
    ms: 2600,
    keys: [
      { hip: [100, 119], t: -90, hn: [88, 124], hf: [86, 124], fn: [128, G], ff: [126, G], ks: -1, es: 1 },
      { hip: [100, 97], t: -62, hn: [88, 124], hf: [86, 124], fn: [128, G], ff: [126, G], ks: -1, es: 1 },
    ],
  },
  nordic: {
    ms: 3600,
    keys: [
      { hip: [100, 95], t: 180, hn: [104, 132], hf: [100, 132], fn: [72, 123], ff: [70, 123], ks: -1, tn: 180, tf: 180 },
      { hip: [119, 103], t: 128, hn: [172, 114], hf: [168, 114], fn: [72, 123], ff: [70, 123], ks: -1, tn: 180, tf: 180 },
    ],
  },
  rdl: {
    ms: 3000,
    keys: [
      { hip: [108, 72], t: 180, hn: [112, 112], hf: [106, 112], fn: [110, G], ff: [102, 120] },
      { hip: [104, 76], t: 98, hn: [146, 112], hf: [142, 112], fn: [110, G], ff: [52, 74], tf: 180 },
    ],
  },
  stepup: {
    ms: 2800,
    props: [{ r: [112, 96, 46, 30] }],
    keys: [
      { hip: [102, 80], t: 172, hn: [108, 118], hf: [102, 118], fn: [128, 96], ff: [92, G] },
      { hip: [126, 52], t: 180, hn: [130, 92], hf: [124, 92], fn: [128, 96], ff: [140, 72] },
    ],
  },
  balance: {
    ms: 3000,
    keys: [
      { hip: [108, 72], t: 177, hn: [80, 70], hf: [138, 70], fn: [110, G], ff: [98, 100] },
      { hip: [112, 72], t: 183, hn: [84, 68], hf: [142, 68], fn: [110, G], ff: [102, 100] },
    ],
  },
  pogo: {
    ms: 700,
    keys: [
      { ...STAND, hip: [110, 74] },
      { ...STAND, hip: [110, 60], fn: [113, 114], ff: [107, 114], tn: 60, tf: 60 },
    ],
  },
  jump: {
    ms: 1700,
    keys: [
      SQUAT_LOW,
      { hip: [114, 58], t: 176, hn: [136, -8], hf: [132, -6], fn: [116, 110], ff: [110, 110], tn: 50, tf: 50 },
    ],
  },
  run: {
    ms: 900,
    loop: 'cycle',
    keys: [
      { hip: [110, 70], t: 166, hn: [90, 66], hf: [130, 50], fn: [130, 104], ff: [82, 120], es: 1 },
      { hip: [110, 66], t: 166, hn: [108, 78], hf: [116, 76], fn: [114, G - 4], ff: [100, 104], es: 1 },
      { hip: [110, 70], t: 166, hn: [130, 50], hf: [90, 66], fn: [82, 120], ff: [130, 104], es: 1 },
      { hip: [110, 66], t: 166, hn: [116, 76], hf: [108, 78], fn: [100, 104], ff: [114, G - 4], es: 1 },
    ],
  },
  askip: {
    ms: 1100,
    loop: 'cycle',
    keys: [
      { hip: [110, 68], t: 178, hn: [94, 64], hf: [128, 46], fn: [128, 92], ff: [110, G], es: 1 },
      { hip: [110, 72], t: 178, hn: [110, 80], hf: [112, 80], fn: [112, G], ff: [108, G], es: 1 },
      { hip: [110, 68], t: 178, hn: [128, 46], hf: [94, 64], fn: [110, G], ff: [128, 92], es: 1 },
      { hip: [110, 72], t: 178, hn: [112, 80], hf: [110, 80], fn: [108, G], ff: [112, G], es: 1 },
    ],
  },
  breathe: {
    ms: 4000,
    keys: [
      { hip: [100, 119], t: -90, hn: [88, 124], hf: [86, 124], fn: [128, G], ff: [126, G], ks: -1, es: 1, pulse: 0 },
      { hip: [100, 119], t: -90, hn: [88, 124], hf: [86, 124], fn: [128, G], ff: [126, G], ks: -1, es: 1, pulse: 1 },
    ],
  },
}

// Library id → animation + a short cue shown under the figure
export const DEMO_FOR = {
  pushup: ['pushup', 'Body in one line, chest to a fist from the floor'],
  pike: ['pike', 'Hips high, lower the top of your head'],
  dips: ['dips', 'Lower to 90° at the elbow, back close to the chair'],
  tableRow: ['row', 'Body straight, pull chest to the table edge'],
  towelRow: ['row', 'Lean back, row your chest toward your hands'],
  ytw: ['prone', 'Lift straight arms, thumbs up, squeeze shoulder blades'],
  snowAngel: ['prone', 'Hover the arms and sweep wide'],
  towelCurl: ['curl', 'Elbows by your sides, curl hard against the towel'],
  superman: ['superman', 'Lift chest, arms and legs a few cm, glutes tight'],
  plank: ['plank', 'Elbows under shoulders, glutes and abs braced'],
  hollow: ['deadbug', 'Lower back glued down, opposite arm and leg reach'],
  legRaise: ['legraise', 'Lower slowly, keep your back flat'],
  birdDog: ['birddog', 'Reach opposite arm and leg, hips level'],
  squat: ['squat', 'Hips back and down, heels down, chest up'],
  splitSquat: ['split', 'Drop the back knee straight down, drive through the front heel'],
  cossack: ['squat', 'Sit deep into one hip, other leg straight'],
  wallSit: ['wallsit', 'Thighs parallel, back flat on the wall'],
  calf: ['calf', 'Full stretch at the bottom, squeeze high at the top'],
  bridge: ['bridge', 'Drive through heels, squeeze glutes at the top'],
  nordic: ['nordic', 'Straight line knees to head, lower as slowly as you can'],
  sldl: ['rdl', 'Hinge at the hip, back leg rises, back flat'],
  stepUp: ['stepup', 'Drive through the top heel, don’t push off the floor'],
  copenhagen: ['copenhagen', 'Top leg on the chair, lift hips into a line'],
  balance: ['balance', 'Soft knee, hips level, stay tall'],
  pogo: ['pogo', 'Quick, springy hops off the balls of the feet'],
  jumps: ['jump', 'Load the hips, explode, land soft and quiet'],
  lateralBound: ['jump', 'Push off one leg, stick the landing'],
  drills: ['askip', 'Knee to hip height, toes up, punchy contacts'],
  sprint: ['run', 'Lean forward, push the ground back, drive the arms'],
  shuttle: ['run', 'Stay low on the turn, plant the outside foot'],
  intervals: ['run', 'Hard on work, easy on rest'],
  zone2: ['run', 'Easy pace — you can still talk'],
  mobility: ['catcow', 'Slow, controlled ranges'],
  pelvic: ['breathe', 'Lift and squeeze, then fully relax'],
  pelvicRelax: ['breathe', 'Breathe in and let the pelvic floor soften'],
}

// ---------- interpolation ----------
function lerp(a, b, t) {
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t))
  if (typeof a === 'number') return a + (b - a) * t
  return a
}
function blend(p, q, t) {
  const out = {}
  for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) {
    const a = p[k] ?? q[k]
    const b = q[k] ?? p[k]
    out[k] = lerp(a, b, t)
  }
  return out
}
const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2

function poseAt(anim, ms) {
  const { keys } = anim
  if (anim.loop === 'cycle') {
    const f = ((ms % anim.ms) / anim.ms) * keys.length
    const i = Math.floor(f)
    return blend(keys[i], keys[(i + 1) % keys.length], ease(f - i))
  }
  const ph = (ms % anim.ms) / anim.ms
  const t = ph < 0.5 ? ph * 2 : 2 - ph * 2
  return blend(keys[0], keys[1], ease(t))
}

// ---------- drawing ----------
function solve(p) {
  const hip = p.hip
  const [dx, dy] = dir(p.t)
  const sh = [hip[0] + dx * L.torso, hip[1] + dy * L.torso]
  const mid = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2]
  const c = p.c || 0
  const ctrl = [mid[0] + dy * c, mid[1] - dx * c]
  const [hx, hy] = dir(p.t + (p.head || 0))
  const head = [sh[0] + hx * L.neck, sh[1] + hy * L.neck]
  const es = p.es ?? 1
  const ks = p.ks ?? -1
  const armN = ik(sh, p.hn, L.upper, L.fore, es)
  const armF = ik(sh, p.hf, L.upper, L.fore, es)
  const legN = ik(hip, p.fn, L.thigh, L.shin, ks)
  const legF = ik(hip, p.ff, L.thigh, L.shin, ks)
  const toe = (ank, a) => { const [x, y] = dir(a ?? 90); return [ank[0] + x * 10, ank[1] + y * 10] }
  return { hip, sh, ctrl, head, armN, armF, legN, legF, toeN: toe(legN[1], p.tn), toeF: toe(legF[1], p.tf), pulse: p.pulse }
}

const seg = (a, b, w, col, extra = {}) => (
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={col} strokeWidth={w} strokeLinecap="round" {...extra} />
)

function Figure({ s, u }) {
  const near = '#d9e1ea'
  const far = '#6f7c8e'
  const limb = (from, joint, end, w1, w2, col, hl) => (
    <g>
      {seg(from, joint, w1, col)}
      {seg(joint, end, w2, col)}
      {hl && seg([from[0] + 1.2, from[1] + 1.6], [joint[0] + 1.2, joint[1] + 1.6], 3, '#7d8a9b', { opacity: 0.6 })}
      {hl && seg([joint[0] + 1, joint[1] + 1.4], [end[0] + 1, end[1] + 1.4], 2.6, '#7d8a9b', { opacity: 0.6 })}
      {hl && seg([from[0] - 1, from[1] - 1.5], [joint[0] - 1, joint[1] - 1.5], 2.2, '#fff', { opacity: 0.7 })}
    </g>
  )
  return (
    <g>
      {/* far side (darker = further away) */}
      {limb(s.sh, s.armF[0], s.armF[1], 7, 6, far)}
      {limb(s.hip, s.legF[0], s.legF[1], 10, 8.5, far)}
      {seg(s.legF[1], s.toeF, 6, '#4b5563')}
      {/* torso */}
      <path d={`M${s.hip[0]} ${s.hip[1]} Q${s.ctrl[0]} ${s.ctrl[1]} ${s.sh[0]} ${s.sh[1]}`} stroke="#a8e61c" strokeWidth="17" strokeLinecap="round" fill="none" />
      <path d={`M${s.hip[0]} ${s.hip[1]} Q${s.ctrl[0]} ${s.ctrl[1]} ${s.sh[0]} ${s.sh[1]}`} stroke="#5e8f00" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" transform="translate(2.5 3)" />
      <path d={`M${s.hip[0]} ${s.hip[1]} Q${s.ctrl[0]} ${s.ctrl[1]} ${s.sh[0]} ${s.sh[1]}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.28" transform="translate(-2 -3)" />
      <circle cx={s.hip[0]} cy={s.hip[1]} r="9.5" fill={`url(#${u}s)`} />
      {s.pulse != null && <circle cx={s.hip[0] + 6} cy={s.hip[1] - 2} r={5 + s.pulse * 9} fill="none" stroke="#ff7aa8" strokeWidth="2" opacity={1 - s.pulse * 0.7} />}
      {/* near side */}
      {limb(s.hip, s.legN[0], s.legN[1], 11, 9, near, true)}
      {seg(s.legN[1], s.toeN, 6.5, '#374151')}
      <circle cx={s.head[0]} cy={s.head[1]} r={L.head} fill={`url(#${u}h)`} />
      <ellipse cx={s.head[0] - 2.5} cy={s.head[1] - 3} rx="3" ry="1.8" fill="#fff" opacity="0.55" />
      {limb(s.sh, s.armN[0], s.armN[1], 8, 7, near, true)}
    </g>
  )
}

function Props({ props = [] }) {
  return props.map((p, i) =>
    p.r ? (
      <rect key={i} x={p.r[0]} y={p.r[1]} width={p.r[2]} height={p.r[3]} rx="2.5" fill="#2a3442" stroke="#3a4656" />
    ) : (
      <line key={i} x1={p.line[0]} y1={p.line[1]} x2={p.line[2]} y2={p.line[3]} stroke={p.col} strokeWidth={p.w} strokeLinecap="round" />
    ),
  )
}

export default function ExerciseDemo({ lib, name, at }) {
  const entry = DEMO_FOR[lib]
  const anim = entry ? ANIMS[entry[0]] : null
  const u = 'd' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [ms, setMs] = useState(0)
  const raf = useRef(0)

  useEffect(() => {
    if (!anim || at != null) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    const loop = (now) => {
      setMs(reduce ? anim.ms * 0.25 : now - t0)
      if (!reduce) raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [anim, at])

  if (!anim) return null
  const s = solve(poseAt(anim, at != null ? at * anim.ms : ms))
  const q = encodeURIComponent(`how to do ${name || lib} proper form`)

  return (
    <div className="demo">
      <svg viewBox="0 -12 220 152" className="demo-svg" aria-label={`Animated demo: ${name}`}>
        <defs>
          <linearGradient id={`${u}n`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1f5f9" /><stop offset="1" stopColor="#a9b6c6" /></linearGradient>
          <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c8899" /><stop offset="1" stopColor="#4b5563" /></linearGradient>
          <linearGradient id={`${u}t`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9ff9e" /><stop offset="0.5" stopColor="#b5ef22" /><stop offset="1" stopColor="#5e8f00" /></linearGradient>
          <radialGradient id={`${u}s`} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#4b5563" /><stop offset="1" stopColor="#111827" /></radialGradient>
          <radialGradient id={`${u}h`} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#c9d3df" /><stop offset="1" stopColor="#7d8a9b" /></radialGradient>
          <radialGradient id={`${u}g`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        </defs>
        <line x1="6" y1={G + 1} x2="214" y2={G + 1} stroke="#2b3542" strokeWidth="2" />
        <ellipse cx={s.hip[0]} cy={G + 2} rx="34" ry="4" fill={`url(#${u}g)`} />
        <Props props={anim.props} />
        <Figure s={s} u={u} />
      </svg>
      <div className="row between" style={{ marginTop: 6, gap: 8 }}>
        <span className="tiny muted grow">{entry[1]}</span>
        <a className="btn sm" href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noreferrer">▶ Watch video</a>
      </div>
    </div>
  )
}

export { ANIMS }
