import { useState } from 'react'
import type { Id } from '../model'
import { platform } from '../platform'
import { useEditor } from '../store/editor'
import { DownloadError } from '../platform/ports'
import { buildExport, slugify, zipBundle } from './bundle'
import { DialogFooter, RetroDialog } from '../ui/RetroDialog'

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const doc = useEditor((s) => s.doc)
  const [selected, setSelected] = useState<Set<Id>>(() => new Set(doc?.pages.flatMap((p) => p.artboards.map((a) => a.id)) ?? []))
  const [name, setName] = useState(doc?.name ?? 'project')
  const [error, setError] = useState<string | null>(null)
  if (!doc) return null

  const toggle = (ids: Id[], on: boolean) =>
    setSelected((cur) => {
      const next = new Set(cur)
      for (const id of ids) on ? next.add(id) : next.delete(id)
      return next
    })

  const run = async () => {
    try {
      const bundle = buildExport(doc, { artboardIds: selected, name })
      setError(null)
      const zip = zipBundle(bundle)
      await platform.download.save(`${bundle.root}.zip`, new Blob([zip as BlobPart], { type: 'application/zip' }))
      onClose()
    } catch (e) {
      if (e instanceof DownloadError && e.code === 'DECLINED') return
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <RetroDialog title="export.zip — 匯出 HTML 與 DESIGN.md" testId="export-dialog" onClose={onClose}>
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4 text-sm">
        <label className="flex flex-col gap-1">
          <span className="retro-label">檔名</span>
          <input data-testid="export-name" className="retro-input" value={name} onChange={(e) => setName(e.target.value)} />
          <span className="font-mono text-xs text-retro-subtle">{slugify(name) || 'project'}.zip</span>
        </label>
        {doc.pages.map((p) => {
          const ids = p.artboards.map((a) => a.id)
          const all = ids.every((id) => selected.has(id))
          return (
            <fieldset key={p.id} className="flex flex-col gap-1">
              <label className="flex items-center gap-2 font-semibold text-retro-cobalt">
                <input type="checkbox" className="accent-retro-cobalt" checked={all} disabled={!ids.length} onChange={(e) => toggle(ids, e.target.checked)} />
                {p.name}
              </label>
              {p.artboards.map((a) => (
                <label key={a.id} className="ml-6 flex items-center gap-2 text-xs">
                  <input type="checkbox" className="accent-retro-cobalt" data-export-artboard={a.id} checked={selected.has(a.id)} onChange={(e) => toggle([a.id], e.target.checked)} />
                  {a.name} <span className="font-mono text-retro-subtle">{a.width}×{a.height}</span>
                </label>
              ))}
            </fieldset>
          )
        })}
        {error && <p className="text-xs text-retro-error">{error}</p>}
      </div>
      <DialogFooter>
        <button type="button" className="retro-btn" onClick={onClose}>
          取消
        </button>
        <button type="button" data-testid="export-run" className="retro-btn-primary" disabled={selected.size === 0} onClick={run}>
          匯出 zip
        </button>
      </DialogFooter>
    </RetroDialog>
  )
}
