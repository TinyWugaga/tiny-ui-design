import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComponentNode } from '../model'
import { useEditor } from '../store/editor'
import { createProject } from '../store/factory'
import { addComponent } from './actions'
import {
  BG_SWATCHES,
  SHADOW_PRESETS,
  beginRadiusDrag,
  endRadiusDrag,
  filterComponents,
  selectionSummary,
  setOverride,
  setRadius,
} from './quickStyle'

const node = () => useEditor.getState().doc!.pages[0]!.artboards[0]!.nodes[0] as ComponentNode
const abId = () => useEditor.getState().doc!.pages[0]!.artboards[0]!.id

beforeEach(() => {
  useEditor.getState().loadProject(createProject('T'))
  addComponent('Button', { artboardId: abId(), center: { x: 100, y: 100 } })
})

afterEach(() => vi.useRealTimers())

describe('filterComponents', () => {
  it('matches label or type case-insensitively', () => {
    expect(filterComponents('IN')).toEqual(['Input'])
    expect(filterComponents('box')).toEqual(['Checkbox'])
    expect(filterComponents('按鈕')).toEqual(['Button', 'Radio'])
    expect(filterComponents('zzz')).toEqual([])
  })

  it('returns everything for a blank query', () => {
    expect(filterComponents('  ')).toHaveLength(14)
  })
})

describe('quick style controls', () => {
  it('writes swatch and shadow presets as the same values as existing fields', () => {
    expect(BG_SWATCHES).toEqual(['surface', 'background', 'secondary', 'primary', 'text'])
    setOverride(node().id, 'background', { token: 'colors.primary' })
    expect(node().overrides.background).toEqual({ token: 'colors.primary' })
    const hard4 = SHADOW_PRESETS.find((p) => p.id === 'hard4')!
    setOverride(node().id, 'shadow', hard4.value)
    expect(node().overrides.shadow).toEqual({ raw: '4px 4px 0 var(--tui-color-primary)' })
    expect(SHADOW_PRESETS.map((p) => p.value)).toEqual([
      { raw: 'none' },
      { raw: '2px 2px 0 var(--tui-color-primary)' },
      { raw: '4px 4px 0 var(--tui-color-primary)' },
      { token: 'shadow.md' },
    ])
  })

  it('merges a whole radius drag into one history entry, even when slow', () => {
    vi.useFakeTimers()
    const id = node().id
    const before = useEditor.getState().past.length
    beginRadiusDrag()
    for (let n = 0; n <= 16; n++) {
      setRadius(id, n)
      vi.advanceTimersByTime(800)
    }
    endRadiusDrag()
    expect(node().overrides.radius).toEqual({ raw: '16px' })
    expect(useEditor.getState().past.length).toBe(before + 1)
    useEditor.getState().undo()
    expect(node().overrides.radius).toBeUndefined()
  })

  it('a radius change without a drag still commits', () => {
    setRadius(node().id, 6)
    expect(node().overrides.radius).toEqual({ raw: '6px' })
  })
})

describe('selectionSummary', () => {
  it('reports name and position, null when empty', () => {
    const doc = () => useEditor.getState().doc!
    expect(selectionSummary(doc(), [])).toBeNull()
    const n = node()
    expect(selectionSummary(doc(), [n.id])).toEqual({ name: n.name, x: n.x, y: n.y })
  })
})
