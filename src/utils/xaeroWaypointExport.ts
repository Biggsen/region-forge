import { STRUCTURE_TYPES, type Region, type StructureType } from '../types'
import { ampDisplayName } from './ampClueUtils'
import type { Dimension } from './dimensionUtils'
import { isStructureTypeAllowed, structureTypesForDimension } from './structureCompatibility'

export const XAERO_DEFAULT_SET = 'gui.xaero_default'
export const XAERO_SET_AMPS = 'AMPs'
export const XAERO_SET_STRUCTURES = 'Structures'
export const XAERO_SET_VILLAGES = 'Villages'

export const XAERO_WAYPOINT_HEADER =
  '#waypoint:name:initials:x:y:z:color:disabled:type:set:rotate_on_tp:tp_yaw:visibility_type:destination'

export type XaeroAmpFamily = 'heart' | 'nerve' | 'soul'
export type XaeroFamilyId = XaeroAmpFamily | 'village' | StructureType

export type XaeroWaypointSetName =
  | typeof XAERO_SET_AMPS
  | typeof XAERO_SET_STRUCTURES
  | typeof XAERO_SET_VILLAGES

export interface XaeroFamilyStyle {
  initial: string | null
  color: number
  label: string
}

export interface XaeroExportPreferences {
  selectedFamilies: Record<XaeroFamilyId, boolean>
  colors: Record<XaeroFamilyId, number>
}

export interface XaeroWaypoint {
  name: string
  initials: string
  x: number
  y: number
  z: number
  color: number
  set: XaeroWaypointSetName
}

export interface XaeroExportResult {
  content: string
  waypointCount: number
  skippedCount: number
  sets: XaeroWaypointSetName[]
}

export const XAERO_COLORS: ReadonlyArray<{ id: number; name: string; hex: string }> = [
  { id: 0, name: 'Black', hex: '#000000' },
  { id: 1, name: 'Dark Blue', hex: '#0000AA' },
  { id: 2, name: 'Dark Green', hex: '#00AA00' },
  { id: 3, name: 'Dark Aqua', hex: '#00AAAA' },
  { id: 4, name: 'Dark Red', hex: '#AA0000' },
  { id: 5, name: 'Dark Purple', hex: '#AA00AA' },
  { id: 6, name: 'Gold', hex: '#FFAA00' },
  { id: 7, name: 'Gray', hex: '#AAAAAA' },
  { id: 8, name: 'Dark Gray', hex: '#555555' },
  { id: 9, name: 'Blue', hex: '#5555FF' },
  { id: 10, name: 'Green', hex: '#55FF55' },
  { id: 11, name: 'Aqua', hex: '#55FFFF' },
  { id: 12, name: 'Red', hex: '#FF5555' },
  { id: 13, name: 'Purple', hex: '#FF55FF' },
  { id: 14, name: 'Yellow', hex: '#FFFF55' },
  { id: 15, name: 'White', hex: '#FFFFFF' },
  { id: 16, name: 'Magenta', hex: '#C74EBD' },
  { id: 17, name: 'Light Blue', hex: '#3AB3DA' },
  { id: 18, name: 'Lime', hex: '#80C71F' },
  { id: 19, name: 'Pink', hex: '#F38BAA' },
  { id: 20, name: 'Brown', hex: '#835432' },
]

