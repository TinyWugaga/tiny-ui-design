import { applyPatches, enablePatches, produceWithPatches, type Draft, type Patch } from 'immer'
import { create } from 'zustand'
import { normalizeTree, type Id, type Project } from '../model'
import { HISTORY_LIMIT, pushEntry, type HistoryEntry } from './history'

enablePatches()

export type SaveStatus = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved'; at: number } | { kind: 'error'; message: string }

export interface Viewport {
  zoom: number
  panX: number
  panY: number
}

export interface UiState {
  pageId: Id | null
  selection: Id[]
  enteredGroupId: Id | null
  viewport: Viewport
  save: SaveStatus
}

interface Txn {
  label: string
  patches: Patch[]
  inversePatches: Patch[]
}

export interface EditorState {
  doc: Project | null
  ui: UiState
  past: HistoryEntry[]
  future: HistoryEntry[]
  txn: Txn | null
  loadProject(p: Project): void
  closeProject(): void
  commit(label: string, recipe: (d: Draft<Project>) => void, opts?: { mergeKey?: string }): void
  begin(label: string): void
  update(recipe: (d: Draft<Project>) => void): void
  end(): void
  cancel(): void
  undo(): void
  redo(): void
  setUi(patch: Partial<UiState> | ((ui: UiState) => Partial<UiState>)): void
}

export const initialUi = (): UiState => ({
  pageId: null,
  selection: [],
  enteredGroupId: null,
  viewport: { zoom: 1, panX: 0, panY: 0 },
  save: { kind: 'idle' },
})

export const createEditorStore = (now: () => number = Date.now, limit = HISTORY_LIMIT) =>
  create<EditorState>()((set, get) => ({
    doc: null,
    ui: initialUi(),
    past: [],
    future: [],
    txn: null,

    loadProject(p) {
      set({ doc: p, past: [], future: [], txn: null, ui: { ...initialUi(), pageId: p.pages[0]?.id ?? null } })
    },

    closeProject() {
      set({ doc: null, past: [], future: [], txn: null, ui: initialUi() })
    },

    commit(label, recipe, opts) {
      const { doc, txn } = get()
      if (!doc) return
      if (txn) {
        get().update(recipe)
        return
      }
      const [next, patches, inversePatches] = produceWithPatches(doc, (d) => {
        recipe(d)
        normalizeTree(d)
      })
      if (patches.length === 0) return
      set((s) => ({
        doc: next,
        past: pushEntry(s.past, { label, patches, inversePatches, mergeKey: opts?.mergeKey, at: now() }, limit),
        future: [],
      }))
    },

    begin(label) {
      if (!get().doc) return
      set({ txn: { label, patches: [], inversePatches: [] } })
    },

    update(recipe) {
      const { doc, txn } = get()
      if (!doc || !txn) return
      const [next, patches, inversePatches] = produceWithPatches(doc, recipe)
      if (patches.length === 0) return
      set({
        doc: next,
        txn: { ...txn, patches: [...txn.patches, ...patches], inversePatches: [...inversePatches, ...txn.inversePatches] },
      })
    },

    end() {
      const { txn, doc } = get()
      if (!txn || !doc) return
      const [next, np, ninv] = produceWithPatches(doc, (d) => void normalizeTree(d))
      const patches = [...txn.patches, ...np]
      const inversePatches = [...ninv, ...txn.inversePatches]
      if (patches.length === 0) {
        set({ txn: null })
        return
      }
      set((s) => ({
        doc: next,
        txn: null,
        past: pushEntry(s.past, { label: txn.label, patches, inversePatches, at: now() }, limit),
        future: [],
      }))
    },

    cancel() {
      const { doc, txn } = get()
      if (!doc || !txn) return
      set({ doc: applyPatches(doc, txn.inversePatches), txn: null })
    },

    undo() {
      const { doc, past, txn } = get()
      if (!doc || txn) return
      const entry = past[past.length - 1]
      if (!entry) return
      set((s) => ({ doc: applyPatches(doc, entry.inversePatches), past: s.past.slice(0, -1), future: [entry, ...s.future] }))
    },

    redo() {
      const { doc, future, txn } = get()
      if (!doc || txn) return
      const entry = future[0]
      if (!entry) return
      set((s) => ({ doc: applyPatches(doc, entry.patches), past: [...s.past, entry], future: s.future.slice(1) }))
    },

    setUi(patch) {
      set((s) => ({ ui: { ...s.ui, ...(typeof patch === 'function' ? patch(s.ui) : patch) } }))
    },
  }))

export type EditorStore = ReturnType<typeof createEditorStore>

export const useEditor = createEditorStore()
