import { Component, useEffect, useMemo, useRef, useState } from 'react'
import { compile, poseAt, solveSide, solveFront, R, sub, add, mul, norm, at } from '../demo/rig'
import { ANIMS, pickAnim } from '../demo/anims'

/*
  Animated, anatomically scaled exercise demos.
  - demo/rig.js: body model (188 cm proportions), IK, contact helpers
  - demo/anims.js: keyframes per exercise variation + which one to show for an exercise name
*/

const C = {
  near: '#e9eef4', nearShade: '#9aa6b6', far: '#7f8b9c', farShade: '#56606f',
  shirt: '#b7f034', shirtShade: '#6e9c0c', shorts: '#2b333f', shoe: '#1b2029', head: '#eef2f7',
}
const PROP = {
  wall: ['#273140', '#334052'], box: ['#2a3442', '#3a4656'], table: ['#3a2f26', '#5a4838'], mat: ['#1d2a22', '#2c4434'], book: ['#5b3b2a', '#7a5038'],
}

// Capsule = quad + two circles (robust in every direction), with clay shading
function Cap({ a, b, ra, rb, fill, shade, light = true }) {
  const d = norm(sub(b, a))
  const p = [-d[1], d[0]]
  const shape = (dx, dy, f, op = 1, k = 1) => {
    const pts = [add(a, mul(p, ra * k)), add(b, mul(p, rb * k)), sub(b, mul(p, rb * k)), sub(a, mul(p, ra * k))]
    return (
      <g transform={`translate(${dx} ${dy})`} opacity={op}>
        <polygon points={pts.map((q) => q.join(',')).join(' ')} fill={f} />
        <circle cx={a[0]} cy={a[1]} r={ra * k} fill={f} />
        <circle cx={b[0]} cy={b[1]} r={rb * k} fill={f} />
      </g>
    )
  }
  const m = Math.min(ra, rb)
  return (
    <g>
      {shade && shape(1.1, 1.5, shade, 0.9)}
      {shape(0, 0, fill)}
      {light && shape(-m * 0.32, -m * 0.42, '#ffffff', 0.32, 0.42)}
    </g>
  )
}

function Foot({ heel, toe, u, n, a, fill }) {
  const pts = [sub(a, mul(u, 3)), heel, toe, add(toe, mul(n, 4)), add(a, mul(u, 3))].map((q) => q.join(',')).join(' ')
  return <polygon points={pts} fill={fill} stroke={fill} strokeWidth="2.2" strokeLinejoin="round" />
}

