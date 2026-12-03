// Exercise animations. Each pose is built from real body measurements (rig.js),
// with contact points (feet, hands, knees) placed first and the rest solved.
import { R, LEG, STAND_Y, at, add, sub, mul, dir, angOf, len, ci, flat, toeAt, ballAt, heelAt, palm, legUp, bodyLine } from './rig.js'

const stand = (o = {}) => ({
  pelvis: [0, STAND_Y], a1: 180, a2: 180, neck: 180,
  hn: { fk: [6, 4] }, hf: { fk: [2, 0] }, fn: flat(0), ff: flat(-4), ...o,
})

// ---------- push-up family ----------
function pushupPoses({ boxH = 0, topY = -66, botY = -20, toeX = -84 } = {}) {
  const toe = toeAt(toeX, 28, -boxH)
  const top = bodyLine(toe.a, topY)
  const bot = bodyLine(toe.a, botY)
  const wx = top.shoulder[0] + 2
  const base = { fn: toe, ff: toe, neck: 0, ep: [-1, -0.7] }
  return {
    top: { ...base, pelvis: top.pelvis, a1: top.a1, a2: top.a2, neck: top.a1 + 4, hn: palm(wx), hf: palm(wx - 3) },
    bot: { ...base, pelvis: bot.pelvis, a1: bot.a1, a2: bot.a2, neck: bot.a1 + 6, hn: palm(wx), hf: palm(wx - 3), us: 0.78 },
    wx, toe,
  }
}

const PU = pushupPoses()

// Incline push-up: hands on a table/bed edge 45 cm high
const IPU = (() => {
  const handH = 45
  const toe = toeAt(-70, 40)
  const top = bodyLine(toe.a, -handH - 4 - 58)
  const bot = bodyLine(toe.a, -handH - 4 - 18)
  const wx = top.shoulder[0] + 4
  const base = { fn: toe, ff: toe, ep: [-1, -0.7] }
  return {
    top: { ...base, pelvis: top.pelvis, a1: top.a1, a2: top.a2, neck: top.a1 + 4, hn: palm(wx, -handH), hf: palm(wx - 3, -handH) },
    bot: { ...base, pelvis: bot.pelvis, a1: bot.a1, a2: bot.a2, neck: bot.a1 + 6, hn: palm(wx, -handH), hf: palm(wx - 3, -handH), us: 0.8 },
    box: [wx - 14, -handH, 70, handH],
  }
})()

// Knee push-up / knee plank: body straight from the knees, shins on the floor
function kneeLine(knee, shoulderY) {
  const total = R.th + R.lum + R.tho
  const ang = (Math.acos(Math.max(-1, Math.min(1, (shoulderY - knee[1]) / total))) * 180) / Math.PI
  const pelvis = at(knee, ang, R.th)
  return { pelvis, a1: ang, a2: ang, shoulder: at(pelvis, ang, R.lum + R.tho) }
}
const KNEE = [-10, -6]
const kneeLegs = { fn: { a: [KNEE[0] - R.sh, -7], fa: 268 }, ff: { a: [KNEE[0] - R.sh - 2, -7], fa: 268 }, kp: [0, 1] }
const KPU = (() => {
  const top = kneeLine(KNEE, -66)
  const bot = kneeLine(KNEE, -20)
  const wx = top.shoulder[0] + 2
  const base = { ...kneeLegs, ep: [-1, -0.7] }
  return {
    top: { ...base, pelvis: top.pelvis, a1: top.a1, a2: top.a2, neck: top.a1 + 4, hn: palm(wx), hf: palm(wx - 3) },
    bot: { ...base, pelvis: bot.pelvis, a1: bot.a1, a2: bot.a2, neck: bot.a1 + 6, hn: palm(wx), hf: palm(wx - 3), us: 0.78 },
  }
})()
const kneePlankPose = (lift = 0) => {
  const b = kneeLine(KNEE, -40 + lift)
  const ex = b.shoulder[0]
  return { ...kneeLegs, pelvis: b.pelvis, a1: b.a1, a2: b.a2, neck: b.a1 + 3, hn: { w: [ex + 27, -5], ha: 90 }, hf: { w: [ex + 24, -5], ha: 90 }, ep: [0, 1] }
}
const DPU = pushupPoses({ boxH: 46, topY: -64, botY: -19 })

// ---------- pike push-up ----------
const pike = (() => {
  const toe = toeAt(-48, 55)
  const W = [58, -4]
  const ankle = toe.a
  // top: straight legs (92) and straight torso+arms (116) meeting at the hips
  const hipT = ci(ankle, LEG, W, R.lum + R.tho + R.up + R.fo, 'up')
  const angT = angOf(sub(W, hipT))
  // bottom: head just in front of the hands, legs still straight
  const Sb = [48, -27]
  const hipB = ci(ankle, LEG, Sb, R.lum + R.tho, 'up')
  const angB = angOf(sub(Sb, hipB))
  return {
    top: { pelvis: hipT, a1: angT, a2: angT, neck: angT, hn: palm(W[0]), hf: palm(W[0] - 3), fn: toe, ff: toe, ep: 'f' },
    bot: { pelvis: hipB, a1: angB, a2: angB, neck: 58, hn: palm(W[0]), hf: palm(W[0] - 3), fn: toe, ff: toe, ep: 'f' },
  }
})()

// ---------- wall handstand push-up (back to the wall) ----------
const hspu = (() => {
  const W = [8, -4]
  const top = { pelvis: [6, -120], a1: 2, a2: 0, neck: 0, hn: palm(W[0], 0, 90), hf: palm(W[0] - 3, 0, 90), fn: { a: [-16, -210], fa: 160 }, ff: { a: [-18, -206], fa: 160 }, ep: [1, -0.2] }
  const bot = { pelvis: [8, -90], a1: 3, a2: 0, neck: 2, hn: palm(W[0], 0, 90), hf: palm(W[0] - 3, 0, 90), fn: { a: [-16, -180], fa: 160 }, ff: { a: [-18, -176], fa: 160 }, ep: [1, -0.2] }
  bot.us = 0.9
  return { top, bot }
})()

// ---------- dips (hands on a chair behind you) ----------
const dipPose = (down, straight) => {
  const W = [-4, -48]
  const S = down ? [19, -84] : [13, -110]
  const pelvis = down ? [23, -31] : [18, -57]
  const ang = angOf(sub(S, pelvis))
  return {
    pelvis, a1: ang, a2: ang, neck: 182,
    hn: { w: W, ha: 90 }, hf: { w: [W[0] - 3, W[1]], ha: 90 },
    fn: straight ? heelAt(104, 140) : flat(64), ff: straight ? heelAt(101, 140) : flat(61),
    ep: [-1, -0.3], kp: [0.3, -1], us: down ? 0.92 : 1,
  }
}

// ---------- inverted table row ----------
const rowPoses = (straight) => {
  // Table edge (hands) at x = 52. At the bottom the arms are straight; at the top
  // the edge is over the lower chest and the elbows point down toward the feet.
  const W = [52, -79]
  const fa = straight ? 140 : 90
  const ankle = straight ? heelAt(-72, 140).a : [-44, -7]
  const body = (S) => {
    if (straight) {
      const ang = angOf(sub(S, ankle))
      return { pelvis: at(ankle, ang, LEG), a1: ang, a2: ang }
    }
    const knee = ci(ankle, R.sh, S, R.th + R.lum + R.tho, 'up')
    const ang = angOf(sub(S, knee))
    return { pelvis: at(knee, ang, R.th), a1: ang, a2: ang }
  }
  const lowS = straight ? at(ankle, angOf([1, 0]) - Math.asin(12 / 146) * 57.3, 146) : [66, -20]
  const highS = straight ? [62, -62] : [62, -62]
  const low = body(straight ? [72, -20] : lowS)
  const high = body(highS)
  const common = { hn: { w: W, ha: 180 }, hf: { w: [W[0] - 3, W[1]], ha: 180 }, fn: { a: ankle, fa }, ff: { a: [ankle[0] - 2, ankle[1]], fa }, ep: [-1, 1], kp: [0, -1] }
  return {
    low: { ...common, ...low, neck: low.a1 + 10 },
    high: { ...common, ...high, neck: high.a1 + 14 },
  }
}
const ROWB = rowPoses(false)
const ROWS = rowPoses(true)

