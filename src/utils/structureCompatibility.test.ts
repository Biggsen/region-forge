import { describe, expect, it } from 'vitest'
import { STRUCTURE_TYPES } from '../types'
import { isStructureTypeAllowed, structureTypesForDimension } from './structureCompatibility'

describe('structureTypesForDimension', () => {
  it('returns bastion remnants, fortresses, and nether ruined portals for nether and the overworld catalogue otherwise', () => {
    expect(structureTypesForDimension('nether')).toEqual([
      STRUCTURE_TYPES.BASTION_REMNANT,
      STRUCTURE_TYPES.FORTRESS,
      STRUCTURE_TYPES.RUINED_PORTAL_NETHER,
    ])
    expect(structureTypesForDimension('overworld')).toContain(STRUCTURE_TYPES.RUINED_PORTAL)
    expect(structureTypesForDimension('overworld')).toContain(STRUCTURE_TYPES.STRONGHOLD)
    expect(structureTypesForDimension('overworld')).toContain(STRUCTURE_TYPES.TRIAL_CHAMBERS)
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.BASTION_REMNANT)
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.FORTRESS)
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.RUINED_PORTAL_NETHER)
    expect(structureTypesForDimension('end')).toEqual(structureTypesForDimension('overworld'))
  })

  it('rejects missing, unknown, and cross-dimension types', () => {
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.BASTION_REMNANT)).toBe(true)
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.FORTRESS)).toBe(true)
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.RUINED_PORTAL_NETHER)).toBe(true)
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.RUINED_PORTAL)).toBe(false)
    expect(isStructureTypeAllowed('overworld', STRUCTURE_TYPES.BASTION_REMNANT)).toBe(false)
    expect(isStructureTypeAllowed('overworld', STRUCTURE_TYPES.FORTRESS)).toBe(false)
    expect(isStructureTypeAllowed('overworld', STRUCTURE_TYPES.RUINED_PORTAL_NETHER)).toBe(false)
    expect(isStructureTypeAllowed('overworld', STRUCTURE_TYPES.STRONGHOLD)).toBe(true)
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.STRONGHOLD)).toBe(false)
    expect(isStructureTypeAllowed('overworld', STRUCTURE_TYPES.TRIAL_CHAMBERS)).toBe(true)
    expect(isStructureTypeAllowed('nether', STRUCTURE_TYPES.TRIAL_CHAMBERS)).toBe(false)
    expect(isStructureTypeAllowed('end', STRUCTURE_TYPES.JUNGLE_TEMPLE)).toBe(true)
    expect(isStructureTypeAllowed('nether', undefined)).toBe(false)
    expect(isStructureTypeAllowed('overworld', 'not_a_structure')).toBe(false)
  })
})
