import { describe, expect, it } from 'vitest'
import { STRUCTURE_TYPES } from '../types'
import type { Region } from '../types'
import {
  buildRegionsMetaRoot,
  getRegionsYmlExportStats,
  isRegionsMetaWater,
  metaCoordsFromAnchor,
} from './exportUtils'

const baseRegion = (overrides: Partial<Region> = {}): Region => ({
  id: 'r1',
  name: 'Dradacliff',
  points: [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 10, z: 10 },
  ],
  ...overrides,
})

const baseParams = {
  spawnState: { coordinates: null, radius: 0 },
  includeVillages: true,
  includeStructures: true,
  includeHeartRegions: true,
  includeNerveRegions: true,
  includeSoulRegions: true,
  includeSpawnRegion: false,
}

describe('metaCoordsFromAnchor', () => {
  it('returns rounded x/z and omits y when unset', () => {
    expect(metaCoordsFromAnchor({ x: 224.7, z: -848.2 })).toEqual({ x: 225, z: -848 })
  })

  it('includes y when set', () => {
    expect(metaCoordsFromAnchor({ x: 10, z: 20, y: 64.9 })).toEqual({ x: 10, z: 20, y: 65 })
  })

  it('returns undefined for null anchor', () => {
    expect(metaCoordsFromAnchor(null)).toBeUndefined()
  })
})

describe('isRegionsMetaWater', () => {
  const waterRegion = baseRegion({ isWater: true })

  it('is true only on overworld', () => {
    expect(isRegionsMetaWater(waterRegion, 'overworld')).toBe(true)
    expect(isRegionsMetaWater(waterRegion, 'nether')).toBe(false)
    expect(isRegionsMetaWater(waterRegion, 'end')).toBe(false)
  })
})

