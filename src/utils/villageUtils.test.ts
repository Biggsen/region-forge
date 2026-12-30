import { describe, it, expect } from 'vitest'
import { getJunglePyramidCuboid, getIglooCuboid, getTrailRuinsCuboid, getBuriedTreasureCuboid, getBastionRemnantCuboid, getFortressCuboid, getStrongholdCuboid, getTrialChamberCuboid, generateSubregionYAML, nameToRegionId, parseVillageCSV, createStructureSubregion, buildManualStructureSubregion, ANCIENT_CITY_IMPORT_Y, OCEAN_MONUMENT_IMPORT_Y, buildRegionHeartsVillageFormatCSV, buildRegionNervesVillageFormatCSV, buildRegionSoulsVillageFormatCSV, REGION_HEART_CSV_STRUCTURE, REGION_NERVE_CSV_STRUCTURE, REGION_SOUL_CSV_STRUCTURE, parseRegionHeartImportRows, parseRegionNerveImportRows, parseRegionSoulImportRows, allocateUniqueDisplayName, collectTakenRegionSlugs, collectUsedBastionPiglinNames, findDuplicateRegionIds, subregionRenameRejected } from './villageUtils'
import { extractBastionPiglinName } from './nameGenerator'
import { STRUCTURE_TYPES } from '../types'

describe('getIglooCuboid', () => {
  it('uses locator offsets: west −2, east +8, north 0, south +12, down −36, up +12', () => {
    const r = getIglooCuboid(100, -50, 64)
    expect(r).toEqual({
      minX: 98,
      maxX: 108,
      minZ: -50,
      maxZ: -38,
      minY: 28,
      maxY: 76
    })
  })
})

describe('getBuriedTreasureCuboid', () => {
  it('uses 3x3x3 with ±1 radius on each axis from chest block', () => {
    const r = getBuriedTreasureCuboid(100, -50, 70)
    expect(r).toEqual({
      minX: 99,
      maxX: 101,
      minZ: -51,
      maxZ: -49,
      minY: 69,
      maxY: 71
    })
  })
})

describe('getTrailRuinsCuboid', () => {
  it('uses XZ ±6 from locator and y−6 … y+2', () => {
    const r = getTrailRuinsCuboid(100, -50, 83)
    expect(r).toEqual({
      minX: 94,
      maxX: 106,
      minZ: -56,
      maxZ: -44,
      minY: 77,
      maxY: 85
    })
  })
})

describe('getBastionRemnantCuboid', () => {
  it('uses locator center with ±80 XZ, y−20 … y+48', () => {
    const r = getBastionRemnantCuboid(100, -50, 64)
    expect(r).toEqual({
      minX: 20,
      maxX: 180,
      minZ: -130,
      maxZ: 30,
      minY: 44,
      maxY: 112
    })
  })
})

describe('getFortressCuboid', () => {
  it('uses locator with ±128 XZ, y−32 … y+16', () => {
    const r = getFortressCuboid(100, -50, 64)
    expect(r).toEqual({
      minX: -28,
      maxX: 228,
      minZ: -178,
      maxZ: 78,
      minY: 32,
      maxY: 80
    })
  })
})

describe('getStrongholdCuboid', () => {
  it('uses locator with ±48 XZ, y−40 … y+24', () => {
    const r = getStrongholdCuboid(100, -50, 32)
    expect(r).toEqual({
      minX: 52,
      maxX: 148,
      minZ: -98,
      maxZ: -2,
      minY: -8,
      maxY: 56
    })
  })
})

describe('getTrialChamberCuboid', () => {
  it('uses locator with ±64 XZ, y−20 … y+36', () => {
    const r = getTrialChamberCuboid(100, -50, -30)
    expect(r).toEqual({
      minX: 36,
      maxX: 164,
      minZ: -114,
      maxZ: 14,
      minY: -50,
      maxY: 6
    })
  })
})

describe('getJunglePyramidCuboid', () => {
  it('computes bounds from x, z, topY', () => {
    const r = getJunglePyramidCuboid(100, -50, 80)
    expect(r.minX).toBe(98)
    expect(r.maxX).toBe(116)
    expect(r.minZ).toBe(-52)
    expect(r.maxZ).toBe(-34)
    expect(r.minY).toBe(73)
    expect(r.maxY).toBe(89)
  })

  it('uses formula minX = x-2, maxX = x+16, minZ = z-2, maxZ = z+16, minY = topY-7, maxY = topY+9', () => {
    const r = getJunglePyramidCuboid(0, 0, 64)
    expect(r.minX).toBe(-2)
    expect(r.maxX).toBe(16)
    expect(r.minZ).toBe(-2)
    expect(r.maxZ).toBe(16)
    expect(r.minY).toBe(57)
    expect(r.maxY).toBe(73)
  })
})

