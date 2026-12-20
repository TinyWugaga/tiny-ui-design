import { DownloadError, type DownloadErrorCode, type DownloadPort } from '../ports'

/** The subset of the artifact `downloads` capability (runtime contract 0.2.111) that the port uses. */
export interface DownloadsLike {
  save(req: { filename: string; data: Blob }): Promise<{ status: string }>
}

const UNAVAILABLE = '這個環境無法下載檔案，請在電腦的瀏覽器開啟這個 artifact 再試'

const ERRORS: Record<string, [DownloadErrorCode, string]> = {
  declined: ['DECLINED', '已取消下載。'],
  rejected_extension: ['UNSUPPORTED_TYPE', '這個環境不允許下載這種檔案。'],
  extension_not_enabled: ['UNSUPPORTED_TYPE', '這個檢視目前不允許下載 zip，請改用電腦的瀏覽器開啟。'],
  rate_limited: ['RATE_LIMITED', '下載請求太頻繁，請稍後再試。'],
  unavailable: ['UNAVAILABLE', UNAVAILABLE],
  host_unavailable: ['UNAVAILABLE', UNAVAILABLE],
  not_granted: ['UNAVAILABLE', UNAVAILABLE],
  capability_disabled: ['UNAVAILABLE', UNAVAILABLE],
  capability_removed: ['UNAVAILABLE', UNAVAILABLE],
}

const CALLER_ERRORS = new Set(['too_large', 'bad_request', 'transform_error', 'request_unknown', 'not_signed'])

function toDownloadError(e: unknown): DownloadError {
  const code = typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : ''
  const known = Object.hasOwn(ERRORS, code) ? ERRORS[code] : undefined
  if (known) return new DownloadError(...known)
  if (!CALLER_ERRORS.has(code)) return new DownloadError('UNAVAILABLE', UNAVAILABLE)
  const detail = typeof e === 'object' && e !== null && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  return new DownloadError('UNKNOWN', `下載失敗：${detail}`)
}

/** DownloadPort backed by the artifact `downloads` capability; the viewer confirms every save. */
export function createDownloads(getDownloads: () => Promise<DownloadsLike | null>): DownloadPort {
  return {
    async save(filename, blob) {
      const downloads = await getDownloads().catch(() => null)
      if (!downloads) throw new DownloadError('UNAVAILABLE', UNAVAILABLE)
      try {
        await downloads.save({ filename, data: blob })
      } catch (e) {
        throw toDownloadError(e)
      }
    },
  }
}
