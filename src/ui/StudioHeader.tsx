import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CanvasIcon, LogoIcon, MoreIcon, WidgetsIcon } from './icons'

export function StudioHeader({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex shrink-0 items-center gap-6 border-b border-retro-cobalt bg-white px-6 py-2" data-testid="studio-header">
      <a href="#/" className="flex items-center gap-2" title="回專案列表">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xs border border-retro-cobalt bg-retro-cobalt text-white shadow-retro-sm">
          <LogoIcon size={18} />
        </span>
        <span className="font-display text-lg leading-6 font-semibold tracking-[-0.01em] text-retro-cobalt">Tiny UI Design</span>
      </a>
      {children}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </header>
  )
}

export type StudioView = 'library' | 'canvas'

export function ViewSwitch({ projectId, view }: { projectId: string; view: StudioView }) {
  const items = [
    ['library', '元件庫 & 風格解析', WidgetsIcon, `#/p/${projectId}/library`],
    ['canvas', 'App Design 畫布', CanvasIcon, `#/p/${projectId}`],
  ] as const
  return (
    <nav aria-label="主要工作區切換" className="flex items-center gap-1 rounded-xs border border-retro-cobalt bg-retro-lavender p-1" data-testid="view-switch">
      {items.map(([key, label, Icon, href]) => (
        <a
          key={key}
          href={href}
          data-view={key}
          aria-current={view === key ? 'page' : undefined}
          className={`inline-flex items-center gap-1 rounded-xs px-3 py-1 text-[13px] leading-[18px] font-semibold transition-colors duration-100 ${
            view === key ? 'bg-retro-cobalt text-white' : 'text-retro-cobalt hover:bg-white'
          }`}
        >
          <Icon size={16} />
          {label}
        </a>
      ))}
    </nav>
  )
}

export function MoreMenu({ items }: { items: { label: string; testId?: string; onSelect: () => void }[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as globalThis.Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="更多" aria-haspopup="menu" aria-expanded={open} data-testid="more-menu" className="retro-btn px-2" onClick={() => setOpen((v) => !v)}>
        <MoreIcon size={18} />
      </button>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-40 mt-2 flex min-w-44 flex-col rounded-xs border border-retro-cobalt bg-white py-1 shadow-retro">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              data-testid={it.testId}
              className="px-3 py-1.5 text-left text-[13px] font-semibold text-retro-cobalt hover:bg-retro-lavender"
              onClick={() => {
                setOpen(false)
                it.onSelect()
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
