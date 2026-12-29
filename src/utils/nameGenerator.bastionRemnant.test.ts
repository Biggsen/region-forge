import { describe, it, expect } from 'vitest'
import { extractBastionPiglinName, generateBastionRemnantName, generateBastionRemnantNames, isValidBastionRemnantName } from './nameGenerator'

describe('generateBastionRemnantName / generateBastionRemnantNames', () => {
  it('returns 80 unique names that stay inside the sample pools', () => {
    const names = generateBastionRemnantNames(80)
    expect(names.length).toBe(80)
    expect(new Set(names).size).toBe(80)
    for (const n of names) {
      expect(isValidBastionRemnantName(n)).toBe(true)
    }
  })

  it('accepts the place-name patterns and rejects descriptive leftovers', () => {
    expect(isValidBastionRemnantName('Ashhold')).toBe(true)
    expect(isValidBastionRemnantName('Cindermaw Citadel')).toBe(true)
    expect(isValidBastionRemnantName("Ghorak's Treasury")).toBe(true)
    expect(isValidBastionRemnantName('Halls of Vargash')).toBe(true)
    expect(isValidBastionRemnantName('The Forsaken Vault')).toBe(true)
    expect(isValidBastionRemnantName('Thurgan Bastion')).toBe(true)
    expect(isValidBastionRemnantName('Keep of the Bloodfang Clan')).toBe(true)
    expect(isValidBastionRemnantName('Ashen Bastion')).toBe(false)
    expect(isValidBastionRemnantName('Keep of Kharos')).toBe(false)
    expect(isValidBastionRemnantName('Crying Gateway')).toBe(false)
    expect(isValidBastionRemnantName('Ashen')).toBe(false)
  })

  it('rejects redundant compounds such as repeated vault or keep words', () => {
    expect(isValidBastionRemnantName('Cinderkeep Keep')).toBe(false)
    expect(isValidBastionRemnantName('Goldvault Vault')).toBe(false)
    expect(isValidBastionRemnantName('Ashhold Stronghold')).toBe(false)
    expect(isValidBastionRemnantName('Vault of the Goldvault Clan')).toBe(false)
    expect(isValidBastionRemnantName('Goldgold')).toBe(false)
  })

  it('generateBastionRemnantName always matches a pool pattern', () => {
    for (let i = 0; i < 80; i++) {
      expect(isValidBastionRemnantName(generateBastionRemnantName())).toBe(true)
    }
  })

  it('extracts piglin names from the three personal-name patterns', () => {
    expect(extractBastionPiglinName("Throkk's Chambers")).toBe('Throkk')
    expect(extractBastionPiglinName('Halls of Vargash')).toBe('Vargash')
    expect(extractBastionPiglinName('Thurgan Bastion')).toBe('Thurgan')
    expect(extractBastionPiglinName('Ashhold')).toBeNull()
    expect(extractBastionPiglinName('Keep of the Bloodfang Clan')).toBeNull()
  })

  it('uses each piglin name at most once in a generated batch', () => {
    const names = generateBastionRemnantNames(80)
    const piglinNames = names.map(extractBastionPiglinName).filter((name): name is string => name !== null)
    expect(new Set(piglinNames).size).toBe(piglinNames.length)
  })

  it('does not reuse a piglin name that is already taken', () => {
    const used = new Set(['Throkk'])
    for (let i = 0; i < 80; i++) {
      expect(extractBastionPiglinName(generateBastionRemnantName(used))).not.toBe('Throkk')
    }
  })
})
