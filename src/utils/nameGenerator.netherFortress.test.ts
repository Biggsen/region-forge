import { describe, it, expect } from 'vitest'
import {
  generateNetherFortressName,
  generateNetherFortressNames,
  isValidNetherFortressName,
} from './nameGenerator'

describe('generateNetherFortressName / generateNetherFortressNames', () => {
  it('returns 120 unique valid fortress names', () => {
    const names = generateNetherFortressNames(120)
    expect(names.length).toBe(120)
    expect(new Set(names).size).toBe(120)
    for (const n of names) {
      expect(isValidNetherFortressName(n)).toBe(true)
    }
  })

  it('favours short compound place names in a large sample', () => {
    const names = generateNetherFortressNames(200)
    const compounds = names.filter((n) => !n.includes(' ') && isValidNetherFortressName(n))
    // compounds (25%) plus rare ancient-alone (5%); expect a solid one-word presence
    expect(compounds.length).toBeGreaterThan(25)
  })

  it('rejects redundant and awkward combinations', () => {
    expect(isValidNetherFortressName('Shadowshadow')).toBe(false)
    expect(isValidNetherFortressName('Dreadkeep Keep')).toBe(false)
    expect(isValidNetherFortressName('Flamespire Spire')).toBe(false)
    expect(isValidNetherFortressName('Bonewatch Watchtower')).toBe(false)
    expect(isValidNetherFortressName('Hollowhollow')).toBe(false)
    expect(isValidNetherFortressName('Ruined Void')).toBe(false)
    expect(isValidNetherFortressName('Piglin Fortress')).toBe(false)
    expect(isValidNetherFortressName("Ghorak's Treasury")).toBe(false)
  })

  it('accepts the intended pattern shapes', () => {
    expect(isValidNetherFortressName('Witherwatch')).toBe(true)
    expect(isValidNetherFortressName('Ashveil Sanctum')).toBe(true)
    expect(isValidNetherFortressName('Citadel of Azrath')).toBe(true)
    expect(isValidNetherFortressName("Valthor's Spire")).toBe(true)
    expect(isValidNetherFortressName('Fortress of the Black Sun')).toBe(true)
    expect(isValidNetherFortressName('The Silent Garrison')).toBe(true)
    expect(isValidNetherFortressName('Netharis Keep')).toBe(true)
    expect(isValidNetherFortressName('Malachar')).toBe(true)
    expect(isValidNetherFortressName('Sanctum of the First Flame')).toBe(true)
    expect(isValidNetherFortressName('Crimsonward')).toBe(true)
  })
})
