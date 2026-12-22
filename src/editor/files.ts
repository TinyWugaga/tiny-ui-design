import { platform } from '../platform'
import { DownloadError } from '../platform/ports'
import { noticeDialog } from '../ui/dialogs'

/** Opens a file picker and resolves with the chosen file, or null if cancelled. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true })
    input.addEventListener('cancel', () => resolve(null), { once: true })
    input.click()
  })
}

/** Saves a JSON file; failures other than the user declining are shown in a notice. */
export async function downloadText(filename: string, text: string) {
  try {
    await platform.download.save(filename, new Blob([text], { type: 'application/json' }))
  } catch (e) {
    if (e instanceof DownloadError && e.code === 'DECLINED') return
    await noticeDialog('無法下載', e instanceof Error ? e.message : String(e))
  }
}
