import { describe, expect, it } from 'vitest'
import type { Region } from '../types'
import { getAllItems, getCatalogueItem, isValidUnitBuy } from './minecraftUtils'
import { migrateRegionsForLegacyStructureIds } from './persistenceUtils'
import {
  AMP_ACTIVATION_MAX_PRICE,
  AMP_ACTIVATION_MIN_PRICE,
  AMP_STRUCTURE_MAX_DISTANCE,
  AMP_STRUCTURE_MIN_DISTANCE,
  applyActivationAssignments,
  applyClueUpdates,
  applyStructureAssignments,
  clearDanglingLocationClues,
  clearLocationCluesForStructure,
  displayStructureDistance,
  eligibleActivationItemIds,
  getEligibleActivationItemIds,
  horizontalDistance,
  isInStructureDistance,
  itemIdTakenByOtherAmp,
  listNamedStructures,
  listPlacedAmps,
  normalizeAmpActivation,
  planBulkActivationAssignments,
  planBulkStructureAssignments,
  planIndividualActivation,
  planIndividualStructure,
  regionWithCluesCleared,
  structureIdTakenByOtherAmp,
  withAnchorPoint
} from './ampActivationUtils'

function region(partial: Partial<Region> & Pick<Region, 'id' | 'name'>): Region {
  return {
    points: [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 0, z: 10 }
    ],
    ...partial
  }
}

describe('activation item prices', () => {
  it('accepts only finite numbers as prices', () => {
    expect(isValidUnitBuy(50)).toBe(true)
    expect(isValidUnitBuy(50.5)).toBe(true)
    expect(isValidUnitBuy('50')).toBe(false)
    expect(isValidUnitBuy(null)).toBe(false)
    expect(isValidUnitBuy(Number.NaN)).toBe(false)
    expect(isValidUnitBuy(Number.POSITIVE_INFINITY)).toBe(false)
  })

  it('keeps both price boundaries and leaves the named catalogue intact', () => {
    const items = [
      { id: 'below', unitBuy: AMP_ACTIVATION_MIN_PRICE - 0.01 },
      { id: 'min', unitBuy: AMP_ACTIVATION_MIN_PRICE },
      { id: 'mid', unitBuy: 75.5 },
      { id: 'max', unitBuy: AMP_ACTIVATION_MAX_PRICE },
      { id: 'above', unitBuy: AMP_ACTIVATION_MAX_PRICE + 0.01 },
      { id: 'missing' }
    ]
    expect(eligibleActivationItemIds(items)).toEqual(['min', 'mid', 'max'])
    expect(getCatalogueItem('music_disc_11')?.unitBuy).toBe(100)
    expect(getCatalogueItem('acacia_boat')?.unitBuy).toBe(10)
    expect(getEligibleActivationItemIds()).toContain('music_disc_11')
    expect(getEligibleActivationItemIds()).not.toContain('acacia_boat')
    expect(getAllItems().some(item => item.id === 'music_disc_11' && item.name === '11 disc')).toBe(true)
    expect(getAllItems().some(item => item.id === '_export_metadata')).toBe(false)
  })
})

