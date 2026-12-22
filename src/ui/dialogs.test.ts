import { beforeEach, describe, expect, it } from 'vitest'
import { answer, confirmDialog, dialogStore, dismissAll, promptDialog, submitPrompt } from './dialogs'

beforeEach(() => {
  while (dialogStore.getState().current) answer(null)
})

describe('dialogs', () => {
  it('dismissAll cancels the open dialog and everything queued', async () => {
    const del = confirmDialog({ title: '刪除畫板？', danger: true })
    const name = promptDialog({ title: '專案名稱' })
    dismissAll()
    expect(await del).toBe(false)
    expect(await name).toBeNull()
    expect(dialogStore.getState()).toMatchObject({ current: null, queue: [] })
  })

  it('resolves confirm with true or false', async () => {
    const yes = confirmDialog({ title: '刪除？' })
    expect(dialogStore.getState().current?.req).toMatchObject({ kind: 'confirm', title: '刪除？' })
    answer(true)
    expect(await yes).toBe(true)
    expect(dialogStore.getState().current).toBeNull()

    const no = confirmDialog({ title: '刪除？' })
    answer(null)
    expect(await no).toBe(false)
  })

  it('resolves prompt with the text, or null on cancel', async () => {
    const named = promptDialog({ title: '專案名稱', defaultValue: '未命名專案' })
    expect(submitPrompt('  咖啡店  ')).toBeNull()
    expect(await named).toBe('咖啡店')

    const cancelled = promptDialog({ title: '專案名稱' })
    answer(null)
    expect(await cancelled).toBeNull()
  })

  it('keeps the prompt open and returns the error when validation fails', async () => {
    const p = promptDialog({ title: '尺寸', validate: (v) => (/^\d+x\d+$/.test(v) ? null : '格式是 寬x高') })
    expect(submitPrompt('abc')).toBe('格式是 寬x高')
    expect(dialogStore.getState().current?.req.title).toBe('尺寸')
    expect(submitPrompt('10x20')).toBeNull()
    expect(await p).toBe('10x20')
  })

  it('rejects an empty prompt by default', () => {
    void promptDialog({ title: '名稱' })
    expect(submitPrompt('   ')).toBe('請輸入內容')
    answer(null)
  })

  it('shows one dialog at a time and queues the rest', async () => {
    const first = confirmDialog({ title: 'A' })
    const second = confirmDialog({ title: 'B' })
    expect(dialogStore.getState().current?.req.title).toBe('A')
    answer(true)
    expect(dialogStore.getState().current?.req.title).toBe('B')
    answer(null)
    expect(await first).toBe(true)
    expect(await second).toBe(false)
    expect(dialogStore.getState().current).toBeNull()
  })
})