describe('parseVillageCSV', () => {
  it('parses seed map format with x;y;z columns', () => {
    const csv = `Sep=;
#X1;-4000
seed;structure;x;y;z;details
3069048097508106794;village;-3952;66;-432;plains_meeting_point_2
3069048097508106794;village;-3488;84;-1376;plains_meeting_point_2
`
    const rows = parseVillageCSV(csv)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ x: -3952, y: 66, z: -432, type: 'village', details: 'plains_meeting_point_2' })
    expect(rows[1]).toMatchObject({ x: -3488, y: 84, z: -1376, type: 'village', details: 'plains_meeting_point_2' })
  })

  it('parses legacy format without y column', () => {
    const csv = `seed;structure;x;z;details
1;village;100;200;plains_meeting_point_1
`
    const rows = parseVillageCSV(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ x: 100, z: 200, type: 'village', details: 'plains_meeting_point_1' })
    expect(rows[0].y).toBeUndefined()
  })
})

describe('buildRegionHeartsVillageFormatCSV', () => {
  const triangle = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 5, z: 10 }
  ]

  it('returns null when no hearts', () => {
    expect(buildRegionHeartsVillageFormatCSV([], '1')).toBeNull()
    expect(
      buildRegionHeartsVillageFormatCSV(
        [{ id: 'a', name: 'R', points: triangle, centerPoint: null }],
        '1'
      )
    ).toBeNull()
  })

  it('matches Teledosi-style layout and round-trips through parseVillageCSV', () => {
    const regions = [
      { id: '1', name: 'Mossbound', points: triangle, centerPoint: { x: -3136.2, z: -1440.8 } },
      { id: '2', name: 'Alpha Peak', points: triangle, centerPoint: { x: 100, z: -200 } }
    ]
    const csv = buildRegionHeartsVillageFormatCSV(regions, '1203994305')!
    const lines = csv.split('\n')
    expect(lines[0]).toBe('Sep=;')
    expect(lines[1]).toMatch(/^#X1;-?\d+$/)
    expect(lines[2]).toMatch(/^#Z1;-?\d+$/)
    expect(lines[3]).toMatch(/^#X2;-?\d+$/)
    expect(lines[4]).toMatch(/^#Z2;-?\d+$/)
    expect(lines[5]).toBe('seed;structure;x;z;details')
    expect(csv).toContain(`1203994305;${REGION_HEART_CSV_STRUCTURE};100;-200;Alpha Peak`)
    expect(csv).toContain(`1203994305;${REGION_HEART_CSV_STRUCTURE};-3136;-1441;Mossbound`)
    const parsed = parseVillageCSV(csv)
    expect(parsed).toHaveLength(2)
    expect(parsed.every(r => r.type === REGION_HEART_CSV_STRUCTURE)).toBe(true)
  })

  it('uses 0 as seed when unset', () => {
    const csv = buildRegionHeartsVillageFormatCSV(
      [{ id: '1', name: 'Only', points: triangle, centerPoint: { x: 0, z: 0 } }],
      undefined
    )!
    expect(csv).toContain('0;region_heart;0;0;Only')
  })
})

describe('parseRegionHeartImportRows', () => {
  it('keeps only region_heart rows with x;y;z', () => {
    const csv = `Sep=;
seed;structure;x;y;z;details
1;village;1;64;3;a
1203994305;region_heart;-1234;69;1915;Aureas
`
    const rows = parseRegionHeartImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      x: -1234,
      y: 69,
      z: 1915,
      type: 'region_heart',
      details: 'Aureas'
    })
  })

  it('is case-insensitive on structure column', () => {
    const csv = `seed;structure;x;z;details
1;Region_Heart;10;20;ignored
`
    const rows = parseRegionHeartImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0].x).toBe(10)
    expect(rows[0].z).toBe(20)
  })
})

describe('buildRegionNervesVillageFormatCSV', () => {
  const triangle = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 5, z: 10 }
  ]

  it('returns null when no nerves', () => {
    expect(buildRegionNervesVillageFormatCSV([], '1')).toBeNull()
    expect(
      buildRegionNervesVillageFormatCSV(
        [{ id: 'a', name: 'R', points: triangle, nervePoint: null }],
        '1'
      )
    ).toBeNull()
  })

  it('emits region_nerve rows and round-trips through parseVillageCSV', () => {
    const regions = [
      { id: '1', name: 'Mossbound', points: triangle, nervePoint: { x: -100, z: 50 } },
      { id: '2', name: 'Alpha Peak', points: triangle, nervePoint: { x: 100, z: -200 } }
    ]
    const csv = buildRegionNervesVillageFormatCSV(regions, '1203994305')!
    expect(linesOf(csv)[5]).toBe('seed;structure;x;z;details')
    expect(csv).toContain(`1203994305;${REGION_NERVE_CSV_STRUCTURE};100;-200;Alpha Peak`)
    expect(csv).toContain(`1203994305;${REGION_NERVE_CSV_STRUCTURE};-100;50;Mossbound`)
    const parsed = parseVillageCSV(csv)
    expect(parsed).toHaveLength(2)
    expect(parsed.every(r => r.type === REGION_NERVE_CSV_STRUCTURE)).toBe(true)
  })

  it('uses 0 as seed when unset', () => {
    const csv = buildRegionNervesVillageFormatCSV(
      [{ id: '1', name: 'Only', points: triangle, nervePoint: { x: 0, z: 0 } }],
      undefined
    )!
    expect(csv).toContain(`0;${REGION_NERVE_CSV_STRUCTURE};0;0;Only`)
  })
})

