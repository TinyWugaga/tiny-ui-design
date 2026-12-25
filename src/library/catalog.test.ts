import { beforeEach, describe, expect, it } from 'vitest'
import type { ComponentNode } from '../model'
import { useEditor } from '../store/editor'
import { createProject } from '../store/factory'
import { addToCanvas, categoryCounts, filterLibrary } from './catalog'

const state = () => useEditor.getState()
const page = () => state().doc!.pages[0]!

beforeEach(() => state().loadProject(createProject('T')))

describe('categoryCounts', () => {
  it('counts every component per category and in total', () => {
    expect(categoryCounts()).toEqual({ all: 15, actions: 1, forms: 6, containment: 1, navigation: 2, feedback: 2, display: 3 })
  })
})

describe('filterLibrary', () => {
  it('filters by category', () => {
    expect(filterLibrary('forms', '')).toEqual(['Input', 'Textarea', 'Select', 'Checkbox', 'Radio', 'Switch'])
    expect(filterLibrary('display', '')).toEqual(['Badge', 'Avatar', 'Text'])
    expect(filterLibrary('all', '')).toHaveLength(15)
    expect(filterLibrary('navigation', '')).toEqual(['Tabs', 'Navbar'])
    expect(filterLibrary('feedback', '')).toEqual(['Alert', 'Progress'])
  })

  it('applies category and search together', () => {
    expect(filterLibrary('forms', 'switch')).toEqual(['Switch'])
    expect(filterLibrary('actions', 'switch')).toEqual([])
    expect(filterLibrary('all', 'SWITCH')).toEqual(['Switch'])
  })
})

describe('addToCanvas', () => {
  it('adds the component to the current artboard, selects it and returns to the canvas', () => {
    const hashes: string[] = []
    const id = addToCanvas('p1', 'Button', (h) => hashes.push(h))
    const nodes = page().artboards[0]!.nodes as ComponentNode[]
    expect(nodes.map((n) => n.component)).toEqual(['Button'])
    expect(state().ui.selection).toEqual([id])
    expect(hashes).toEqual(['#/p/p1'])
  })

  it('carries initial props and overrides as a single history entry', () => {
    const before = state().past.length
    const init = { props: { variant: 'outlined' }, overrides: { shadow: { raw: '4px 4px 0 var(--tui-color-primary)' } } }
    const id = addToCanvas('p1', 'Card', () => {}, init)
    const node = page().artboards[0]!.nodes[0] as ComponentNode
    expect(node.id).toBe(id)
    expect(node.props).toEqual({ variant: 'outlined' })
    expect(node.overrides).toEqual({ shadow: { raw: '4px 4px 0 var(--tui-color-primary)' } })
    expect(node.overrides).not.toBe(init.overrides)
    expect(state().past.length).toBe(before + 1)
    state().undo()
    expect(page().artboards[0]!.nodes).toHaveLength(0)
  })

  it('creates a Desktop artboard first when the page has none, as one undo step', () => {
    state().commit('clear', (d) => void (d.pages[0]!.artboards = []))
    const before = state().past.length
    const id = addToCanvas('p1', 'Switch', () => {})
    expect(page().artboards).toHaveLength(1)
    expect(page().artboards[0]!.breakpoint).toBe('desktop')
    expect((page().artboards[0]!.nodes[0] as ComponentNode).component).toBe('Switch')
    expect(state().ui.selection).toEqual([id])
    expect(state().past.length).toBe(before + 1)
    state().undo()
    expect(page().artboards).toHaveLength(0)
  })
})
