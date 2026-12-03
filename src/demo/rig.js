// Body model for the exercise demos.
// Units are centimetres for a 188 cm man (segment ratios from standard
// anthropometric tables). Ground is y = 0 and "up" is negative y.
// Angles: 0 = straight down, 90 = forward (+x), 180 = straight up, -90 = back.

export const R = {
  lum: 24, // pelvis → mid-back
  tho: 30, // mid-back → shoulder joint
  neck: 23, // shoulder joint → head centre
  headR: 12,
  up: 35, // upper arm
  fo: 27, // forearm
  hand: 9,
  th: 46, // thigh
  sh: 46, // shin
  ank: 7, // ankle height when the foot is flat
  foot: 26, // heel → toe
  heelB: 6, // heel behind the ankle
  shW: 19, // half shoulder width (front view)
  hipW: 9.5, // half hip width (front view)
}
export const LEG = R.th + R.sh
export const STAND_Y = -(R.ank + LEG - 0.8)

export const dir = (a) => [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]
export const angOf = (v) => (Math.atan2(v[0], v[1]) * 180) / Math.PI
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
export const mul = (a, k) => [a[0] * k, a[1] * k]
export const len = (a) => Math.hypot(a[0], a[1])
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l] }
export const rot90 = (v) => [-v[1], v[0]] // forward of a body pointing along v
export const at = (p, a, l) => add(p, mul(dir(a), l))

// Intersection of two circles; pick 'up' (smaller y), 'down', 'left' or 'right'
export function ci(A, rA, B, rB, pick = 'up') {
  const d = len(sub(B, A))
  const a = (rA * rA - rB * rB + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, rA * rA - a * a))
  const u = norm(sub(B, A))
  const base = add(A, mul(u, a))
  const p = [u[1], -u[0]]
  const c1 = add(base, mul(p, h))
  const c2 = sub(base, mul(p, h))
  if (pick === 'up') return c1[1] < c2[1] ? c1 : c2
  if (pick === 'down') return c1[1] > c2[1] ? c1 : c2
  if (pick === 'left') return c1[0] < c2[0] ? c1 : c2
  return c1[0] > c2[0] ? c1 : c2
}

// Two-bone IK. The joint (knee/elbow) goes to the side the `pole` vector points to.
export function ik(start, target, a, b, pole) {
  const v = sub(target, start)
  const d = len(v) || 0.001
  const dc = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.001)
  const u = mul(v, 1 / d)
  const cosA = (a * a + dc * dc - b * b) / (2 * a * dc)
  const A = Math.acos(Math.max(-1, Math.min(1, cosA)))
  const r = (s) => [u[0] * Math.cos(s * A) - u[1] * Math.sin(s * A), u[0] * Math.sin(s * A) + u[1] * Math.cos(s * A)]
  const j1 = add(start, mul(r(1), a))
  const j2 = add(start, mul(r(-1), a))
  const end = add(start, mul(u, dc))
  const mid = add(start, mul(u, dc / 2))
  const dot = (j) => (j[0] - mid[0]) * pole[0] + (j[1] - mid[1]) * pole[1]
  return [dot(j1) >= dot(j2) ? j1 : j2, end]
}

// ---------- contact helpers (where hands and feet touch things) ----------
// Foot geometry: u = heel→toe direction (angle fa), n = from sole up to the ankle
const footFrame = (fa) => { const u = dir(fa); return [u, [u[1], -u[0]]] }
export const flat = (x, y = 0, fa = 90) => ({ a: [x, y - R.ank], fa })
export function toeAt(x, fa, y = 0) {
  const [u, n] = footFrame(fa)
  const heel = sub([x, y], mul(u, R.foot))
  return { a: add(add(heel, mul(n, R.ank)), mul(u, R.heelB)), fa }
}
export function ballAt(pt, fa) {
  const [u, n] = footFrame(fa)
  const heel = sub(pt, mul(u, 19))
  return { a: add(add(heel, mul(n, R.ank)), mul(u, R.heelB)), fa }
}
export function heelAt(x, fa, y = 0) {
  const [u, n] = footFrame(fa)
  const heel = [x, y]
  return { a: add(add(heel, mul(n, R.ank)), mul(u, R.heelB)), fa }
}
export const footPoints = (ankle, fa) => {
  const [u, n] = footFrame(fa)
  const heel = sub(sub(ankle, mul(n, R.ank)), mul(u, R.heelB))
  const toe = add(heel, mul(u, R.foot))
  return { heel, toe, u, n }
}
export const palm = (x, y = 0, face = 90) => ({ w: [x, y - 4], ha: face })

