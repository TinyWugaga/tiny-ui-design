import { describe, expect, it } from 'vitest'
import { acceptNumber } from './fields'

describe('acceptNumber', () => {
  it('passes values inside the range through', () => {
    expect(acceptNumber(42, 0, 100)).toBe(42)
    expect(acceptNumber(7, undefined, undefined)).toBe(7)
  })

  it('clamps values above max so typing past the limit still commits the limit', () => {
    expect(acceptNumber(150, 0, 100)).toBe(100)
  })

  it('ignores values below min and non-numbers, which can be half-typed input', () => {
    expect(acceptNumber(1, 8, 32)).toBeUndefined()
    expect(acceptNumber(-20, 0, 100)).toBeUndefined()
    expect(acceptNumber(Number.NaN, 0, 100)).toBeUndefined()
  })
})