describe('buildRegionsMetaRoot', () => {
  it('exports coords on heart, nerve, soul, village, and structure rows', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 224, z: -848, y: 99 },
          nervePoint: { x: 220, z: -850, y: 100 },
          soulPoint: { x: 218, z: -846, y: 101 },
          subregions: [
            {
              id: 'v1',
              name: 'Acornbrook',
              x: 120,
              z: -340,
              y: 64,
              radius: 5,
              type: 'village',
            },
            {
              id: 's1',
              name: 'Inner Core',
              x: -300,
              z: 600,
              y: 85,
              radius: 3,
              type: 'structure',
              structureType: STRUCTURE_TYPES.ANCIENT_CITY,
            },
          ],
        }),
      ],
    })

    const regions = root!.regions as Array<{ id: string; coords?: { x: number; z: number; y?: number } }>
    expect(regions.find(r => r.id === 'heart_of_dradacliff')?.coords).toEqual({ x: 224, z: -848, y: 99 })
    expect(regions.find(r => r.id === 'nerve_of_dradacliff')?.coords).toEqual({ x: 220, z: -850, y: 100 })
    expect(regions.find(r => r.id === 'soul_of_dradacliff')?.coords).toEqual({ x: 218, z: -846, y: 101 })
    expect(regions.find(r => r.id === 'acornbrook')?.coords).toEqual({ x: 120, z: -340, y: 64 })
    expect(regions.find(r => r.id === 'inner_core')?.coords).toEqual({ x: -300, z: 600, y: 85 })
    expect(root!.structureFamilies).toEqual({
      ancient_city: { label: 'Ancient Cities', shortLabel: 'Ancient Cities', counter: 'ancient_cities_found' },
    })
  })

  it('exports a hard-coded shortLabel for each used structure family', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          subregions: [
            {
              id: 's1',
              name: 'Hidden Chest',
              x: 1,
              z: 2,
              y: 3,
              radius: 1,
              type: 'structure',
              structureType: STRUCTURE_TYPES.BURIED_TREASURE,
            },
          ],
        }),
      ],
    })

    expect(root!.structureFamilies).toEqual({
      buried_treasure: { label: 'Buried Treasures', shortLabel: 'Treasures', counter: 'buried_treasures_found' },
    })
  })

  it('exports overworld stronghold structure rows and families', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          subregions: [
            {
              id: 'sh1',
              name: 'Mossbound Archive',
              x: -1516,
              z: 372,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.STRONGHOLD,
            },
          ],
        }),
      ],
    })

    const rows = root!.regions as Array<{ id: string; kind: string; world?: string; structureType?: string }>
    expect(rows.find(row => row.id === 'mossbound_archive')).toMatchObject({
      world: 'overworld',
      kind: 'structure',
      structureType: 'stronghold',
    })
    expect(root!.structureFamilies).toEqual({
      stronghold: { label: 'Strongholds', shortLabel: 'Strongholds', counter: 'strongholds_found' },
    })
  })

  it('exports overworld trial chamber structure rows and families', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          subregions: [
            {
              id: 'tc1',
              name: 'The Unkeyed Door',
              x: -1516,
              z: 372,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.TRIAL_CHAMBERS,
            },
          ],
        }),
      ],
    })

    const rows = root!.regions as Array<{ id: string; kind: string; world?: string; structureType?: string }>
    expect(rows.find(row => row.id === 'the_unkeyed_door')).toMatchObject({
      world: 'overworld',
      kind: 'structure',
      structureType: 'trial_chambers',
    })
    expect(root!.structureFamilies).toEqual({
      trial_chambers: { label: 'Trial Chambers', shortLabel: 'Trial Chambers', counter: 'trial_chambers_found' },
    })
  })

  it('exports kind water with on_enter discover only on overworld', () => {
    const waterRegion = baseRegion({ name: 'Northern Sea', isWater: true })

    const overworld = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [waterRegion],
      includeVillages: false,
      includeStructures: false,
      includeHeartRegions: false,
      includeNerveRegions: false,
      includeSoulRegions: false,
    })
    const mainOverworld = (overworld!.regions as Array<{ kind: string; discover: { method: string } }>)[0]
    expect(mainOverworld.kind).toBe('water')
    expect(mainOverworld.discover.method).toBe('on_enter')

    const end = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'end',
      regions: [waterRegion],
      includeVillages: false,
      includeStructures: false,
      includeHeartRegions: false,
      includeNerveRegions: false,
      includeSoulRegions: false,
    })
    const mainEnd = (end!.regions as Array<{ kind: string; discover: { method: string } }>)[0]
    expect(mainEnd.kind).toBe('region')
    expect(mainEnd.discover.method).toBe('on_enter')
  })

  it('exports activation items on heart, nerve, and soul rows', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          nervePoint: { x: 3, z: 4 },
          soulPoint: { x: 5, z: 6 },
          heartActivation: { itemId: 'spore_blossom' },
          nerveActivation: { itemId: 'tnt' },
          soulActivation: { itemId: 'not_in_catalogue' },
          minecraftItems: [{ id: 'diamond', name: 'diamond' }],
        }),
      ],
    })
    const regions = root!.regions as Array<{
      id: string
      kind: string
      activationItem?: { id: string; name: string }
      items?: { id: string; name: string }[]
    }>
    expect(regions.find(row => row.id === 'heart_of_dradacliff')?.activationItem).toEqual({
      id: 'spore_blossom',
      name: 'spore blossom',
    })
    expect(regions.find(row => row.id === 'nerve_of_dradacliff')?.activationItem).toEqual({
      id: 'tnt',
      name: 'tnt',
    })
    expect(regions.find(row => row.id === 'soul_of_dradacliff')?.activationItem).toEqual({
      id: 'not_in_catalogue',
      name: 'not_in_catalogue',
    })
    const parent = regions.find(row => row.id === 'dradacliff')
    expect(parent?.activationItem).toBeUndefined()
    expect(parent?.items).toEqual([{ id: 'diamond', name: 'diamond' }])
  })

  it('exports the structure slug and both clues on heart, nerve, and soul rows', () => {
    const coralreach = {
      id: 'structure_ocean_ruin_99',
      name: 'Lost Coralreach',
      x: 400,
      z: 20,
      y: 48,
      radius: 16,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.OCEAN_RUIN,
    }
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          nervePoint: { x: 3, z: 4 },
          soulPoint: { x: 5, z: 6 },
          heartActivation: {
            itemId: 'cyan_banner',
            structureId: coralreach.id,
            locationClue: 'Lost Coralreach contains the note.',
            activationClue: 'The banner is cyan.',
          },
          nerveActivation: {
            itemId: 'tnt',
            structureId: coralreach.id,
            locationClue: 'The ruin keeps the nerve note.',
            activationClue: 'Something that burns.',
          },
          soulActivation: {
            itemId: 'spore_blossom',
            structureId: coralreach.id,
            locationClue: 'The ruin keeps the soul note.',
            activationClue: 'A flower that glows.',
          },
          subregions: [coralreach],
        }),
      ],
    })
    const regions = root!.regions as Array<{
      id: string
      kind: string
      activationItem?: { id: string; name: string }
      activationStructure?: string
      locationClue?: string
      activationClue?: string
    }>
    for (const id of ['heart_of_dradacliff', 'nerve_of_dradacliff', 'soul_of_dradacliff']) {
      const row = regions.find(entry => entry.id === id)
      expect(row?.activationStructure).toBe('lost_coralreach')
      expect(row?.locationClue).toEqual(expect.any(String))
      expect(row?.activationClue).toEqual(expect.any(String))
      expect(row?.activationItem).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String) }))
    }
    expect(regions.find(row => row.id === 'heart_of_dradacliff')?.activationItem).toEqual({
      id: 'cyan_banner',
      name: 'cyan banner',
    })
    expect(regions.find(row => row.kind === 'structure')?.id).toBe('lost_coralreach')
  })

  it('exports the structure slug when structure marker rows are off', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      includeStructures: false,
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: {
            itemId: 'cyan_banner',
            structureId: 'structure_ocean_ruin_99',
            locationClue: 'The ruin keeps the note.',
          },
          subregions: [
            {
              id: 'structure_ocean_ruin_99',
              name: 'Lost Coralreach',
              x: 1,
              z: 2,
              y: 48,
              radius: 16,
              type: 'structure',
              structureType: STRUCTURE_TYPES.OCEAN_RUIN,
            },
          ],
        }),
      ],
    })
    const regions = root!.regions as Array<{ id: string; kind: string; activationStructure?: string }>
    expect(regions.some(row => row.kind === 'structure')).toBe(false)
    expect(regions.find(row => row.id === 'heart_of_dradacliff')?.activationStructure).toBe('lost_coralreach')
    expect(root!.structureFamilies).toBeUndefined()
  })

  it('uses the renamed structure slug and still resolves a structure on a disabled parent', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: { structureId: 'structure_ocean_ruin_99', locationClue: 'Look at the new name.' },
        }),
        baseRegion({
          id: 'other',
          name: 'Quiet Coast',
          disabled: true,
          subregions: [
            {
              id: 'structure_ocean_ruin_99',
              name: 'New Coralreach',
              x: 9,
              z: 9,
              y: 40,
              radius: 16,
              type: 'structure',
              structureType: STRUCTURE_TYPES.OCEAN_RUIN,
            },
          ],
        }),
      ],
    })
    const regions = root!.regions as Array<{ id: string; kind: string; activationStructure?: string; locationClue?: string }>
    expect(regions.find(row => row.id === 'heart_of_dradacliff')).toMatchObject({
      activationStructure: 'new_coralreach',
      locationClue: 'Look at the new name.',
    })
    expect(regions.some(row => row.kind === 'structure')).toBe(false)
  })

  it('omits a dangling structure and its location clue while keeping the item and activation clue', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: {
            itemId: 'cyan_banner',
            structureId: 'structure_ocean_ruin_99',
            locationClue: 'This place is gone.',
            activationClue: 'The banner is cyan.',
          },
        }),
      ],
    })
    const heart = (root!.regions as Array<Record<string, unknown>>).find(row => row.id === 'heart_of_dradacliff')
    expect(heart?.activationStructure).toBeUndefined()
    expect(heart?.locationClue).toBeUndefined()
    expect(heart?.activationItem).toEqual({ id: 'cyan_banner', name: 'cyan banner' })
    expect(heart?.activationClue).toBe('The banner is cyan.')
  })

  it('omits each blank clue on its own', () => {
    const structure = {
      id: 'structure_ocean_ruin_99',
      name: 'Lost Coralreach',
      x: 1,
      z: 2,
      y: 48,
      radius: 16,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.OCEAN_RUIN,
    }
    const blankLocation = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: {
            itemId: 'cyan_banner',
            structureId: structure.id,
            locationClue: '   ',
            activationClue: 'The banner is cyan.',
          },
          subregions: [structure],
        }),
      ],
    })
    const heart = (blankLocation!.regions as Array<Record<string, unknown>>).find(row => row.id === 'heart_of_dradacliff')
    expect(heart?.locationClue).toBeUndefined()
    expect(heart?.activationClue).toBe('The banner is cyan.')
    expect(heart?.activationStructure).toBe('lost_coralreach')

    const blankActivation = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: {
            itemId: 'cyan_banner',
            structureId: structure.id,
            locationClue: 'The ruin keeps the note.',
            activationClue: '',
          },
          subregions: [structure],
        }),
      ],
    })
    const other = (blankActivation!.regions as Array<Record<string, unknown>>).find(row => row.id === 'heart_of_dradacliff')
    expect(other?.activationClue).toBeUndefined()
    expect(other?.locationClue).toBe('The ruin keeps the note.')
  })

  it('exports an item and activation clue when no structure is assigned', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          heartActivation: {
            itemId: 'cyan_banner',
            locationClue: 'A clue with nowhere to point.',
            activationClue: 'The banner is cyan.',
          },
        }),
      ],
    })
    const heart = (root!.regions as Array<Record<string, unknown>>).find(row => row.id === 'heart_of_dradacliff')
    expect(heart?.activationItem).toEqual({ id: 'cyan_banner', name: 'cyan banner' })
    expect(heart?.activationClue).toBe('The banner is cyan.')
    expect(heart?.activationStructure).toBeUndefined()
    expect(heart?.locationClue).toBeUndefined()
  })

  it('omits activationItem when the AMP has no assignment', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'overworld',
      regions: [baseRegion({ centerPoint: { x: 1, z: 2 } })],
    })
    const heart = (root!.regions as Array<{ id: string; activationItem?: unknown }>).find(
      row => row.id === 'heart_of_dradacliff'
    )
    expect(heart?.activationItem).toBeUndefined()
  })

  it('omits soul rows outside the overworld', () => {
    const regions = [baseRegion({ soulPoint: { x: 12, z: 34, y: 56 } })]
    const nether = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'nether',
      regions,
    })
    const rows = nether!.regions as Array<{ id: string; kind: string }>
    expect(rows.some(row => row.kind === 'soul' || row.id.startsWith('soul_of_'))).toBe(false)
  })

  it('exports nether bastion, fortress, and ruined portal structure rows and families, omits villages and incompatible types', () => {
    const root = buildRegionsMetaRoot({
      ...baseParams,
      dimension: 'nether',
      regions: [
        baseRegion({
          centerPoint: { x: 4, z: 8, y: 70 },
          heartActivation: { structureId: 'br1' },
          subregions: [
            {
              id: 'v1',
              name: 'Acornbrook',
              x: 10,
              z: 12,
              y: 64,
              radius: 5,
              type: 'village',
            },
            {
              id: 'br1',
              name: 'Gilded Keep',
              x: 20,
              z: 24,
              y: 70,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.BASTION_REMNANT,
            },
            {
              id: 'ft1',
              name: 'Witherwatch',
              x: 40,
              z: 44,
              y: 70,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.FORTRESS,
            },
            {
              id: 'rp1',
              name: 'Twilight Rift',
              x: 30,
              z: 32,
              y: 70,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.RUINED_PORTAL,
            },
            {
              id: 'nrp1',
              name: 'Cinder Gate',
              x: 50,
              z: 54,
              y: 68,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.RUINED_PORTAL_NETHER,
            },
          ],
        }),
      ],
    })

    const rows = root!.regions as Array<{ id: string; kind: string; world?: string; structureType?: string; activationStructure?: string }>
    expect(rows.find(row => row.id === 'acornbrook')).toBeUndefined()
    expect(rows.find(row => row.id === 'twilight_rift')).toBeUndefined()
    expect(rows.find(row => row.id === 'gilded_keep')).toMatchObject({
      world: 'nether',
      kind: 'structure',
      structureType: 'bastion_remnant',
    })
    expect(rows.find(row => row.id === 'witherwatch')).toMatchObject({
      world: 'nether',
      kind: 'structure',
      structureType: 'fortress',
    })
    expect(rows.find(row => row.id === 'cinder_gate')).toMatchObject({
      world: 'nether',
      kind: 'structure',
      structureType: 'ruined_portal_nether',
    })
    expect(root!.structureFamilies).toEqual({
      bastion_remnant: { label: 'Bastion Remnants', shortLabel: 'Bastions', counter: 'bastions_found' },
      fortress: { label: 'Nether Fortresses', shortLabel: 'Fortresses', counter: 'fortresses_found' },
      ruined_portal_nether: { label: 'Nether Ruined Portals', shortLabel: 'Nether Portals', counter: 'nether_ruined_portals_found' },
    })
    expect(rows.find(row => row.id === 'heart_of_dradacliff')?.activationStructure).toBe('gilded_keep')
  })
})

describe('getRegionsYmlExportStats', () => {
  const counted = baseRegion({
    centerPoint: { x: 1, z: 2 },
    nervePoint: { x: 3, z: 4 },
    soulPoint: { x: 5, z: 6 },
  })

  it('counts souls only for overworld exports', () => {
    const overworld = getRegionsYmlExportStats(
      [counted],
      false,
      false,
      true,
      true,
      true,
      false,
      null,
      'overworld',
      true,
      false,
      'large'
    )
    expect(overworld).toMatchObject({ heartCount: 1, nerveCount: 1, soulCount: 1 })

    const nether = getRegionsYmlExportStats(
      [counted],
      false,
      false,
      true,
      true,
      true,
      false,
      null,
      'nether',
      true,
      false,
      'large'
    )
    expect(nether).toMatchObject({ heartCount: 1, nerveCount: 0, soulCount: 0 })
  })
})