// Body helpers
export const shoulderOf = (p) => at(at(p.pelvis, p.a1, R.lum), p.a2, R.tho)
export const legUp = (ankle, shinAng, thighAng) => at(at(ankle, shinAng, R.sh), thighAng, R.th)
// Straight body from a fixed ankle up to a shoulder height (planks, push-ups)
export function bodyLine(ankle, shoulderY) {
  const total = LEG + R.lum + R.tho
  const ang = (Math.acos(Math.max(-1, Math.min(1, (shoulderY - ankle[1]) / total))) * 180) / Math.PI
  const pelvis = at(ankle, ang, LEG)
  return { pelvis, a1: ang, a2: ang, shoulder: at(pelvis, ang, R.lum + R.tho) }
}

// Every limb gets both an IK target and FK angles, plus `fkw` (1 = authored as
// angles, 0 = authored as a target). Blending fkw lets a limb move smoothly
// between "planted" and "swinging" keys without bending oddly.
export function prepare(p) {
  const q = JSON.parse(JSON.stringify(p))
  const front = q.view === 'front' || q.view === 'top'
  const roots = front ? frontRoots(q) : { hn: shoulderOf(q), hf: shoulderOf(q), fn: q.pelvis, ff: q.pelvis }
  const L = (k) => (k[0] === 'h' ? [R.up * (front ? 1 : q.us ?? 1), R.fo] : [R.th, R.sh])
  const tkey = (k) => (k[0] === 'h' ? 'w' : 'a')
  const keys = front ? ['hr', 'hl', 'fr', 'fl'] : ['hn', 'hf', 'fn', 'ff']
  for (const k of keys) {
    const limb = q[k]
    if (!limb) continue
    if (limb.fk) {
      const [l1, l2] = L(k)
      limb[tkey(k)] = at(at(roots[k], limb.fk[0], l1), limb.fk[1], l2)
      limb.fkw = 1
    } else limb.fkw = 0
  }
  const j = front ? solveFront(q) : solveSide(q)
  const joints = front ? { hr: j.ar, hl: j.al, fr: j.lr, fl: j.ll } : { hn: j.an, hf: j.af, fn: j.ln, ff: j.lf }
  for (const k of keys) {
    const limb = q[k]
    if (!limb || limb.fkw === 1 || !joints[k]) continue
    const jt = joints[k]
    const mid = k[0] === 'h' ? jt.el : jt.kn
    const end = k[0] === 'h' ? jt.w : jt.a
    limb.fk = [angOf(sub(mid, roots[k])), angOf(sub(end, mid))]
  }
  return q
}

function frontRoots(q) {
  const sp = q.sp ?? 1
  const S = at(at(q.pelvis, q.a1, R.lum * sp), q.a2, R.tho * sp)
  const sd = dir(q.a2)
  const side = [-sd[1], sd[0]]
  const pd = dir(q.a1)
  const pside = [-pd[1], pd[0]]
  return { hr: add(S, mul(side, R.shW)), hl: sub(S, mul(side, R.shW)), fr: add(q.pelvis, mul(pside, R.hipW)), fl: sub(q.pelvis, mul(pside, R.hipW)) }
}

// Blend the authored target with the FK result by fkw
function targetOf(limb, root, l1, l2, key) {
  const t = limb[key]
  if (!limb.fk || !limb.fkw) return t
  const f = at(at(root, limb.fk[0], l1), limb.fk[1], l2)
  if (!t || limb.fkw >= 1) return f
  return [t[0] + (f[0] - t[0]) * limb.fkw, t[1] + (f[1] - t[1]) * limb.fkw]
}

// ---------- solve a pose into joint positions ----------
const poleOf = (spec, fwd) => (Array.isArray(spec) ? spec : spec === 'b' ? mul(fwd, -1) : fwd)