// ---------- towel row on a door ----------
const towelRow = (() => {
  const ankle = flat(0)
  const lean = (deg, pulled) => {
    const a = 180 + deg
    const pelvis = at(ankle.a, a, LEG)
    const S = at(pelvis, a, R.lum + R.tho)
    const w = pulled ? add(S, [24, 14]) : at(S, angOf(sub([28, -96], S)), 60)
    return { pelvis, a1: a, a2: a, neck: a - 8, fn: ankle, ff: flat(-3), hn: { w, ha: 90 }, hf: { w: [w[0] - 2, w[1] + 1], ha: 90 }, ep: 'b' }
  }
  return { out: lean(30, false), in: lean(21, true) }
})()

// ---------- standing towel curl ----------
const curl = (fo) => stand({ hn: { fk: [2, fo] }, hf: { fk: [0, fo - 3] }, ep: 'b' })

// ---------- prone (face down, head to the right) ----------
const prone = (o = {}) => ({
  pelvis: [0, -12], a1: 90, a2: 90, neck: 92,
  hn: { w: [116, -5], ha: 90 }, hf: { w: [113, -5], ha: 90 },
  fn: { a: [-92, -7], fa: 200 }, ff: { a: [-90, -7], fa: 200 }, ...o,
})

// ---------- forearm plank ----------
const plankPose = (lift = 0, lever = 0) => {
  const toe = toeAt(-86, 30)
  const b = bodyLine(toe.a, -40 + lift)
  const ex = b.shoulder[0] + lever
  return { pelvis: b.pelvis, a1: b.a1, a2: b.a2, neck: b.a1 + 3, hn: { w: [ex + 27, -5], ha: 90 }, hf: { w: [ex + 24, -5], ha: 90 }, fn: toe, ff: toe, ep: [0, 1] }
}

// ---------- supine (on your back, head to the left) ----------
const supine = (o = {}) => ({
  pelvis: [0, -11], a1: -90, a2: -90, neck: -90,
  hn: { w: [6, -5], ha: 90 }, hf: { w: [4, -5], ha: 90 },
  fn: flat(40), ff: flat(38), kp: [0, -1], ...o,
})
const up = (a, b = a) => ({ fk: [a, b] })
const DB = {
  start: supine({ hn: up(178), hf: up(176), fn: { fk: [180, 92], fa: 95 }, ff: { fk: [178, 90], fa: 95 } }),
  a: supine({ hn: up(264), hf: up(176), fn: { fk: [180, 92], fa: 95 }, ff: { fk: [96, 95], fa: 110 } }),
  b: supine({ hn: up(178), hf: up(264), fn: { fk: [96, 95], fa: 110 }, ff: { fk: [178, 90], fa: 95 } }),
}
const hollow = (rock = 0) => ({
  pelvis: [0, -11], a1: -86, a2: -104, neck: -112, rot: rock,
  hn: up(258), hf: up(260), fn: { fk: [100, 100], fa: 120 }, ff: { fk: [99, 99], fa: 120 },
})
const legRaise = (top) => supine({ hn: { w: [-4, -4], ha: 90 }, hf: { w: [-2, -4], ha: 90 }, fn: { fk: top ? [178, 178] : [93, 93], fa: top ? 175 : 125 }, ff: { fk: top ? [177, 177] : [92, 92], fa: top ? 175 : 125 } })
const vup = (top) => (top
  ? { pelvis: [0, -11], a1: -128, a2: -142, neck: -142, hn: up(152), hf: up(150), fn: { fk: [140, 140], fa: 170 }, ff: { fk: [139, 139], fa: 170 } }
  : { pelvis: [0, -11], a1: -90, a2: -92, neck: -92, hn: up(266), hf: up(267), fn: { fk: [93, 93], fa: 125 }, ff: { fk: [92, 92], fa: 125 } })

// ---------- all fours ----------
const quad = (o = {}) => ({
  pelvis: [0, -51], a1: 102, a2: 106, neck: 112,
  hn: palm(52), hf: palm(49), fn: { a: [-46, -7], fa: 270 }, ff: { a: [-48, -7], fa: 270 }, kp: [0, 1], ...o,
})

// ---------- split squats ----------
const split = ({ bench = false, deficit = 0, down }) => {
  const front = flat(42, -deficit)
  const back = bench ? { a: [-60, -49], fa: 268 } : toeAt(-44, 40)
  const pelvis = down
    ? legUp(front.a, 168, -88)
    : bench ? [2, -90 - deficit * 0.5] : [0, -87]
  return {
    pelvis, a1: down ? 172 : 178, a2: down ? 170 : 180, neck: 178,
    hn: { fk: [4, 6] }, hf: { fk: [2, 4] }, fn: front, ff: back, kpn: [1, -0.3], kpf: [0.15, 1],
  }
}

// ---------- calf raises (ball of the foot on a step edge) ----------
const calfPose = (fa, bent = false) => {
  const f = ballAt([2, -18], fa)
  const pelvis = bent ? add(f.a, [-14, -84]) : add(f.a, [0, -LEG + 0.6])
  return {
    pelvis, a1: bent ? 168 : 180, a2: bent ? 172 : 180, neck: 180,
    hn: { w: [62, -122], ha: 180 }, hf: { w: [60, -118], ha: 180 },
    fn: f, ff: bent ? ballAt([-1, -18], fa) : { a: add(f.a, [-26, -30]), fa: fa - 30 }, kp: 'f',
  }
}

// ---------- glute bridge ----------
const bridgePose = (up, single = false) => {
  if (!up) return supine({ fn: flat(40), ff: single ? { a: [40, -58], fa: 120 } : flat(38) })
  const S = [-52, -13]
  const ang = 112
  const pelvis = at(S, ang, R.lum + R.tho)
  const sp = angOf(sub(S, pelvis))
  return supine({ pelvis, a1: sp, a2: sp, neck: -90, fn: flat(40), ff: single ? { a: at(pelvis, ang, LEG), fa: 130 } : flat(38) })
}
const hipThrust = (up) => {
  const S = [-46, -47]
  const pelvis = up ? at(S, 96, R.lum + R.tho) : [-8, -16]
  const sp = angOf(sub(S, pelvis))
  return {
    pelvis, a1: sp, a2: sp, neck: up ? -60 : -40, kp: [0, -1],
    hn: { fk: [up ? 96 : 110, up ? 60 : 70] }, hf: { fk: [up ? 94 : 108, up ? 58 : 68] }, ep: [0, -1],
    fn: flat(42), ff: up ? { a: at(pelvis, 96, LEG), fa: 120 } : { a: [40, -60], fa: 120 },
  }
}

