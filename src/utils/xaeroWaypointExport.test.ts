import { describe, expect, it } from 'vitest'
import { STRUCTURE_TYPES, type Region } from '../types'
import {
  buildXaeroWaypointFile,
  defaultXaeroExportPreferences,
  encodeXaeroField,
  villageInitial,
  XAERO_WAYPOINT_HEADER,
} from './xaeroWaypointExport'

const triangle = [
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 10 },
]

const baseRegion = (overrides: Partial<Region> = {}): Region => ({
  id: 'r1',
  name: 'Blekos',
  points: triangle,
  ...overrides,
})

describe('villageInitial', () => {
  it('uses the first letter of the village name', () => {
    expect(villageInitial('Plantainbrook')).toBe('P')
  })
})

describe('encodeXaeroField', () => {
  it('stores colons as §§', () => {
    expect(encodeXaeroField('Heart: Blekos')).toBe('Heart§§ Blekos')
  })
})

describe('buildXaeroWaypointFile', () => {
  it('writes the supplied waypoint format, names, initials, colours, and sets', () => {
    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: -1259, y: 74, z: 301 },
          subregions: [
            {
              id: 'v1',
              name: 'Plantainbrook',
              x: 1349,
              y: 64,
              z: -1021,
              radius: 64,
              type: 'village',
            },
          ],
        }),
      ],
      'overworld'
    )

    expect(result.content).toBe(
      [
        'sets:AMPs:Villages:gui.xaero_default',
        '#',
        XAERO_WAYPOINT_HEADER,
        '#',
        'waypoint:Heart of Blekos:H:-1259:74:301:4:false:0:AMPs:false:0:0:false',
        'waypoint:Plantainbrook:P:1349:64:-1021:9:false:0:Villages:false:0:0:false',
        '',
      ].join('\n')
    )
    expect(result.waypointCount).toBe(2)
    expect(result.skippedCount).toBe(0)
    expect(result.sets).toEqual(['AMPs', 'Villages'])
  })

  it('declares all three custom sets when AMPs, structures, and villages are exported', () => {
    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: 1, y: 2, z: 3 },
          nervePoint: { x: 4, y: 5, z: 6 },
          soulPoint: { x: 7, y: 8, z: 9 },
          subregions: [
            {
              id: 's1',
              name: 'Broken Arch',
              x: 10,
              y: 11,
              z: 12,
              radius: 8,
              type: 'structure',
              structureType: STRUCTURE_TYPES.RUINED_PORTAL,
            },
            {
              id: 'v1',
              name: 'Oakford',
              x: 13,
              y: 14,
              z: 15,
              radius: 64,
              type: 'village',
            },
          ],
        }),
      ],
      'overworld'
    )

    expect(result.content.startsWith('sets:AMPs:Structures:Villages:gui.xaero_default\n')).toBe(true)
    expect(result.content).toContain('waypoint:Heart of Blekos:H:1:2:3:4:false:0:AMPs:false:0:0:false')
    expect(result.content).toContain('waypoint:Nerve of Blekos:N:4:5:6:12:false:0:AMPs:false:0:0:false')
    expect(result.content).toContain('waypoint:Soul of Blekos:S:7:8:9:17:false:0:AMPs:false:0:0:false')
    expect(result.content).toContain('waypoint:Broken Arch:R:10:11:12:5:false:0:Structures:false:0:0:false')
    expect(result.content).toContain('waypoint:Oakford:O:13:14:15:9:false:0:Villages:false:0:0:false')
    expect(result.sets).toEqual(['AMPs', 'Structures', 'Villages'])
  })

  it('skips entities without valid XYZ and reports the skipped count', () => {
    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: 1, z: 2 },
          subregions: [
            {
              id: 'v1',
              name: 'Noy',
              x: 3,
              z: 4,
              radius: 64,
              type: 'village',
            },
            {
              id: 's1',
              name: 'Keep',
              x: 5,
              y: 70,
              z: 6,
              radius: 8,
              type: 'structure',
              structureType: STRUCTURE_TYPES.PILLAGER_OUTPOST,
            },
          ],
        }),
      ],
      'overworld'
    )

    expect(result.waypointCount).toBe(1)
    expect(result.skippedCount).toBe(2)
    expect(result.content).toContain('waypoint:Keep:P:5:70:6:3:false:0:Structures:false:0:0:false')
    expect(result.content).not.toContain('Heart of Blekos')
    expect(result.content).not.toContain('Noy')
  })

  it('omits unselected families and disabled regions', () => {
    const preferences = defaultXaeroExportPreferences()
    preferences.selectedFamilies.heart = false
    preferences.selectedFamilies.village = false

    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: 1, y: 2, z: 3 },
          subregions: [
            {
              id: 'v1',
              name: 'Oakford',
              x: 4,
              y: 5,
              z: 6,
              radius: 64,
              type: 'village',
            },
            {
              id: 's1',
              name: 'Outpost',
              x: 7,
              y: 8,
              z: 9,
              radius: 8,
              type: 'structure',
              structureType: STRUCTURE_TYPES.PILLAGER_OUTPOST,
            },
          ],
        }),
        baseRegion({
          id: 'r2',
          name: 'Hidden',
          disabled: true,
          centerPoint: { x: 10, y: 11, z: 12 },
        }),
      ],
      'overworld',
      preferences
    )

    expect(result.content.startsWith('sets:Structures:gui.xaero_default\n')).toBe(true)
    expect(result.waypointCount).toBe(1)
    expect(result.content).toContain('waypoint:Outpost:P:7:8:9:3:false:0:Structures:false:0:0:false')
    expect(result.content).not.toContain('Heart of')
    expect(result.content).not.toContain('Oakford')
    expect(result.content).not.toContain('Hidden')
  })

  it('keeps overworld and nether exports separate', () => {
    const regions = [
      baseRegion({
        name: 'Ash Caverns',
        centerPoint: { x: 1, y: 2, z: 3 },
        nervePoint: { x: 4, y: 5, z: 6 },
        soulPoint: { x: 7, y: 8, z: 9 },
        subregions: [
          {
            id: 'v1',
            name: 'Oakford',
            x: 10,
            y: 11,
            z: 12,
            radius: 64,
            type: 'village',
          },
          {
            id: 's1',
            name: 'Bastion',
            x: 13,
            y: 14,
            z: 15,
            radius: 8,
            type: 'structure',
            structureType: STRUCTURE_TYPES.BASTION_REMNANT,
          },
          {
            id: 's2',
            name: 'Portal',
            x: 16,
            y: 17,
            z: 18,
            radius: 8,
            type: 'structure',
            structureType: STRUCTURE_TYPES.RUINED_PORTAL,
          },
        ],
      }),
    ]

    const overworld = buildXaeroWaypointFile(regions, 'overworld')
    const nether = buildXaeroWaypointFile(regions, 'nether')

    expect(overworld.content).toContain('Nerve of Ash Caverns')
    expect(overworld.content).toContain('Soul of Ash Caverns')
    expect(overworld.content).toContain('Oakford')
    expect(overworld.content).toContain('waypoint:Portal:R:16:17:18:5:false:0:Structures:false:0:0:false')
    expect(overworld.content).not.toContain('Bastion')

    expect(nether.content).toContain('Heart of Ash Caverns')
    expect(nether.content).toContain('waypoint:Bastion:B:13:14:15:6:false:0:Structures:false:0:0:false')
    expect(nether.content).not.toContain('Nerve of')
    expect(nether.content).not.toContain('Soul of')
    expect(nether.content).not.toContain('Oakford')
    expect(nether.content).not.toContain('Portal')
    expect(nether.content.startsWith('sets:AMPs:Structures:gui.xaero_default\n')).toBe(true)
  })

  it('applies custom family colours', () => {
    const preferences = defaultXaeroExportPreferences()
    preferences.colors.heart = 15
    preferences.colors.village = 1

    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: -1259.4, y: 74.2, z: 301.6 },
          subregions: [
            {
              id: 'v1',
              name: 'Plantainbrook',
              x: 1349,
              y: 64,
              z: -1021,
              radius: 64,
              type: 'village',
            },
          ],
        }),
      ],
      'overworld',
      preferences
    )

    expect(result.content).toContain('waypoint:Heart of Blekos:H:-1259:74:302:15:false:0:AMPs:false:0:0:false')
    expect(result.content).toContain('waypoint:Plantainbrook:P:1349:64:-1021:1:false:0:Villages:false:0:0:false')
  })

  it('escapes colons in waypoint names', () => {
    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          name: 'Blekos: Prime',
          centerPoint: { x: 1, y: 2, z: 3 },
        }),
      ],
      'overworld'
    )

    expect(result.content).toContain('waypoint:Heart of Blekos§§ Prime:H:1:2:3:4:false:0:AMPs:false:0:0:false')
  })

  it('does not export region polygons, and omits custom sets that received no waypoints', () => {
    const result = buildXaeroWaypointFile(
      [
        baseRegion({
          centerPoint: { x: 1, y: 2, z: 3 },
        }),
      ],
      'overworld'
    )

    expect(result.content.startsWith('sets:AMPs:gui.xaero_default\n')).toBe(true)
    expect(result.sets).toEqual(['AMPs'])
    expect(result.content).not.toContain('Villages')
    expect(result.content).not.toContain('Structures')
  })
})
