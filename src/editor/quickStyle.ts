import { COMPONENTS } from '../components/registry'
import { COMPONENT_TYPES, type ColorKey, type ComponentType, type Id, type Project, type StyleOverrides, type StyleValue } from '../model'
import { useEditor } from '../store/editor'
import { findArtboard, locateNode } from './tree'

export function filterComponents(query: string): ComponentType[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...COMPONENT_TYPES]
  return COMPONENT_TYPES.filter((t) => t.toLowerCase().includes(q) || COMPONENTS[t].label.toLowerCase().includes(q))
}

export const BG_SWATCHES: readonly ColorKey[] = ['surface', 'background', 'secondary', 'primary', 'text']

const hard = (px: number): StyleValue => ({ raw: `${px}px ${px}px 0 var(--tui-color-primary)` })

export const SHADOW_PRESETS: readonly { id: string; label: string; value: StyleValue }[] = [
  { id: 'none', label: '無', value: { raw: 'none' } },
  { id: 'hard2', label: '硬邊 2px', value: hard(2) },
  { id: 'hard4', label: '硬邊 4px', value: hard(4) },
  { id: 'soft', label: '柔和', value: { token: 'shadow.md' } },
]

export const RADIUS_MAX = 16

export function setOverride<K extends keyof StyleOverrides>(id: Id, key: K, value: StyleOverrides[K]) {
  useEditor.getState().commit('修改樣式', (d) => {
    const loc = locateNode(d as Project, id)
    if (loc?.node.kind === 'component') loc.node.overrides[key] = value
  }, { mergeKey: `${id}:ov.${key}` })
}

/** Slider drags run inside a store transaction so the whole drag is one history entry regardless of pace. */
export function beginRadiusDrag() {
  const s = useEditor.getState()
  if (!s.txn) s.begin('修改圓角')
}

export function setRadius(id: Id, px: number) {
  setOverride(id, 'radius', { raw: `${Math.round(Math.min(RADIUS_MAX, Math.max(0, px)))}px` })
}

export function endRadiusDrag() {
  const s = useEditor.getState()
  if (s.txn?.label === '修改圓角') s.end()
}

export function selectionSummary(doc: Project, selection: Id[]): { name: string; x: number; y: number } | null {
  if (selection.length !== 1) return null
  const id = selection[0]!
  const loc = locateNode(doc, id)
  if (loc) return { name: loc.node.name, x: loc.node.x, y: loc.node.y }
  const ab = findArtboard(doc, id)
  return ab ? { name: ab.artboard.name, x: ab.artboard.canvasX, y: ab.artboard.canvasY } : null
}
