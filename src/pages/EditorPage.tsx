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
import { DesignMdDialog } from '../export/DesignMdDialog'
import { ZoomControls } from '../editor/panels/ZoomControls'
import { activeTheme } from '../editor/tree'
import { selectionSummary } from '../editor/quickStyle'
import { MoreMenu, StudioHeader, ViewSwitch } from '../ui/StudioHeader'
import { CodeIcon, DescriptionIcon, RedoIcon, UndoIcon } from '../ui/icons'
import type { Route } from '../useHashRoute'
import { LibraryView } from '../library/LibraryView'
import { ComponentDetail } from '../library/ComponentDetail'

type EditorRoute = Extract<Route, { page: 'editor' }>

function SaveIndicator() {
  const save = useEditor((s) => s.ui.save)
  const text =
    save.kind === 'saving' ? '儲存中…' : save.kind === 'saved' ? '已儲存' : save.kind === 'error' ? `儲存失敗：${save.message}` : ''
  return (
    <span data-testid="save-status" className={`font-mono text-xs ${save.kind === 'error' ? 'text-retro-error' : 'text-retro-muted'}`}>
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
          className={`rounded-xs px-2 py-0.5 font-mono text-xs font-medium ${p.id === pageId ? 'border border-retro-cobalt bg-retro-lavender text-retro-cobalt' : 'border border-transparent text-retro-muted hover:bg-retro-lavender'}`}
          onClick={() => setUi({ pageId: p.id, selection: [] })}
        >
          {p.name}
        </button>
      ))}
      <button type="button" data-testid="add-page" className="retro-btn-ghost px-1.5" onClick={addPage} title="新增頁面">
        ＋
      </button>
    </nav>
  )
}

function SelectionSummary() {
  const text = useEditor((s) => {
    const sum = s.doc ? selectionSummary(s.doc, s.ui.selection) : null
    return sum ? `${sum.name} (${Math.round(sum.x)}, ${Math.round(sum.y)})` : null
  })
  if (!text) return null
  return (
    <span className="max-w-64 truncate font-mono text-xs text-retro-muted" data-testid="selection-summary" title={text}>
      已選取：<span className="font-medium text-retro-cobalt">{text}</span>
    </span>
  )
}

export function UndoRedo() {
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const { undo, redo } = useEditor.getState()
  return (
    <div className="flex gap-0.5">
      <button type="button" data-testid="undo" disabled={!canUndo} className="retro-btn-ghost px-1.5" onClick={undo} title="復原（⌘Z）" aria-label="復原"><UndoIcon size={16} /></button>
      <button type="button" data-testid="redo" disabled={!canRedo} className="retro-btn-ghost px-1.5" onClick={redo} title="重做（⌘⇧Z）" aria-label="重做"><RedoIcon size={16} /></button>
    </div>
  )
}

export function EditorPage({ projectId, route }: { projectId: string; route: EditorRoute }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [loadError, setLoadError] = useState('')
  const name = useEditor((s) => s.doc?.name)
  const themeName = useEditor((s) => (s.doc ? activeTheme(s.doc)?.name : undefined))
  const [exporting, setExporting] = useState(false)
  const [diagnosing, setDiagnosing] = useState(false)
  const [previewingMd, setPreviewingMd] = useState(false)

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

  const msg = (body: React.ReactNode, cls = 'text-retro-muted') => (
    <div className="flex h-screen flex-col">
      <StudioHeader />
      <p className={`p-6 text-sm ${cls}`}>{body}</p>
    </div>
  )
  if (status === 'missing') return msg(<>找不到專案。<a className="underline" href="#/">回專案列表</a></>)
  if (status === 'error') return msg(<span data-testid="load-error">讀取專案失敗：{loadError}。<a className="underline" href="#/">回專案列表</a></span>, 'text-retro-error')
  if (status === 'loading') return msg('讀取中…')

  const exportJson = () => {
    const doc = useEditor.getState().doc
    if (doc) void downloadText(projectFilename(doc), serialize(doc))
  }

  return (
    <div className="flex h-screen flex-col">
      <StudioHeader
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-xs border border-retro-cobalt bg-retro-pink-soft px-2 py-1 xl:flex" data-testid="theme-badge">
              <span className="h-2.5 w-2.5 rounded-full border border-retro-ink bg-retro-success" aria-hidden="true" />
              <span className="font-mono text-xs font-medium text-retro-cobalt">主題：{themeName}</span>
            </span>
            <button type="button" data-testid="open-design-md" className="retro-btn" onClick={() => setPreviewingMd(true)}>
              <DescriptionIcon size={16} />
              匯出 DESIGN.md
            </button>
            <button type="button" data-testid="open-export" className="retro-btn-primary" onClick={() => setExporting(true)}>
              <CodeIcon size={16} />
              匯出 HTML
            </button>
            <MoreMenu
              items={[
                { label: '匯出專案 JSON', testId: 'export-project-json', onSelect: exportJson },
                { label: '診斷資訊', testId: 'open-diagnostics', onSelect: () => setDiagnosing(true) },
              ]}
            />
          </>
        }
      >
        <span className="max-w-48 truncate font-mono text-xs font-medium text-retro-muted" data-testid="project-name" title={name}>{name}</span>
        <ViewSwitch projectId={projectId} view={route.view === 'canvas' ? 'canvas' : 'library'} />
      </StudioHeader>
      {exporting && <ExportDialog onClose={() => setExporting(false)} />}
      {previewingMd && <DesignMdDialog onClose={() => setPreviewingMd(false)} />}
      {diagnosing && <DiagnosticsDialog onClose={() => setDiagnosing(false)} />}
      {route.view === 'canvas' ? (
        <>
          <div className="flex shrink-0 items-center gap-3 border-b border-retro-cobalt bg-white px-3 py-1" data-testid="canvas-toolbar">
            <PageTabs />
            <div className="ml-auto flex items-center gap-3">
              <SelectionSummary />
              <SaveIndicator />
              <UndoRedo />
              <ZoomControls />
            </div>
          </div>
          <div className="relative min-h-0 flex-1">
            <Workspace />
          </div>
        </>
      ) : route.view === 'library' ? (
        <LibraryView projectId={projectId} />
      ) : (
        <ComponentDetail projectId={projectId} type={route.type} />
      )}
    </div>
  )
}
