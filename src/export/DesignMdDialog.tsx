import { useMemo, useState } from 'react'
import { platform } from '../platform'
import { DownloadError } from '../platform/ports'
import { useEditor } from '../store/editor'
import { CopyIcon, DownloadIcon } from '../ui/icons'
import { DialogFooter, RetroDialog } from '../ui/RetroDialog'
import { copyLabel, useCopy } from '../ui/useCopy'
import { exportDesignMd } from './bundle'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function DesignMdDialog({ onClose }: { onClose: () => void }) {
  const doc = useEditor((s) => s.doc)
  const result = useMemo((): { text: string; error: string | null } | null => {
    if (!doc) return null
    try {
      return { text: exportDesignMd(doc), error: null }
    } catch (e) {
      return { text: '', error: errorText(e) }
    }
  }, [doc])
  const text = result?.text ?? ''
  const [copyState, copy] = useCopy(text)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  if (!result) return null

  const download = async () => {
    try {
      setDownloadError(null)
      await platform.download.save('DESIGN.md', new Blob([text], { type: 'text/markdown' }))
    } catch (e) {
      if (e instanceof DownloadError && e.code === 'DECLINED') return
      setDownloadError(errorText(e))
    }
  }

  return (
    <RetroDialog title="DESIGN.md — 預覽" testId="design-md-dialog" className="w-[720px]" closeOnBackdrop onClose={onClose}>
      <div className="flex min-h-0 flex-col gap-2 p-4">
        {result.error !== null ? (
          <p className="text-sm text-retro-error" data-testid="design-md-error">產生 DESIGN.md 失敗：{result.error}</p>
        ) : (
          <pre data-testid="design-md-preview" className="min-h-0 flex-1 overflow-auto rounded-xs border border-retro-outline bg-retro-surface-low p-3 font-mono text-xs whitespace-pre-wrap select-text">
            {text}
          </pre>
        )}
        {downloadError && <p className="text-xs text-retro-error" data-testid="design-md-download-error">下載失敗：{downloadError}</p>}
      </div>
      <DialogFooter>
        <button type="button" className="retro-btn" data-testid="design-md-copy" disabled={result.error !== null} onClick={copy}>
          <CopyIcon size={16} />
          {copyLabel(copyState, '複製內容')}
        </button>
        <button type="button" className="retro-btn-primary" data-testid="design-md-download" disabled={result.error !== null} onClick={download}>
          <DownloadIcon size={16} />
          下載 DESIGN.md
        </button>
      </DialogFooter>
    </RetroDialog>
  )
}
