import type { Artboard, Id, Node, Page, Project } from '../model'

export interface NodeLocation {
  page: Page
  artboard: Artboard
  chain: Node[]
  node: Node
  siblings: Node[]
  index: number
}

type Tree = { pages: { artboards: { nodes: Node[] }[] }[] }

function walk(nodes: Node[], id: Id, chain: Node[]): { chain: Node[]; node: Node; siblings: Node[]; index: number } | null {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!
    if (n.id === id) return { chain, node: n, siblings: nodes, index: i }
    if (n.kind === 'group') {
      const r = walk(n.children, id, [...chain, n])
      if (r) return r
    }
  }
  return null
}

export function locateNode(doc: Project, id: Id): NodeLocation | null {
  for (const page of doc.pages)
    for (const artboard of page.artboards) {
      const r = walk(artboard.nodes, id, [])
      if (r) return { page, artboard, ...r }
    }
  return null
}

export function locateInTree<T extends Tree>(doc: T, id: Id) {
  for (const page of doc.pages)
    for (const artboard of page.artboards) {
      const r = walk(artboard.nodes as Node[], id, [])
      if (r) return { page, artboard, ...r }
    }
  return null
}

export function findArtboard(doc: Project, id: Id): { page: Page; artboard: Artboard; index: number } | null {
  for (const page of doc.pages) {
    const index = page.artboards.findIndex((a) => a.id === id)
    if (index >= 0) return { page, artboard: page.artboards[index]!, index }
  }
  return null
}

export function currentPage(doc: Project, pageId: Id | null): Page | undefined {
  return doc.pages.find((p) => p.id === pageId) ?? doc.pages[0]
}

export function* iterNodes(nodes: Node[]): Generator<Node> {
  for (const n of nodes) {
    yield n
    if (n.kind === 'group') yield* iterNodes(n.children)
  }
}

export function activeTheme(doc: Project) {
  return doc.themes.find((t) => t.id === doc.activeThemeId) ?? doc.themes[0]!
}
