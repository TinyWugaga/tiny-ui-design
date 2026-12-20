import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useStore } from 'zustand'
import { answer, dialogStore, submitPrompt } from './dialogs'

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40" data-testid="dialog" onMouseDown={(e) => e.target === e.currentTarget && answer(null)}>
      <form role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="flex w-[360px] max-w-[calc(100vw-32px)] flex-col rounded-lg bg-white text-zinc-900 shadow-xl" onSubmit={onSubmit}>
        <header id="dialog-title" className="border-b border-zinc-200 px-4 py-3 text-sm font-semibold">{req.title}</header>
        {(req.kind === 'prompt' || req.message) && (
          <div className="flex flex-col gap-2 p-4 text-sm">
            {req.kind === 'confirm' && <p className="text-zinc-600">{req.message}</p>}
            {req.kind === 'prompt' && (
              <label className="flex flex-col gap-1">
                {req.label && <span className="text-xs text-zinc-500">{req.label}</span>}
                <input
                  ref={inputRef}
                  data-testid="dialog-input"
                  className="rounded border border-zinc-300 px-2 py-1"
                  value={value}
                  placeholder={req.placeholder}
                  aria-invalid={!!error}
                  onChange={(e) => {
                    setValue(e.target.value)
                    setError(null)
                  }}
                />
                {error && <span className="text-xs text-red-600" data-testid="dialog-error">{error}</span>}
              </label>
            )}
          </div>
        )}
        <footer className={`flex justify-end gap-2 px-4 py-3 ${req.kind === 'prompt' || req.message ? 'border-t border-zinc-200' : ''}`}>
          {!(req.kind === 'confirm' && req.notice) && (
            <button type="button" data-testid="dialog-cancel" className="rounded px-3 py-1 text-sm hover:bg-zinc-100" onClick={() => answer(null)}>
              取消
            </button>
          )}
          <button
            ref={confirmRef}
            type="submit"
            data-testid="dialog-confirm"
            className={`rounded px-3 py-1 text-sm text-white ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-zinc-900 hover:bg-zinc-700'}`}
          >
            {req.confirmLabel ?? (danger ? '刪除' : '確定')}
          </button>
        </footer>
      </form>
    </div>
  )
}