// ---------- Nordic curl: knees on a pillow, ankles under the sofa ----------
const nordic = (ang, catchFloor = false) => {
  const knee = [0, -6]
  const pelvis = at(knee, ang, R.th)
  const S = at(pelvis, ang, R.lum + R.tho)
  const fwd = [Math.cos((ang * Math.PI) / 180) * -1, Math.sin((ang * Math.PI) / 180)]
  const chest = add(add(S, mul(fwd, -1)), mul(dir(ang), -16))
  const hands = catchFloor ? { hn: palm(S[0] + 22), hf: palm(S[0] + 19) } : { hn: { w: add(chest, [16, 4]) }, hf: { w: add(chest, [14, 6]) } }
  return { pelvis, a1: ang, a2: ang, neck: ang + 4, ...hands, fn: { a: [-46, -7], fa: 268 }, ff: { a: [-48, -7], fa: 268 }, kp: [0, 1], ep: 'b' }
}

// ---------- single-leg RDL ----------
const rdl = (down) => (down
  ? { pelvis: [-12, -91], a1: 98, a2: 96, neck: 100, hn: { fk: [0, 0] }, hf: { fk: [2, 0] }, fn: flat(0), ff: { a: at([-12, -91], 274, LEG), fa: 180 } }
  : stand({ fn: flat(0), ff: { a: [-16, -24], fa: 100 }, hn: { fk: [4, 4] }, hf: { fk: [2, 2] } }))

// ---------- step-up onto a chair (seat 45 cm) ----------
const stepUp = (phase) => {
  if (phase === 0) return { pelvis: [12, -84], a1: 168, a2: 166, neck: 172, hn: { fk: [-20, 10] }, hf: { fk: [25, 40] }, fn: flat(44, -45), ff: flat(-6) }
  if (phase === 1) return { pelvis: [40, -143], a1: 180, a2: 180, neck: 180, hn: { fk: [4, 6] }, hf: { fk: [2, 4] }, fn: flat(44, -45), ff: flat(38, -45) }
  return { pelvis: [40, -143], a1: 180, a2: 180, neck: 180, hn: { fk: [-30, 60] }, hf: { fk: [40, 120] }, fn: flat(44, -45), ff: { fk: [80, 0], fa: 100 } }
}

// ---------- running cycle (forward-facing, FK) ----------
// Leg phases: [thigh, shin, foot]
const LEGC = [
  [22, 8, 92], // contact, foot under the knee
  [6, -16, 90], // mid-stance
  [-22, -48, 40], // toe-off
  [-8, -112, 10], // heel recovery behind
  [38, -44, 70], // knee drives forward
  [58, 18, 92], // reach before contact
]
const ARMC = [
  [-38, 48], [-15, 70], [20, 105], [38, 125], [15, 100], [-20, 60],
]
const runCycle = ({ lean = 170, bob = [ -96, -93, -98, -101, -99, -97 ], amp = 1 } = {}) =>
  LEGC.map((ln, i) => {
    const lf = LEGC[(i + 3) % 6]
    const an = ARMC[(i + 3) % 6]
    const af = ARMC[i]
    const sc = (v) => v * amp
    return {
      pelvis: [0, bob[i]], a1: lean, a2: lean - 2, neck: lean + 6,
      fn: { fk: [sc(ln[0]), sc(ln[1])], fa: ln[2] }, ff: { fk: [sc(lf[0]), sc(lf[1])], fa: lf[2] },
      hn: { fk: [an[0], an[1]] }, hf: { fk: [af[0], af[1]] },
    }
  })

// ---------- inchworm (feet stay put, hands walk out to a push-up) ----------
const IW = pushupPoses({ toeX: 21 })
const inch = [
  stand(),
  { pelvis: [-8, -96], a1: 28, a2: 18, neck: 8, hn: palm(40), hf: palm(37), fn: flat(0), ff: flat(-3) },
  { pelvis: [2, -88], a1: 58, a2: 56, neck: 54, hn: palm(100), hf: palm(97), fn: ballAt([16, 0], 60), ff: ballAt([13, 0], 60) },
  IW.top,
  IW.bot,
]

// ---------- front-view helpers ----------
const fstand = (o = {}) => ({
  view: 'front', pelvis: [0, STAND_Y], a1: 180, a2: 180, neck: 180,
  hr: { fk: [8, 4] }, hl: { fk: [-8, -4] }, fr: { a: [12, -7] }, fl: { a: [-12, -7] }, ...o,
})

// top view, lying face down, head at the top of the picture
const ftop = (o = {}) => ({
  view: 'top', pelvis: [0, -98], a1: 180, a2: 180, neck: 180,
  hr: { w: [26, -40] }, hl: { w: [-26, -40] }, fr: { a: [10, -7] }, fl: { a: [-10, -7] }, ...o,
})


// ---------- glute focus ----------
const frogPose = (up) => {
  // soles together, knees out: seen from the side the feet sit close to the hips
  const feet = { fn: flat(30), ff: flat(28) }
  if (!up) return supine({ ...feet, kp: [0.3, -1] })
  const S = [-52, -13]
  const pelvis = at(S, 106, R.lum + R.tho)
  const sp = angOf(sub(S, pelvis))
  return supine({ pelvis, a1: sp, a2: sp, neck: -90, ...feet, kp: [0.3, -1] })
}
// donkey kick from all fours: knee stays bent 90°, sole pushes to the ceiling
const donkey = (lift) => (lift ? quad({ a1: 100, ff: { fk: [-lift, -lift - 90], fa: 270 - lift + 90 } }) : quad())
// side-lying leg raise, seen from the front: head at +x, legs to -x
const sideLie = (raise) => ({
  view: 'front', pelvis: [0, -11], a1: 92, a2: 92, neck: 94,
  hr: { w: [58, -14], ls: [1, 0.12] }, hl: { w: [30, -3] },
  fr: { a: [-91, -8] }, fl: raise ? { a: add([0, -20], mul(dir(-90 - raise), LEG)) } : { a: [-91, -17] },
  epr: [0, -1], epl: [1, 0], kpr: [0, -1], kpl: [0, -1],
})
// butterfly stretch, seen from the front: seated, soles together, knees out
const butterfly = (knees) => ({
  view: 'front', pelvis: [0, -14], a1: 180, a2: 180, neck: 180,
  fr: { a: [5, -6] }, fl: { a: [-5, -6] }, kpr: [1, knees], kpl: [-1, knees],
  hr: { w: [6, -10] }, hl: { w: [-6, -10] },
})

// =====================================================================

