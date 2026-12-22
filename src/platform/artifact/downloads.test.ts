import { describe, expect, it } from 'vitest'
import { DownloadError } from '../ports'
import { createDownloads, type DownloadsLike } from './downloads'

const blob = new Blob(['x'])

function fake(fail?: string) {
  const calls: { filename: string; data: unknown }[] = []
  const d: DownloadsLike = {
    async save(req) {
      calls.push(req)
      if (fail) throw { code: fail, message: `fake ${fail}` }
      return { status: 'saved' }
    },
  }
  return { d, calls }
}

describe('artifact downloads', () => {
  it('saves the blob as is under the given filename', async () => {
    const { d, calls } = fake()
    await createDownloads(async () => d).save('demo.zip', blob)
    expect(calls).toEqual([{ filename: 'demo.zip', data: blob }])
  })

  it.each([
    ['declined', 'DECLINED'],
    ['rejected_extension', 'UNSUPPORTED_TYPE'],
    ['extension_not_enabled', 'UNSUPPORTED_TYPE'],
    ['rate_limited', 'RATE_LIMITED'],
    ['unavailable', 'UNAVAILABLE'],
    ['host_unavailable', 'UNAVAILABLE'],
    ['not_granted', 'UNAVAILABLE'],
    ['capability_disabled', 'UNAVAILABLE'],
    ['too_large', 'UNKNOWN'],
    ['bad_request', 'UNKNOWN'],
    ['something_new', 'UNAVAILABLE'],
  ])('maps %s to %s', async (code, expected) => {
    const { d } = fake(code)
    const err = await createDownloads(async () => d).save('a.zip', blob).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(DownloadError)
    expect((err as DownloadError).code).toBe(expected)
    expect((err as DownloadError).message).not.toBe('')
  })

  it('reports unavailable when the capability is missing', async () => {
    const err = await createDownloads(async () => null).save('a.zip', blob).catch((e: unknown) => e)
    expect((err as DownloadError).code).toBe('UNAVAILABLE')
  })

  it('does not retry a failed save', async () => {
    const { d, calls } = fake('rate_limited')
    await createDownloads(async () => d).save('a.zip', blob).catch(() => {})
    expect(calls).toHaveLength(1)
  })
})
