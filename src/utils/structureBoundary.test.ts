import {
  applyStructureLocatorUpdate,
  sanitizeStructureBoundaryFields,
  validateStructureBoundary
} from './structureBoundary'
import { migrateRegionsForLegacyStructureIds } from './persistenceUtils'
import { STRUCTURE_TYPES } from '../types'

const square = [
  { x: 0, z: 0 },
  { x: 4, z: 0 },
  { x: 4, z: 4 },
  { x: 0, z: 4 }
]

describe('validateStructureBoundary', () => {
  it('accepts a simple integer ring', () => {
    expect(validateStructureBoundary(square, 29, 97).ok).toBe(true)
  })

  it('rejects zero-area and collinear rings', () => {
    expect(validateStructureBoundary([{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }], 0, 10).ok).toBe(false)
    expect(validateStructureBoundary([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 0 }, { x: 0, z: 0 }], 0, 10).ok).toBe(false)
  })
})

describe('applyStructureLocatorUpdate', () => {
  it('changes locator coordinates without moving the polygon or parent', () => {
    const subregion = {
      id: 's1',
      name: 'Gilded Keep',
      x: 10,
      z: 20,
      y: 40,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.BASTION_REMNANT,
      parentRegionId: 'region-a',
      boundaryPoints: square,
      boundaryMinY: 29,
      boundaryMaxY: 97
    }
    const next = applyStructureLocatorUpdate(subregion, { x: 99, z: -5 })
    expect(next.x).toBe(99)
    expect(next.z).toBe(-5)
    expect(next.parentRegionId).toBe('region-a')
    expect(next.boundaryPoints).toEqual(square)
    expect(next.boundaryMinY).toBe(29)
    expect(next.boundaryMaxY).toBe(97)
  })
})

describe('sanitizeStructureBoundaryFields', () => {
  it('keeps old cuboid structures unchanged', () => {
    const subregion = {
      id: 's1',
      name: 'Keep',
      x: 1,
      z: 2,
      y: 3,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.BASTION_REMNANT
    }
    expect(sanitizeStructureBoundaryFields(subregion)).toEqual(subregion)
  })

  it('strips invalid polygon fields back to cuboid', () => {
    const sanitized = sanitizeStructureBoundaryFields({
      id: 's1',
      name: 'Keep',
      x: 1,
      z: 2,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.BASTION_REMNANT,
      boundaryPoints: [{ x: 0, z: 0 }, { x: 1, z: 0 }],
      boundaryMinY: 10,
      boundaryMaxY: 20
    })
    expect(sanitized.boundaryPoints).toBeUndefined()
    expect(sanitized.boundaryMinY).toBeUndefined()
  })
})

describe('migrateRegionsForLegacyStructureIds polygon fields', () => {
  it('loads old cuboid structures without adding boundary data', () => {
    const [region] = migrateRegionsForLegacyStructureIds([
      {
        id: 'r1',
        name: 'Nether Hold',
        points: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 10 }],
        subregions: [{
          id: 's1',
          name: 'Keep',
          x: 1,
          z: 2,
          y: 40,
          radius: 64,
          type: 'structure',
          structureType: STRUCTURE_TYPES.BASTION_REMNANT
        }]
      }
    ])
    expect(region.subregions?.[0].boundaryPoints).toBeUndefined()
  })
})
