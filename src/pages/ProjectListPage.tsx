import { useCallback, useEffect, useState } from 'react'
import { parseProjectJson, type ProjectMeta } from '../model'
import { pickFile } from '../editor/files'
import { platform } from '../platform'
import { DiagnosticsDialog } from '../diagnostics/DiagnosticsDialog'
import { createProject } from '../store/factory'
import { confirmDialog, promptDialog } from '../ui/dialogs'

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
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="flex items-center gap-4 border-b border-zinc-200 bg-white px-6 py-3">
        <h1 className="text-base font-semibold">Tiny UI Design</h1>
        <a href="#/library" className="text-sm text-zinc-500 hover:text-zinc-900">元件庫</a>
        <button type="button" data-testid="open-diagnostics" className="text-sm text-zinc-500 hover:text-zinc-900" onClick={() => setDiagnosing(true)}>
          診斷資訊
        </button>
        {diagnosing && <DiagnosticsDialog onClose={() => setDiagnosing(false)} />}
        <button type="button" data-testid="import-project" className="ml-auto rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100" onClick={importProject}>
          匯入 JSON…
        </button>
        <button type="button" data-testid="new-project" className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white" onClick={create}>
          新增專案
        </button>
      </header>
      <main className="mx-auto max-w-3xl p-6">
        {error && <p className="mb-3 text-sm text-red-600" data-testid="storage-error">{error}</p>}
        {importError && <p className="mb-3 text-sm text-red-600" data-testid="import-error">{importError}</p>}
        {projects === null && !error && <p className="text-sm text-zinc-500">讀取中…</p>}
        {projects?.length === 0 && <p className="text-sm text-zinc-500">還沒有專案，按右上角「新增專案」開始。</p>}
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {projects?.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3" data-project-id={p.id}>
              <a href={`#/p/${p.id}`} className="font-medium hover:underline">{p.name}</a>
              <span className="text-xs text-zinc-400">{new Date(p.updatedAt).toLocaleString()}</span>
              <button type="button" className="ml-auto text-sm text-zinc-500 hover:text-red-600" onClick={() => remove(p)}>
                刪除
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
