import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useStore } from 'zustand'
import { answer, dialogStore, submitPrompt } from './dialogs'
import { DialogFooter, RetroDialog } from './RetroDialog'

export function DialogHost() {
  const current = useStore(dialogStore, (s) => s.current)
  if (!current) return null
  return <DialogView key={current.id} />
}

function DialogView() {
  const req = useStore(dialogStore, (s) => s.current!.req)
  const [value, setValue] = useState(req.kind === 'prompt' ? (req.defaultValue ?? '') : '')
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (req.kind === 'prompt') inputRef.current?.select()
    else confirmRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      answer(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [req])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (req.kind === 'prompt') setError(submitPrompt(value))
    else answer(true)
  }

  const danger = req.kind === 'confirm' && req.danger
  return (
    <RetroDialog title={req.title} testId="dialog" zClass="z-[60]" className="w-[360px]" closeOnBackdrop onClose={() => answer(null)} onSubmit={onSubmit}>
      {(req.kind === 'prompt' || req.message) && (
        <div className="flex flex-col gap-2 p-4 text-sm">
          {req.kind === 'confirm' && <p className="text-retro-muted">{req.message}</p>}
          {req.kind === 'prompt' && (
            <label className="flex flex-col gap-1">
              {req.label && <span className="retro-label">{req.label}</span>}
              <input
                ref={inputRef}
                data-testid="dialog-input"
                className="retro-input"
                value={value}
                placeholder={req.placeholder}
                aria-invalid={!!error}
                onChange={(e) => {
                  setValue(e.target.value)
                  setError(null)
                }}
              />
              {error && <span className="text-xs text-retro-error" data-testid="dialog-error">{error}</span>}
            </label>
          )}
        </div>
      )}
      <DialogFooter bordered={req.kind === 'prompt' || !!req.message}>
        {!(req.kind === 'confirm' && req.notice) && (
          <button type="button" data-testid="dialog-cancel" className="retro-btn" onClick={() => answer(null)}>
            取消
          </button>
        )}
        <button ref={confirmRef} type="submit" data-testid="dialog-confirm" className={danger ? 'retro-btn-danger' : 'retro-btn-primary'}>
          {req.confirmLabel ?? (danger ? '刪除' : '確定')}
        </button>
      </DialogFooter>
    </RetroDialog>
  )
}