describe('AMP activation assignments', () => {
  const placedRegions = [
    region({
      id: 'a',
      name: 'Alpha',
      centerPoint: { x: 1, z: 2 },
      nervePoint: { x: 3, z: 4 },
      heartActivation: { itemId: 'kept', structureId: 'hut-1' },
      minecraftCategory: 'ores',
      minecraftItems: [{ id: 'diamond', name: 'Diamond' }]
    }),
    region({
      id: 'b',
      name: 'Beta',
      soulPoint: { x: 5, z: 6 },
      disabled: true
    })
  ]

  it('lists placed hearts, nerves and souls without using category', () => {
    expect(listPlacedAmps(placedRegions).map(amp => `${amp.regionName}:${amp.kind}`)).toEqual([
      'Alpha:heart',
      'Alpha:nerve',
      'Beta:soul'
    ])
    expect(listPlacedAmps([region({ id: 'short', name: 'Short', points: [{ x: 0, z: 0 }], centerPoint: { x: 1, z: 1 } })])).toEqual([])
  })

  it('keeps the activation item when the anchor moves and clears it when the anchor is removed', () => {
    const moved = withAnchorPoint(placedRegions[0], 'heart', { x: 9, z: 8, y: 3 })
    expect(moved.centerPoint).toEqual({ x: 9, z: 8, y: 3 })
    expect(moved.heartActivation).toEqual({ itemId: 'kept', structureId: 'hut-1' })
    expect(moved.minecraftItems).toEqual([{ id: 'diamond', name: 'Diamond' }])

    const cleared = withAnchorPoint(moved, 'heart', null)
    expect(cleared.centerPoint).toBeNull()
    expect(cleared.heartActivation).toBeNull()
    expect(cleared.nervePoint).toEqual({ x: 3, z: 4 })
    expect(cleared.minecraftCategory).toBe('ores')
  })

  it('refuses a partial bulk assignment when the pool is too small', () => {
    const placed = listPlacedAmps(placedRegions)
    const plan = planBulkActivationAssignments(placed, ['one', 'two'])
    expect(plan.ok).toBe(false)
    if (!plan.ok) {
      expect(plan.needed).toBe(3)
      expect(plan.available).toBe(2)
    }
    expect(placedRegions[0].heartActivation).toEqual({ itemId: 'kept', structureId: 'hut-1' })
  })

  it('gives every placed AMP a unique item and leaves minecraft data alone', () => {
    const placed = listPlacedAmps(placedRegions)
    const plan = planBulkActivationAssignments(placed, ['one', 'two', 'three', 'one'], () => 0)
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    const ids = plan.assignments.map(assignment => assignment.itemId)
    expect(new Set(ids).size).toBe(3)
    const next = applyActivationAssignments(placedRegions, plan.assignments)
    expect(next[0].minecraftItems).toEqual(placedRegions[0].minecraftItems)
    expect(next[0].centerPoint).toEqual(placedRegions[0].centerPoint)
    expect(next[0].heartActivation?.itemId).toBeTruthy()
    expect(next[0].heartActivation?.structureId).toBe('hut-1')
    expect(next[1].soulActivation?.itemId).toBeTruthy()
    expect(next[1].soulActivation?.structureId).toBeUndefined()
  })

  it('does not assign an item to an AMP that is not placed', () => {
    const bare = region({ id: 'bare', name: 'Bare' })
    const next = applyActivationAssignments([bare], [{ regionId: 'bare', kind: 'heart', itemId: 'diamond' }])
    expect(next[0].heartActivation).toBeUndefined()
  })

  it('excludes the current item and items held by other AMPs', () => {
    const placed = [
      { regionId: 'a', regionName: 'Alpha', kind: 'heart' as const, itemId: 'current', structureId: null, locationClue: null, activationClue: null, x: 0, z: 0 },
      { regionId: 'a', regionName: 'Alpha', kind: 'nerve' as const, itemId: 'other', structureId: null, locationClue: null, activationClue: null, x: 0, z: 0 }
    ]
    expect(planIndividualActivation(placed, { regionId: 'a', kind: 'heart' }, ['current', 'other', 'free'])).toBe('free')
    expect(planIndividualActivation(placed, { regionId: 'a', kind: 'heart' }, ['current', 'other'])).toBeNull()
    expect(itemIdTakenByOtherAmp(placed, 'a', 'soul', 'other')).toBe(true)
    expect(itemIdTakenByOtherAmp(placed, 'a', 'heart', 'current')).toBe(false)
  })

  it('keeps stored activation data on old worlds and fills missing fields with null', () => {
    const [next] = migrateRegionsForLegacyStructureIds([
      region({
        id: 'a',
        name: 'Alpha',
        centerPoint: { x: 1, z: 1 },
        heartActivation: { itemId: 'diamond', structureId: 'later' }
      })
    ])
    expect(next.heartActivation).toEqual({ itemId: 'diamond', structureId: 'later' })
    expect(next.nerveActivation).toBeNull()
    expect(next.soulActivation).toBeNull()
    expect(next.centerPoint).toEqual({ x: 1, z: 1 })
  })

  it('keeps a later structure id on stored activation data', () => {
    expect(normalizeAmpActivation({ itemId: 'diamond', structureId: 'hut-1' })).toEqual({
      itemId: 'diamond',
      structureId: 'hut-1'
    })
    expect(normalizeAmpActivation({ structureId: 'hut-1', locationClue: '  North hut.  ', activationClue: '   ' })).toEqual({
      structureId: 'hut-1',
      locationClue: 'North hut.'
    })
    expect(normalizeAmpActivation({ locationClue: 'Orphan clue' })).toBeNull()
    expect(normalizeAmpActivation({ structureId: 'hut-1' })).toEqual({ structureId: 'hut-1' })
    expect(normalizeAmpActivation({ itemId: 'diamond' })).toEqual({ itemId: 'diamond' })
    expect(normalizeAmpActivation({ itemId: '  ' })).toBeNull()
    expect(normalizeAmpActivation({ itemId: '', structureId: '   ' })).toBeNull()
    expect(normalizeAmpActivation(null)).toBeNull()
  })

  it('clears one activation field without clearing the other', () => {
    const source = [
      region({
        id: 'a',
        name: 'Alpha',
        centerPoint: { x: 1, z: 2 },
        heartActivation: {
          itemId: 'diamond',
          structureId: 'hut-1',
          locationClue: 'The hut keeps the note.',
          activationClue: 'A clear gem.'
        }
      })
    ]
    const itemCleared = applyActivationAssignments(source, [{ regionId: 'a', kind: 'heart', itemId: null }])
    expect(itemCleared[0].heartActivation).toEqual({
      structureId: 'hut-1',
      locationClue: 'The hut keeps the note.'
    })
    const sameItem = applyActivationAssignments(source, [{ regionId: 'a', kind: 'heart', itemId: 'diamond' }])
    expect(sameItem[0].heartActivation?.activationClue).toBe('A clear gem.')
    const structureCleared = applyStructureAssignments(source, [{ regionId: 'a', kind: 'heart', structureId: null }])
    expect(structureCleared[0].heartActivation).toEqual({
      itemId: 'diamond',
      activationClue: 'A clear gem.'
    })
    const bothCleared = applyStructureAssignments(itemCleared, [{ regionId: 'a', kind: 'heart', structureId: null }])
    expect(bothCleared[0].heartActivation).toBeNull()
  })
})

