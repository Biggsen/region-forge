import { describe, it, expect } from 'vitest'
import { generateTrialChamberName, generateTrialChamberNames, isValidTrialChamberName } from './nameGenerator'

describe('generateTrialChamberName / generateTrialChamberNames', () => {
  it('returns 201 unique names that stay inside the sample pools', () => {
    const names = generateTrialChamberNames(201)
    expect(names.length).toBe(201)
    expect(new Set(names).size).toBe(201)
    for (const n of names) {
      expect(isValidTrialChamberName(n)).toBe(true)
    }
  })

  it('accepts the intended pattern shapes and curated names', () => {
    expect(isValidTrialChamberName('Coppervein Arena')).toBe(true)
    expect(isValidTrialChamberName('Coppervein Proving Ground')).toBe(true)
    expect(isValidTrialChamberName('Ominous Gauntlet')).toBe(true)
    expect(isValidTrialChamberName('Arena of Valour')).toBe(true)
    expect(isValidTrialChamberName('Proving Ground of Kaelis')).toBe(true)
    expect(isValidTrialChamberName('The Unkeyed Door')).toBe(true)
    expect(isValidTrialChamberName("The Champion's Trial")).toBe(true)
    expect(isValidTrialChamberName('The Winds of Judgement')).toBe(true)
  })

  it('rejects repeated words, compound echoes, and inserted the', () => {
    expect(isValidTrialChamberName('Trialwind Trial')).toBe(false)
    expect(isValidTrialChamberName('Stormring Ring')).toBe(false)
    expect(isValidTrialChamberName('Arena of the Valour')).toBe(false)
    expect(isValidTrialChamberName('Trial of Trial')).toBe(false)
    expect(isValidTrialChamberName('Mossbound Archive')).toBe(false)
    expect(isValidTrialChamberName('Sculk Chamber')).toBe(false)
    expect(isValidTrialChamberName('Ominous Gallery')).toBe(false)
    expect(isValidTrialChamberName('Copper')).toBe(false)
  })

  it('generateTrialChamberName always matches a pool pattern', () => {
    for (let i = 0; i < 40; i++) {
      const name = generateTrialChamberName()
      expect(isValidTrialChamberName(name)).toBe(true)
      expect(name.includes(' of the ')).toBe(false)
    }
  })
})
