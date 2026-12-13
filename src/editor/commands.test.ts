import { beforeEach, describe, expect, it } from 'vitest'
import { useEditor } from '../store/editor'
import { createProject } from '../store/factory'
import { addComponent } from './actions'
import { copySelection, deleteSelection, duplicateSelection, nudge, paste, reorder } from './commands'

const nodes = () => useEditor.getState().doc!.pages[0]!.artboards[0]!.nodes
const abId = () => useEditor.getState().doc!.pages[0]!.artboards[0]!.id

beforeEach(() => {
  useEditor.getState().loadProject(createProject('T'))
  addComponent('Button', { artboardId: abId(), center: { x: 100, y: 100 } })
  addComponent('Card', { artboardId: abId(), center: { x: 500, y: 300 } })
  useEditor.getState().setUi({ selection: [nodes()[0]!.id] })
})

describe('editor commands', () => {
  it('duplicates with new ids, offset and selection', () => {
    duplicateSelection()
    const [a, copy] = nodes()
    expect(nodes()).toHaveLength(3)
    expect(copy!.id).not.toBe(a!.id)
    expect([copy!.x - a!.x, copy!.y - a!.y]).toEqual([16, 16])
    expect(useEditor.getState().ui.selection).toEqual([copy!.id])
    useEditor.getState().undo()
    expect(nodes()).toHaveLength(2)
  })

  it('pastes copies with increasing offsets', () => {
    copySelection()
    paste()
    paste()
    const xs = nodes().map((n) => n.x)
    expect(xs.slice(2)).toEqual([xs[0]! + 16, xs[0]! + 32])
    expect(new Set(nodes().map((n) => n.id)).size).toBe(4)
  })

  it('reorders within siblings and stops at the ends', () => {
    const [btn, card] = nodes()
    reorder(1)
    expect(nodes().map((n) => n.id)).toEqual([card!.id, btn!.id])
    reorder(1)
    expect(nodes().map((n) => n.id)).toEqual([card!.id, btn!.id])
    reorder(-1)
    expect(nodes().map((n) => n.id)).toEqual([btn!.id, card!.id])
  })

  it('deletes the selection and undo restores it', () => {
    deleteSelection()
    expect(nodes()).toHaveLength(1)
    expect(useEditor.getState().ui.selection).toEqual([])
    useEditor.getState().undo()
    expect(nodes()).toHaveLength(2)
  })

  it('merges rapid nudges into one history entry', () => {
    const before = useEditor.getState().past.length
    nudge(1, 0)
    nudge(1, 0)
    nudge(0, 10)
    expect(useEditor.getState().past.length - before).toBe(1)
    expect(nodes()[0]!.x).toBe(42)
  })
})
