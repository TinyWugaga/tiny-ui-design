import { createStore } from 'zustand/vanilla'

/** In-page replacements for window.confirm / window.prompt, which the artifact sandbox blocks. */
export interface ConfirmRequest {
  kind: 'confirm'
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
  /** Information only: no cancel button. */
  notice?: boolean
}

export interface PromptRequest {
  kind: 'prompt'
  title: string
  label?: string
  defaultValue?: string
  placeholder?: string
  confirmLabel?: string
  /** Returns an error message to keep the dialog open, or null to accept. Runs on the trimmed text. */
  validate?: (value: string) => string | null
}

export type DialogRequest = ConfirmRequest | PromptRequest

interface OpenDialog {
  id: number
  req: DialogRequest
  resolve: (value: boolean | string | null) => void
}

interface DialogState {
  current: OpenDialog | null
  queue: OpenDialog[]
}

export const dialogStore = createStore<DialogState>(() => ({ current: null, queue: [] }))

let nextId = 1

function open(req: DialogRequest): Promise<boolean | string | null> {
  return new Promise((resolve) => {
    const d: OpenDialog = { id: nextId++, req, resolve }
    const { current, queue } = dialogStore.getState()
    dialogStore.setState(current ? { queue: [...queue, d] } : { current: d })
  })
}

export const confirmDialog = (req: Omit<ConfirmRequest, 'kind'>) => open({ kind: 'confirm', ...req }) as Promise<boolean>

export const noticeDialog = (title: string, message?: string) => confirmDialog({ title, message, confirmLabel: '知道了', notice: true }).then(() => undefined)

export const promptDialog = (req: Omit<PromptRequest, 'kind'>) => open({ kind: 'prompt', ...req }) as Promise<string | null>

/** Closes the current dialog: `true` confirms, `null` cancels (a cancelled confirm resolves false). */
export function answer(value: true | null) {
  const { current, queue } = dialogStore.getState()
  if (!current) return
  dialogStore.setState({ current: queue[0] ?? null, queue: queue.slice(1) })
  current.resolve(current.req.kind === 'confirm' ? value === true : null)
}

/** Submits the current prompt. Returns the validation error and keeps the dialog open, or null once accepted. */
export function submitPrompt(raw: string): string | null {
  const { current, queue } = dialogStore.getState()
  if (current?.req.kind !== 'prompt') return null
  const value = raw.trim()
  const error = value ? (current.req.validate?.(value) ?? null) : '請輸入內容'
  if (error) return error
  dialogStore.setState({ current: queue[0] ?? null, queue: queue.slice(1) })
  current.resolve(value)
  return null
}

/** Cancels the open dialog and every queued one, e.g. when the page changes under them. */
export function dismissAll() {
  const { current, queue } = dialogStore.getState()
  if (!current) return
  dialogStore.setState({ current: null, queue: [] })
  for (const d of [current, ...queue]) d.resolve(d.req.kind === 'confirm' ? false : null)
}
