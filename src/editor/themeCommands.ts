import { newId, type Id, type Project, type Theme } from '../model'
import { useEditor } from '../store/editor'
import { NEUTRAL_THEME_ID } from '../theme/neutral'

const commit = (...a: Parameters<ReturnType<typeof useEditor.getState>['commit']>) => useEditor.getState().commit(...a)

export const canDeleteTheme = (doc: Project, id: Id) => id !== NEUTRAL_THEME_ID && doc.themes.length > 1

export function setActiveTheme(id: Id) {
  commit('切換 theme', (d) => {
    if (d.themes.some((t) => t.id === id)) d.activeThemeId = id
  })
}

export function addTheme(theme: Theme, activate = true) {
  commit('加入 theme', (d) => {
    d.themes.push(theme)
    if (activate) d.activeThemeId = theme.id
  })
}

export function duplicateTheme(id: Id): Id | undefined {
  const doc = useEditor.getState().doc
  const src = doc?.themes.find((t) => t.id === id)
  if (!src) return
  const copy: Theme = { ...structuredClone(src), id: newId(), name: `${src.name} 副本`, source: src.source === 'preset' ? 'import' : src.source }
  addTheme(copy)
  return copy.id
}

export function deleteTheme(id: Id) {
  const doc = useEditor.getState().doc
  if (!doc || !canDeleteTheme(doc, id)) return
  commit('刪除 theme', (d) => {
    d.themes = d.themes.filter((t) => t.id !== id)
    if (d.activeThemeId === id) d.activeThemeId = d.themes.find((t) => t.id === NEUTRAL_THEME_ID)?.id ?? d.themes[0]!.id
  })
}

export function editTheme(id: Id, field: string, fn: (t: Theme) => void) {
  commit('修改 theme', (d) => {
    const t = d.themes.find((x) => x.id === id)
    if (t) fn(t as Theme)
  }, { mergeKey: `theme:${id}:${field}` })
}
