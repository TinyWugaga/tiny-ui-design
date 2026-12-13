import type { DownloadPort } from './ports'

export const anchorDownload: DownloadPort = {
  async save(filename, blob) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  },
}