describe('AMP structure assignments', () => {
  function structureRegion(): Region {
    return region({
      id: 'parent',
      name: 'Parent',
      disabled: true,
      points: [],
      subregions: [
        { id: 'village-1', name: 'Hamlet', x: 0, z: 0, radius: 32, type: 'village' },
        { id: 'hut-1', name: '  Cold Hut  ', x: 600, z: 0, radius: 16, type: 'structure', structureType: 'swamp_hut' },
        { id: 'blank', name: '   ', x: 1, z: 1, radius: 16, type: 'structure', structureType: 'igloo' },
        { id: 'hut-1', name: 'Duplicate', x: 1, z: 1, radius: 16, type: 'structure', structureType: 'igloo' },
        { id: 'chest-1', name: 'Sandy Cache', x: 700, z: 0, radius: 1, type: 'structure', structureType: 'buried_treasure' }
      ]
    })
  }

  it('lists named structures and ignores villages, blank names, duplicate ids and buried treasure', () => {
    expect(listNamedStructures([structureRegion()])).toEqual([
      {
        id: 'hut-1',
        name: 'Cold Hut',
        structureType: 'swamp_hut',
        typeLabel: 'Swamp Hut',
        x: 600,
        z: 0,
        parentRegionName: 'Parent'
      }
    ])
  })

  it('uses the unrounded horizontal distance and rounds only for display', () => {
    expect(horizontalDistance(0, 0, AMP_STRUCTURE_MIN_DISTANCE, 0)).toBe(AMP_STRUCTURE_MIN_DISTANCE)
    expect(isInStructureDistance(AMP_STRUCTURE_MIN_DISTANCE)).toBe(true)
    expect(isInStructureDistance(AMP_STRUCTURE_MAX_DISTANCE)).toBe(true)
    expect(isInStructureDistance(AMP_STRUCTURE_MIN_DISTANCE - 0.1)).toBe(false)
    expect(isInStructureDistance(AMP_STRUCTURE_MAX_DISTANCE + 0.1)).toBe(false)
    expect(displayStructureDistance(AMP_STRUCTURE_MAX_DISTANCE + 0.4)).toBe(AMP_STRUCTURE_MAX_DISTANCE)
    expect(isInStructureDistance(AMP_STRUCTURE_MAX_DISTANCE + 0.4)).toBe(false)
    expect(horizontalDistance(0, 0, 300, 400)).toBe(500)
  })

  it('keeps a structure assignment when the anchor moves outside the random range', () => {
    const source = region({
      id: 'a',
      name: 'Alpha',
      centerPoint: { x: 0, z: 0 },
      heartActivation: { structureId: 'hut-1' }
    })
    const moved = withAnchorPoint(source, 'heart', { x: 9000, z: 0 })
    expect(moved.heartActivation).toEqual({ structureId: 'hut-1' })
    expect(isInStructureDistance(horizontalDistance(9000, 0, 600, 0))).toBe(false)
  })

  it('assigns the larger matching when one AMP could take the only option of another', () => {
    const amps = [
      { regionId: 'a', kind: 'heart' as const, x: 0, z: 0 },
      { regionId: 'b', kind: 'heart' as const, x: 1500, z: 0 }
    ]
    const structures = [
      { id: 'only-a', x: 1000, z: 0 },
      { id: 'either', x: 2000, z: 0 }
    ]
    const values = [0.5, 0]
    let cursor = 0
    const plan = planBulkStructureAssignments(amps, structures, () => values[cursor++] ?? 0)
    expect(plan.unassigned).toBe(0)
    expect(plan.assignments.map(assignment => assignment.structureId).sort()).toEqual(['either', 'only-a'])
  })

  it('leaves unmatched AMPs unassigned without widening the range', () => {
    const amps = [
      { regionId: 'a', kind: 'heart' as const, x: 0, z: 0 },
      { regionId: 'b', kind: 'nerve' as const, x: 0, z: 0 }
    ]
    const structures = [
      { id: 'near', x: 100, z: 0 },
      { id: 'far', x: 4000, z: 0 },
      { id: 'ok', x: 800, z: 0 }
    ]
    const plan = planBulkStructureAssignments(amps, structures, () => 0)
    expect(plan.unassigned).toBe(1)
    expect(plan.assignments.filter(assignment => assignment.structureId === 'ok')).toHaveLength(1)
    expect(plan.assignments.some(assignment => assignment.structureId === null)).toBe(true)
  })

  it('does not offer the current structure or one held by another AMP', () => {
    const structures = [
      { id: 'current', x: 800, z: 0 },
      { id: 'taken', x: 900, z: 0 },
      { id: 'free', x: 1000, z: 0 },
      { id: 'close', x: 100, z: 0 }
    ]
    const placed = [
      { regionId: 'a', regionName: 'Alpha', kind: 'heart' as const, itemId: null, structureId: 'current', locationClue: null, activationClue: null, x: 0, z: 0 },
      { regionId: 'b', regionName: 'Beta', kind: 'soul' as const, itemId: null, structureId: 'taken', locationClue: null, activationClue: null, x: 0, z: 0 }
    ]
    expect(planIndividualStructure(placed[0], structures, new Set(['taken']))).toBe('free')
    expect(planIndividualStructure(placed[0], structures, new Set(['taken', 'free']))).toBeNull()
    expect(structureIdTakenByOtherAmp(placed, 'a', 'heart', 'taken')).toBe(true)
    expect(structureIdTakenByOtherAmp(placed, 'a', 'heart', 'current')).toBe(false)
  })

  it('writes a structure without touching the item, including a missing reference', () => {
    const source = [
      region({
        id: 'a',
        name: 'Alpha',
        centerPoint: { x: 0, z: 0 },
        heartActivation: { itemId: 'diamond', structureId: 'gone' }
      })
    ]
    const placed = listPlacedAmps(source)
    const live = new Set(listNamedStructures(source).map(structure => structure.id))
    expect(placed[0].structureId).toBe('gone')
    expect(live.has('gone')).toBe(false)
    const next = applyStructureAssignments(source, [{ regionId: 'a', kind: 'heart', structureId: 'hut-1' }])
    expect(next[0].heartActivation).toEqual({ itemId: 'diamond', structureId: 'hut-1' })
  })
})

