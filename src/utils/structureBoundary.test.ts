import {
  applyStructureLocatorUpdate,
  previewStructureBoundarySimplify,
  sanitizeStructureBoundaryFields,
  simplifyStructureBoundaryPoints,
  validateStructureBoundary
} from './structureBoundary'
import { ringIsRectilinear } from './structureBoundarySimplify'
import { migrateRegionsForLegacyStructureIds } from './persistenceUtils'
import { STRUCTURE_TYPES } from '../types'

const square = [
  { x: 0, z: 0 },
  { x: 4, z: 0 },
  { x: 4, z: 4 },
  { x: 0, z: 4 }
]

function pointIsCovered(point: { x: number; z: number }, ring: { x: number; z: number }[]): boolean {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const cross = (b.x - a.x) * (point.z - a.z) - (b.z - a.z) * (point.x - a.x)
    if (
      cross === 0 &&
      point.x >= Math.min(a.x, b.x) &&
      point.x <= Math.max(a.x, b.x) &&
      point.z >= Math.min(a.z, b.z) &&
      point.z <= Math.max(a.z, b.z)
    ) {
      return true
    }
  }
  let inside = false
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    if (a.z === b.z) continue
    const intersects = (a.z > point.z) !== (b.z > point.z)
      && point.x < ((b.x - a.x) * (point.z - a.z)) / (b.z - a.z) + a.x
    if (intersects) inside = !inside
  }
  return inside
}

describe('validateStructureBoundary', () => {
  it('accepts a simple integer ring', () => {
    expect(validateStructureBoundary(square, 29, 97).ok).toBe(true)
  })

  it('rejects zero-area and collinear rings', () => {
    expect(validateStructureBoundary([{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }], 0, 10).ok).toBe(false)
    expect(validateStructureBoundary([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 0 }, { x: 0, z: 0 }], 0, 10).ok).toBe(false)
  })
})

describe('simplifyStructureBoundaryPoints', () => {
  it('combines collinear vertices and keeps a valid square boundary', () => {
    const dense = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 20, z: 0 },
      { x: 30, z: 0 },
      { x: 40, z: 0 },
      { x: 40, z: 10 },
      { x: 40, z: 20 },
      { x: 40, z: 30 },
      { x: 40, z: 40 },
      { x: 20, z: 40 },
      { x: 0, z: 40 },
      { x: 0, z: 20 }
    ]
    const result = simplifyStructureBoundaryPoints(dense, 29, 97, 4)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(ringIsRectilinear(result.boundary.points)).toBe(true)
    expect(result.boundary.points).toHaveLength(4)
    expect(validateStructureBoundary(result.boundary.points, 29, 97).ok).toBe(true)
  })

  it('keeps structure notches deeper than the simplify band', () => {
    const notched = [
      { x: 0, z: 0 },
      { x: 40, z: 0 },
      { x: 40, z: 16 },
      { x: 16, z: 16 },
      { x: 16, z: 32 },
      { x: 40, z: 32 },
      { x: 40, z: 48 },
      { x: 0, z: 48 }
    ]
    const result = simplifyStructureBoundaryPoints(notched, 29, 97, 4)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(ringIsRectilinear(result.boundary.points)).toBe(true)
    expect(result.boundary.points.length).toBeGreaterThan(4)
  })

  it('squares a chamfered corner outward and keeps the original corners covered', () => {
    const chamfered = [
      { x: 0, z: 0 },
      { x: 20, z: 0 },
      { x: 20, z: 18 },
      { x: 18, z: 20 },
      { x: 0, z: 20 }
    ]
    const simplified = previewStructureBoundarySimplify(chamfered, 4)
    expect(ringIsRectilinear(simplified)).toBe(true)
    expect(simplified).toContainEqual({ x: 20, z: 20 })
    expect(chamfered.every(point => simplified.some(candidate => candidate.x === point.x && candidate.z === point.z)
      || pointIsCovered(point, simplified))).toBe(true)
  })

  it('removes small jogs within the simplify band', () => {
    const jogged = [
      { x: 0, z: 0 },
      { x: 20, z: 0 },
      { x: 20, z: 10 },
      { x: 18, z: 10 },
      { x: 18, z: 12 },
      { x: 20, z: 12 },
      { x: 20, z: 24 },
      { x: 0, z: 24 }
    ]
    const result = simplifyStructureBoundaryPoints(jogged, 29, 97, 4)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(ringIsRectilinear(result.boundary.points)).toBe(true)
    expect(result.boundary.points.length).toBeLessThan(jogged.length)
  })

  it('does not narrow a corridor or pull its end points inward', () => {
    const corridor = [
      { x: 0, z: 0 },
      { x: 40, z: 0 },
      { x: 40, z: 10 },
      { x: 48, z: 10 },
      { x: 48, z: 14 },
      { x: 40, z: 14 },
      { x: 40, z: 30 },
      { x: 0, z: 30 }
    ]
    const simplified = previewStructureBoundarySimplify(corridor, 16)
    expect(ringIsRectilinear(simplified)).toBe(true)
    expect(corridor.every(point => pointIsCovered(point, simplified))).toBe(true)
    expect(pointIsCovered({ x: 48, z: 12 }, simplified)).toBe(true)
    expect(Math.max(...simplified.map(point => point.x))).toBeGreaterThanOrEqual(48)
  })

  it('leaves the original ring unchanged at the no-simplify end of the range', () => {
    const original = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 20, z: 0 },
      { x: 20, z: 20 },
      { x: 0, z: 20 }
    ]
    expect(previewStructureBoundarySimplify(original, 0)).toEqual(original)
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
