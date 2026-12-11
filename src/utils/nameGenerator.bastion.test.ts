import { describe, it, expect } from 'vitest'
import { generateBastionName, generateBastionNames, isValidBastionName } from './nameGenerator'

describe('generateBastionName / generateBastionNames', () => {
  it('returns 120 unique valid settlement-style names', () => {
    const names = generateBastionNames(120)
    expect(names.length).toBe(120)
    expect(new Set(names).size).toBe(120)
    for (const n of names) {
      expect(isValidBastionName(n)).toBe(true)
    }
  })

  it('favours short compound place names in a large sample', () => {
    const names = generateBastionNames(200)
    const compounds = names.filter((n) => !n.includes(' ') && isValidBastionName(n))
    // 25% weight; allow wide variance but expect a solid compound presence
    expect(compounds.length).toBeGreaterThan(20)
  })

  it('rejects redundant and awkward combinations', () => {
    expect(isValidBastionName('Ashkeep Keep')).toBe(false)
    expect(isValidBastionName('Vaulthold Vault')).toBe(false)
    expect(isValidBastionName('Goldmaw Maw')).toBe(false)
    expect(isValidBastionName('Goldgold')).toBe(false)
    expect(isValidBastionName('Keep of the Ashkeep Clan')).toBe(false)
    expect(isValidBastionName('Vault of the Goldvault Clan')).toBe(false)
    expect(isValidBastionName('Ruined Bastion')).toBe(false)
    expect(isValidBastionName('Piglin Fortress')).toBe(false)
  })

  it('accepts the intended pattern shapes', () => {
    expect(isValidBastionName('Ashhold')).toBe(true)
    expect(isValidBastionName('Blackfang Citadel')).toBe(true)
    expect(isValidBastionName("Ghorak's Treasury")).toBe(true)
    expect(isValidBastionName('Halls of Morgath')).toBe(true)
    expect(isValidBastionName('The Sealed Vault')).toBe(true)
    expect(isValidBastionName('Kharzug Stronghold')).toBe(true)
    expect(isValidBastionName('Vault of the Goldfang Clan')).toBe(true)
    expect(isValidBastionName('Crimsonfall Bastion')).toBe(true)
    expect(isValidBastionName('Sootfang Keep')).toBe(true)
  })
})