describe('AMP activation clues', () => {
  function cluedRegion(): Region {
    return region({
      id: 'a',
      name: 'Alpha',
      centerPoint: { x: 0, z: 0 },
      nervePoint: { x: 10, z: 0 },
      heartActivation: {
        itemId: 'diamond',
        structureId: 'hut-1',
        locationClue: 'Cold Hut keeps the note.',
        activationClue: 'A clear gem.'
      },
      nerveActivation: {
        itemId: 'tnt',
        structureId: 'hut-1',
        locationClue: 'The same hut.',
        activationClue: 'Something that burns.'
      },
      subregions: [
        { id: 'hut-1', name: 'Cold Hut', x: 600, z: 0, radius: 16, type: 'structure', structureType: 'swamp_hut' }
      ]
    })
  }

  it('keeps a clue when its assignment does not change and drops it when the assignment changes', () => {
    const source = [cluedRegion()]
    const sameStructure = applyStructureAssignments(source, [{ regionId: 'a', kind: 'heart', structureId: 'hut-1' }])
    expect(sameStructure[0]).toBe(source[0])
    const newStructure = applyStructureAssignments(source, [{ regionId: 'a', kind: 'heart', structureId: 'other' }])
    expect(newStructure[0].heartActivation).toEqual({
      itemId: 'diamond',
      structureId: 'other',
      activationClue: 'A clear gem.'
    })
    const newItem = applyActivationAssignments(source, [{ regionId: 'a', kind: 'heart', itemId: 'tnt' }])
    expect(newItem[0].heartActivation).toEqual({
      itemId: 'tnt',
      structureId: 'hut-1',
      locationClue: 'Cold Hut keeps the note.'
    })
  })

  it('writes one clue without changing the other or the assignments', () => {
    const source = [cluedRegion()]
    const next = applyClueUpdates(source, [{ regionId: 'a', kind: 'heart', locationClue: 'A revised note.' }])
    expect(next[0].heartActivation).toEqual({
      itemId: 'diamond',
      structureId: 'hut-1',
      locationClue: 'A revised note.',
      activationClue: 'A clear gem.'
    })
    const cleared = applyClueUpdates(next, [{ regionId: 'a', kind: 'heart', activationClue: null }])
    expect(cleared[0].heartActivation?.activationClue).toBeUndefined()
    expect(cleared[0].heartActivation?.locationClue).toBe('A revised note.')
    expect(cleared[0].heartActivation?.itemId).toBe('diamond')
  })

  it('clears both clues when the region is renamed and only the location clue when the structure is renamed', () => {
    const source = cluedRegion()
    const renamed = regionWithCluesCleared({ ...source, name: 'Beta' })
    expect(renamed.heartActivation).toEqual({ itemId: 'diamond', structureId: 'hut-1' })
    expect(renamed.nerveActivation).toEqual({ itemId: 'tnt', structureId: 'hut-1' })
    const structureRenamed = clearLocationCluesForStructure([source], 'hut-1')
    expect(structureRenamed[0].heartActivation?.locationClue).toBeUndefined()
    expect(structureRenamed[0].heartActivation?.activationClue).toBe('A clear gem.')
    expect(structureRenamed[0].nerveActivation?.locationClue).toBeUndefined()
  })

  it('clears a location clue whose structure is no longer in the project', () => {
    const source = cluedRegion()
    source.subregions = []
    const next = clearDanglingLocationClues([source])
    expect(next[0].heartActivation).toEqual({
      itemId: 'diamond',
      structureId: 'hut-1',
      activationClue: 'A clear gem.'
    })
  })

  it('keeps clues when the anchor moves', () => {
    const moved = withAnchorPoint(cluedRegion(), 'heart', { x: 9000, z: 0 })
    expect(moved.heartActivation?.locationClue).toBe('Cold Hut keeps the note.')
    expect(moved.heartActivation?.activationClue).toBe('A clear gem.')
  })
})
