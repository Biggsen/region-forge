import { describe, expect, it } from 'vitest'
import { STRUCTURE_TYPES, structureTypeAllowedInDimension, structureTypesForDimension } from '../types'

describe('structureTypesForDimension', () => {
  it('keeps nether families on nether projects only', () => {
    expect(structureTypesForDimension('nether')).toEqual([
      STRUCTURE_TYPES.NETHER_FORTRESS,
      STRUCTURE_TYPES.BASTION,
      STRUCTURE_TYPES.NETHER_RUINED_PORTAL,
    ])
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.NETHER_FORTRESS)
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.BASTION)
    expect(structureTypesForDimension('overworld')).not.toContain(STRUCTURE_TYPES.NETHER_RUINED_PORTAL)
    expect(structureTypesForDimension('overworld')).toContain(STRUCTURE_TYPES.RUINED_PORTAL)
    expect(structureTypesForDimension('end')).toEqual(structureTypesForDimension('overworld'))
  })

  it('rejects a structure type from the other dimension', () => {
    expect(structureTypeAllowedInDimension(STRUCTURE_TYPES.NETHER_FORTRESS, 'overworld')).toBe(false)
    expect(structureTypeAllowedInDimension(STRUCTURE_TYPES.RUINED_PORTAL, 'nether')).toBe(false)
    expect(structureTypeAllowedInDimension(STRUCTURE_TYPES.NETHER_RUINED_PORTAL, 'nether')).toBe(true)
    expect(structureTypeAllowedInDimension(STRUCTURE_TYPES.RUINED_PORTAL, 'overworld')).toBe(true)
  })
})
