import { useId, type FormEvent, type ReactNode } from 'react'
import { CloseIcon } from './icons'

interface RetroDialogProps {
  title: ReactNode
  onClose?: () => void
  closeOnBackdrop?: boolean
  onSubmit?: (e: FormEvent) => void
  className?: string
  testId?: string
  zClass?: string
  headerExtra?: ReactNode
  closeTestId?: string
  children: ReactNode
}

export function RetroDialog({ title, onClose, closeOnBackdrop, onSubmit, className = 'w-[420px]', testId, zClass = 'z-50', headerExtra, closeTestId, children }: RetroDialogProps) {
  const titleId = useId()
  const body = (
    <>
      <header className="flex shrink-0 items-center gap-3 border-b border-retro-cobalt bg-retro-cobalt px-3 py-1.5 text-white">
        <span id={titleId} className="font-mono text-xs font-medium">{title}</span>
        {headerExtra}
        {onClose && (
          <button
            type="button"
            aria-label="關閉"
            data-testid={closeTestId}
            className="ml-auto inline-flex h-5 w-5 items-center justify-center rounded-xs border border-retro-cobalt bg-white text-retro-cobalt hover:bg-retro-lavender"
            onClick={onClose}
          >
            <CloseIcon size={12} />
          </button>
        )}
      </header>
      {children}
    </>
  )
  const frame = `flex max-h-[85vh] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-xs border border-retro-cobalt bg-white text-retro-ink shadow-retro ${className}`
  return (
    <div
      className={`fixed inset-0 ${zClass} flex items-center justify-center bg-retro-cobalt-deep/45 p-6`}
      data-testid={testId}
      onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose?.()}
    >
      {onSubmit ? (
        <form role="dialog" aria-modal="true" aria-labelledby={titleId} className={frame} onSubmit={onSubmit}>
          {body}
        </form>
      ) : (
        <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={frame}>
          {body}
        </div>
      )}
    </div>
  )
}

export function DialogFooter({ children, bordered = true }: { children: ReactNode; bordered?: boolean }) {
  return <footer className={`flex shrink-0 justify-end gap-2 px-4 py-3 ${bordered ? 'border-t border-retro-outline' : ''}`}>{children}</footer>
}
