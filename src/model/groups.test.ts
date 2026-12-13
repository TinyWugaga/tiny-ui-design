import { describe, expect, it } from 'vitest'
import type { ComponentNode, GroupNode, Node } from '.'
import { groupSiblings, normalizeGroups, pruneEmptyGroups, ungroupAt } from './groups'

const c = (id: string, x: number, y: number, w = 100, h = 40): ComponentNode => ({
  id, name: id, kind: 'component', component: 'Button', x, y, width: w, height: h, props: {}, overrides: {},
})

describe('groups', () => {
  it('groups siblings with bounds = union and children relative to the group', () => {
    const nodes: Node[] = [c('a', 10, 20), c('b', 200, 100, 50, 50), c('z', 0, 0)]
    const g = groupSiblings(nodes, [0, 1], 'G')
    expect(nodes.map((n) => n.id)).toEqual([g.id, 'z'])
    expect([g.x, g.y, g.width, g.height]).toEqual([10, 20, 240, 130])
    expect(g.children.map((k) => [k.id, k.x, k.y])).toEqual([['a', 0, 0], ['b', 190, 80]])
  })

  it('places the group at the topmost member position', () => {
    const nodes: Node[] = [c('a', 0, 0), c('x', 0, 0), c('b', 0, 0), c('y', 0, 0)]
    groupSiblings(nodes, [0, 2], 'G')
    expect(nodes.map((n) => n.kind === 'group' ? 'G' : n.id)).toEqual(['x', 'G', 'y'])
  })

  it('ungroup restores world positions and order', () => {
    const nodes: Node[] = [c('a', 10, 20), c('b', 200, 100, 50, 50)]
    const g = groupSiblings(nodes, [0, 1], 'G')
    g.x += 5
    ungroupAt(nodes, 0)
    expect(nodes.map((n) => [n.id, n.x, n.y])).toEqual([['a', 15, 20], ['b', 205, 100]])
  })

  it('normalizes a group after a child moves outside its bounds, keeping world positions', () => {
    const nodes: Node[] = [c('a', 10, 20), c('b', 200, 100, 50, 50)]
    const g = groupSiblings(nodes, [0, 1], 'G') as GroupNode
    g.children[0]!.x = -30
    const worldBefore = g.children.map((k) => k.x + g.x)
    expect(normalizeGroups(nodes)).toBe(true)
    expect(g.children.map((k) => k.x + g.x)).toEqual(worldBefore)
    expect(Math.min(...g.children.map((k) => k.x))).toBe(0)
    expect(g.width).toBe(270)
    expect(normalizeGroups(nodes)).toBe(false)
  })

  it('prunes empty groups', () => {
    const nodes: Node[] = [{ id: 'g', name: 'g', kind: 'group', x: 0, y: 0, width: 0, height: 0, layout: { direction: 'free' }, children: [] }]
    expect(pruneEmptyGroups(nodes)).toBe(true)
    expect(nodes).toEqual([])
  })
})