function SideFigure({ j }) {
  const limbArm = (arm, near) => (
    <g>
      <Cap a={j.S} b={arm.el} ra={5.2} rb={4.2} fill={near ? C.near : C.far} shade={near ? C.nearShade : C.farShade} light={near} />
      <Cap a={arm.el} b={arm.w} ra={4.2} rb={3.2} fill={near ? C.near : C.far} shade={near ? C.nearShade : C.farShade} light={near} />
      <Cap a={arm.w} b={arm.tip} ra={3.4} rb={2.6} fill={near ? C.near : C.far} />
    </g>
  )
  const limbLeg = (leg, near) => (
    <g>
      <Cap a={j.P} b={leg.kn} ra={8.5} rb={6.3} fill={near ? C.near : C.far} shade={near ? C.nearShade : C.farShade} light={near} />
      <Cap a={j.P} b={add(j.P, mul(sub(leg.kn, j.P), 0.4))} ra={8.9} rb={7.6} fill={C.shorts} light={false} />
      <Cap a={leg.kn} b={leg.a} ra={6} rb={4.2} fill={near ? C.near : C.far} shade={near ? C.nearShade : C.farShade} light={near} />
      <Foot {...leg} fill={near ? C.shoe : '#12161d'} />
    </g>
  )
  const chest = add(j.mid, mul(sub(j.S, j.mid), 0.55))
  const headBase = add(j.S, mul(sub(j.head, j.S), 0.45))
  return (
    <g>
      {limbArm(j.af, false)}
      {limbLeg(j.lf, false)}
      <Cap a={j.P} b={j.mid} ra={12.5} rb={11} fill={C.shirt} shade={C.shirtShade} />
      <Cap a={j.mid} b={chest} ra={11} rb={13.5} fill={C.shirt} shade={C.shirtShade} />
      <Cap a={chest} b={j.S} ra={13.5} rb={10} fill={C.shirt} shade={C.shirtShade} />
      <Cap a={j.P} b={add(j.P, mul(sub(j.mid, j.P), 0.3))} ra={12.6} rb={12} fill={C.shorts} light={false} />
      {j.pulse != null && <circle cx={j.P[0]} cy={j.P[1]} r={9 + j.pulse * 14} fill="none" stroke="#ff7aa8" strokeWidth="2.5" opacity={1 - j.pulse * 0.65} />}
      {limbLeg(j.ln, true)}
      <Cap a={j.S} b={headBase} ra={5.2} rb={5} fill={C.near} shade={C.nearShade} />
      <circle cx={j.head[0] + 1.2} cy={j.head[1] + 1.6} r={R.headR} fill={C.nearShade} />
      <circle cx={j.head[0]} cy={j.head[1]} r={R.headR} fill={C.head} />
      <ellipse cx={j.head[0] - 3.5} cy={j.head[1] - 4.5} rx={4} ry={2.6} fill="#fff" opacity="0.6" />
      <circle cx={j.head[0] + j.face[0] * 9} cy={j.head[1] + j.face[1] * 9} r={3.2} fill={C.nearShade} opacity="0.9" />
      {limbArm(j.an, true)}
    </g>
  )
}

function FrontFigure({ j }) {
  const sd = norm(sub(j.shR, j.shL))
  const pd = norm(sub(j.hpR, j.hpL))
  const up = mul(sub(j.mid, j.P), 0.3)
  const torso = [sub(j.shL, mul(sd, 5)), add(j.shR, mul(sd, 5)), add(j.hpR, mul(pd, 6)), sub(j.hpL, mul(pd, 6))]
  const shorts = [sub(j.hpL, mul(pd, 8)), add(j.hpR, mul(pd, 8)), add(add(j.hpR, mul(pd, 6)), up), add(sub(j.hpL, mul(pd, 6)), up)]
  const poly = (pts) => pts.map((q) => q.join(',')).join(' ')
  const arm = (a, k) => (
    <g key={k}>
      <Cap a={a.sh} b={a.el} ra={5.2} rb={4.2} fill={C.near} shade={C.nearShade} />
      <Cap a={a.el} b={a.w} ra={4.2} rb={3.2} fill={C.near} shade={C.nearShade} />
      <circle cx={a.w[0]} cy={a.w[1]} r={4.2} fill={C.near} />
    </g>
  )
  const leg = (l, k) => l && (
    <g key={k}>
      <Cap a={l.hp} b={l.kn} ra={8.5} rb={6.3} fill={C.near} shade={C.nearShade} />
      <Cap a={l.hp} b={add(l.hp, mul(sub(l.kn, l.hp), 0.4))} ra={9.5} rb={8} fill={C.shorts} light={false} />
      <Cap a={l.kn} b={l.a} ra={6} rb={4.2} fill={C.near} shade={C.nearShade} />
      <Cap a={l.a} b={at(l.a, l.fa ?? 0, 7)} ra={5} rb={4.5} fill={C.shoe} light={false} />
    </g>
  )
  return (
    <g>
      {j.back && <ellipse cx={(j.shL[0] + j.shR[0]) / 2} cy={j.S[1] - 6} rx={30} ry={15} fill={C.shirt} stroke={C.shirtShade} strokeWidth="2" />}
      {!j.noLegs && leg(j.ll, 'l')}
      {!j.noLegs && leg(j.lr, 'r')}
      {!j.back && (
        <>
          <polygon points={poly(torso)} fill={C.shirt} stroke={C.shirt} strokeWidth="8" strokeLinejoin="round" />
          <polygon points={poly(shorts)} fill={C.shorts} stroke={C.shorts} strokeWidth="6" strokeLinejoin="round" />
        </>
      )}
      <Cap a={j.S} b={add(j.S, mul(sub(j.head, j.S), 0.5))} ra={5.5} rb={5.2} fill={C.near} shade={C.nearShade} />
      {arm(j.al, 'al')}
      {arm(j.ar, 'ar')}
      <circle cx={j.head[0]} cy={j.head[1]} r={R.headR} fill={j.view === 'top' ? '#2b2f36' : C.head} />
      {j.view !== 'top' && <ellipse cx={j.head[0] - 3.5} cy={j.head[1] - 4.5} rx={4} ry={2.6} fill="#fff" opacity="0.6" />}
    </g>
  )
}

