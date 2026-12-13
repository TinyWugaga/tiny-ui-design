import type { StoragePort } from '../platform/ports'
import type { EditorStore } from './editor'

export const AUTOSAVE_DELAY_MS = 800

export function startAutosave(store: EditorStore, storage: StoragePort, delay = AUTOSAVE_DELAY_MS): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending = false

  const flush = async () => {
    timer = undefined
    const doc = store.getState().doc
    if (!doc) return
    pending = false
    store.getState().setUi({ save: { kind: 'saving' } })
    try {
      await storage.saveProject({ ...doc, updatedAt: new Date().toISOString() })
      if (!pending) store.getState().setUi({ save: { kind: 'saved', at: Date.now() } })
    } catch (e) {
      store.getState().setUi({ save: { kind: 'error', message: e instanceof Error ? e.message : String(e) } })
    }
  }

  const unsub = store.subscribe((s, prev) => {
    if (!s.doc || s.doc === prev.doc) return
    if (prev.doc && s.doc.id !== prev.doc.id) return
    if (!prev.doc) return
    pending = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, delay)
  })

  return () => {
    unsub()
    if (timer) {
      clearTimeout(timer)
      void flush()
    }
  }
}
