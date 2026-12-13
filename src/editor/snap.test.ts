import { describe, expect, it } from 'vitest'
import { collectTargets, movingLines, resizeRect, snapLines, snapMove } from './snap'

const artboard = { x: 0, y: 0, width: 1000, height: 800 }
const sibling = { x: 400, y: 300, width: 200, height: 100 }
const targets = collectTargets([artboard, sibling])

describe('snapMove', () => {
  it('snaps the left edge to the artboard edge within the threshold', () => {
    const r = snapMove({ x: 4, y: 100, width: 100, height: 40 }, targets, 6)
    expect(r.dx).toBe(-4)
    expect(r.guidesX).toEqual([0])
  })

  it('snaps the center to the artboard center line', () => {
    const r = snapMove({ x: 447, y: 600, width: 100, height: 40 }, targets, 6)
    expect(r.dx).toBe(3)
    expect(r.guidesX).toContain(500)
  })

  it('snaps right edge to a sibling left edge and top to sibling bottom', () => {
    const r = snapMove({ x: 295, y: 402, width: 100, height: 40 }, targets, 6)
    expect(r.dx).toBe(5)
    expect(r.dy).toBe(-2)
    expect(r.guidesX).toContain(400)
    expect(r.guidesY).toContain(400)
  })

  it('does not snap beyond the threshold', () => {
    const r = snapMove({ x: 20, y: 120, width: 100, height: 40 }, targets, 6)
    expect(r).toEqual({ dx: 0, dy: 0, guidesX: [], guidesY: [] })
  })

  it('picks the closest of several candidates', () => {
    const r = snapLines({ x: [398], y: [] }, { x: [395, 400], y: [] }, 6)
    expect(r.dx).toBe(2)
  })

  it('threshold scales with zoom (6 screen px = 3 world units at 200%)', () => {
    expect(snapMove({ x: 4, y: 100, width: 100, height: 40 }, targets, 6 / 2).dx).toBe(0)
    expect(snapMove({ x: 2, y: 100, width: 100, height: 40 }, targets, 6 / 2).dx).toBe(-2)
  })
})

describe('resizeRect', () => {
  const orig = { x: 100, y: 100, width: 200, height: 100 }

  it('keeps the opposite edge fixed', () => {
    expect(resizeRect(orig, 'e', 50, 999)).toEqual({ x: 100, y: 100, width: 250, height: 100 })
    expect(resizeRect(orig, 'nw', 20, 10)).toEqual({ x: 120, y: 110, width: 180, height: 90 })
    expect(resizeRect(orig, 's', 0, -30)).toEqual({ x: 100, y: 100, width: 200, height: 70 })
  })

  it('enforces the 8×8 minimum', () => {
    expect(resizeRect(orig, 'se', -500, -500)).toEqual({ x: 100, y: 100, width: 8, height: 8 })
    expect(resizeRect(orig, 'w', 500, 0)).toEqual({ x: 292, y: 100, width: 8, height: 100 })
  })

  it('keeps aspect ratio with shift on corners and edges', () => {
    const r = resizeRect(orig, 'se', 100, 0, { keepAspect: true })
    expect(r).toEqual({ x: 100, y: 100, width: 300, height: 150 })
    const e = resizeRect(orig, 'e', 100, 0, { keepAspect: true })
    expect(e.width / e.height).toBeCloseTo(2)
    expect(e.y + e.height / 2).toBeCloseTo(150)
    const tiny = resizeRect(orig, 'se', -300, -300, { keepAspect: true })
    expect(tiny.height).toBe(8)
    expect(tiny.width).toBe(16)
  })

  it('reports only the lines that move for a handle', () => {
    expect(movingLines(orig, 'ne')).toEqual({ x: [300], y: [100] })
    expect(movingLines(orig, 'w')).toEqual({ x: [100], y: [] })
  })
})