const solve = (anim, p) => (anim.view === 'front' || anim.view === 'top' ? solveFront(p) : solveSide(p))

function pointsOf(j) {
  const pts = [j.P, j.S, [j.head[0] - 13, j.head[1] - 13], [j.head[0] + 13, j.head[1] + 13]]
  if (j.view === 'side') {
    for (const a of [j.an, j.af]) pts.push(a.el, a.w, a.tip)
    for (const l of [j.ln, j.lf]) pts.push(l.kn, l.a, l.toe, l.heel)
  } else {
    for (const a of [j.ar, j.al]) pts.push(a.el, a.w)
    if (!j.noLegs) for (const l of [j.lr, j.ll]) if (l) pts.push(l.kn, l.a)
  }
  return pts
}

// Fit the camera to the whole movement (all frames + props), 16:10
function frame(anim) {
  if (anim._box) return anim._box
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const take = ([x, y], dx = 0) => { x0 = Math.min(x0, x + dx); x1 = Math.max(x1, x + dx); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  for (let i = 0; i < 60; i++) {
    const p = poseAt(anim, (anim._total * i) / 60)
    pointsOf(solve(anim, p)).forEach((q) => take(q, p.dx || 0))
  }
  for (const pr of anim.props || []) { take([pr.r[0], pr.r[1]]); take([pr.r[0] + pr.r[2], pr.r[1] + pr.r[3]]) }
  if (anim.view !== 'top') y1 = Math.max(y1, 4)
  const pad = 14
  x0 -= pad; x1 += pad; y0 -= pad; y1 += anim.view === 'top' ? pad : 6
  let w = x1 - x0
  let h = y1 - y0
  const AR = 16 / 10
  if (w / h < AR) { const nw = h * AR; x0 -= (nw - w) / 2; w = nw } else { const nh = w / AR; y0 -= nh - h; h = nh }
  anim._box = [x0, y0, w, h]
  return anim._box
}

function Shuttle({ ms }) {
  // 5-10-5 seen from above: cones at -5 m, 0, +5 m
  const T = 4200
  const t = (ms % T) / T
  const path = [[0, 0], [50, 0.24], [-50, 0.7], [0, 1]]
  let x = 0
  for (let i = 1; i < path.length; i++) {
    if (t <= path[i][1]) { const [xa, ta] = path[i - 1]; const [xb, tb] = path[i]; const k = (t - ta) / (tb - ta); x = xa + (xb - xa) * (0.5 - Math.cos(Math.PI * k) / 2); break }
  }
  return (
    <svg viewBox="-80 -40 160 100" className="demo-svg">
      <text x="0" y="-30" fontSize="7" fill="#8d99a8" textAnchor="middle">Top view</text>
      <text x="0" y="-21" fontSize="7" fill="#8d99a8" textAnchor="middle">middle → right → far left → back through the middle</text>
      <line x1="-62" y1="10" x2="62" y2="10" stroke="#2b3542" strokeWidth="1.5" strokeDasharray="3 3" />
      {[-50, 0, 50].map((cx) => <path key={cx} d={`M${cx - 5} 16 L${cx} 4 L${cx + 5} 16 Z`} fill="#ffb547" />)}
      <text x="25" y="30" fontSize="8" fill="#8d99a8" textAnchor="middle">5 m</text>
      <text x="-25" y="30" fontSize="8" fill="#8d99a8" textAnchor="middle">5 m</text>
      <circle cx={x} cy={-4} r="7" fill="#c6ff3d" />
      <circle cx={x - 2} cy={-6} r="2.4" fill="#fff" opacity="0.7" />
    </svg>
  )
}

function ExerciseDemoInner({ lib, name, at: fixedAt, anim: forceId }) {
  const id = forceId || pickAnim(lib, name)
  const anim = useMemo(() => (id && ANIMS[id] ? compile(ANIMS[id]) : null), [id])
  const [ms, setMs] = useState(0)
  const raf = useRef(0)

  useEffect(() => {
    if (!anim || fixedAt != null) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    const loop = (now) => {
      setMs(reduce ? 0 : now - t0)
      if (!reduce) raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [anim, fixedAt])

  if (!anim) return null
  const t = fixedAt != null ? fixedAt * anim._total : ms
  const q = encodeURIComponent(`how to do ${name || lib} proper form`)

  let svg
  if (anim.view === 'diagram') svg = <Shuttle ms={t} />
  else {
    const p = poseAt(anim, t)
    const j = solve(anim, p)
    const [x0, y0, w, h] = frame(anim)
    const rot = p.rot ? `rotate(${p.rot} ${j.P[0]} 0)` : ''
    svg = (
      <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="demo-svg" aria-label={`Animated demo: ${name}`}>
        {anim.view !== 'top' && <line x1={x0} y1={0.8} x2={x0 + w} y2={0.8} stroke="#2e3947" strokeWidth="1.6" />}
        {(anim.props || []).map((pr, i) => (
          <rect key={i} x={pr.r[0]} y={pr.r[1]} width={pr.r[2]} height={pr.r[3]} rx="2" fill={PROP[pr.c][0]} stroke={PROP[pr.c][1]} strokeWidth="1.5" />
        ))}
        {anim.view !== 'top' && <ellipse cx={j.P[0] + (p.dx || 0)} cy={2} rx={46} ry={4} fill="#000" opacity="0.35" />}
        <g transform={`translate(${p.dx || 0} 0) ${rot}`} opacity={p.op ?? 1}>
          {anim.rope && j.an && (
            <g stroke="#d8c7a0" strokeWidth="2.6" strokeLinecap="round">
              <line x1={anim.rope.from[0]} y1={anim.rope.from[1]} x2={j.af.w[0]} y2={j.af.w[1]} opacity="0.7" />
              <line x1={anim.rope.from[0]} y1={anim.rope.from[1]} x2={j.an.w[0]} y2={j.an.w[1]} />
            </g>
          )}
          {anim.view === 'front' || anim.view === 'top' ? <FrontFigure j={j} /> : <SideFigure j={j} />}
        </g>
        {(anim.view === 'top' || anim.view === 'front') && (
          <text x={x0 + w * 0.03} y={y0 + h * 0.08} fontSize={w * 0.035} fill="#8d99a8">{anim.view === 'top' ? 'Top view' : 'Front view'}</text>
        )}
      </svg>
    )
  }

  return (
    <div className="demo">
      {svg}
      <div className="row between" style={{ marginTop: 6, gap: 8 }}>
        <span className="tiny muted grow">{anim.cue}</span>
        <a className="btn sm" href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noreferrer">▶ Watch video</a>
      </div>
    </div>
  )
}

// A demo must never break the workout screen: if one fails, hide it quietly.
class DemoBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(prev) { if (prev.id !== this.props.id && this.state.failed) this.setState({ failed: false }) }
  render() { return this.state.failed ? null : this.props.children }
}

export default function ExerciseDemo(props) {
  return (
    <DemoBoundary id={props.anim || `${props.lib}|${props.name}`}>
      <ExerciseDemoInner {...props} />
    </DemoBoundary>
  )
}
