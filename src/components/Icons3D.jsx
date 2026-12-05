import { useId } from 'react'

// Glossy "clay" 3D icons drawn in SVG.
// Each icon: gradient body + soft drop shadow + specular highlight.
// Usage: <Icon3D name="sun" size={40} />

function useIds() {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (k) => `i${raw}${k}`
}

function Shadow({ id }) {
  return (
    <filter id={id} x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="3" stdDeviation="2.6" floodColor="#000" floodOpacity="0.45" />
    </filter>
  )
}

// Radial gradient that reads as a lit 3D surface (light from top-left)
function Ball({ id, c }) {
  return (
    <radialGradient id={id} cx="35%" cy="28%" r="80%">
      <stop offset="0" stopColor={c[0]} />
      <stop offset="0.55" stopColor={c[1]} />
      <stop offset="1" stopColor={c[2]} />
    </radialGradient>
  )
}

function Lin({ id, c, x2 = 0, y2 = 1 }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      {c.map((col, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={col} />)}
    </linearGradient>
  )
}

const Gloss = ({ cx, cy, rx, ry, o = 0.55, rot = -20 }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity={o} transform={`rotate(${rot} ${cx} ${cy})`} />
)

const ICONS = {
  sun: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('b')} c={['#fff3a6', '#ffbe1a', '#e86a00']} />
        <Lin id={u('r')} c={['#ffd23f', '#ff8a00']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        {Array.from({ length: 8 }).map((_, k) => (
          <rect key={k} x="29" y="3" width="6" height="12" rx="3" fill={`url(#${u('r')})`} transform={`rotate(${k * 45} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="15" fill={`url(#${u('b')})`} />
      </g>
      <Gloss cx={27} cy={25} rx={6} ry={3.5} />
    </>
  ),
  bell: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('b')} c={['#fff3b0', '#facc15', '#ca8a04']} />
        <Lin id={u('k')} c={['#fde68a', '#b45309']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <circle cx="32" cy="10" r="4" fill={`url(#${u('k')})`} />
        <path d="M32 11c-10 0-16 8-16 17v9l-5 8c-1 2 0 4 2 4h38c2 0 3-2 2-4l-5-8v-9c0-9-6-17-16-17z" fill={`url(#${u('b')})`} />
        <path d="M25 50a7 7 0 0 0 14 0z" fill={`url(#${u('k')})`} />
      </g>
      <Gloss cx={25} cy={22} rx={4} ry={8} o={0.5} rot={20} />
    </>
  ),
  calendar: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('p')} c={['#ffffff', '#dfe5ee', '#b8c2cf']} />
        <Lin id={u('t')} c={['#ff8a8a', '#ef4444', '#b91c1c']} />
        <Lin id={u('k')} c={['#e4e9f0', '#8b95a3']} x2={1} y2={0} />
        <clipPath id={u('c')}><rect x="9" y="13" width="46" height="44" rx="10" /></clipPath>
      </defs>
      <g filter={`url(#${u('s')})`}>
        <rect x="9" y="13" width="46" height="44" rx="10" fill={`url(#${u('p')})`} />
        <rect x="9" y="13" width="46" height="15" fill={`url(#${u('t')})`} clipPath={`url(#${u('c')})`} />
        <text x="32" y="51" textAnchor="middle" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="22" fill="#1f2937">12</text>
        <rect x="19" y="7" width="6" height="13" rx="3" fill={`url(#${u('k')})`} />
        <rect x="39" y="7" width="6" height="13" rx="3" fill={`url(#${u('k')})`} />
      </g>
      <Gloss cx={21} cy={17} rx={8} ry={2.2} o={0.45} rot={0} />
    </>
  ),
  dumbbell: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('bar')} c={['#f3f5f8', '#9aa4b1', '#5b6573']} />
        <Lin id={u('pl')} c={['#efffb0', '#b7f02a', '#6a9a00']} />
        <Lin id={u('pl2')} c={['#d9ff7a', '#8fcf10', '#4f7700']} />
      </defs>
      <g filter={`url(#${u('s')})`} transform="rotate(-25 32 32)">
        <rect x="12" y="29" width="40" height="7" rx="3.5" fill={`url(#${u('bar')})`} />
        <rect x="5" y="17" width="9" height="31" rx="4.5" fill={`url(#${u('pl')})`} />
        <rect x="13" y="21" width="6" height="23" rx="3" fill={`url(#${u('pl2')})`} />
        <rect x="50" y="17" width="9" height="31" rx="4.5" fill={`url(#${u('pl')})`} />
        <rect x="45" y="21" width="6" height="23" rx="3" fill={`url(#${u('pl2')})`} />
        <rect x="7" y="20" width="3" height="18" rx="1.5" fill="#fff" opacity="0.6" />
        <rect x="52" y="20" width="3" height="18" rx="1.5" fill="#fff" opacity="0.6" />
        <rect x="21" y="30" width="22" height="2" rx="1" fill="#fff" opacity="0.7" />
      </g>
    </>
  ),
  chart: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('a')} c={['#a7e8ff', '#38bdf8', '#0369a1']} />
        <Lin id={u('b')} c={['#c4b5fd', '#8b5cf6', '#5b21b6']} />
        <Lin id={u('c')} c={['#efffb0', '#b7f02a', '#5f8f00']} />
        <Lin id={u('base')} c={['#4b5563', '#1f2937']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <rect x="7" y="50" width="50" height="7" rx="3.5" fill={`url(#${u('base')})`} />
        <rect x="11" y="34" width="11" height="18" rx="4" fill={`url(#${u('a')})`} />
        <rect x="26.5" y="23" width="11" height="29" rx="4" fill={`url(#${u('b')})`} />
        <rect x="42" y="9" width="11" height="43" rx="4" fill={`url(#${u('c')})`} />
      </g>
      <rect x="13" y="36" width="3" height="12" rx="1.5" fill="#fff" opacity="0.55" />
      <rect x="28.5" y="25" width="3" height="22" rx="1.5" fill="#fff" opacity="0.5" />
      <rect x="44" y="11" width="3" height="35" rx="1.5" fill="#fff" opacity="0.6" />
    </>
  ),
  help: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('b')} c={['#bfe9ff', '#3b9cff', '#1746b8']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <circle cx="32" cy="31" r="23" fill={`url(#${u('b')})`} />
        <text x="32" y="42" textAnchor="middle" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="32" fill="#fff">?</text>
      </g>
      <Gloss cx={24} cy={19} rx={9} ry={4.5} o={0.5} />
    </>
  ),
  gear: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('b')} c={['#e6ebf2', '#9aa7b8', '#4b5768']} />
        <Ball id={u('h')} c={['#2a3240', '#161b23', '#0b0e13']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <path d="M50.0,26.6 L55.7,27.2 L55.7,34.8 L50.0,35.4 L47.8,40.6 L51.5,45.1 L46.1,50.5 L41.6,46.8 L36.4,49.0 L35.8,54.7 L28.2,54.7 L27.6,49.0 L22.4,46.8 L17.9,50.5 L12.5,45.1 L16.2,40.6 L14.0,35.4 L8.3,34.8 L8.3,27.2 L14.0,26.6 L16.2,21.4 L12.5,16.9 L17.9,11.5 L22.4,15.2 L27.6,13.0 L28.2,7.3 L35.8,7.3 L36.4,13.0 L41.6,15.2 L46.1,11.5 L51.5,16.9 L47.8,21.4 Z" fill={`url(#${u('b')})`} />
        <circle cx="32" cy="31" r="8" fill={`url(#${u('h')})`} />
      </g>
      <Gloss cx={24} cy={18} rx={8} ry={4} o={0.5} />
    </>
  ),
  trash: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('b')} c={['#ffb3b3', '#ff5c5c', '#c42b2b']} />
        <Lin id={u('l')} c={['#ffd0d0', '#e04444']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <rect x="24" y="8" width="16" height="6" rx="3" fill={`url(#${u('l')})`} />
        <rect x="12" y="13" width="40" height="7" rx="3.5" fill={`url(#${u('l')})`} />
        <path d="M16 22h32l-3 30a5 5 0 0 1-5 4.5H24a5 5 0 0 1-5-4.5z" fill={`url(#${u('b')})`} />
        <path d="M26 28v20M32 28v20M38 28v20" stroke="rgba(255,255,255,.55)" strokeWidth="3" strokeLinecap="round" />
      </g>
      <Gloss cx={23} cy={30} rx={3} ry={8} o={0.4} />
    </>
  ),
  bolt: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('b')} c={['#fff7a8', '#ffd400', '#ff9500']} x2={0.6} y2={1} />
        <Lin id={u('e')} c={['#ffb000', '#c85a00']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <path d="M38 4 L14 36 H29 L24 60 L50 26 H35 Z" fill={`url(#${u('e')})`} transform="translate(1.5 2)" />
        <path d="M38 4 L14 36 H29 L24 60 L50 26 H35 Z" fill={`url(#${u('b')})`} />
      </g>
      <path d="M35 10 L20 32 H26" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.7" />
    </>
  ),
  stopwatch: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('rim')} c={['#f8fafc', '#a8b3c1', '#4b5563']} />
        <Ball id={u('face')} c={['#ffffff', '#eef2f6', '#c9d2dc']} />
        <Lin id={u('btn')} c={['#efffb0', '#9bd11a']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <rect x="27" y="4" width="10" height="7" rx="3" fill={`url(#${u('btn')})`} />
        <rect x="30" y="9" width="4" height="6" fill="#7c8794" />
        <circle cx="32" cy="36" r="23" fill={`url(#${u('rim')})`} />
        <circle cx="32" cy="36" r="18" fill={`url(#${u('face')})`} />
        <path d="M32 36 L32 23" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 36 L41 41" stroke="#7cc400" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="36" r="3" fill="#1f2937" />
      </g>
      <Gloss cx={23} cy={24} rx={7} ry={3.5} o={0.6} />
    </>
  ),
  book: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('c')} c={['#93c5fd', '#3b82f6', '#1e3a8a']} x2={1} y2={1} />
        <Lin id={u('p')} c={['#fffdf5', '#e7dfc8']} x2={1} y2={0} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <path d="M14 12 h32 a6 6 0 0 1 6 6 v34 a4 4 0 0 1 -4 4 h-32 z" fill={`url(#${u('p')})`} />
        <path d="M12 10 h32 a6 6 0 0 1 6 6 v32 a4 4 0 0 1 -4 4 h-30 a4 4 0 0 1 -4 -4 z" fill={`url(#${u('c')})`} />
        <rect x="12" y="10" width="7" height="42" rx="3" fill="#1e3a8a" opacity="0.55" />
        <rect x="24" y="20" width="18" height="4" rx="2" fill="#fff" opacity="0.85" />
        <rect x="24" y="28" width="12" height="3" rx="1.5" fill="#fff" opacity="0.55" />
      </g>
      <Gloss cx={34} cy={14} rx={9} ry={2} o={0.45} rot={0} />
    </>
  ),
  target: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('r')} c={['#ffb4b4', '#ef4444', '#991b1b']} />
        <Ball id={u('w')} c={['#ffffff', '#eef1f5', '#c5ccd6']} />
        <Lin id={u('a')} c={['#fde68a', '#f59e0b']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <circle cx="30" cy="34" r="23" fill={`url(#${u('r')})`} />
        <circle cx="30" cy="34" r="16" fill={`url(#${u('w')})`} />
        <circle cx="30" cy="34" r="9" fill={`url(#${u('r')})`} />
        <path d="M30 34 L54 10" stroke={`url(#${u('a')})`} strokeWidth="4" strokeLinecap="round" />
        <path d="M50 8 L58 6 L56 14 Z" fill="#22c55e" />
      </g>
      <Gloss cx={21} cy={21} rx={7} ry={3.5} o={0.5} />
    </>
  ),
  football: (u) => {
    const pent = (cx, cy, r, rot = -90) =>
      Array.from({ length: 5 }).map((_, k) => {
        const a = ((rot + k * 72) * Math.PI) / 180
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
      }).join(' ')
    const outer = Array.from({ length: 5 }).map((_, k) => {
      const a = ((-90 + 36 + k * 72) * Math.PI) / 180
      return [32 + 21 * Math.cos(a), 32 + 21 * Math.sin(a), -90 + 36 + k * 72 + 180]
    })
    return (
      <>
        <defs>
          <Shadow id={u('s')} />
          <Ball id={u('b')} c={['#ffffff', '#eef1f5', '#9aa4b1']} />
          <Ball id={u('k')} c={['#4b5563', '#111827', '#000']} />
          <clipPath id={u('c')}><circle cx="32" cy="32" r="24" /></clipPath>
        </defs>
        <g filter={`url(#${u('s')})`}>
          <circle cx="32" cy="32" r="24" fill={`url(#${u('b')})`} />
          <g clipPath={`url(#${u('c')})`} stroke="#6b7280" strokeWidth="1.2" fill={`url(#${u('k')})`}>
            <polygon points={pent(32, 32, 8.5)} />
            {outer.map(([x, y, r], k) => <polygon key={k} points={pent(x, y, 8, r)} />)}
          </g>
        </g>
        <Gloss cx={23} cy={20} rx={8} ry={4} o={0.6} />
      </>
    )
  },
  heart: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('b')} c={['#ffc2d1', '#ff4d7d', '#b0123f']} />
      </defs>
      <path filter={`url(#${u('s')})`} d="M32 56 C12 42 5 31 9 21 C13 11 26 9 32 19 C38 9 51 11 55 21 C59 31 52 42 32 56 Z" fill={`url(#${u('b')})`} />
      <Gloss cx={20} cy={21} rx={6} ry={3.5} o={0.65} rot={-35} />
      <path d="M17 33 h8 l3 -6 l4 12 l3 -6 h12" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.9" />
    </>
  ),
  bowl: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('b')} c={['#ffb36b', '#ea580c', '#9a3412']} />
        <Ball id={u('r')} c={['#ffffff', '#f5f1e6', '#d6cdb5']} />
        <Lin id={u('l')} c={['#86efac', '#16a34a']} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <ellipse cx="32" cy="30" rx="22" ry="11" fill={`url(#${u('r')})`} />
        <circle cx="25" cy="24" r="6" fill={`url(#${u('r')})`} />
        <circle cx="36" cy="22" r="7" fill={`url(#${u('r')})`} />
        <ellipse cx="44" cy="21" rx="6" ry="3" fill={`url(#${u('l')})`} transform="rotate(-30 44 21)" />
        <path d="M8 31 H56 C56 46 46 55 32 55 C18 55 8 46 8 31 Z" fill={`url(#${u('b')})`} />
        <rect x="22" y="53" width="20" height="5" rx="2.5" fill="#7c2d12" />
      </g>
      <path d="M13 36 C15 44 21 49 28 51" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.5" />
    </>
  ),
  moon: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Ball id={u('b')} c={['#fff6c2', '#fcd34d', '#d97706']} />
        <mask id={u('m')}>
          <rect width="64" height="64" fill="#fff" />
          <circle cx="40" cy="24" r="17" fill="#000" />
        </mask>
      </defs>
      <circle filter={`url(#${u('s')})`} cx="30" cy="34" r="22" fill={`url(#${u('b')})`} mask={`url(#${u('m')})`} />
      <Gloss cx={17} cy={33} rx={3} ry={9} o={0.5} rot={10} />
      <path d="M50 38 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 z" fill="#fff8d6" />
      <path d="M54 12 l1 2.5 l2.5 1 l-2.5 1 l-1 2.5 l-1 -2.5 l-2.5 -1 l2.5 -1 z" fill="#fff8d6" />
    </>
  ),
  phone: (u) => (
    <>
      <defs>
        <Shadow id={u('s')} />
        <Lin id={u('b')} c={['#6b7280', '#1f2937', '#0b0f17']} x2={1} y2={1} />
        <Lin id={u('sc')} c={['#d9ff7a', '#7cc400', '#3f6b00']} x2={1} y2={1} />
      </defs>
      <g filter={`url(#${u('s')})`}>
        <rect x="17" y="4" width="30" height="56" rx="8" fill={`url(#${u('b')})`} />
        <rect x="20" y="8" width="24" height="48" rx="5" fill={`url(#${u('sc')})`} />
        <rect x="27" y="10" width="10" height="3" rx="1.5" fill="#0b0f17" />
        <circle cx="32" cy="34" r="9" fill="none" stroke="#11160a" strokeWidth="2.5" />
        <path d="M32 34 V29 M32 34 L35 36" stroke="#11160a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M22 14 L22 30" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
    </>
  ),
  muscle: (u) => ICONS.dumbbell(u),
  swap: (u) => ICONS.calendar(u),
}

export default function Icon3D({ name, size = 40, dim = false, style }) {
  const u = useIds()
  const draw = ICONS[name] || ICONS.help
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      style={{ flex: 'none', overflow: 'visible', ...(dim ? { filter: 'grayscale(1) brightness(0.8)', opacity: 0.55 } : null), ...style }}
    >
      {draw(u)}
    </svg>
  )
}