function linesOf(s: string): string[] {
  return s.split('\n')
}

describe('parseRegionNerveImportRows', () => {
  it('keeps only region_nerve rows', () => {
    const csv = `Sep=;
seed;structure;x;y;z;details
1;village;1;64;3;a
1203994305;region_nerve;-1234;69;1915;Aureas
`
    const rows = parseRegionNerveImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      x: -1234,
      y: 69,
      z: 1915,
      type: 'region_nerve',
      details: 'Aureas'
    })
  })

  it('is case-insensitive on structure column', () => {
    const csv = `seed;structure;x;z;details
1;Region_Nerve;10;20;ignored
`
    const rows = parseRegionNerveImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0].x).toBe(10)
    expect(rows[0].z).toBe(20)
  })
})

describe('buildRegionSoulsVillageFormatCSV', () => {
  const triangle = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 5, z: 10 }
  ]

  it('returns null when no souls', () => {
    expect(buildRegionSoulsVillageFormatCSV([], '1')).toBeNull()
    expect(
      buildRegionSoulsVillageFormatCSV(
        [{ id: 'a', name: 'R', points: triangle, soulPoint: null }],
        '1'
      )
    ).toBeNull()
  })

  it('emits region_soul rows and round-trips through parseVillageCSV', () => {
    const regions = [
      { id: '1', name: 'Mossbound', points: triangle, soulPoint: { x: -100, z: 50 } },
      { id: '2', name: 'Alpha Peak', points: triangle, soulPoint: { x: 100, z: -200 } }
    ]
    const csv = buildRegionSoulsVillageFormatCSV(regions, '1203994305')!
    expect(linesOf(csv)[5]).toBe('seed;structure;x;z;details')
    expect(csv).toContain(`1203994305;${REGION_SOUL_CSV_STRUCTURE};100;-200;Alpha Peak`)
    expect(csv).toContain(`1203994305;${REGION_SOUL_CSV_STRUCTURE};-100;50;Mossbound`)
    const parsed = parseVillageCSV(csv)
    expect(parsed).toHaveLength(2)
    expect(parsed.every(r => r.type === REGION_SOUL_CSV_STRUCTURE)).toBe(true)
  })

  it('uses 0 as seed when unset', () => {
    const csv = buildRegionSoulsVillageFormatCSV(
      [{ id: '1', name: 'Only', points: triangle, soulPoint: { x: 0, z: 0 } }],
      undefined
    )!
    expect(csv).toContain(`0;${REGION_SOUL_CSV_STRUCTURE};0;0;Only`)
  })
})

describe('parseRegionSoulImportRows', () => {
  it('keeps only region_soul rows', () => {
    const csv = `Sep=;
seed;structure;x;y;z;details
1;village;1;64;3;a
1203994305;region_soul;-1234;69;1915;Aureas
`
    const rows = parseRegionSoulImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      x: -1234,
      y: 69,
      z: 1915,
      type: 'region_soul',
      details: 'Aureas'
    })
  })

  it('is case-insensitive on structure column', () => {
    const csv = `seed;structure;x;z;details
1;Region_Soul;10;20;ignored
`
    const rows = parseRegionSoulImportRows(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0].x).toBe(10)
    expect(rows[0].z).toBe(20)
  })
})

describe('createStructureSubregion', () => {
  it('uses fixed Y for ancient city imports; ignores CSV y', () => {
    const sub = createStructureSubregion(
      { x: 100, z: 200, y: 99, details: 'deep_dark', type: 'ancient_city' },
      0,
      STRUCTURE_TYPES.ANCIENT_CITY
    )
    expect(sub.y).toBe(ANCIENT_CITY_IMPORT_Y)
    expect(sub.y).toBe(-32)
  })

  it('uses fixed Y for ocean monument imports; ignores CSV y', () => {
    const sub = createStructureSubregion(
      { x: -896, z: 304, y: 39, details: 'monument', type: 'ocean_monument' },
      0,
      STRUCTURE_TYPES.OCEAN_MONUMENT
    )
    expect(sub.y).toBe(OCEAN_MONUMENT_IMPORT_Y)
    expect(sub.y).toBe(48)
  })

  it('does not reuse a bastion piglin name already reserved in the import set', () => {
    const takenSlugs = new Set<string>()
    const usedPiglinNames = new Set(['Throkk'])
    for (let i = 0; i < 40; i++) {
      const sub = createStructureSubregion(
        { x: i, z: i, details: 'bridge', type: 'bastion_remnant' },
        i,
        STRUCTURE_TYPES.BASTION_REMNANT,
        'region-a',
        takenSlugs,
        usedPiglinNames
      )
      expect(extractBastionPiglinName(sub.name)).not.toBe('Throkk')
    }
  })
})