export const ANIMS = {
  squat: {
    cue: 'Hips back and down to parallel, heels down, chest up — 3 s down, 1 s pause, 1 s up',
    keys: [
      { p: stand({ hn: { fk: [10, 14] }, hf: { fk: [8, 12] } }), t: 1000, h: 400 },
      { p: { pelvis: legUp([0, -7], 146, -86), a1: 140, a2: 136, neck: 158, hn: { fk: [92, 92] }, hf: { fk: [90, 90] }, fn: flat(0), ff: flat(-4) }, t: 2600, h: 700 },
    ],
  },
  pistol: {
    cue: 'Sit down on one leg, the other leg straight out in front, hold the door frame lightly',
    props: [{ r: [86, -200, 6, 200], c: 'wall' }],
    keys: [
      { p: stand({ ff: { a: [34, -28], fa: 120 }, hn: { w: [86, -112], ha: 180 }, hf: { w: [86, -108], ha: 180 } }), t: 1200, h: 400 },
      { p: { pelvis: legUp([0, -7], 148, -76), a1: 132, a2: 128, neck: 150, hn: { w: [86, -62], ha: 180 }, hf: { w: [86, -58], ha: 180 }, fn: flat(0), ff: { a: [72, -22], fa: 110 } }, t: 2800, h: 500 },
    ],
  },
  pushup: {
    cue: 'Body in one straight line from head to heels, chest to a fist from the floor',
    keys: [{ p: PU.top, t: 1000, h: 300 }, { p: PU.bot, t: 1700, h: 300 }],
  },
  declinePushup: {
    cue: 'Feet up on the bed, body straight, lower your chest between your hands',
    props: [{ r: [-120, -46, 52, 46], c: 'box' }],
    keys: [{ p: DPU.top, t: 1000, h: 300 }, { p: DPU.bot, t: 1700, h: 300 }],
  },
  clapPushup: {
    cue: 'Lower under control, then push so hard your hands leave the floor — land soft',
    keys: [
      { p: PU.top, t: 450, h: 400 },
      { p: PU.bot, t: 1200, h: 150 },
      { p: (() => { const b = bodyLine(PU.toe.a, -84); return { ...PU.top, pelvis: b.pelvis, a1: b.a1, a2: b.a2, neck: b.a1 + 6, hn: { w: add(b.shoulder, [10, 44]) }, hf: { w: add(b.shoulder, [10, 44]) } } })(), t: 260, h: 80 },
    ],
  },
  archer: {
    view: 'front',
    cue: 'Seen from the front: hands wide, lower toward one hand while the other arm stays straight',
    keys: [
      { p: { view: 'front', pelvis: [0, -50], a1: 180, a2: 180, sp: 0.25, neck: 180, nk: 0.35, hr: palm(50), hl: palm(-50), noLegs: true, back: true }, t: 1000, h: 400 },
      { p: { view: 'front', pelvis: [30, -12], a1: 180, a2: 180, sp: 0.25, neck: 180, nk: 0.35, hr: palm(50), hl: palm(-50), epr: [0.6, -1], noLegs: true, back: true }, t: 1600, h: 300 },
      { p: { view: 'front', pelvis: [0, -50], a1: 180, a2: 180, sp: 0.25, neck: 180, nk: 0.35, hr: palm(50), hl: palm(-50), noLegs: true, back: true }, t: 1000, h: 400 },
      { p: { view: 'front', pelvis: [-30, -12], a1: 180, a2: 180, sp: 0.25, neck: 180, nk: 0.35, hr: palm(50), hl: palm(-50), epl: [-0.6, -1], noLegs: true, back: true }, t: 1600, h: 300 },
    ],
  },
  inclinePushup: {
    cue: 'Hands on a sturdy table or bed edge, body in one straight line, chest to the edge',
    props: [{ r: IPU.box, c: 'box' }],
    keys: [{ p: IPU.top, t: 1000, h: 300 }, { p: IPU.bot, t: 1700, h: 300 }],
  },
  kneePushup: {
    cue: 'Knees on the floor, straight line from knees to head, chest to a fist from the floor',
    keys: [{ p: KPU.top, t: 1000, h: 300 }, { p: KPU.bot, t: 1700, h: 300 }],
  },
  kneePlank: {
    cue: 'Forearms and knees down, straight line from knees to head, glutes and abs braced',
    keys: [{ p: kneePlankPose(0), t: 1600, h: 200 }, { p: kneePlankPose(-1.5), t: 1600, h: 200 }],
  },
  boxSquat: {
    cue: 'Sit back until you lightly touch the chair, don’t rest — stand straight back up',
    props: [{ r: [-68, -46, 44, 5], c: 'box' }, { r: [-66, -41, 4, 41], c: 'box' }, { r: [-30, -41, 4, 41], c: 'box' }],
    keys: [
      { p: stand({ hn: { fk: [10, 14] }, hf: { fk: [8, 12] } }), t: 1000, h: 400 },
      { p: { pelvis: legUp([0, -7], 158, -100), a1: 146, a2: 142, neck: 160, hn: { fk: [90, 90] }, hf: { fk: [88, 88] }, fn: flat(0), ff: flat(-4) }, t: 2000, h: 400 },
    ],
  },
  legRaiseBent: {
    cue: 'Hands under your hips, knees bent, lift until thighs are vertical, lower slowly',
    keys: [
      { p: supine({ hn: { w: [-4, -4], ha: 90 }, hf: { w: [-2, -4], ha: 90 }, fn: { fk: [96, 82], fa: 120 }, ff: { fk: [95, 81], fa: 120 } }), t: 2200, h: 200 },
      { p: supine({ hn: { w: [-4, -4], ha: 90 }, hf: { w: [-2, -4], ha: 90 }, fn: { fk: [178, 92], fa: 100 }, ff: { fk: [177, 91], fa: 100 } }), t: 1100, h: 300 },
    ],
  },
  pike: {
    cue: 'Hips high in an upside-down V, lower the top of your head toward the floor in front of your hands',
    keys: [{ p: pike.top, t: 1000, h: 300 }, { p: pike.bot, t: 1700, h: 300 }],
  },
  hspu: {
    cue: 'Back to the wall, lower your head to the floor over 5 seconds',
    props: [{ r: [-34, -230, 8, 230], c: 'wall' }],
    keys: [{ p: hspu.top, t: 1200, h: 500 }, { p: hspu.bot, t: 4800, h: 400 }],
  },
  dips: {
    cue: 'Hands on the chair edge behind you, lower until your elbows reach 90°, back close to the chair',
    props: [{ r: [-46, -46, 46, 5], c: 'box' }, { r: [-44, -41, 4, 41], c: 'box' }, { r: [-6, -41, 4, 41], c: 'box' }],
    keys: [{ p: dipPose(false, false), t: 1000, h: 300 }, { p: dipPose(true, false), t: 1700, h: 300 }],
  },
  dipsStraight: {
    cue: 'Legs straight, heels on the floor, lower to 90° at the elbows',
    props: [{ r: [-46, -46, 46, 5], c: 'box' }, { r: [-44, -41, 4, 41], c: 'box' }, { r: [-6, -41, 4, 41], c: 'box' }],
    keys: [{ p: dipPose(false, true), t: 1000, h: 300 }, { p: dipPose(true, true), t: 1700, h: 300 }],
  },
  tableRow: {
    cue: 'Under a sturdy table, body straight from knees to shoulders, pull your chest to the edge',
    props: [{ r: [44, -82, 110, 6], c: 'table' }, { r: [146, -76, 6, 76], c: 'table' }],
    keys: [{ p: ROWB.low, t: 1700, h: 300 }, { p: ROWB.high, t: 1000, h: 500 }],
  },
  tableRowStraight: {
    cue: 'Legs straight, heels on the floor, pull your chest to the table, lower over 3 s',
    props: [{ r: [44, -82, 110, 6], c: 'table' }, { r: [146, -76, 6, 76], c: 'table' }],
    keys: [{ p: ROWS.low, t: 2600, h: 300 }, { p: ROWS.high, t: 1000, h: 500 }],
  },
  towelRow: {
    cue: 'Towel round the door handles, door shut, lean back with a straight body and row your chest in',
    props: [{ r: [30, -205, 7, 205], c: 'wall' }],
    rope: { from: [28, -96] },
    keys: [{ p: towelRow.out, t: 1600, h: 300 }, { p: towelRow.in, t: 1000, h: 500 }],
  },
  curl: {
    cue: 'Stand on the towel, elbows pinned to your sides, curl hard against it',
    rope: { from: [2, -1] },
    keys: [{ p: curl(4), t: 1800, h: 200 }, { p: curl(90), t: 1500, h: 1200 }, { p: curl(140), t: 1300, h: 600 }],
  },
  ytw: {
    view: 'top',
    cue: 'Seen from above, lying face down: arms make a Y, then a T, then a W — thumbs up, shoulder blades squeezed',
    props: [{ r: [-90, -210, 180, 210], c: 'mat' }],
    keys: [
      { p: ftop(), t: 900, h: 300 },
      { p: ftop({ hr: { w: [52, -190] }, hl: { w: [-52, -190] } }), t: 1200, h: 900 },
      { p: ftop({ hr: { w: [80, -150] }, hl: { w: [-80, -150] } }), t: 1100, h: 900 },
      { p: ftop({ hr: { w: [40, -164] }, hl: { w: [-40, -164] }, epr: [1, 1], epl: [-1, 1] }), t: 1100, h: 900 },
    ],
  },
  snowAngel: {
    view: 'top',
    cue: 'Seen from above, lying face down: hover your arms and sweep them from your hips to overhead',
    props: [{ r: [-90, -210, 180, 210], c: 'mat' }],
    keys: [
      { p: ftop({ hr: { w: [30, -92] }, hl: { w: [-30, -92] } }), t: 1500, h: 300 },
      { p: ftop({ hr: { w: [82, -150] }, hl: { w: [-82, -150] } }), t: 1500 },
      { p: ftop({ hr: { w: [30, -205] }, hl: { w: [-30, -205] } }), t: 1500, h: 300 },
      { p: ftop({ hr: { w: [82, -150] }, hl: { w: [-82, -150] } }), t: 1500 },
    ],
  },
  superman: {
    cue: 'Face down, lift chest, arms and legs a few centimetres, squeeze your glutes, look at the floor',
    keys: [
      { p: prone(), t: 1300, h: 400 },
      { p: prone({ a1: 97, a2: 106, neck: 104, hn: { w: [114, -26], ha: 100 }, hf: { w: [111, -26], ha: 100 }, fn: { a: [-90, -22], fa: 205 }, ff: { a: [-88, -22], fa: 205 } }), t: 1300, h: 1500 },
    ],
  },
  plank: {
    cue: 'Elbows under shoulders, one straight line, squeeze glutes and brace your abs',
    keys: [{ p: plankPose(0), t: 1600, h: 200 }, { p: plankPose(-1.5), t: 1600, h: 200 }],
  },
  sidePlank: {
    view: 'front',
    cue: 'Seen from the front: forearm under the shoulder, feet stacked, hips lifted into one straight line',
    keys: [
      { p: { view: 'front', pelvis: [6, -36], a1: 108, a2: 108, neck: 104, hr: { w: [60, -3], ls: [1, 0.12] }, hl: { fk: [178, 180] }, fr: { a: [-84, -8] }, fl: { a: [-84, -24] }, epr: [-1, 0], kpr: [0, -1], kpl: [0, -1] }, t: 1500, h: 1600 },
      { p: { view: 'front', pelvis: [6, -30], a1: 104, a2: 108, neck: 104, hr: { w: [60, -3], ls: [1, 0.12] }, hl: { fk: [178, 180] }, fr: { a: [-84, -8] }, fl: { a: [-84, -24] }, epr: [-1, 0], kpr: [0, -1], kpl: [0, -1] }, t: 1500, h: 200 },
    ],
  },
  copenhagen: {
    view: 'front',
    cue: 'Seen from the front: top leg on a chair, forearm on the floor — lift your hips and bring the bottom leg up to meet the chair',
    props: [{ r: [-118, -46, 44, 5], c: 'box' }, { r: [-114, -41, 4, 41], c: 'box' }, { r: [-80, -41, 4, 41], c: 'box' }],
    keys: [
      { p: { view: 'front', pelvis: [2, -26], a1: 112, a2: 100, neck: 100, hr: { w: [60, -3], ls: [1, 0.12] }, hl: { fk: [178, 180] }, fl: { a: [-94, -54] }, fr: { a: [-84, -7] }, epr: [-1, 0], kpr: [0, 1], kpl: [0, -1] }, t: 1500, h: 400 },
      { p: { view: 'front', pelvis: [4, -52], a1: 94, a2: 92, neck: 96, hr: { w: [60, -3], ls: [1, 0.12] }, hl: { fk: [178, 180] }, fl: { a: [-94, -54] }, fr: { a: [-92, -36] }, epr: [-1, 0], kpr: [0, 1], kpl: [0, -1] }, t: 1500, h: 1600 },
    ],
  },
  deadbug: {
    cue: 'Lower back pressed down; slowly reach opposite arm and leg out, then switch',
    keys: [{ p: DB.start, t: 900, h: 300 }, { p: DB.a, t: 1800, h: 300 }, { p: DB.start, t: 1400, h: 300 }, { p: DB.b, t: 1800, h: 300 }],
  },
  hollow: {
    cue: 'Lower back glued down, arms and legs long and just off the floor',
    keys: [{ p: hollow(0), t: 1400, h: 200 }, { p: { ...hollow(0), pelvis: [0, -11.5] }, t: 1400, h: 200 }],
  },
  hollowRock: {
    cue: 'Hold the hollow shape and rock from shoulders to hips without bending',
    keys: [{ p: hollow(-9), t: 600 }, { p: hollow(9), t: 600 }],
  },
  legRaise: {
    cue: 'Hands under your hips, raise straight legs to vertical, lower over 3 s without touching the floor',
    keys: [{ p: legRaise(false), t: 2800, h: 200 }, { p: legRaise(true), t: 1100, h: 300 }],
  },
  vup: {
    cue: 'Lift arms and legs together to meet over your hips, lower under control',
    keys: [{ p: vup(false), t: 1300, h: 300 }, { p: vup(true), t: 900, h: 300 }],
  },
  birddog: {
    cue: 'On all fours, reach the opposite arm and leg long, hips level, hold 2 s',
    keys: [
      { p: quad(), t: 900, h: 300 },
      { p: quad({ hn: { fk: [96, 96], ha: 96 }, ff: { fk: [-84, -86], fa: 270 } }), t: 1200, h: 1500 },
      { p: quad(), t: 900, h: 300 },
      { p: quad({ hf: { fk: [96, 96], ha: 96 }, fn: { fk: [-84, -86], fa: 270 } }), t: 1200, h: 1500 },
    ],
  },
  catcow: {
    cue: 'Round your back up and drop your head, then let your belly sink and look up',
    keys: [
      { p: quad({ a1: 128, a2: 82, neck: 40 }), t: 1800, h: 600 },
      { p: quad({ a1: 84, a2: 124, neck: 140 }), t: 1800, h: 600 },
    ],
  },
  splitSquat: {
    cue: 'Long stance, drop the back knee straight down, drive up through the front heel',
    keys: [{ p: split({ down: false }), t: 1000, h: 300 }, { p: split({ down: true }), t: 1800, h: 300 }],
  },
  bulgarian: {
    cue: 'Back foot on a chair, drop straight down until the front thigh is parallel, torso slightly forward',
    props: [{ r: [-94, -45, 44, 5], c: 'box' }, { r: [-92, -40, 4, 40], c: 'box' }, { r: [-58, -40, 4, 40], c: 'box' }],
    keys: [{ p: split({ bench: true, down: false }), t: 1000, h: 300 }, { p: split({ bench: true, down: true }), t: 2600, h: 500 }],
  },
  deficitBulgarian: {
    cue: 'Front foot on a thick book, back foot on the chair — deeper range, same straight-down path',
    props: [{ r: [-94, -45, 44, 5], c: 'box' }, { r: [-92, -40, 4, 40], c: 'box' }, { r: [-58, -40, 4, 40], c: 'box' }, { r: [22, -5, 46, 5], c: 'book' }],
    keys: [{ p: split({ bench: true, deficit: 5, down: false }), t: 1000, h: 300 }, { p: split({ bench: true, deficit: 5, down: true }), t: 2600, h: 500 }],
  },
  cossack: {
    view: 'front',
    cue: 'Wide stance, sit deep into one hip, other leg straight with toes up — switch through the bottom',
    keys: [
      { p: fstand({ pelvis: [0, -86], fr: { a: [62, -7] }, fl: { a: [-62, -7] }, hr: { fk: [-30, -150] }, hl: { fk: [30, 150] } }), t: 1000, h: 300 },
      { p: fstand({ pelvis: [40, -38], a1: 178, a2: 176, fr: { a: [62, -7] }, fl: { a: [-62, -8], fa: 180 }, hr: { fk: [-30, -150] }, hl: { fk: [30, 150] }, kpr: [1, -0.4] }), t: 1800, h: 500 },
      { p: fstand({ pelvis: [0, -86], fr: { a: [62, -7] }, fl: { a: [-62, -7] }, hr: { fk: [-30, -150] }, hl: { fk: [30, 150] } }), t: 1500, h: 300 },
      { p: fstand({ pelvis: [-40, -38], a1: 182, a2: 184, fr: { a: [62, -8], fa: 180 }, fl: { a: [-62, -7] }, hr: { fk: [-30, -150] }, hl: { fk: [30, 150] }, kpl: [-1, -0.4] }), t: 1800, h: 500 },
    ],
  },
  wallSit: {
    cue: 'Back flat on the wall, thighs parallel, knees over ankles — hold',
    props: [{ r: [-30, -200, 8, 200], c: 'wall' }],
    keys: [
      { p: { pelvis: [-9, -53], a1: 180, a2: 180, neck: 180, hn: { w: [2, -84] }, hf: { w: [0, -86] }, fn: flat(37), ff: flat(34), ep: 'b' }, t: 1800 },
      { p: { pelvis: [-9, -53.5], a1: 180, a2: 180, neck: 181, hn: { w: [2, -85] }, hf: { w: [0, -87] }, fn: flat(37), ff: flat(34), ep: 'b' }, t: 1800 },
    ],
  },
  calf: {
    cue: 'Ball of one foot on the step edge: deep stretch at the bottom, rise high, squeeze 2 s at the top',
    props: [{ r: [-6, -18, 70, 18], c: 'box' }, { r: [66, -210, 7, 210], c: 'wall' }],
    keys: [{ p: calfPose(90), t: 900 }, { p: calfPose(50), t: 900, h: 1000 }, { p: calfPose(90), t: 900 }, { p: calfPose(116), t: 1300, h: 900 }],
  },
  calfBent: {
    cue: 'Knees bent, rise onto the balls of your feet — this works the soleus for running',
    props: [{ r: [-6, -18, 70, 18], c: 'box' }, { r: [66, -210, 7, 210], c: 'wall' }],
    keys: [{ p: calfPose(108, true), t: 1300, h: 300 }, { p: calfPose(55, true), t: 900, h: 800 }],
  },
  bridge: {
    cue: 'Feet flat, drive through your heels until knees, hips and shoulders line up — squeeze 2 s',
    keys: [{ p: bridgePose(false), t: 1300, h: 300 }, { p: bridgePose(true), t: 1000, h: 1500 }],
  },
  bridgeSL: {
    cue: 'One foot down, the other leg straight in line — drive the hips up through one heel',
    keys: [{ p: bridgePose(false, true), t: 1300, h: 300 }, { p: bridgePose(true, true), t: 1000, h: 1200 }],
  },
  hipThrust: {
    cue: 'Upper back on the sofa edge, drive the hips up until your body is flat like a table',
    props: [{ r: [-110, -40, 66, 40], c: 'box' }],
    keys: [{ p: hipThrust(false), t: 1300, h: 300 }, { p: hipThrust(true), t: 1000, h: 1200 }],
  },
  nordic: {
    cue: 'Ankles anchored, straight line knees to head, lower as slowly as you can, catch, push back up',
    props: [{ r: [-92, -40, 40, 40], c: 'box' }],
    keys: [
      { p: nordic(180), t: 1300, h: 500 },
      { p: nordic(140), t: 2600 },
      { p: nordic(116, true), t: 1300, h: 300 },
    ],
  },
  rdl: {
    cue: 'Soft standing knee, hinge at the hip, back leg rises in line with your back',
    keys: [{ p: rdl(false), t: 1300, h: 300 }, { p: rdl(true), t: 2000, h: 500 }],
  },
  stepUp: {
    cue: 'Whole foot on the chair, drive through that heel to stand tall, lower slowly',
    props: [{ r: [22, -45, 48, 5], c: 'box' }, { r: [24, -40, 4, 40], c: 'box' }, { r: [64, -40, 4, 40], c: 'box' }],
    keys: [{ p: stepUp(0), t: 2200, h: 300 }, { p: stepUp(1), t: 1300, h: 400 }],
  },
  stepUpDrive: {
    cue: 'Drive up explosively and bring the back knee up high',
    props: [{ r: [22, -45, 48, 5], c: 'box' }, { r: [24, -40, 4, 40], c: 'box' }, { r: [64, -40, 4, 40], c: 'box' }],
    keys: [{ p: stepUp(0), t: 1400, h: 300 }, { p: stepUp(2), t: 600, h: 500 }],
  },
  balance: {
    cue: 'Stand on one leg, soft knee, hips level, stay tall',
    keys: [
      { p: stand({ pelvis: [-1, STAND_Y + 1], a1: 179, a2: 178, ff: { a: [-6, -40], fa: 70 }, hn: { fk: [40, 50] }, hf: { fk: [-35, -20] } }), t: 1500 },
      { p: stand({ pelvis: [1, STAND_Y + 1], a1: 181, a2: 182, ff: { a: [-4, -40], fa: 70 }, hn: { fk: [36, 46] }, hf: { fk: [-38, -24] } }), t: 1500 },
    ],
  },
  legSwing: {
    cue: 'Hold a wall, swing the free leg forward and back, relaxed and controlled',
    props: [{ r: [-60, -200, 6, 200], c: 'wall' }],
    keys: [
      { p: stand({ ff: { a: at([0, STAND_Y], 55, LEG), fa: 140 }, hf: { w: [-58, -120], ha: -90 }, hn: { w: [-56, -118], ha: -90 } }), t: 700 },
      { p: stand({ ff: { a: at([0, STAND_Y], -40, LEG), fa: 40 }, hf: { w: [-58, -120], ha: -90 }, hn: { w: [-56, -118], ha: -90 } }), t: 700 },
    ],
  },
  pogo: {
    cue: 'Quick springy hops off the balls of your feet, knees nearly straight',
    linear: false,
    keys: [
      { p: stand({ pelvis: [0, STAND_Y + 4], fn: ballAt([12, 0], 70), ff: ballAt([8, 0], 70) }), t: 230 },
      { p: stand({ pelvis: [0, STAND_Y - 12], fn: { a: [2, -19], fa: 40 }, ff: { a: [-2, -19], fa: 40 } }), t: 230 },
    ],
  },
  squatJump: {
    cue: 'Load the hips, explode up with your arms, land soft and quiet back into the squat',
    keys: [
      { p: { pelvis: legUp([0, -7], 146, -86), a1: 140, a2: 136, neck: 158, hn: { fk: [-40, -30] }, hf: { fk: [-38, -28] }, fn: flat(0), ff: flat(-4) }, t: 900, h: 300 },
      { p: stand({ pelvis: [0, STAND_Y - 6], fn: ballAt([10, 0], 45), ff: ballAt([6, 0], 45), hn: { fk: [160, 170] }, hf: { fk: [158, 168] } }), t: 260 },
      { p: stand({ pelvis: [0, STAND_Y - 42], fn: { a: [2, -44], fa: 50 }, ff: { a: [-2, -44], fa: 50 }, hn: { fk: [170, 175] }, hf: { fk: [168, 173] } }), t: 280 },
      { p: { pelvis: legUp([0, -7], 160, -120), a1: 160, a2: 158, neck: 170, hn: { fk: [60, 70] }, hf: { fk: [58, 68] }, fn: flat(0), ff: flat(-4) }, t: 300 },
    ],
  },
  tuckJump: {
    cue: 'Jump straight up and pull both knees to your chest, land soft',
    keys: [
      { p: { pelvis: legUp([0, -7], 160, -120), a1: 158, a2: 156, neck: 168, hn: { fk: [-30, -20] }, hf: { fk: [-28, -18] }, fn: flat(0), ff: flat(-4) }, t: 700, h: 200 },
      { p: stand({ pelvis: [0, STAND_Y - 8], fn: ballAt([10, 0], 45), ff: ballAt([6, 0], 45), hn: { fk: [150, 160] }, hf: { fk: [148, 158] } }), t: 220 },
      { p: { pelvis: [0, -150], a1: 172, a2: 168, neck: 176, fn: { fk: [100, -10], fa: 60 }, ff: { fk: [98, -12], fa: 60 }, hn: { fk: [70, 140] }, hf: { fk: [68, 138] } }, t: 260 },
      { p: { pelvis: legUp([0, -7], 160, -120), a1: 158, a2: 156, neck: 168, hn: { fk: [60, 70] }, hf: { fk: [58, 68] }, fn: flat(0), ff: flat(-4) }, t: 300 },
    ],
  },
  splitJump: {
    cue: 'From a lunge, jump and switch legs in the air, land softly in the other lunge',
    keys: [
      { p: { ...split({ down: true }), hn: { fk: [-40, -20] }, hf: { fk: [50, 80] } }, t: 400, h: 250 },
      { p: { pelvis: [0, -124], a1: 178, a2: 178, neck: 180, fn: { fk: [20, -30], fa: 60 }, ff: { fk: [-10, -50], fa: 60 }, hn: { fk: [0, 30] }, hf: { fk: [0, 30] } }, t: 280 },
      { p: { ...split({ down: true }), fn: split({ down: true }).ff, ff: split({ down: true }).fn, kpn: [0.15, 1], kpf: [1, -0.3], hn: { fk: [50, 80] }, hf: { fk: [-40, -20] } }, t: 300, h: 250 },
      { p: { pelvis: [0, -124], a1: 178, a2: 178, neck: 180, fn: { fk: [-10, -50], fa: 60 }, ff: { fk: [20, -30], fa: 60 }, hn: { fk: [0, 30] }, hf: { fk: [0, 30] } }, t: 280 },
    ],
  },
  broadJump: {
    cue: 'Swing your arms back, jump forward as far as you can, land on both feet and hold',
    keys: [
      { p: { dx: -70, op: 1, pelvis: legUp([0, -7], 150, -90), a1: 128, a2: 124, neck: 148, hn: { fk: [-60, -50] }, hf: { fk: [-58, -48] }, fn: flat(0), ff: flat(-4) }, t: 400, h: 400 },
      { p: { dx: -60, op: 1, pelvis: [10, -92], a1: 140, a2: 138, neck: 150, fn: ballAt([22, 0], 40), ff: ballAt([18, 0], 40), hn: { fk: [130, 150] }, hf: { fk: [128, 148] } }, t: 260 },
      { p: { dx: 0, op: 1, pelvis: [0, -98], a1: 160, a2: 158, neck: 168, fn: { fk: [70, 20], fa: 100 }, ff: { fk: [68, 18], fa: 100 }, hn: { fk: [110, 120] }, hf: { fk: [108, 118] } }, t: 330 },
      { p: { dx: 70, op: 1, pelvis: legUp([0, -7], 150, -95), a1: 138, a2: 134, neck: 150, hn: { fk: [80, 90] }, hf: { fk: [78, 88] }, fn: flat(0), ff: flat(-4) }, t: 330, h: 700 },
      { p: { dx: 70, op: 0, pelvis: legUp([0, -7], 150, -95), a1: 138, a2: 134, neck: 150, hn: { fk: [80, 90] }, hf: { fk: [78, 88] }, fn: flat(0), ff: flat(-4) }, t: 200 },
      { p: { dx: -70, op: 0, pelvis: [0, STAND_Y], a1: 180, a2: 180, neck: 180, hn: { fk: [6, 4] }, hf: { fk: [2, 0] }, fn: flat(0), ff: flat(-4) }, t: 10 },
      { p: { dx: -70, op: 1, pelvis: [0, STAND_Y], a1: 180, a2: 180, neck: 180, hn: { fk: [6, 4] }, hf: { fk: [2, 0] }, fn: flat(0), ff: flat(-4) }, t: 250, h: 200 },
    ],
  },
  lateralBound: {
    view: 'front',
    cue: 'Push off one leg sideways, land on the other, stick it with the knee over the toes',
    keys: [
      { p: fstand({ dx: -50, pelvis: [0, -84], a1: 172, a2: 170, fr: { a: [16, -40] }, fl: { a: [-6, -7] }, hr: { fk: [30, 40] }, hl: { fk: [-50, -40] }, kpl: [-0.3, -1] }), t: 400, h: 600 },
      { p: fstand({ dx: 0, pelvis: [0, -118], a1: 160, a2: 158, fr: { a: [40, -40] }, fl: { a: [-40, -30] }, hr: { fk: [110, 130] }, hl: { fk: [-60, -40] } }), t: 320 },
      { p: fstand({ dx: 50, pelvis: [0, -84], a1: 188, a2: 190, fr: { a: [6, -7] }, fl: { a: [-16, -40] }, hr: { fk: [50, 40] }, hl: { fk: [-30, -40] }, kpr: [0.3, -1] }), t: 320, h: 600 },
      { p: fstand({ dx: 0, pelvis: [0, -118], a1: 200, a2: 202, fr: { a: [40, -30] }, fl: { a: [-40, -40] }, hr: { fk: [60, 40] }, hl: { fk: [-110, -130] } }), t: 320 },
    ],
  },
  jog: { cue: 'Easy, relaxed stride — you can still talk', linear: true, keys: runCycle({ lean: 172, amp: 0.75 }).map((p) => ({ p, t: 140 })) },
  sprint: { cue: 'Lean forward, push the ground back hard, drive knees and arms', linear: true, keys: runCycle({ lean: 162, amp: 1 }).map((p) => ({ p, t: 110 })) },
  jogInPlace: {
    cue: 'Light, quick steps on the balls of your feet',
    keys: [
      { p: stand({ pelvis: [0, STAND_Y + 3], fn: ballAt([12, 0], 75), ff: { fk: [40, -30], fa: 70 }, hn: { fk: [30, 110] }, hf: { fk: [-25, 70] } }), t: 260 },
      { p: stand({ pelvis: [0, STAND_Y + 3], ff: ballAt([8, 0], 75), fn: { fk: [40, -30], fa: 70 }, hn: { fk: [-25, 70] }, hf: { fk: [30, 110] } }), t: 260 },
    ],
  },
  askip: {
    cue: 'Skip with the knee driving up to hip height, toes up, punchy contacts under the hips',
    keys: [
      { p: stand({ pelvis: [0, STAND_Y - 4], fn: { fk: [92, 0], fa: 90 }, ff: ballAt([0, 0], 70), hn: { fk: [-40, 40] }, hf: { fk: [50, 130] } }), t: 280, h: 80 },
      { p: stand({ pelvis: [0, STAND_Y + 2], fn: ballAt([6, 0], 75), ff: { fk: [10, -20], fa: 70 } }), t: 220 },
      { p: stand({ pelvis: [0, STAND_Y - 4], ff: { fk: [92, 0], fa: 90 }, fn: ballAt([0, 0], 70), hf: { fk: [-40, 40] }, hn: { fk: [50, 130] } }), t: 280, h: 80 },
      { p: stand({ pelvis: [0, STAND_Y + 2], ff: ballAt([6, 0], 75), fn: { fk: [10, -20], fa: 70 } }), t: 220 },
    ],
  },
  inchworm: {
    cue: 'Hinge down to the floor, walk your hands out to a push-up, do one, walk back and stand',
    keys: [
      { p: inch[0], t: 1000, h: 300 },
      { p: inch[1], t: 1300, h: 200 },
      { p: inch[2], t: 900 },
      { p: inch[3], t: 900, h: 200 },
      { p: inch[4], t: 1100, h: 150 },
      { p: inch[3], t: 800, h: 200 },
      { p: inch[2], t: 900 },
      { p: inch[1], t: 900, h: 200 },
    ],
  },
  breathe: {
    cue: 'Breathe in and let the pelvic floor soften; breathe out, gently lift and squeeze',
    keys: [
      { p: { ...supine(), pulse: 0 }, t: 2400, h: 300 },
      { p: { ...supine(), pulse: 1 }, t: 2400, h: 300 },
    ],
  },
  frogPump: {
    cue: 'Soles together, knees out, heels near your hips — squeeze the glutes to push the hips up',
    keys: [{ p: frogPose(false), t: 700, h: 150 }, { p: frogPose(true), t: 600, h: 500 }],
  },
  donkeyKick: {
    cue: 'Knee bent 90°, push the sole of your foot to the ceiling until the thigh is level with your back',
    keys: [{ p: donkey(0), t: 900, h: 200 }, { p: donkey(90), t: 900, h: 900 }],
  },
  sideLeg: {
    view: 'front',
    cue: 'Lying on your side, hips stacked — lift the straight top leg to about 45°, toes facing forward',
    keys: [{ p: sideLie(0), t: 1100, h: 300 }, { p: sideLie(38), t: 1100, h: 900 }],
  },
  curtsy: {
    cue: 'Side view: step back and across behind your front leg, drop the back knee straight down, drive up through the front heel',
    keys: [{ p: split({ down: false }), t: 1000, h: 300 }, { p: split({ down: true }), t: 1800, h: 400 }],
  },
  butterfly: {
    view: 'front',
    cue: 'Soles together, sit tall, let the knees drop out — gently flutter, then hold',
    keys: [{ p: butterfly(-0.6), t: 1000, h: 300 }, { p: butterfly(0.15), t: 1000, h: 1200 }],
  },
  shuttle: { view: 'diagram', cue: '5 m one way, 10 m back, 5 m through the middle — stay low on every turn', keys: [{ p: {}, t: 4200 }] },
}

