import { describe, expect, it } from 'vitest'
import type { Artboard, ComponentNode, GroupNode } from '../model'
import { fitRect, nodeWorldRect, rectToScreen, screenToLocal, screenToWorld, worldToLocal, worldToScreen, zoomAt } from './coords'

const comp = (id: string, x: number, y: number): ComponentNode => ({
  id, name: id, kind: 'component', component: 'Button', x, y, width: 100, height: 40, props: {}, overrides: {},
})
const group = (id: string, x: number, y: number, children: (ComponentNode | GroupNode)[]): GroupNode => ({
  id, name: id, kind: 'group', x, y, width: 300, height: 200, children, layout: { direction: 'free' },
})
const leaf = comp('leaf', 7, 9)
const inner = group('inner', 20, 30, [leaf])
const outer = group('outer', 100, 200, [inner])
const artboard: Artboard = { id: 'ab', name: 'A', breakpoint: 'desktop', width: 1440, height: 1024, canvasX: 500, canvasY: -40, nodes: [outer] }

describe('coords', () => {
  it('round-trips world ↔ screen at non-100% zoom with pan', () => {
    for (const vp of [{ zoom: 0.5, panX: 13, panY: -7 }, { zoom: 2, panX: -300, panY: 120 }]) {
      const w = { x: 123.5, y: -45 }
      const s = worldToScreen(w, vp)
      expect(s).toEqual({ x: w.x * vp.zoom + vp.panX, y: w.y * vp.zoom + vp.panY })
      expect(screenToWorld(s, vp)).toEqual(w)
    }
  })

  it('computes a nested node world rect through artboard and groups', () => {
    expect(nodeWorldRect(artboard, [outer, inner], leaf)).toEqual({ x: 500 + 100 + 20 + 7, y: -40 + 200 + 30 + 9, width: 100, height: 40 })
  })

  it('maps a screen point to the local space of a nested parent at 50% zoom', () => {
    const vp = { zoom: 0.5, panX: 10, panY: 20 }
    const world = nodeWorldRect(artboard, [outer, inner], leaf)
    const screen = worldToScreen(world, vp)
    expect(screenToLocal(screen, vp, artboard, [outer, inner])).toEqual({ x: leaf.x, y: leaf.y })
    expect(worldToLocal(world, artboard, [outer])).toEqual({ x: inner.x + leaf.x, y: inner.y + leaf.y })
  })

  it('scales rect size into screen space', () => {
    expect(rectToScreen({ x: 10, y: 10, width: 100, height: 40 }, { zoom: 2, panX: 5, panY: 5 })).toEqual({ x: 25, y: 25, width: 200, height: 80 })
  })

  it('zoomAt keeps the anchor fixed and clamps 10%–400%', () => {
    const vp = { zoom: 1, panX: 40, panY: 60 }
    const anchor = { x: 300, y: 200 }
    const before = screenToWorld(anchor, vp)
    const next = zoomAt(vp, anchor, 2.5)
    expect(screenToWorld(anchor, next).x).toBeCloseTo(before.x)
    expect(screenToWorld(anchor, next).y).toBeCloseTo(before.y)
    expect(zoomAt(vp, anchor, 10).zoom).toBe(4)
    expect(zoomAt(vp, anchor, 0.01).zoom).toBe(0.1)
  })

  it('fitRect centers the rect and never zooms past 100%', () => {
    const vp = fitRect({ x: 0, y: 0, width: 1440, height: 1024 }, { width: 800, height: 600 }, 50)
    expect(vp.zoom).toBeCloseTo(Math.min(700 / 1440, 500 / 1024))
    const small = fitRect({ x: 0, y: 0, width: 100, height: 100 }, { width: 800, height: 600 })
    expect(small.zoom).toBe(1)
    expect(small.panX).toBe(350)
  })
})
