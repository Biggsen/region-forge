import { describe, it, expect } from 'vitest'
import { generateStrongholdName, generateStrongholdNames, isValidStrongholdName } from './nameGenerator'

describe('generateStrongholdName / generateStrongholdNames', () => {
  it('returns 80 unique names that stay inside the sample pools', () => {
    const names = generateStrongholdNames(80)
    expect(names.length).toBe(80)
    expect(new Set(names).size).toBe(80)
    for (const n of names) {
      expect(isValidStrongholdName(n)).toBe(true)
    }
  })

  it('accepts both sample patterns and rejects words outside the pools', () => {
    expect(isValidStrongholdName('Mossbound Archive')).toBe(true)
    expect(isValidStrongholdName('Library of Eldric')).toBe(true)
    expect(isValidStrongholdName('Portal of Vesper')).toBe(true)
    expect(isValidStrongholdName('Profane Sanctum')).toBe(false)
    expect(isValidStrongholdName('Hall of Nobody')).toBe(false)
    expect(isValidStrongholdName('Mossbound')).toBe(false)
    expect(isValidStrongholdName('Ashhold Stronghold')).toBe(false)
  })

  it('generateStrongholdName always matches a pool pattern', () => {
    for (let i = 0; i < 40; i++) {
      expect(isValidStrongholdName(generateStrongholdName())).toBe(true)
    }
  })
})