describe('buildManualStructureSubregion', () => {
  it('uses explicit id and createStructureSubregion for coords and type', () => {
    const sub = buildManualStructureSubregion({
      structureType: STRUCTURE_TYPES.DESERT_PYRAMID,
      x: 10,
      z: 20,
      y: 64,
      parentRegionId: 'region-a',
      takenSlugs: new Set(),
      subregionId: 'structure_desert_pyramid_customid123',
    })
    expect(sub.id).toBe('structure_desert_pyramid_customid123')
    expect(sub.x).toBe(10)
    expect(sub.z).toBe(20)
    expect(sub.y).toBe(64)
    expect(sub.structureType).toBe(STRUCTURE_TYPES.DESERT_PYRAMID)
    expect(sub.parentRegionId).toBe('region-a')
    expect(sub.type).toBe('structure')
  })

  it('overrides name when provided', () => {
    const sub = buildManualStructureSubregion({
      structureType: STRUCTURE_TYPES.IGLOO,
      x: 0,
      z: 0,
      y: 70,
      parentRegionId: 'r1',
      takenSlugs: new Set(),
      subregionId: 'structure_igloo_x',
      name: 'Custom Igloo Name',
    })
    expect(sub.name).toBe('Custom Igloo Name')
  })

  it('suffixes manual name when its slug collides and marks it for review', () => {
    const sub = buildManualStructureSubregion({
      structureType: STRUCTURE_TYPES.WOODLAND_MANSION,
      x: 1,
      z: 2,
      y: 64,
      parentRegionId: 'r1',
      takenSlugs: new Set(['blackbriar_hall', 'blackbriar_hall_1']),
      subregionId: 'structure_woodland_mansion_x',
      name: 'Blackbriar Hall',
    })
    expect(sub.name).toBe('Blackbriar Hall 2')
    expect(sub.nameNeedsReview).toBe(true)
    expect(nameToRegionId(sub.name)).toBe('blackbriar_hall_2')
  })

  it('uses ancient city fixed Y like createStructureSubregion', () => {
    const sub = buildManualStructureSubregion({
      structureType: STRUCTURE_TYPES.ANCIENT_CITY,
      x: 0,
      z: 0,
      y: 100,
      parentRegionId: 'r1',
      takenSlugs: new Set(),
      subregionId: 'structure_ancient_city_x',
    })
    expect(sub.y).toBe(ANCIENT_CITY_IMPORT_Y)
  })

  it('uses ocean monument fixed Y like createStructureSubregion', () => {
    const sub = buildManualStructureSubregion({
      structureType: STRUCTURE_TYPES.OCEAN_MONUMENT,
      x: -896,
      z: 304,
      y: 39,
      parentRegionId: 'r1',
      takenSlugs: new Set(),
      subregionId: 'structure_ocean_monument_x',
    })
    expect(sub.y).toBe(OCEAN_MONUMENT_IMPORT_Y)
  })
})

describe('allocateUniqueDisplayName', () => {
  it('suffixes a repeated slug and marks the allocation for review', () => {
    const taken = new Set(['foo_bar'])
    const allocated = allocateUniqueDisplayName(() => 'Foo Bar', taken)
    expect(allocated.name).toBe('Foo Bar 1')
    expect(allocated.suffixed).toBe(true)
    expect(nameToRegionId(allocated.name)).toBe('foo_bar_1')
    expect(taken.has('foo_bar_1')).toBe(true)
  })

  it('keeps a free name without a suffix', () => {
    const taken = new Set(['other_hall'])
    const allocated = allocateUniqueDisplayName(() => 'Tideglass Beacon', taken)
    expect(allocated).toEqual({ name: 'Tideglass Beacon', suffixed: false })
    expect(taken.has('tideglass_beacon')).toBe(true)
  })
})

describe('collectTakenRegionSlugs', () => {
  const triangle = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 10 }]

  it('drops the replaced structure type and still reserves a village slug', () => {
    const taken = collectTakenRegionSlugs(
      [
        {
          id: 'r1',
          name: 'Mossbound',
          points: triangle,
          centerPoint: { x: 1, z: 2 },
          nervePoint: { x: 3, z: 4 },
          soulPoint: { x: 5, z: 6 },
          subregions: [
            {
              id: 'v1',
              name: 'Ancient Tomb',
              x: 1,
              z: 2,
              radius: 64,
              type: 'village'
            },
            {
              id: 's1',
              name: 'Dust Vault',
              x: 3,
              z: 4,
              radius: 64,
              type: 'structure',
              structureType: STRUCTURE_TYPES.DESERT_PYRAMID
            }
          ]
        }
      ],
      { structureType: STRUCTURE_TYPES.DESERT_PYRAMID }
    )
    expect(taken.has('dust_vault')).toBe(false)
    expect(taken.has('ancient_tomb')).toBe(true)
    expect(taken.has('mossbound')).toBe(true)
    expect(taken.has('heart_of_mossbound')).toBe(true)
    expect(taken.has('nerve_of_mossbound')).toBe(true)
    expect(taken.has('soul_of_mossbound')).toBe(true)
  })
})