export const XAERO_FAMILY_STYLES: Record<XaeroFamilyId, XaeroFamilyStyle> = {
  heart: { initial: 'H', color: 4, label: 'Hearts' },
  nerve: { initial: 'N', color: 12, label: 'Nerves' },
  soul: { initial: 'S', color: 17, label: 'Souls' },
  village: { initial: null, color: 9, label: 'Villages' },
  [STRUCTURE_TYPES.JUNGLE_TEMPLE]: { initial: 'J', color: 10, label: 'Jungle Temples' },
  [STRUCTURE_TYPES.IGLOO]: { initial: 'I', color: 15, label: 'Igloos' },
  [STRUCTURE_TYPES.DESERT_PYRAMID]: { initial: 'D', color: 14, label: 'Desert Pyramids' },
  [STRUCTURE_TYPES.DESERT_WELL]: { initial: 'W', color: 6, label: 'Desert Wells' },
  [STRUCTURE_TYPES.PILLAGER_OUTPOST]: { initial: 'P', color: 3, label: 'Pillager Outposts' },
  [STRUCTURE_TYPES.ANCIENT_CITY]: { initial: 'A', color: 0, label: 'Ancient Cities' },
  [STRUCTURE_TYPES.TRAIL_RUINS]: { initial: 'T', color: 20, label: 'Trail Ruins' },
  [STRUCTURE_TYPES.BURIED_TREASURE]: { initial: 'B', color: 6, label: 'Buried Treasures' },
  [STRUCTURE_TYPES.WOODLAND_MANSION]: { initial: 'M', color: 2, label: 'Woodland Mansions' },
  [STRUCTURE_TYPES.SWAMP_HUT]: { initial: 'U', color: 2, label: 'Swamp Huts' },
  [STRUCTURE_TYPES.SHIPWRECK]: { initial: 'W', color: 11, label: 'Shipwrecks' },
  [STRUCTURE_TYPES.OCEAN_RUIN]: { initial: 'O', color: 11, label: 'Ocean Ruins' },
  [STRUCTURE_TYPES.OCEAN_MONUMENT]: { initial: 'M', color: 18, label: 'Ocean Monuments' },
  [STRUCTURE_TYPES.RUINED_PORTAL]: { initial: 'R', color: 5, label: 'Ruined Portals' },
  [STRUCTURE_TYPES.RUINED_PORTAL_NETHER]: { initial: 'R', color: 5, label: 'Nether Ruined Portals' },
  [STRUCTURE_TYPES.BASTION_REMNANT]: { initial: 'B', color: 6, label: 'Bastion Remnants' },
  [STRUCTURE_TYPES.FORTRESS]: { initial: 'F', color: 8, label: 'Nether Fortresses' },
  [STRUCTURE_TYPES.STRONGHOLD]: { initial: 'S', color: 8, label: 'Strongholds' },
  [STRUCTURE_TYPES.TRIAL_CHAMBERS]: { initial: 'C', color: 20, label: 'Trial Chambers' },
}

export const XAERO_FAMILY_IDS = Object.keys(XAERO_FAMILY_STYLES) as XaeroFamilyId[]

export function isXaeroColorId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 20
}

export function defaultXaeroExportPreferences(): XaeroExportPreferences {
  const selectedFamilies = {} as Record<XaeroFamilyId, boolean>
  const colors = {} as Record<XaeroFamilyId, number>
  for (const family of XAERO_FAMILY_IDS) {
    selectedFamilies[family] = true
    colors[family] = XAERO_FAMILY_STYLES[family].color
  }
  return { selectedFamilies, colors }
}

export function xaeroFamiliesForDimension(dimension: Dimension): XaeroFamilyId[] {
  const families: XaeroFamilyId[] = ['heart']
  if (dimension === 'overworld') {
    families.push('nerve', 'soul')
  }
  if (dimension !== 'nether') {
    families.push('village')
  }
  families.push(...structureTypesForDimension(dimension))
  return families
}

export function villageInitial(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return 'V'
  return trimmed.charAt(0).toUpperCase()
}

export function encodeXaeroField(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/:/g, '§§')
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readXyz(
  x: unknown,
  y: unknown,
  z: unknown
): { x: number; y: number; z: number } | null {
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) return null
  return { x, y, z }
}

function familyColor(family: XaeroFamilyId, colors: Record<XaeroFamilyId, number>): number {
  const color = colors[family]
  return isXaeroColorId(color) ? color : XAERO_FAMILY_STYLES[family].color
}

function formatWaypointLine(waypoint: XaeroWaypoint): string {
  return [
    'waypoint',
    encodeXaeroField(waypoint.name),
    encodeXaeroField(waypoint.initials),
    String(waypoint.x),
    String(waypoint.y),
    String(waypoint.z),
    String(waypoint.color),
    'false',
    '0',
    waypoint.set,
    'false',
    '0',
    '0',
    'false',
  ].join(':')
}

