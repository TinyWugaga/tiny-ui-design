import { useCallback, useEffect, useState } from 'react'
import { platform } from '../platform'
import { useKeydown } from '../editor/useShortcuts'
import { startAutosave } from '../store/autosave'
import { useEditor } from '../store/editor'
import { createPage } from '../store/factory'
import { Workspace } from '../editor/Workspace'
import { DiagnosticsDialog } from '../diagnostics/DiagnosticsDialog'
import { downloadText } from '../editor/files'
import { projectFilename, serialize } from '../model'
import { ExportDialog } from '../export/ExportDialog'
import { ZoomControls } from '../editor/panels/ZoomControls'

function SaveIndicator() {
  const save = useEditor((s) => s.ui.save)
  const text =
    save.kind === 'saving' ? '儲存中…' : save.kind === 'saved' ? '已儲存' : save.kind === 'error' ? `儲存失敗：${save.message}` : ''
  return (
    <span data-testid="save-status" className={save.kind === 'error' ? 'text-red-600' : 'text-zinc-500'}>
      {text}
    </span>
  )
}

function PageTabs() {
  const pages = useEditor((s) => s.doc?.pages ?? [])
  const pageId = useEditor((s) => s.ui.pageId)
  const { commit, setUi } = useEditor.getState()
  const addPage = () => {
    const page = createPage(`Page ${pages.length + 1}`)
    commit('新增頁面', (d) => void d.pages.push(page))
    setUi({ pageId: page.id, selection: [] })
  }
  return (
    <nav className="flex items-center gap-1" data-testid="page-tabs">
      {pages.map((p) => (
        <button
          key={p.id}
          type="button"
          data-page-id={p.id}
          className={`rounded px-2 py-1 text-sm ${p.id === pageId ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'}`}
          onClick={() => setUi({ pageId: p.id, selection: [] })}
        >
          {p.name}
        </button>
      ))}
      <button type="button" data-testid="add-page" className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100" onClick={addPage} title="新增頁面">
        ＋
      </button>
    </nav>
  )
}

export function UndoRedo() {
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const { undo, redo } = useEditor.getState()
  return (
    <div className="flex gap-1 text-sm">
      <button type="button" data-testid="undo" disabled={!canUndo} className="rounded px-2 py-1 disabled:opacity-30 hover:bg-zinc-100" onClick={undo} title="復原（⌘Z）">↶</button>
      <button type="button" data-testid="redo" disabled={!canRedo} className="rounded px-2 py-1 disabled:opacity-30 hover:bg-zinc-100" onClick={redo} title="重做（⌘⇧Z）">↷</button>
    </div>
  )
}

export function EditorPage({ projectId }: { projectId: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [loadError, setLoadError] = useState('')
  const name = useEditor((s) => s.doc?.name)
  const [exporting, setExporting] = useState(false)
  const [diagnosing, setDiagnosing] = useState(false)

  useEffect(() => {
    let alive = true
    let stop: (() => void) | undefined
    platform.storage.loadProject(projectId).then((p) => {
      if (!alive) return
      if (!p) return setStatus('missing')
      useEditor.getState().loadProject(p)
      stop = startAutosave(useEditor, platform.storage)
      setStatus('ready')
    }, (e: unknown) => {
      if (!alive) return
      setLoadError(e instanceof Error ? e.message : String(e))
      setStatus('error')
    })
    return () => {
      alive = false
      stop?.()
      useEditor.getState().closeProject()
    }
  }, [projectId])

  useKeydown(
    useCallback((e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) useEditor.getState().redo()
        else useEditor.getState().undo()
      }
    }, []),
  )

  if (status === 'missing') return <p className="p-6 text-sm">找不到專案。<a className="underline" href="#/">回專案列表</a></p>
  if (status === 'error') return <p className="p-6 text-sm text-red-600" data-testid="load-error">讀取專案失敗：{loadError}。<a className="underline" href="#/">回專案列表</a></p>
  if (status === 'loading') return <p className="p-6 text-sm text-zinc-500">讀取中…</p>

  return (
    <div className="flex h-screen flex-col bg-zinc-100 text-zinc-900">
      <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-3 py-2">
        <a href="#/" className="text-sm text-zinc-500 hover:text-zinc-900">← 專案</a>
        <span className="text-sm font-semibold" data-testid="project-name">{name}</span>
        <PageTabs />
        <div className="ml-auto flex items-center gap-3">
          <button type="button" data-testid="open-export" className="rounded bg-zinc-900 px-2 py-1 text-xs text-white" onClick={() => setExporting(true)}>
            匯出 HTML…
          </button>
          {exporting && <ExportDialog onClose={() => setExporting(false)} />}
          <button
            type="button"
            data-testid="export-project-json"
            className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
            onClick={() => {
              const doc = useEditor.getState().doc
              if (doc) void downloadText(projectFilename(doc), serialize(doc))
            }}
          >
            匯出專案 JSON
          </button>
          <UndoRedo />
        </div>
      </header>
      <div className="relative min-h-0 flex-1">
        <Workspace />
      </div>
      <footer className="flex items-center gap-3 border-t border-zinc-200 bg-white px-3 py-1 text-xs">
        <SaveIndicator />
        <button type="button" data-testid="open-diagnostics" className="text-zinc-500 hover:text-zinc-900" onClick={() => setDiagnosing(true)}>
          診斷資訊
        </button>
        {diagnosing && <DiagnosticsDialog onClose={() => setDiagnosing(false)} />}
        <div className="ml-auto">
          <ZoomControls />
        </div>
      </footer>
    </div>
  )
}