describe('collectUsedBastionPiglinNames', () => {
  it('collects piglin names from existing bastions and can ignore a replaced type', () => {
    const regions = [
      {
        id: 'r1',
        name: 'Nether Hold',
        points: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 10 }],
        subregions: [
          {
            id: 'b1',
            name: "Throkk's Chambers",
            x: 1,
            z: 2,
            radius: 64,
            type: 'structure' as const,
            structureType: STRUCTURE_TYPES.BASTION_REMNANT
          },
          {
            id: 'b2',
            name: 'Ashhold',
            x: 3,
            z: 4,
            radius: 64,
            type: 'structure' as const,
            structureType: STRUCTURE_TYPES.BASTION_REMNANT
          }
        ]
      }
    ]
    expect([...collectUsedBastionPiglinNames(regions)]).toEqual(['Throkk'])
    expect(collectUsedBastionPiglinNames(regions, { structureType: STRUCTURE_TYPES.BASTION_REMNANT }).size).toBe(0)
  })
})

describe('findDuplicateRegionIds', () => {
  const triangle = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 10 }]

  it('groups structures that share an exported id with a village or a heart', () => {
    const groups = findDuplicateRegionIds([
      {
        id: 'r1',
        name: 'Mossbound',
        points: triangle,
        centerPoint: { x: 1, z: 2 },
        subregions: [
          {
            id: 'v1',
            name: 'Ancient Tomb',
            x: 1,
            z: 2,
            radius: 64,
            type: 'village',
          },
          {
            id: 's1',
            name: 'Ancient  Tomb',
            x: 3,
            z: 4,
            radius: 64,
            type: 'structure',
            structureType: STRUCTURE_TYPES.DESERT_PYRAMID,
          },
          {
            id: 's2',
            name: 'Heart of Mossbound',
            x: 5,
            z: 6,
            radius: 64,
            type: 'structure',
            structureType: STRUCTURE_TYPES.OCEAN_RUIN,
          },
          {
            id: 's3',
            name: 'Salt Treasury',
            x: 7,
            z: 8,
            radius: 64,
            type: 'structure',
            structureType: STRUCTURE_TYPES.OCEAN_RUIN,
          },
        ],
      },
    ])
    const bySlug = Object.fromEntries(groups.map(group => [group.slug, group.members.map(member => member.label)]))
    expect(bySlug.ancient_tomb).toEqual(['Ancient Tomb', 'Ancient  Tomb'])
    expect(bySlug.heart_of_mossbound).toEqual(['Heart of Mossbound', 'Heart of Mossbound'])
    expect(bySlug.salt_treasury).toBeUndefined()
  })

  it('groups a structure that shares an exported id with a soul', () => {
    const groups = findDuplicateRegionIds([
      {
        id: 'r1',
        name: 'Mossbound',
        points: triangle,
        soulPoint: { x: 5, z: 6 },
        subregions: [
          {
            id: 's1',
            name: 'Soul of Mossbound',
            x: 5,
            z: 6,
            radius: 64,
            type: 'structure',
            structureType: STRUCTURE_TYPES.SHIPWRECK,
          },
        ],
      },
    ])
    const bySlug = Object.fromEntries(groups.map(group => [group.slug, group.members.map(member => member.label)]))
    expect(bySlug.soul_of_mossbound).toEqual(['Soul of Mossbound', 'Soul of Mossbound'])
  })
})

describe('subregionRenameRejected', () => {
  it('rejects a slug another region already owns', () => {
    expect(subregionRenameRejected('Foo Bar', new Set(['foo_bar']))).toBe(true)
  })

  it('allows the same slug when that id is excluded from the taken set', () => {
    expect(subregionRenameRejected('Foo   Bar', new Set(['other_hall']))).toBe(false)
    expect(nameToRegionId('Foo   Bar')).toBe('foo_bar')
  })
})

describe('nameToRegionId', () => {
  it('strips apostrophes and uses snake_case', () => {
    expect(nameToRegionId("Calder's Hoard")).toBe('calders_hoard')
  })

  it('replaces ampersands with and for the id', () => {
    expect(nameToRegionId('Sora & Briar')).toBe('sora_and_briar')
  })

  it('preserves hyphens in names', () => {
    expect(nameToRegionId('Sea-Nymph')).toBe('sea-nymph')
  })
})