export function solveSide(p) {
  const P = p.pelvis
  const mid = at(P, p.a1, R.lum)
  const S = at(mid, p.a2, R.tho)
  const fwd = rot90(dir(p.a2))
  const fwdHip = rot90(dir(p.a1))
  const head = at(S, p.neck ?? p.a2, R.neck)
  const face = rot90(dir(p.neck ?? p.a2))
  const us = p.us ?? 1
  const arm = (h, pole) => {
    const [el, w] = ik(S, targetOf(h, S, R.up * us, R.fo, 'w'), R.up * us, R.fo, poleOf(pole, fwd))
    const ha = h.ha ?? angOf(sub(w, el))
    return { el, w, tip: at(w, ha, R.hand) }
  }
  const leg = (f, pole) => {
    const [kn, a] = ik(P, targetOf(f, P, R.th, R.sh, 'a'), R.th, R.sh, poleOf(pole, fwdHip))
    return { kn, a, ...footPoints(a, f.fa ?? 90) }
  }
  return {
    view: 'side', P, mid, S, head, face,
    an: arm(p.hn, p.epn ?? p.ep ?? 'b'), af: arm(p.hf, p.epf ?? p.ep ?? 'b'),
    ln: leg(p.fn, p.kpn ?? p.kp ?? 'f'), lf: leg(p.ff, p.kpf ?? p.kp ?? 'f'),
    pulse: p.pulse,
  }
}

export function solveFront(p) {
  const P = p.pelvis
  const sp = p.sp ?? 1 // spine foreshortening (0–1)
  const mid = at(P, p.a1, R.lum * sp)
  const S = at(mid, p.a2, R.tho * sp)
  const sd = dir(p.a2)
  const side = [-sd[1], sd[0]]
  const pd = dir(p.a1)
  const pside = [-pd[1], pd[0]]
  const shR = add(S, mul(side, R.shW))
  const shL = sub(S, mul(side, R.shW))
  const hpR = add(P, mul(pside, R.hipW))
  const hpL = sub(P, mul(pside, R.hipW))
  const head = at(S, p.neck ?? p.a2, R.neck * (p.nk ?? 1))
  const arm = (sh, h, pole) => {
    const [u, f] = h.ls || [1, 1]
    const [el, w] = ik(sh, targetOf(h, sh, R.up * u, R.fo * f, 'w'), R.up * u, R.fo * f, pole)
    return { sh, el, w }
  }
  const leg = (hp, f, pole) => { const [kn, a] = ik(hp, targetOf(f, hp, R.th, R.sh, 'a'), R.th, R.sh, pole); return { hp, kn, a, fa: f.fa ?? 0 } }
  return {
    view: p.view, P, S, mid, head, shR, shL, hpR, hpL,
    ar: arm(shR, p.hr, p.epr ?? side), al: arm(shL, p.hl, p.epl ?? mul(side, -1)),
    lr: p.fr ? leg(hpR, p.fr, p.kpr ?? side) : null, ll: p.fl ? leg(hpL, p.fl, p.kpl ?? mul(side, -1)) : null,
    noLegs: p.noLegs, back: p.back,
  }
}

// ---------- blending ----------
function lerp(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((v, i) => lerp(v, b[i], t))
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
    const o = {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[k] === undefined) o[k] = b[k]
      else if (b[k] === undefined) o[k] = a[k]
      else o[k] = lerp(a[k], b[k], t)
    }
    return o
  }
  return t < 0.5 ? a : b
}
const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2

// keys: [{ p, t: ms to arrive from the previous key, h: ms hold }]
export function poseAt(anim, ms) {
  const keys = anim._keys
  const total = anim._total
  let m = ((ms % total) + total) % total
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    const prev = keys[(i - 1 + keys.length) % keys.length]
    const t = k.t ?? 800
    if (m < t) return lerp(prev.p, k.p, anim.linear ? m / t : ease(m / t))
    m -= t
    const h = k.h ?? 0
    if (m < h) return k.p
    m -= h
  }
  return keys[0].p
}

export function compile(anim) {
  if (anim._keys) return anim
  anim._keys = anim.view === 'diagram' ? anim.keys : anim.keys.map((k) => ({ ...k, p: prepare({ view: anim.view, ...k.p }) }))
  anim._total = anim._keys.reduce((a, k) => a + (k.t ?? 800) + (k.h ?? 0), 0)
  return anim
}
