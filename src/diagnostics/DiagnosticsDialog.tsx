import { useEffect, useRef, useState } from 'react'
import { errorLog, platform } from '../platform'
import { useEditor } from '../store/editor'
import { buildDiagnostics, type Diagnostics } from './diagnostics'
import { DialogFooter, RetroDialog } from '../ui/RetroDialog'

type Status = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; text: string } | { kind: 'error'; text: string }

export function DiagnosticsDialog({ onClose }: { onClose: () => void }) {
  const [diag, setDiag] = useState<Diagnostics | null>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const textRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let live = true
    void platform.env.capabilities().then((capabilities) => {
      if (!live) return
      setDiag(
        buildDiagnostics({
          at: new Date().toISOString(),
          target: platform.env.target,
          builtAt: __BUILT_AT__,
          capabilities,
          project: useEditor.getState().doc,
          errors: errorLog.list(),
        }),
      )
    })
    return () => {
      live = false
    }
  }, [])

  const json = diag ? JSON.stringify(diag, null, 2) : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json)
      setStatus({ kind: 'ok', text: '已複製，貼到和 Claude 的對話裡即可。' })
    } catch {
      textRef.current?.select()
      setStatus({ kind: 'error', text: '瀏覽器不允許複製，請在上方文字框全選後自行複製。' })
    }
  }

  const send = async () => {
    const sendDiagnostics = platform.env.sendDiagnostics
    if (!diag || !sendDiagnostics) return
    setStatus({ kind: 'busy' })
    try {
      await sendDiagnostics({ ...diag })
      setStatus({ kind: 'ok', text: '已送出。請告訴 Claude「我送了診斷資訊」。' })
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : String(e) })
    }
  }

  return (
    <RetroDialog title="diagnostics.json — 診斷資訊" testId="diagnostics-dialog" className="w-[560px]" closeOnBackdrop onClose={onClose}>
      <div className="flex min-h-0 flex-col gap-2 p-4 text-xs">
        <p className="text-retro-muted">內容只有執行環境、專案的頁數與元件數，以及最近 50 筆錯誤，不含專案名稱與設計內容。</p>
        <textarea
          ref={textRef}
          readOnly
          data-testid="diagnostics-json"
          className="h-64 min-h-0 w-full resize-none rounded-xs border border-retro-cobalt bg-retro-surface-low p-2 font-mono text-[11px]"
          value={diag ? json : '讀取中…'}
          onFocus={(e) => e.currentTarget.select()}
        />
        {platform.env.sendDiagnostics && <p className="text-retro-muted">「送給 Claude 檢查」會把上方內容存進這個 artifact，artifact 擁有者看得到這份資訊。</p>}
        {status.kind === 'ok' && <p className="text-retro-success" data-testid="diagnostics-status">{status.text}</p>}
        {status.kind === 'error' && <p className="text-retro-error" data-testid="diagnostics-status">{status.text}</p>}
      </div>
      <DialogFooter>
        <button type="button" className="retro-btn" onClick={onClose}>
          關閉
        </button>
        <button type="button" data-testid="diagnostics-copy" className="retro-btn" disabled={!diag} onClick={() => void copy()}>
          複製
        </button>
        {platform.env.sendDiagnostics && (
          <button type="button" data-testid="diagnostics-send" className="retro-btn-primary" disabled={!diag || status.kind === 'busy'} onClick={() => void send()}>
            {status.kind === 'busy' ? '送出中…' : '送給 Claude 檢查'}
          </button>
        )}
      </DialogFooter>
    </RetroDialog>
  )
}
