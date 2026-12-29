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

  it('uses ceremonial and noun-of-theme names rather than compounds', () => {
    const names = generateNetherFortressNames(200)
    const nounOfTheme = names.filter((n) => / of the /.test(n) && !n.startsWith('The '))
    const ceremonial = names.filter((n) => n.startsWith('The ') && !/^The (Profane|Unhallowed|Chthonic|Nameless|Eldritch|Forbidden|Undying|Eternal|Blasphemous|Heretical|Unholy|Veiled|Unseen|Sundered|Damned|Condemned|Unforgiven|Shrouded|Malevolent|Sacrilegious) /.test(n))
    const compounds = names.filter((n) => !n.includes(' '))
    expect(ceremonial.length).toBeGreaterThan(10)
    expect(nounOfTheme.length).toBeGreaterThan(30)
    expect(compounds).toEqual([])
  })

  it('rejects redundant, possessive, compound, and Piglin leftovers', () => {
    expect(isValidNetherFortressName('Shadowshadow')).toBe(false)
    expect(isValidNetherFortressName('Witherwatch')).toBe(false)
    expect(isValidNetherFortressName('Ashveil Sanctum')).toBe(false)
    expect(isValidNetherFortressName("Valthor's Spire")).toBe(false)
    expect(isValidNetherFortressName('Malachar')).toBe(false)
    expect(isValidNetherFortressName('Netharis Keep')).toBe(false)
    expect(isValidNetherFortressName('Piglin Fortress')).toBe(false)
    expect(isValidNetherFortressName("Ghorak's Treasury")).toBe(false)
    expect(isValidNetherFortressName('The Silent Silent')).toBe(false)
    expect(isValidNetherFortressName('Altar of the Altar')).toBe(false)
    expect(isValidNetherFortressName('Citadel of Azrath')).toBe(false)
    expect(isValidNetherFortressName('Reliquary of the Nameless God')).toBe(false)
    expect(isValidNetherFortressName('The Profane Reliquary')).toBe(false)
    expect(isValidNetherFortressName('Spire of the Blind Oracle')).toBe(false)
    expect(isValidNetherFortressName('The Unseen Obelisk')).toBe(false)
  })

  it('accepts the intended pattern shapes', () => {
    expect(isValidNetherFortressName('Sanctum of the Nameless God')).toBe(true)
    expect(isValidNetherFortressName('The Ninth Seal')).toBe(true)
    expect(isValidNetherFortressName('Cathedral of the Black Sun')).toBe(true)
    expect(isValidNetherFortressName("Sepulchre of Oth'iel")).toBe(true)
    expect(isValidNetherFortressName('The Covenant of Ash')).toBe(true)
    expect(isValidNetherFortressName('Crucible of Eternal Penance')).toBe(true)
    expect(isValidNetherFortressName('Sanctum of the Veiled Eye')).toBe(true)
    expect(isValidNetherFortressName('The Heretical Temple')).toBe(true)
    expect(isValidNetherFortressName('Necropolis of the Silent Host')).toBe(true)
    expect(isValidNetherFortressName('The Silence of the Gods')).toBe(true)
    expect(isValidNetherFortressName('Citadel of Divine Ruin')).toBe(true)
    expect(isValidNetherFortressName('Fortress of the Pale Sovereign')).toBe(true)
    expect(isValidNetherFortressName("Monastery of Xae'thun")).toBe(true)
    expect(isValidNetherFortressName('The Vigil of the Forsaken')).toBe(true)
    expect(isValidNetherFortressName('Shrine of the Broken Sigil')).toBe(true)
    expect(isValidNetherFortressName('The Profane Sanctum')).toBe(true)
    expect(isValidNetherFortressName('Altar of Forbidden Ascension')).toBe(true)
    expect(isValidNetherFortressName('The Crown of Sorrows')).toBe(true)
    expect(isValidNetherFortressName('Mausoleum of the Blind Oracle')).toBe(true)
    expect(isValidNetherFortressName('Sanctum of Unholy Communion')).toBe(true)
    expect(isValidNetherFortressName('The Unhallowed Fortress')).toBe(true)
  })

  it('generateNetherFortressName always matches a pool pattern', () => {
    for (let i = 0; i < 80; i++) {
      const name = generateNetherFortressName()
      expect(isValidNetherFortressName(name)).toBe(true)
      expect(name.includes("'s ")).toBe(false)
      expect(name.includes(' ')).toBe(true)
    }
  })
})