describe('generateSubregionYAML', () => {
  it('returns null for any structure without y', () => {
    expect(generateSubregionYAML({
      id: 's1',
      name: 'Temple of Doom',
      x: 100, z: -50, radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.JUNGLE_TEMPLE
    }, 'MyRegion')).toBeNull()
    expect(generateSubregionYAML({
      id: 's2',
      name: 'Ice Shelter',
      x: 1280, z: 1024, radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.IGLOO
    }, 'MyRegion')).toBeNull()
  })

  it('returns cuboid YAML for jungle temple with y', () => {
    const subregion = {
      id: 's1',
      name: 'Temple of Doom',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.JUNGLE_TEMPLE,
      y: 80
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  temple_of_doom:')
    expect(yaml).toContain('min: {x: 98, y: 73, z: -52}')
    expect(yaml).toContain('max: {x: 116, y: 89, z: -34}')
    expect(yaml).not.toContain('min-y:')
    expect(yaml).not.toContain('max-y:')
  })

  it('returns cuboid YAML for village with y offsets', () => {
    const subregion = {
      id: 'v1',
      name: 'Bradford',
      x: 100,
      z: -50,
      radius: 64,
      type: 'village' as const,
      y: 66,
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  bradford:')
    expect(yaml).toContain('min: {x: 36, y: 31, z: -114}')
    expect(yaml).toContain('max: {x: 164, y: 111, z: 14}')
    expect(yaml).not.toContain('min-y:')
    expect(yaml).not.toContain('max-y:')
  })

  it('returns cuboid YAML for ancient city with XZ radius 36 from locator', () => {
    const subregion = {
      id: 'ac1',
      name: 'Deep Echo',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.ANCIENT_CITY,
      y: -32
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  deep_echo:')
    expect(yaml).toContain('min: {x: 64, y: -53, z: -86}')
    expect(yaml).toContain('max: {x: 136, y: -19, z: -14}')
  })

  it('returns cuboid YAML for igloo from locator offsets', () => {
    const subregion = {
      id: 'ig1',
      name: 'Frost Igloo',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.IGLOO,
      y: 64
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  frost_igloo:')
    expect(yaml).toContain('min: {x: 98, y: 28, z: -50}')
    expect(yaml).toContain('max: {x: 108, y: 76, z: -38}')
  })

  it('returns cuboid YAML for trail ruins with XZ radius 6 and tight Y', () => {
    const subregion = {
      id: 'tr1',
      name: 'Moss Shard Site',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.TRAIL_RUINS,
      y: 83
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  moss_shard_site:')
    expect(yaml).toContain('min: {x: 94, y: 77, z: -56}')
    expect(yaml).toContain('max: {x: 106, y: 85, z: -44}')
  })

  it('returns center-based cuboid YAML for desert well with y offsets', () => {
    const subregion = {
      id: 'dw1',
      name: 'Sun Refuge',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.DESERT_WELL,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  sun_refuge:')
    expect(yaml).toContain('min: {x: 97, y: 60, z: -53}')
    expect(yaml).toContain('max: {x: 103, y: 71, z: -47}')
  })

  it('returns cuboid YAML for woodland mansion (center x,z; 84×66 XZ; y−34..y+3)', () => {
    const subregion = {
      id: 'wm1',
      name: 'Blackbriar Hall',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.WOODLAND_MANSION,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  blackbriar_hall:')
    expect(yaml).toContain('min: {x: 58, y: 36, z: -83}')
    expect(yaml).toContain('max: {x: 141, y: 73, z: -18}')
  })

  it('returns cuboid YAML for swamp hut (7×7 footprint from min x,z; padded XZ; y−10..y+3)', () => {
    const subregion = {
      id: 'sh1',
      name: 'Mirewhisper Hut',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.SWAMP_HUT,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  mirewhisper_hut:')
    expect(yaml).toContain('min: {x: 98, y: 60, z: -52}')
    expect(yaml).toContain('max: {x: 108, y: 73, z: -42}')
  })

  it('returns 3x3x3 cuboid YAML for buried treasure (coords = chest block)', () => {
    const subregion = {
      id: 'bt1',
      name: 'Old Salt Hoard',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.BURIED_TREASURE,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  old_salt_hoard:')
    expect(yaml).toContain('min: {x: 99, y: 69, z: -51}')
    expect(yaml).toContain('max: {x: 101, y: 71, z: -49}')
  })

  it('returns shipwreck cuboid YAML (x centered 32 wide; z from locator to locator+32; y±10)', () => {
    const subregion = {
      id: 'sw1',
      name: 'Saltgrave Wreck',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.SHIPWRECK,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  saltgrave_wreck:')
    expect(yaml).toContain('min: {x: 85, y: 60, z: -50}')
    expect(yaml).toContain('max: {x: 116, y: 80, z: -18}')
  })

  it('returns ocean ruin cuboid YAML (locator center; ±20 xz, ±10 y)', () => {
    const subregion = {
      id: 'or1',
      name: 'Foam Hall Vault',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.OCEAN_RUIN,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  foam_hall_vault:')
    expect(yaml).toContain('min: {x: 80, y: 60, z: -70}')
    expect(yaml).toContain('max: {x: 120, y: 80, z: -30}')
  })

  it('returns ocean monument cuboid YAML (locator; x/z −31..+30, y−11..y+13)', () => {
    const subregion = {
      id: 'om1',
      name: 'Elder Sanctum',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.OCEAN_MONUMENT,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  elder_sanctum:')
    expect(yaml).toContain('min: {x: 69, y: 59, z: -81}')
    expect(yaml).toContain('max: {x: 130, y: 83, z: -20}')
  })

  it('returns poly2d YAML for a polygonal bastion without locator y', () => {
    const yaml = generateSubregionYAML({
      id: 'br-poly',
      name: 'Gilded Keep',
      x: 0,
      z: -976,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.BASTION_REMNANT,
      boundaryPoints: [
        { x: -2, z: -1007 },
        { x: 49, z: -1007 },
        { x: 49, z: -956 },
        { x: -2, z: -956 }
      ],
      boundaryMinY: 29,
      boundaryMaxY: 97
    }, 'MyRegion', 'nether')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('type: poly2d')
    expect(yaml).toContain('min-y: 29')
    expect(yaml).toContain('max-y: 97')
    expect(yaml).toContain('- {x: -2, z: -1007}')
    expect(yaml).not.toContain('type: cuboid')
  })

  it('returns bastion remnant cuboid YAML and clamps nether Y to 0–126', () => {
    const subregion = {
      id: 'br1',
      name: 'Gilded Keep',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.BASTION_REMNANT,
      y: 90
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion', 'nether')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  gilded_keep:')
    expect(yaml).toContain('min: {x: 20, y: 70, z: -130}')
    expect(yaml).toContain('max: {x: 180, y: 126, z: 30}')
  })

  it('skips a structure whose type is not allowed for the export dimension', () => {
    const overworldOnNether = generateSubregionYAML({
      id: 'rp1',
      name: 'Twilight Rift',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.RUINED_PORTAL,
      y: 70
    }, 'MyRegion', 'nether')
    expect(overworldOnNether).toBeNull()
    const bastionOnOverworld = generateSubregionYAML({
      id: 'br2',
      name: 'Gilded Keep',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.BASTION_REMNANT,
      y: 64
    }, 'MyRegion', 'overworld')
    expect(bastionOnOverworld).toBeNull()
    const fortressOnOverworld = generateSubregionYAML({
      id: 'ft2',
      name: 'Witherwatch',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.FORTRESS,
      y: 64
    }, 'MyRegion', 'overworld')
    expect(fortressOnOverworld).toBeNull()
    const netherPortalOnOverworld = generateSubregionYAML({
      id: 'nrp2',
      name: 'Cinder Gate',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.RUINED_PORTAL_NETHER,
      y: 64
    }, 'MyRegion', 'overworld')
    expect(netherPortalOnOverworld).toBeNull()
    const strongholdOnNether = generateSubregionYAML({
      id: 'sh2',
      name: 'Mossbound Archive',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.STRONGHOLD,
      y: 32
    }, 'MyRegion', 'nether')
    expect(strongholdOnNether).toBeNull()
    const trialChamberOnNether = generateSubregionYAML({
      id: 'tc2',
      name: 'The Unkeyed Door',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.TRIAL_CHAMBERS,
      y: -30
    }, 'MyRegion', 'nether')
    expect(trialChamberOnNether).toBeNull()
  })

  it('returns poly2d YAML for a polygonal stronghold without locator y', () => {
    const yaml = generateSubregionYAML({
      id: 'sh-poly',
      name: 'Mossbound Archive',
      x: -1516,
      z: 372,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.STRONGHOLD,
      boundaryPoints: [
        { x: -1540, z: 350 },
        { x: -1490, z: 350 },
        { x: -1490, z: 400 },
        { x: -1540, z: 400 }
      ],
      boundaryMinY: 8,
      boundaryMaxY: 42
    }, 'MyRegion', 'overworld')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('type: poly2d')
    expect(yaml).toContain('min-y: 8')
    expect(yaml).toContain('max-y: 42')
    expect(yaml).toContain('- {x: -1540, z: 350}')
    expect(yaml).not.toContain('type: cuboid')
  })

  it('returns stronghold cuboid YAML when locator y is present', () => {
    const yaml = generateSubregionYAML({
      id: 'sh1',
      name: 'Mossbound Archive',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.STRONGHOLD,
      y: 32
    }, 'MyRegion', 'overworld')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  mossbound_archive:')
    expect(yaml).toContain('min: {x: 52, y: -8, z: -98}')
    expect(yaml).toContain('max: {x: 148, y: 56, z: -2}')
  })

  it('skips cuboid stronghold export when locator y is missing', () => {
    const yaml = generateSubregionYAML({
      id: 'sh-noy',
      name: 'Mossbound Archive',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.STRONGHOLD
    }, 'MyRegion', 'overworld')
    expect(yaml).toBeNull()
  })

  it('returns poly2d YAML for a polygonal trial chamber without locator y', () => {
    const yaml = generateSubregionYAML({
      id: 'tc-poly',
      name: 'The Unkeyed Door',
      x: -1516,
      z: 372,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.TRIAL_CHAMBERS,
      boundaryPoints: [
        { x: -1518, z: 370 },
        { x: -1500, z: 370 },
        { x: -1500, z: 390 },
        { x: -1518, z: 390 }
      ],
      boundaryMinY: -34,
      boundaryMaxY: -6
    }, 'MyRegion', 'overworld')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('type: poly2d')
    expect(yaml).toContain('min-y: -34')
    expect(yaml).toContain('max-y: -6')
    expect(yaml).toContain('- {x: -1518, z: 370}')
    expect(yaml).not.toContain('type: cuboid')
  })

  it('returns trial chamber cuboid YAML when locator y is present', () => {
    const yaml = generateSubregionYAML({
      id: 'tc1',
      name: 'The Unkeyed Door',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.TRIAL_CHAMBERS,
      y: -30
    }, 'MyRegion', 'overworld')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  the_unkeyed_door:')
    expect(yaml).toContain('min: {x: 36, y: -50, z: -114}')
    expect(yaml).toContain('max: {x: 164, y: 6, z: 14}')
  })

  it('skips cuboid trial chamber export when locator y is missing', () => {
    const yaml = generateSubregionYAML({
      id: 'tc-noy',
      name: 'The Unkeyed Door',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.TRIAL_CHAMBERS
    }, 'MyRegion', 'overworld')
    expect(yaml).toBeNull()
  })

  it('returns poly2d YAML for a polygonal fortress without locator y', () => {
    const yaml = generateSubregionYAML({
      id: 'ft-poly',
      name: 'Witherwatch',
      x: 0,
      z: -976,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.FORTRESS,
      boundaryPoints: [
        { x: -8, z: -990 },
        { x: 24, z: -990 },
        { x: 24, z: -958 },
        { x: -8, z: -958 }
      ],
      boundaryMinY: 32,
      boundaryMaxY: 74
    }, 'MyRegion', 'nether')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('type: poly2d')
    expect(yaml).toContain('min-y: 32')
    expect(yaml).toContain('max-y: 74')
    expect(yaml).toContain('- {x: -8, z: -990}')
    expect(yaml).not.toContain('type: cuboid')
  })

  it('returns fortress cuboid YAML and clamps nether Y to 0–126', () => {
    const subregion = {
      id: 'ft1',
      name: 'Witherwatch',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.FORTRESS,
      y: 120
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion', 'nether')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  witherwatch:')
    expect(yaml).toContain('min: {x: -28, y: 88, z: -178}')
    expect(yaml).toContain('max: {x: 228, y: 126, z: 78}')
  })

  it('returns ruined portal cuboid YAML (locator center; x/z ±8, y−6..y+10)', () => {
    const subregion = {
      id: 'rp1',
      name: 'Twilight Rift',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.RUINED_PORTAL,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  twilight_rift:')
    expect(yaml).toContain('min: {x: 92, y: 64, z: -58}')
    expect(yaml).toContain('max: {x: 108, y: 80, z: -42}')
  })

  it('returns nether ruined portal cuboid YAML and clamps nether Y to 0–126', () => {
    const yaml = generateSubregionYAML({
      id: 'nrp1',
      name: 'Cinder Gate',
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure',
      structureType: STRUCTURE_TYPES.RUINED_PORTAL_NETHER,
      y: 122
    }, 'MyRegion', 'nether')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  cinder_gate:')
    expect(yaml).toContain('min: {x: 92, y: 116, z: -58}')
    expect(yaml).toContain('max: {x: 108, y: 126, z: -42}')
  })

  it('drops apostrophes in YAML region key for buried treasure', () => {
    const subregion = {
      id: 'bt2',
      name: "Calder's Hoard",
      x: 100,
      z: -50,
      radius: 64,
      type: 'structure' as const,
      structureType: STRUCTURE_TYPES.BURIED_TREASURE,
      y: 70
    }
    const yaml = generateSubregionYAML(subregion, "O'Brien Vale")
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('  calders_hoard:')
    expect(yaml).toContain('parent: obrien_vale')
    expect(yaml).toContain('max: {x: 101, y: 71, z: -49}')
  })

  it('uses custom village height with rounded-up half span', () => {
    const subregion = {
      id: 'v2',
      name: 'Riverton',
      x: 100,
      z: -50,
      radius: 64,
      type: 'village' as const,
      y: 66,
      height: 71,
    }
    const yaml = generateSubregionYAML(subregion, 'MyRegion')
    expect(yaml).not.toBeNull()
    expect(yaml).toContain('min: {x: 36, y: 30, z: -114}')
    expect(yaml).toContain('max: {x: 164, y: 102, z: 14}')
  })
})
