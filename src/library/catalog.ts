import { COMPONENT_CATEGORIES, type ComponentCategory } from '../components/categories'
import { COMPONENTS } from '../components/registry'
import { COMPONENT_TYPES, type ComponentType } from '../model'
import { addArtboard, addComponent, fitAll } from '../editor/actions'
import { filterComponents } from '../editor/quickStyle'
import { currentPage } from '../editor/tree'
import { useEditor } from '../store/editor'

export type CategoryFilter = ComponentCategory | 'all'

export function categoryCounts(): Record<CategoryFilter, number> {
  const counts = Object.fromEntries([['all', COMPONENT_TYPES.length], ...COMPONENT_CATEGORIES.map((c) => [c.key, 0])]) as Record<CategoryFilter, number>
  for (const t of COMPONENT_TYPES) counts[COMPONENTS[t].category]++
  return counts
}

export function filterLibrary(category: CategoryFilter, query: string): ComponentType[] {
  return filterComponents(query).filter((t) => category === 'all' || COMPONENTS[t].category === category)
}

export const canvasHash = (projectId: string) => `#/p/${encodeURIComponent(projectId)}`

export function addToCanvas(
  projectId: string,
  type: ComponentType,
  navigate: (hash: string) => void = (h) => void (window.location.hash = h),
  init?: Parameters<typeof addComponent>[2],
): string | undefined {
  const s = useEditor.getState()
  if (!s.doc) return
  const needsArtboard = !currentPage(s.doc, s.ui.pageId)?.artboards.length
  s.begin('加入畫布')
  if (needsArtboard) addArtboard('desktop')
  const id = addComponent(type, undefined, init)
  useEditor.getState().end()
  if (needsArtboard) fitAll()
  if (id) navigate(canvasHash(projectId))
  return id
}
