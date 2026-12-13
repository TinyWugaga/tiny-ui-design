import type { z } from 'zod'
import { CURRENT_SCHEMA_VERSION, ProjectSchema, type Node, type Project } from './document'
import { newId } from '.'
import { ThemeSchema, type Theme } from './theme'

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

export const PROJECT_EXT = '.tui.json'
export const THEME_EXT = '.theme.json'

export function safeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 80) || 'untitled'
}

export const projectFilename = (p: Project) => `${safeFilename(p.name)}${PROJECT_EXT}`
export const themeFilename = (t: Theme) => `${safeFilename(t.name)}${THEME_EXT}`
export const serialize = (v: Project | Theme) => JSON.stringify(v, null, 2)

function formatIssue(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return '格式錯誤'
  const path = issue.path.length ? issue.path.map(String).join('.') : '(根層)'
  return `欄位 ${path}：${issue.message}`
}

function parseJson(text: string): ParseResult<unknown> {
  try {
    return { ok: true, value: JSON.parse(text) as unknown }
  } catch (e) {
    return { ok: false, error: `不是有效的 JSON：${e instanceof Error ? e.message : String(e)}` }
  }
}

function reidNodes(nodes: Node[]) {
  for (const n of nodes) {
    n.id = newId()
    if (n.kind === 'group') reidNodes(n.children)
  }
}

/** Returns a copy of the project with every id regenerated (theme references remapped). */
export function regenerateIds(p: Project): Project {
  const copy = structuredClone(p)
  copy.id = newId()
  const themeIds = new Map<string, string>()
  for (const t of copy.themes) {
    const id = newId()
    themeIds.set(t.id, id)
    t.id = id
  }
  copy.activeThemeId = themeIds.get(copy.activeThemeId) ?? copy.themes[0]!.id
  for (const page of copy.pages) {
    page.id = newId()
    for (const a of page.artboards) {
      a.id = newId()
      reidNodes(a.nodes)
    }
  }
  return copy
}

export function parseProjectJson(text: string, now = new Date()): ParseResult<Project> {
  const json = parseJson(text)
  if (!json.ok) return json
  const v = json.value as { schemaVersion?: unknown }
  if (typeof v === 'object' && v !== null && typeof v.schemaVersion === 'number' && v.schemaVersion > CURRENT_SCHEMA_VERSION)
    return { ok: false, error: `檔案的 schemaVersion ${v.schemaVersion} 比這個版本支援的 ${CURRENT_SCHEMA_VERSION} 新，請更新 Tiny UI Design 後再匯入。` }
  const parsed = ProjectSchema.safeParse(json.value)
  if (!parsed.success) return { ok: false, error: formatIssue(parsed.error) }
  const project = regenerateIds(parsed.data)
  project.updatedAt = now.toISOString()
  return { ok: true, value: project }
}

export function parseThemeJson(text: string): ParseResult<Theme> {
  const json = parseJson(text)
  if (!json.ok) return json
  const parsed = ThemeSchema.safeParse(json.value)
  if (!parsed.success) return { ok: false, error: formatIssue(parsed.error) }
  return { ok: true, value: { ...parsed.data, id: newId(), source: 'import' } }
}
