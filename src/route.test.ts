import { describe, expect, it } from 'vitest'
import { parseRoute } from './useHashRoute'

describe('parseRoute', () => {
  it('maps editor sub views', () => {
    expect(parseRoute('/p/abc')).toEqual({ page: 'editor', projectId: 'abc', view: 'canvas' })
    expect(parseRoute('/p/abc/library')).toEqual({ page: 'editor', projectId: 'abc', view: 'library' })
    expect(parseRoute('/p/abc/library/Card')).toEqual({ page: 'editor', projectId: 'abc', view: 'detail', type: 'Card' })
  })
  it('redirects the old standalone library to the project list', () => {
    expect(parseRoute('/library')).toEqual({ page: 'redirect', to: '#/' })
  })
  it('falls back to the project list', () => {
    expect(parseRoute('/')).toEqual({ page: 'projects' })
    expect(parseRoute('/p/abc/other')).toEqual({ page: 'projects' })
  })
})
