import { newId, type GroupNode, type Node } from '.'

type Tree = { pages: { artboards: { nodes: Node[] }[] }[] }

/** Re-fits every group to the union of its children (children stay put in world space). Returns true if anything changed. */
export function normalizeGroups(nodes: Node[]): boolean {
  let changed = false
  for (const n of nodes) {
    if (n.kind !== 'group') continue
    if (normalizeGroups(n.children)) changed = true
    const kids = n.children
    if (kids.length === 0) continue
    const minX = Math.min(...kids.map((c) => c.x))
    const minY = Math.min(...kids.map((c) => c.y))
    const maxX = Math.max(...kids.map((c) => c.x + c.width))
    const maxY = Math.max(...kids.map((c) => c.y + c.height))
    if (minX !== 0 || minY !== 0) {
      for (const c of kids) {
        c.x -= minX
        c.y -= minY
      }
      n.x += minX
      n.y += minY
      changed = true
    }
    if (n.width !== maxX - minX || n.height !== maxY - minY) {
      n.width = maxX - minX
      n.height = maxY - minY
      changed = true
    }
  }
  return changed
}

/** Removes empty groups. */
export function pruneEmptyGroups(nodes: Node[]): boolean {
  let changed = false
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!
    if (n.kind !== 'group') continue
    if (pruneEmptyGroups(n.children)) changed = true
    if (n.children.length === 0) {
      nodes.splice(i, 1)
      changed = true
    }
  }
  return changed
}

export function normalizeTree(doc: Tree): void {
  for (const p of doc.pages)
    for (const a of p.artboards) {
      pruneEmptyGroups(a.nodes)
      normalizeGroups(a.nodes)
    }
}

/** Wraps the siblings at `indices` into a new group placed at the topmost of their positions. */
export function groupSiblings(siblings: Node[], indices: number[], name: string): GroupNode {
  const sorted = [...indices].sort((a, b) => a - b)
  const members = sorted.map((i) => siblings[i]!)
  const minX = Math.min(...members.map((c) => c.x))
  const minY = Math.min(...members.map((c) => c.y))
  const group: GroupNode = {
    id: newId(),
    name,
    kind: 'group',
    x: minX,
    y: minY,
    width: Math.max(...members.map((c) => c.x + c.width)) - minX,
    height: Math.max(...members.map((c) => c.y + c.height)) - minY,
    layout: { direction: 'free' },
    children: members.map((c) => ({ ...c, x: c.x - minX, y: c.y - minY })),
  }
  const insertAt = sorted[sorted.length - 1]! - (sorted.length - 1)
  for (const i of [...sorted].reverse()) siblings.splice(i, 1)
  siblings.splice(insertAt, 0, group)
  return group
}

/** Replaces the group at `index` with its children, preserving their world positions and order. */
export function ungroupAt(siblings: Node[], index: number): Node[] {
  const g = siblings[index]
  if (!g || g.kind !== 'group') return []
  const kids = g.children.map((c) => ({ ...c, x: c.x + g.x, y: c.y + g.y }))
  siblings.splice(index, 1, ...kids)
  return kids
}