// Turn exercise name + library id into the most exact animation
const RULES = [
  [/frog pump/, 'frogPump'], [/donkey/, 'donkeyKick'], [/side-lying/, 'sideLeg'], [/curtsy/, 'curtsy'], [/butterfly|flexibility|pigeon/, 'butterfly'],
  [/nordic/, 'nordic'], [/plank on knees/, 'kneePlank'], [/incline pike/, 'pike'], [/incline push/, 'inclinePushup'], [/knee push|on knees/, 'kneePushup'],
  [/box squat/, 'boxSquat'], [/leg raise, knees bent/, 'legRaiseBent'], [/one-arm assisted/, 'tableRowStraight'], [/bird dog|bear crawl/, 'birddog'], [/drill|a-skip/, 'askip'],
  [/decline/, 'declinePushup'], [/clap/, 'clapPushup'], [/archer/, 'archer'], [/handstand/, 'hspu'], [/pike/, 'pike'],
  [/(legs straight|feet elevated)/, (lib) => (lib === 'dips' ? 'dipsStraight' : lib === 'tableRow' ? 'tableRowStraight' : null)],
  [/deficit bulgarian/, 'deficitBulgarian'], [/bulgarian/, 'bulgarian'], [/split squat jump|split-squat jump/, 'splitJump'], [/split squat/, 'splitSquat'],
  [/shrimp|pistol/, 'pistol'], [/hip thrust/, 'hipThrust'], [/single-leg (glute )?bridge|single-leg bridge/, 'bridgeSL'],
  [/tuck jump/, 'tuckJump'], [/broad jump/, 'broadJump'], [/squat jump/, 'squatJump'], [/lateral bound/, 'lateralBound'],
  [/copenhagen/, 'copenhagen'], [/side plank/, 'sidePlank'], [/plank/, 'plank'],
  [/dead bug/, 'deadbug'], [/hollow rock/, 'hollowRock'], [/hollow/, 'hollow'], [/v-up/, 'vup'], [/leg raise/, 'legRaise'],
  [/towel door row/, 'towelRow'], [/table row|underhand/, 'tableRow'],
  [/y-t-w/, 'ytw'], [/snow angel/, 'snowAngel'], [/curl/, 'curl'], [/superman|back extension/, 'superman'],
  [/wall sit/, 'wallSit'], [/bent-knee calf/, 'calfBent'], [/calf/, 'calf'], [/rdl|romanian/, 'rdl'],
  [/explosive step-up/, 'stepUpDrive'], [/step-up/, 'stepUp'], [/balance/, 'balance'], [/leg swing/, 'legSwing'], [/pogo/, 'pogo'],
  [/cossack/, 'cossack'], [/shuttle/, 'shuttle'], [/sprint|flying/, 'sprint'],
  [/jog in place|skipping/, 'jogInPlace'], [/interval|4×4|repeated|zone 2|run/, 'jog'],
  [/cat-cow|mobility/, 'catcow'], [/pelvic|breath/, 'breathe'], [/inchworm/, 'inchworm'],
  [/squat/, 'squat'], [/push-up/, 'pushup'], [/dip/, 'dips'],
]
const BY_LIB = {
  pushup: 'pushup', pike: 'pike', dips: 'dips', tableRow: 'tableRow', towelRow: 'towelRow', ytw: 'ytw', snowAngel: 'snowAngel',
  towelCurl: 'curl', superman: 'superman', plank: 'plank', hollow: 'deadbug', legRaise: 'legRaise', birdDog: 'birddog',
  squat: 'squat', splitSquat: 'splitSquat', cossack: 'cossack', wallSit: 'wallSit', calf: 'calf', bridge: 'bridge', nordic: 'nordic',
  sldl: 'rdl', stepUp: 'stepUp', copenhagen: 'copenhagen', balance: 'balance', pogo: 'pogo', jumps: 'squatJump', lateralBound: 'lateralBound',
  curtsy: 'curtsy', sideLeg: 'sideLeg', frogPump: 'frogPump', donkeyKick: 'donkeyKick', flexibility: 'butterfly',
  drills: 'askip', sprint: 'sprint', shuttle: 'shuttle', intervals: 'jog', zone2: 'jog', mobility: 'catcow', pelvic: 'breathe', pelvicRelax: 'breathe',
}

export function pickAnim(lib, name = '') {
  const n = name.toLowerCase()
  for (const [re, v] of RULES) {
    if (re.test(n)) {
      const id = typeof v === 'function' ? v(lib) : v
      if (id) return id
    }
  }
  return BY_LIB[lib] || null
}

// keep tooling quiet about helpers only used in some builds
void dir; void len; void R
