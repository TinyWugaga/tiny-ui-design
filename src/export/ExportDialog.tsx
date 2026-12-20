import { useState } from 'react'
import type { Id } from '../model'
import { platform } from '../platform'
import { useEditor } from '../store/editor'
import { DownloadError } from '../platform/ports'
import { buildExport, slugify, zipBundle } from './bundle'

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" data-testid="export-dialog">
      <div className="flex max-h-[80vh] w-[420px] flex-col rounded-lg bg-white text-zinc-900 shadow-xl">
        <header className="border-b border-zinc-200 px-4 py-3 text-sm font-semibold">匯出 HTML 與 DESIGN.md</header>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">檔名</span>
            <input data-testid="export-name" className="rounded border border-zinc-300 px-2 py-1" value={name} onChange={(e) => setName(e.target.value)} />
            <span className="text-xs text-zinc-400">{slugify(name) || 'project'}.zip</span>
          </label>
          {doc.pages.map((p) => {
            const ids = p.artboards.map((a) => a.id)
            const all = ids.every((id) => selected.has(id))
            return (
              <fieldset key={p.id} className="flex flex-col gap-1">
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={all} disabled={!ids.length} onChange={(e) => toggle(ids, e.target.checked)} />
                  {p.name}
                </label>
                {p.artboards.map((a) => (
                  <label key={a.id} className="ml-6 flex items-center gap-2 text-xs">
                    <input type="checkbox" data-export-artboard={a.id} checked={selected.has(a.id)} onChange={(e) => toggle([a.id], e.target.checked)} />
                    {a.name} <span className="text-zinc-400">{a.width}×{a.height}</span>
                  </label>
                ))}
              </fieldset>
            )
          })}
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-zinc-200 px-4 py-3">
          <button type="button" className="rounded px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100" onClick={onClose}>
            取消
          </button>
          <button type="button" data-testid="export-run" className="rounded bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-40" disabled={selected.size === 0} onClick={run}>
            匯出 zip
          </button>
        </footer>
      </div>
    </div>
  )
}
