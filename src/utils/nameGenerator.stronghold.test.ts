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

  it('accepts the intended pattern shapes and curated names', () => {
    expect(isValidStrongholdName('Endward Library')).toBe(true)
    expect(isValidStrongholdName('Forbidden Citadel')).toBe(true)
    expect(isValidStrongholdName('Library of the Keepers')).toBe(true)
    expect(isValidStrongholdName('Scriptorium of Aldren')).toBe(true)
    expect(isValidStrongholdName('The Last Door')).toBe(true)
    expect(isValidStrongholdName("The Architects' Prison")).toBe(true)
    expect(isValidStrongholdName('The Endward Order')).toBe(true)
  })

  it('rejects obsolete pools, capital The in orders, and echoed architecture', () => {
    expect(isValidStrongholdName('Mossbound Archive')).toBe(false)
    expect(isValidStrongholdName('Library of Eldric')).toBe(false)
    expect(isValidStrongholdName('Portal of Vesper')).toBe(false)
    expect(isValidStrongholdName('Library of The Keepers')).toBe(false)
    expect(isValidStrongholdName('Passage of the Last Passage')).toBe(false)
    expect(isValidStrongholdName('Profane Sanctum')).toBe(false)
    expect(isValidStrongholdName('Hall of Nobody')).toBe(false)
    expect(isValidStrongholdName('Mossbound')).toBe(false)
    expect(isValidStrongholdName('Ashhold Stronghold')).toBe(false)
  })

  it('generateStrongholdName always matches a pool pattern', () => {
    for (let i = 0; i < 40; i++) {
      const name = generateStrongholdName()
      expect(isValidStrongholdName(name)).toBe(true)
      expect(name.includes(' of The ')).toBe(false)
    }
  })
})
