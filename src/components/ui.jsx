import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const paths = {
  today: <path d="M12 3v3m0 12v3M3 12h3m12 0h3M6.3 6.3l2.1 2.1m7.2 7.2 2.1 2.1m0-11.4-2.1 2.1m-7.2 7.2-2.1 2.1M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />,
  plan: <path d="M4 6h16M4 12h16M4 18h10M8 3v3m8-3v3" />,
  library: <path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 4.6l3.7-1 3.6 15.4-3.7.9z" />,
  progress: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
  help: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.8m0 3h.01" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  check: <path d="m5 12 5 5 9-10" />,
  play: <path d="M7 4.5v15l12-7.5z" />,
  info: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-11v6m0-9h.01" />,
  clock: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
}

export function Icon({ name, size = 22, stroke = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[name]}
    </svg>
  )
}

export function Sheet({ onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="grab" />
        {children}
      </div>
    </div>
  )
}

export function Md({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  )
}

export function typeClass(type = '') {
  const t = type.toLowerCase()
  if (t.startsWith('power')) return 'power'
  if (t.startsWith('endure')) return 'endure'
  if (t.startsWith('prehab')) return 'prehab'
  if (t.startsWith('mobility')) return 'mobility'
  if (t.startsWith('build')) return 'build'
  return ''
}

export function Badge({ type }) {
  return <span className={`badge ${typeClass(type)}`}>{type}</span>
}

// Re-render every `ms` — used for clocks
export function useTick(ms = 1000, active = true) {
  const [, setN] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setN((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms, active])
}

// Big heading with a small "?" that shows a short explanation when tapped
export function HelpHeading({ eyebrow, title, help, className = 'display', style }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ marginBottom: 12 }}>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <div className="row between" style={{ alignItems: 'center', gap: 10 }}>
        <div className={className} style={{ margin: 0, ...style }}>{title}</div>
        {help && <button type="button" className="help-dot" aria-label="What is this?" aria-expanded={open} onClick={() => setOpen(!open)}>?</button>}
      </div>
      {open && <div className="card tight small muted" style={{ marginTop: 8 }}>{help}</div>}
    </div>
  )
}
