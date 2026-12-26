import { describe, it, expect } from 'vitest'
import { getValidDimension, isDimensionSwitchLocked } from './dimensionUtils'

describe('getValidDimension', () => {
  it('returns overworld for valid "overworld"', () => {
    expect(getValidDimension('overworld')).toBe('overworld')
  })

  it('returns nether for valid "nether"', () => {
    expect(getValidDimension('nether')).toBe('nether')
  })

  it('returns end for valid "end"', () => {
    expect(getValidDimension('end')).toBe('end')
  })

  it('returns overworld for undefined', () => {
    expect(getValidDimension(undefined)).toBe('overworld')
  })

  it('returns overworld for invalid string', () => {
    expect(getValidDimension('')).toBe('overworld')
    expect(getValidDimension('foo')).toBe('overworld')
    expect(getValidDimension('the_end')).toBe('overworld')
  })
})

describe('isDimensionSwitchLocked', () => {
  it('allows switching on an empty project', () => {
    expect(isDimensionSwitchLocked([], null)).toBe(false)
  })

  it('locks when any region exists, including disabled regions', () => {
    expect(isDimensionSwitchLocked([{ id: 'r1' }], null)).toBe(true)
    expect(isDimensionSwitchLocked([{ id: 'r1', disabled: true }], null)).toBe(true)
  })

  it('locks when a spawn location exists without regions', () => {
    expect(isDimensionSwitchLocked([], { x: 0, z: 0, y: 64 })).toBe(true)
  })

  it('unlocks when all regions and spawn are gone', () => {
    expect(isDimensionSwitchLocked([], null)).toBe(false)
  })
})
