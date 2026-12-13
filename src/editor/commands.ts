import { newId, type Id, type Node, type Project } from '../model'
import { useEditor } from '../store/editor'
import { targetArtboard } from './actions'
import { findArtboard, locateNode } from './tree'

const st = () => useEditor.getState()

export function cloneWithNewIds(n: Node): Node {
  const copy = structuredClone(n) as Node
  const reid = (x: Node) => {
    x.id = newId()
    if (x.kind === 'group') x.children.forEach(reid)
  }
  reid(copy)
  return copy
}

/** Keeps only ids whose ancestors are not also in the list, so a group and its child are not processed twice. */
export function topLevelIds(doc: Project, ids: readonly Id[]): Id[] {
  return ids.filter((id) => {
    const loc = locateNode(doc, id)
    return loc && !loc.chain.some((g) => ids.includes(g.id))
  })
}

export function nudge(dx: number, dy: number) {
  const { doc, ui, commit } = st()
  if (!doc || ui.selection.length === 0) return
  const key = `nudge:${ui.selection.join(',')}`
  commit('微調位置', (d) => {
    for (const id of topLevelIds(doc, ui.selection)) {
      const loc = locateNode(d as Project, id)
      if (loc) {
        loc.node.x += dx
        loc.node.y += dy
        continue
      }
      const ab = findArtboard(d as Project, id)
      if (ab) {
        ab.artboard.canvasX += dx
        ab.artboard.canvasY += dy
      }
    }
  }, { mergeKey: key })
}

export function deleteSelection() {
  const { doc, ui, commit, setUi } = st()
  if (!doc || ui.selection.length === 0) return
  const nodeIds = topLevelIds(doc, ui.selection)
  const artboardIds = ui.selection.filter((id) => findArtboard(doc, id))
  if (artboardIds.length) {
    const count = artboardIds.reduce((n, id) => n + (findArtboard(doc, id)?.artboard.nodes.length ?? 0), 0)
    if (count > 0 && !window.confirm(`刪除 ${artboardIds.length} 個畫板與其中 ${count} 個元件？`)) return
  }
  commit('刪除', (d) => {
    for (const id of nodeIds) {
      const loc = locateNode(d as Project, id)
      if (loc) loc.siblings.splice(loc.index, 1)
    }
    for (const id of artboardIds) {
      const ab = findArtboard(d as Project, id)
      if (ab) ab.page.artboards.splice(ab.index, 1)
    }
  })
  setUi({ selection: [] })
}

export const DUPLICATE_OFFSET = 16

export function duplicateSelection() {
  const { doc, ui, commit, setUi } = st()
  if (!doc) return
  const ids = topLevelIds(doc, ui.selection)
  if (ids.length === 0) return
  const copies = new Map<Id, Node>()
  for (const id of ids) {
    const n = locateNode(doc, id)?.node
    if (!n) continue
    const copy = cloneWithNewIds(n)
    copy.x += DUPLICATE_OFFSET
    copy.y += DUPLICATE_OFFSET
    copy.name = `${n.name} copy`
    copies.set(id, copy)
  }
  const created = [...copies.values()].map((c) => c.id)
  commit('複製', (d) => {
    for (const [id, copy] of copies) {
      const loc = locateNode(d as Project, id)
      if (loc) loc.siblings.splice(loc.index + 1, 0, copy)
    }
  })
  setUi({ selection: created })
}

let clipboard: { nodes: Node[]; pastes: number } | null = null

export function copySelection(): number {
  const { doc, ui } = st()
  if (!doc) return 0
  const nodes = topLevelIds(doc, ui.selection)
    .map((id) => locateNode(doc, id)?.node)
    .filter((n): n is Node => !!n)
  if (nodes.length) clipboard = { nodes: structuredClone(nodes), pastes: 0 }
  return nodes.length
}

export function paste() {
  const { doc, ui, commit, setUi } = st()
  if (!doc || !clipboard) return
  const artboard = targetArtboard(doc, ui)
  if (!artboard) return
  clipboard.pastes++
  const offset = DUPLICATE_OFFSET * clipboard.pastes
  const copies = clipboard.nodes.map((n) => {
    const c = cloneWithNewIds(n)
    c.x += offset
    c.y += offset
    return c
  })
  commit('貼上', (d) => {
    const ab = findArtboard(d as Project, artboard.id)
    ab?.artboard.nodes.push(...copies)
  })
  setUi({ selection: copies.map((c) => c.id) })
}

/** Moves selected nodes one step up (+1) or down (-1) in their sibling order. */
export function reorder(dir: 1 | -1) {
  const { doc, ui, commit } = st()
  if (!doc) return
  const ids = topLevelIds(doc, ui.selection)
  if (ids.length === 0) return
  commit(dir > 0 ? '上移一層' : '下移一層', (d) => {
    const order = ids
      .map((id) => ({ id, index: locateNode(d as Project, id)?.index ?? -1 }))
      .sort((a, b) => (dir > 0 ? b.index - a.index : a.index - b.index))
    for (const { id } of order) {
      const loc = locateNode(d as Project, id)
      if (!loc) continue
      const to = loc.index + dir
      if (to < 0 || to >= loc.siblings.length || ids.includes(loc.siblings[to]!.id)) continue
      const [n] = loc.siblings.splice(loc.index, 1)
      loc.siblings.splice(to, 0, n!)
    }
  })
}

export function handleEditorKey(e: KeyboardEvent): boolean {
  const mod = e.metaKey || e.ctrlKey
  const k = e.key
  const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  if (arrows[k] && !mod) {
    const step = e.shiftKey ? 10 : 1
    const [x, y] = arrows[k]!
    nudge(x * step, y * step)
    return true
  }
  if ((k === 'Delete' || k === 'Backspace') && !mod) return deleteSelection(), true
  if (mod && k.toLowerCase() === 'd') return duplicateSelection(), true
  if (mod && k.toLowerCase() === 'c') return copySelection() > 0
  if (mod && k.toLowerCase() === 'v') return paste(), true
  if (mod && (k === ']' || e.code === 'BracketRight')) return reorder(1), true
  if (mod && (k === '[' || e.code === 'BracketLeft')) return reorder(-1), true
  return false
}
