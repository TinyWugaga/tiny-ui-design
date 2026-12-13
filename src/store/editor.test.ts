import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project } from '../model'
import type { StoragePort } from '../platform/ports'
import { startAutosave } from './autosave'
import { createEditorStore } from './editor'
import { createPage, createProject } from './factory'

const setup = (limit?: number) => {
  let t = 1000
  const clock = { now: () => t, advance: (ms: number) => (t += ms) }
  const store = createEditorStore(clock.now, limit)
  store.getState().loadProject(createProject('Demo', new Date('2026-12-14T00:00:00Z')))
  return { store, clock }
}
const pageNames = (s: ReturnType<typeof setup>['store']) => s.getState().doc!.pages.map((p) => p.name)

describe('commit / undo / redo', () => {
  it('records a commit and undoes / redoes it', () => {
    const { store } = setup()
    store.getState().commit('add page', (d) => void d.pages.push(createPage('Page 2')))
    expect(pageNames(store)).toEqual(['Page 1', 'Page 2'])
    store.getState().undo()
    expect(pageNames(store)).toEqual(['Page 1'])
    store.getState().redo()
    expect(pageNames(store)).toEqual(['Page 1', 'Page 2'])
  })

  it('ignores no-op commits and clears redo on new commit', () => {
    const { store } = setup()
    store.getState().commit('noop', () => {})
    expect(store.getState().past).toHaveLength(0)
    store.getState().commit('rename', (d) => void (d.name = 'A'))
    store.getState().undo()
    store.getState().commit('rename', (d) => void (d.name = 'B'))
    expect(store.getState().future).toHaveLength(0)
  })

  it('loadProject clears history', () => {
    const { store } = setup()
    store.getState().commit('rename', (d) => void (d.name = 'A'))
    store.getState().loadProject(createProject('Other'))
    expect(store.getState().past).toHaveLength(0)
  })
})

describe('transactions', () => {
  it('merges begin/update/end into one entry', () => {
    const { store } = setup()
    const s = store.getState()
    s.begin('drag')
    for (let i = 1; i <= 20; i++) store.getState().update((d) => void (d.pages[0]!.artboards[0]!.canvasX = i * 10))
    store.getState().end()
    expect(store.getState().past).toHaveLength(1)
    expect(store.getState().doc!.pages[0]!.artboards[0]!.canvasX).toBe(200)
    store.getState().undo()
    expect(store.getState().doc!.pages[0]!.artboards[0]!.canvasX).toBe(0)
    store.getState().redo()
    expect(store.getState().doc!.pages[0]!.artboards[0]!.canvasX).toBe(200)
  })

  it('cancel reverts the transaction without history', () => {
    const { store } = setup()
    store.getState().begin('drag')
    store.getState().update((d) => void (d.name = 'moved'))
    store.getState().cancel()
    expect(store.getState().doc!.name).toBe('Demo')
    expect(store.getState().past).toHaveLength(0)
  })

  it('an empty transaction leaves no history', () => {
    const { store } = setup()
    store.getState().begin('click')
    store.getState().end()
    expect(store.getState().past).toHaveLength(0)
  })

  it('merges commits sharing a mergeKey within 500ms', () => {
    const { store, clock } = setup()
    const nudge = () => store.getState().commit('nudge', (d) => void (d.pages[0]!.artboards[0]!.canvasX += 1), { mergeKey: 'nudge' })
    nudge(); clock.advance(200); nudge(); clock.advance(200); nudge()
    expect(store.getState().past).toHaveLength(1)
    clock.advance(600); nudge()
    expect(store.getState().past).toHaveLength(2)
    store.getState().undo()
    store.getState().undo()
    expect(store.getState().doc!.pages[0]!.artboards[0]!.canvasX).toBe(0)
  })
})

describe('history limit', () => {
  it('keeps at most 200 entries by default', () => {
    const { store } = setup()
    for (let i = 0; i < 205; i++) store.getState().commit('rename', (d) => void (d.name = `n${i}`))
    expect(store.getState().past).toHaveLength(200)
    for (let i = 0; i < 200; i++) store.getState().undo()
    expect(store.getState().doc!.name).toBe('n4')
  })
})

describe('autosave', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const fakeStorage = (fail = false) => {
    const saved: Project[] = []
    const storage: StoragePort = {
      listProjects: async () => [],
      loadProject: async () => null,
      saveProject: async (p) => {
        if (fail) throw new Error('quota exceeded')
        saved.push(p)
      },
      deleteProject: async () => {},
    }
    return { storage, saved }
  }

  it('debounces saves by 800ms and does not save on load', async () => {
    const { store } = setup()
    const { storage, saved } = fakeStorage()
    const stop = startAutosave(store, storage)
    store.getState().loadProject(createProject('Other'))
    await vi.advanceTimersByTimeAsync(1000)
    expect(saved).toHaveLength(0)
    store.getState().commit('rename', (d) => void (d.name = 'A'))
    await vi.advanceTimersByTimeAsync(500)
    store.getState().commit('rename', (d) => void (d.name = 'B'))
    await vi.advanceTimersByTimeAsync(799)
    expect(saved).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(saved.map((p) => p.name)).toEqual(['B'])
    expect(store.getState().ui.save.kind).toBe('saved')
    stop()
  })

  it('reports a failed save in the status without throwing', async () => {
    const { store } = setup()
    const { storage } = fakeStorage(true)
    const stop = startAutosave(store, storage)
    store.getState().commit('rename', (d) => void (d.name = 'A'))
    await vi.advanceTimersByTimeAsync(800)
    expect(store.getState().ui.save).toEqual({ kind: 'error', message: 'quota exceeded' })
    expect(store.getState().doc!.name).toBe('A')
    stop()
  })
})