function compareWaypoints(a: XaeroWaypoint, b: XaeroWaypoint): number {
  const setOrder = [XAERO_SET_AMPS, XAERO_SET_STRUCTURES, XAERO_SET_VILLAGES]
  const setDelta = setOrder.indexOf(a.set) - setOrder.indexOf(b.set)
  if (setDelta !== 0) return setDelta
  return a.name.localeCompare(b.name)
}

export function buildXaeroWaypointFile(
  regions: Region[],
  dimension: Dimension,
  preferences: XaeroExportPreferences = defaultXaeroExportPreferences()
): XaeroExportResult {
  const waypoints: XaeroWaypoint[] = []
  let skippedCount = 0
  const enabledRegions = regions.filter((region) => !region.disabled)
  const selected = preferences.selectedFamilies
  const colors = preferences.colors

  const consider = (
    family: XaeroFamilyId,
    name: string,
    initials: string,
    set: XaeroWaypointSetName,
    x: unknown,
    y: unknown,
    z: unknown
  ) => {
    if (!selected[family]) return
    const coords = readXyz(x, y, z)
    if (!coords) {
      skippedCount += 1
      return
    }
    waypoints.push({
      name,
      initials,
      x: Math.round(coords.x),
      y: Math.round(coords.y),
      z: Math.round(coords.z),
      color: familyColor(family, colors),
      set,
    })
  }

  for (const region of enabledRegions) {
    if (region.centerPoint) {
      consider(
        'heart',
        ampDisplayName('heart', region.name),
        XAERO_FAMILY_STYLES.heart.initial ?? 'H',
        XAERO_SET_AMPS,
        region.centerPoint.x,
        region.centerPoint.y,
        region.centerPoint.z
      )
    }

    if (dimension === 'overworld' && region.nervePoint) {
      consider(
        'nerve',
        ampDisplayName('nerve', region.name),
        XAERO_FAMILY_STYLES.nerve.initial ?? 'N',
        XAERO_SET_AMPS,
        region.nervePoint.x,
        region.nervePoint.y,
        region.nervePoint.z
      )
    }

    if (dimension === 'overworld' && region.soulPoint) {
      consider(
        'soul',
        ampDisplayName('soul', region.name),
        XAERO_FAMILY_STYLES.soul.initial ?? 'S',
        XAERO_SET_AMPS,
        region.soulPoint.x,
        region.soulPoint.y,
        region.soulPoint.z
      )
    }

    for (const sub of region.subregions ?? []) {
      if (sub.type === 'village') {
        if (dimension === 'nether') continue
        consider(
          'village',
          sub.name,
          villageInitial(sub.name),
          XAERO_SET_VILLAGES,
          sub.x,
          sub.y,
          sub.z
        )
        continue
      }

      if (sub.type !== 'structure' || !sub.structureType) continue
      if (!isStructureTypeAllowed(dimension, sub.structureType)) continue
      const style = XAERO_FAMILY_STYLES[sub.structureType]
      consider(
        sub.structureType,
        sub.name,
        style.initial ?? 'S',
        XAERO_SET_STRUCTURES,
        sub.x,
        sub.y,
        sub.z
      )
    }
  }

  waypoints.sort(compareWaypoints)

  const sets: XaeroWaypointSetName[] = []
  if (waypoints.some((waypoint) => waypoint.set === XAERO_SET_AMPS)) sets.push(XAERO_SET_AMPS)
  if (waypoints.some((waypoint) => waypoint.set === XAERO_SET_STRUCTURES)) sets.push(XAERO_SET_STRUCTURES)
  if (waypoints.some((waypoint) => waypoint.set === XAERO_SET_VILLAGES)) sets.push(XAERO_SET_VILLAGES)

  const lines = [
    `sets:${[...sets, XAERO_DEFAULT_SET].join(':')}`,
    '#',
    XAERO_WAYPOINT_HEADER,
    '#',
    ...waypoints.map(formatWaypointLine),
  ]

  return {
    content: `${lines.join('\n')}\n`,
    waypointCount: waypoints.length,
    skippedCount,
    sets,
  }
}
