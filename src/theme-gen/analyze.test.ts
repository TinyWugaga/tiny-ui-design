import { describe, expect, it } from 'vitest'
import { AiError } from '../platform/ports'
import { toAnalysisError } from './analyze'

describe('toAnalysisError', () => {
  it('shows a user-facing AiError message as is', () => {
    expect(toAnalysisError(new AiError('RATE_LIMITED', '請稍後再試', true))).toEqual({ code: 'RATE_LIMITED', message: '請稍後再試' })
  })

  it('keeps the fixed message for bridge errors', () => {
    expect(toAnalysisError(new AiError('FORBIDDEN', 'forbidden')).message).not.toBe('forbidden')
  })

  it('reports CANCELLED when the signal aborted', () => {
    const c = new AbortController()
    c.abort()
    expect(toAnalysisError(new AiError('UNKNOWN', 'x', true), c.signal).code).toBe('CANCELLED')
  })
})
