import { useCallback, useEffect, useState } from 'react'
import { parseProjectJson, type ProjectMeta } from '../model'
import { pickFile } from '../editor/files'
import { platform } from '../platform'
import { DiagnosticsDialog } from '../diagnostics/DiagnosticsDialog'
import { createProject } from '../store/factory'
import { confirmDialog, promptDialog } from '../ui/dialogs'
import { StudioHeader } from '../ui/StudioHeader'
import { AddIcon, DeleteIcon, FolderIcon, UploadIcon } from '../ui/icons'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function ProjectListPage() {
  const [projects, setProjects] = useState<ProjectMeta[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [diagnosing, setDiagnosing] = useState(false)

  const refresh = useCallback(() => {
    platform.storage
      .listProjects()
      .then((list) => {
        setError(null)
        setProjects([...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
      })
      .catch((e: unknown) => setError(`讀取專案失敗：${errorText(e)}`))
  }, [])
  useEffect(refresh, [refresh])

  const create = async () => {
    const name = await promptDialog({ title: '新增專案', label: '專案名稱', defaultValue: '未命名專案', confirmLabel: '建立' })
    if (!name) return
    const p = createProject(name)
    try {
      await platform.storage.saveProject(p)
    } catch (e) {
      return setError(`建立專案失敗：${errorText(e)}`)
    }
    window.location.hash = `#/p/${p.id}`
  }

  const importProject = async () => {
    const file = await pickFile('.json,application/json')
    if (!file) return
    const r = parseProjectJson(await file.text())
    if (!r.ok) return setImportError(`匯入「${file.name}」失敗：${r.error}`)
    setImportError(null)
    try {
      await platform.storage.saveProject(r.value)
    } catch (e) {
      return setImportError(`匯入「${file.name}」失敗：${errorText(e)}`)
    }
    refresh()
  }

  const remove = async (p: ProjectMeta) => {
    if (!(await confirmDialog({ title: `刪除「${p.name}」？`, message: '此動作無法復原。', danger: true }))) return
    try {
      await platform.storage.deleteProject(p.id)
    } catch (e) {
      return setError(`刪除失敗：${errorText(e)}`)
    }
    refresh()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <StudioHeader
        actions={
          <>
            <button type="button" data-testid="open-diagnostics" className="retro-btn-ghost" onClick={() => setDiagnosing(true)}>
              診斷資訊
            </button>
            <button type="button" data-testid="import-project" className="retro-btn" onClick={importProject}>
              <UploadIcon size={16} />
              匯入 JSON
            </button>
            <button type="button" data-testid="new-project" className="retro-btn-primary" onClick={create}>
              <AddIcon size={16} />
              新增專案
            </button>
          </>
        }
      />
      {diagnosing && <DiagnosticsDialog onClose={() => setDiagnosing(false)} />}
      <main className="bg-retro-backdrop flex-1 p-6">
        <section className="retro-panel mx-auto max-w-3xl overflow-hidden shadow-retro">
          <header className="flex items-center justify-between border-b border-retro-cobalt bg-retro-lavender px-4 py-2">
            <h1 className="font-mono text-xs font-medium text-retro-cobalt">projects/</h1>
            {projects && <span className="font-mono text-xs text-retro-cobalt tabular-nums">{projects.length} 個專案</span>}
          </header>
          <div className="flex flex-col gap-2 p-4">
            {error && <p className="text-sm text-retro-error" data-testid="storage-error">{error}</p>}
            {importError && <p className="text-sm text-retro-error" data-testid="import-error">{importError}</p>}
            {projects === null && !error && <p className="text-sm text-retro-muted">讀取中…</p>}
            {projects?.length === 0 && <p className="text-sm text-retro-muted">還沒有專案，按右上角「新增專案」開始。</p>}
            {!!projects?.length && (
              <ul className="divide-y divide-retro-outline rounded-xs border border-retro-cobalt">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-retro-pink-soft" data-project-id={p.id}>
                    <FolderIcon size={18} className="shrink-0 text-retro-cobalt" />
                    <a href={`#/p/${p.id}`} className="font-semibold text-retro-ink hover:text-retro-cobalt hover:underline">{p.name}</a>
                    <span className="font-mono text-xs text-retro-subtle tabular-nums">{new Date(p.updatedAt).toLocaleString()}</span>
                    <button type="button" className="ml-auto inline-flex items-center gap-1 rounded-xs px-2 py-1 text-xs font-semibold text-retro-muted hover:bg-retro-error-soft hover:text-retro-error" onClick={() => remove(p)}>
                      <DeleteIcon size={14} />
                      刪除
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
