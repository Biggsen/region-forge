import { Subregion, Region, StructureType, STRUCTURE_TYPES } from '../types'
import { isPointInPolygon } from './polygonUtils'
import { generateVillageNameByWorldType, generateJunglePyramidName, generateIglooName, generateDesertPyramidName, generateDesertWellName, generatePillagerOutpostName, generateAncientCityName, generateTrailRuinsName, generateBuriedTreasureName, generateWoodlandMansionName, generateSwampHutName, generateShipwreckName, generateOceanRuinName, generateOceanMonumentName, generateRuinedPortalName, generateBastionRemnantName, extractBastionPiglinName, generateNetherFortressName, generateStrongholdName, generateTrialChamberName } from './nameGenerator'
import { isStructureTypeAllowed } from './structureCompatibility'
import { isPolygonalStructure } from './structureBoundary'

/*
 * Structure CSV x/z/y are not one shared rule: each structure type maps columns differently (locator, a corner,
 * horizontal center, chest block, etc.). Each cuboid helper’s doc comment states what its arguments represent.
 */

/** Locator Y used for ancient city imports; CSV y column is ignored. */
export const ANCIENT_CITY_IMPORT_Y = -32

/** Horizontal radius from locator (x, z) for ancient city regions.yml cuboid. */
export const ANCIENT_CITY_EXPORT_XZ_RADIUS = 36

/** Vertical offsets from locator y (measured: bottom y−53, top y−19 when locator y = −32). */
export const ANCIENT_CITY_EXPORT_MIN_Y_BELOW = 21
export const ANCIENT_CITY_EXPORT_MAX_Y_ABOVE = 13

/** Cuboid bounds for ancient city (x, z = locator; y = structure/locator Y). */
export function getAncientCityCuboid(
  x: number,
  z: number,
  y: number
): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const r = ANCIENT_CITY_EXPORT_XZ_RADIUS
  return {
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    minY: y - ANCIENT_CITY_EXPORT_MIN_Y_BELOW,
    maxY: y + ANCIENT_CITY_EXPORT_MAX_Y_ABOVE
  }
}

/** Cuboid bounds for jungle temple (x, z = origin, topY = top of structure). */
export function getJunglePyramidCuboid(x: number, z: number, topY: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - 2,
    maxX: x + 16,
    minZ: z - 2,
    maxZ: z + 16,
    minY: topY - 7,
    maxY: topY + 9
  }
}

/** Cuboid bounds for desert pyramid only: x, z = that structure’s NW corner; y = structure Y from CSV. */
export function getDesertPyramidCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  // Footprint 21×21 inclusive from that NW corner; pad 2 blocks each side → 25×25.
  return {
    minX: x - 2,
    maxX: x + 22,
    minZ: z - 2,
    maxZ: z + 22,
    minY: y - 25,
    maxY: y + 5
  }
}

/**
 * Cuboid bounds for pillager outpost (x, z, y = structure position from CSV / locator).
 * East–west: ±25 from locator x (51 blocks inclusive). Z unchanged.
 * Vertical span: y−6 … y+25.
 */
export function getPillagerOutpostCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - 25,
    maxX: x + 25,
    minZ: z - 32,
    maxZ: z + 18,
    minY: y - 6,
    maxY: y + 25
  }
}

/** Cuboid bounds for igloo (x, z, y = locator). West −2, east +8, north 0, south +12; down −36, up +12. */
export function getIglooCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - 2,
    maxX: x + 8,
    minZ: z,
    maxZ: z + 12,
    minY: y - 36,
    maxY: y + 12
  }
}

/** Horizontal radius from locator (x, z) for trail ruins — small surface “discoverable” footprint. */
export const TRAIL_RUINS_EXPORT_XZ_RADIUS = 6

/** Cuboid bounds for trail ruins (x, z, y = locator). XZ ±6; vertical y−6 … y+2. */
export function getTrailRuinsCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const r = TRAIL_RUINS_EXPORT_XZ_RADIUS
  return {
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    minY: y - 6,
    maxY: y + 2
  }
}

/**
 * Buried treasure regions.yml cuboid. CSV (x, y, z) is the chest block; 3×3×3 with ±1 radius on each axis.
 */
export function getBuriedTreasureCuboid(
  x: number,
  z: number,
  y: number
): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - 1,
    maxX: x + 1,
    minZ: z - 1,
    maxZ: z + 1,
    minY: y - 1,
    maxY: y + 1
  }
}

/**
 * Woodland mansion cuboid for regions.yml: CSV x,z are the structure center; y is floor/reference height.
 * Footprint 84×66 (X×Z), inclusive; Y from y−34 through y+3.
 */
export function getWoodlandMansionCuboid(
  x: number,
  z: number,
  y: number
): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const widthX = 84
  const widthZ = 66
  const halfX = Math.floor(widthX / 2)
  const halfZ = Math.floor(widthZ / 2)
  return {
    minX: x - halfX,
    maxX: x + (widthX - 1) - halfX,
    minZ: z - halfZ,
    maxZ: z + (widthZ - 1) - halfZ,
    minY: y - 34,
    maxY: y + 3
  }
}

/**
 * Swamp hut (witch hut) cuboid for regions.yml.
 * x, z = minimum corner of the 7×7 footprint; y = floor / reference height. Pads 2 blocks on XZ like other small structures.
 * Vertical span: y−10 … y+3.
 */
export function getSwampHutCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const footprint = 7
  const pad = 2
  return {
    minX: x - pad,
    maxX: x + (footprint - 1) + pad,
    minZ: z - pad,
    maxZ: z + (footprint - 1) + pad,
    minY: y - 10,
    maxY: y + 3
  }
}

/** West extent from locator x (inclusive). */
export const SHIPWRECK_EXPORT_X_NEG = 15
/** East extent from locator x (inclusive). Total width = NEG + 1 + POS = 32 (x is horizontal center). */
export const SHIPWRECK_EXPORT_X_POS = 16

/** Z length along +Z from locator (e.g. z = −240 → … −208). */
export const SHIPWRECK_EXPORT_Z_LEN = 32

/** Vertical span below / above locator y for shipwreck regions.yml. */
export const SHIPWRECK_EXPORT_MIN_Y_BELOW = 10
export const SHIPWRECK_EXPORT_MAX_Y_ABOVE = 10

/**
 * Shipwreck regions.yml cuboid. CSV (x, z, y) is the structure locator.
 * X: center at x → [x − 15, x + 16] (32 wide).
 * Z: locator at minZ → [z, z + 32] (32 long toward +Z).
 * Y: y − 10 … y + 10.
 */
export function getShipwreckCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - SHIPWRECK_EXPORT_X_NEG,
    maxX: x + SHIPWRECK_EXPORT_X_POS,
    minZ: z,
    maxZ: z + SHIPWRECK_EXPORT_Z_LEN,
    minY: y - SHIPWRECK_EXPORT_MIN_Y_BELOW,
    maxY: y + SHIPWRECK_EXPORT_MAX_Y_ABOVE
  }
}

/** Half-edge on X and Z for ocean ruin regions.yml cuboid (CSV = center). */
export const OCEAN_RUIN_EXPORT_HALF_SPAN_XZ = 20

/** Half-edge on Y below / above locator for ocean ruin cuboid. */
export const OCEAN_RUIN_EXPORT_HALF_SPAN_Y = 10

/** Ocean ruin WorldGuard cuboid: ±{@link OCEAN_RUIN_EXPORT_HALF_SPAN_XZ} on X/Z, ±{@link OCEAN_RUIN_EXPORT_HALF_SPAN_Y} on Y. */
export function getOceanRuinCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const dxz = OCEAN_RUIN_EXPORT_HALF_SPAN_XZ
  const dy = OCEAN_RUIN_EXPORT_HALF_SPAN_Y
  return {
    minX: x - dxz,
    maxX: x + dxz,
    minZ: z - dxz,
    maxZ: z + dxz,
    minY: y - dy,
    maxY: y + dy
  }
}

/** Locator Y for ocean monument imports: vertical middle of the structure (edges 37 and 59). CSV y is ignored. */
export const OCEAN_MONUMENT_IMPORT_Y = 48

/**
 * Horizontal structure edges from the locator are X/Z −29..+28. The cuboid adds 2 blocks outside each of those edges.
 * Vertical span from the pinned middle (48): −11..+13, so Y 37 through 61.
 */
export const OCEAN_MONUMENT_EXPORT_XZ_NEG = 31
export const OCEAN_MONUMENT_EXPORT_XZ_POS = 30
export const OCEAN_MONUMENT_EXPORT_Y_BELOW = 11
export const OCEAN_MONUMENT_EXPORT_Y_ABOVE = 13

/**
 * Ocean monument WorldGuard cuboid. CSV (x, z) is the horizontal center; y is {@link OCEAN_MONUMENT_IMPORT_Y}.
 * X/Z: x−{@link OCEAN_MONUMENT_EXPORT_XZ_NEG}..x+{@link OCEAN_MONUMENT_EXPORT_XZ_POS} (same on Z).
 * Y: y−{@link OCEAN_MONUMENT_EXPORT_Y_BELOW}..y+{@link OCEAN_MONUMENT_EXPORT_Y_ABOVE}.
 */
export function getOceanMonumentCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  return {
    minX: x - OCEAN_MONUMENT_EXPORT_XZ_NEG,
    maxX: x + OCEAN_MONUMENT_EXPORT_XZ_POS,
    minZ: z - OCEAN_MONUMENT_EXPORT_XZ_NEG,
    maxZ: z + OCEAN_MONUMENT_EXPORT_XZ_POS,
    minY: y - OCEAN_MONUMENT_EXPORT_Y_BELOW,
    maxY: y + OCEAN_MONUMENT_EXPORT_Y_ABOVE
  }
}

/** Half-span on X and Z for ruined portal regions.yml cuboid (CSV = center). */
export const RUINED_PORTAL_EXPORT_HALF_SPAN_XZ = 8

/** Blocks below the locator y. */
export const RUINED_PORTAL_EXPORT_Y_BELOW = 6
/** Blocks above the locator y. */
export const RUINED_PORTAL_EXPORT_Y_ABOVE = 10

/**
 * Ruined portal regions.yml cuboid. CSV (x, y, z) is the center.
 * X/Z: ±{@link RUINED_PORTAL_EXPORT_HALF_SPAN_XZ}. Y: y−{@link RUINED_PORTAL_EXPORT_Y_BELOW} … y+{@link RUINED_PORTAL_EXPORT_Y_ABOVE}.
 */
export function getRuinedPortalCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const dxz = RUINED_PORTAL_EXPORT_HALF_SPAN_XZ
  return {
    minX: x - dxz,
    maxX: x + dxz,
    minZ: z - dxz,
    maxZ: z + dxz,
    minY: y - RUINED_PORTAL_EXPORT_Y_BELOW,
    maxY: y + RUINED_PORTAL_EXPORT_Y_ABOVE
  }
}

/** Horizontal half-span from the bastion locator (matches vanilla max_distance_from_center). */
export const BASTION_REMNANT_EXPORT_HALF_SPAN_XZ = 80

/** Blocks below the locator y. */
export const BASTION_REMNANT_EXPORT_Y_BELOW = 20
/** Blocks above the locator y. */
export const BASTION_REMNANT_EXPORT_Y_ABOVE = 48

/** Nether land build height used when clamping WorldGuard cuboids. */
export const NETHER_WORLD_MIN_Y = 0
export const NETHER_WORLD_MAX_Y = 126

/**
 * Bastion remnant regions.yml cuboid. CSV (x, y, z) is the locator.
 * X/Z: ±{@link BASTION_REMNANT_EXPORT_HALF_SPAN_XZ}. Y: y−{@link BASTION_REMNANT_EXPORT_Y_BELOW} … y+{@link BASTION_REMNANT_EXPORT_Y_ABOVE}.
 */
export function getBastionRemnantCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const dxz = BASTION_REMNANT_EXPORT_HALF_SPAN_XZ
  return {
    minX: x - dxz,
    maxX: x + dxz,
    minZ: z - dxz,
    maxZ: z + dxz,
    minY: y - BASTION_REMNANT_EXPORT_Y_BELOW,
    maxY: y + BASTION_REMNANT_EXPORT_Y_ABOVE
  }
}

/**
 * Horizontal half-span from the fortress locator.
 * Cubiomes/start coordinates are often not the geometric centre, and fortresses have no vanilla max_distance_from_center.
 */
export const FORTRESS_EXPORT_HALF_SPAN_XZ = 128

/** Blocks below the locator y. */
export const FORTRESS_EXPORT_Y_BELOW = 32
/** Blocks above the locator y. */
export const FORTRESS_EXPORT_Y_ABOVE = 16

/**
 * Nether fortress regions.yml cuboid. CSV (x, y, z) is the locator.
 * X/Z: ±{@link FORTRESS_EXPORT_HALF_SPAN_XZ}. Y: y−{@link FORTRESS_EXPORT_Y_BELOW} … y+{@link FORTRESS_EXPORT_Y_ABOVE}.
 */
export function getFortressCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const dxz = FORTRESS_EXPORT_HALF_SPAN_XZ
  return {
    minX: x - dxz,
    maxX: x + dxz,
    minZ: z - dxz,
    maxZ: z + dxz,
    minY: y - FORTRESS_EXPORT_Y_BELOW,
    maxY: y + FORTRESS_EXPORT_Y_ABOVE
  }
}

/**
 * Horizontal radius from the stronghold locator for cuboid fallback.
 * Polygonal CSV boundaries are preferred; this box will not cover every stronghold.
 */
export const STRONGHOLD_EXPORT_XZ_RADIUS = 48

/** Blocks below the locator y for cuboid fallback. */
export const STRONGHOLD_EXPORT_Y_BELOW = 40
/** Blocks above the locator y for cuboid fallback. */
export const STRONGHOLD_EXPORT_Y_ABOVE = 24

/**
 * Stronghold regions.yml cuboid fallback. CSV (x, y, z) is the locator.
 * X/Z: ±{@link STRONGHOLD_EXPORT_XZ_RADIUS}. Y: y−{@link STRONGHOLD_EXPORT_Y_BELOW} … y+{@link STRONGHOLD_EXPORT_Y_ABOVE}.
 */
export function getStrongholdCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const r = STRONGHOLD_EXPORT_XZ_RADIUS
  return {
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    minY: y - STRONGHOLD_EXPORT_Y_BELOW,
    maxY: y + STRONGHOLD_EXPORT_Y_ABOVE
  }
}

/**
 * Horizontal radius from the trial chamber locator for cuboid fallback.
 * Polygonal CSV boundaries are preferred; this box will not cover every trial chamber.
 */
export const TRIAL_CHAMBER_EXPORT_XZ_RADIUS = 64

/** Blocks below the locator y for cuboid fallback. */
export const TRIAL_CHAMBER_EXPORT_Y_BELOW = 20
/** Blocks above the locator y for cuboid fallback. */
export const TRIAL_CHAMBER_EXPORT_Y_ABOVE = 36

/**
 * Trial chamber regions.yml cuboid fallback. CSV (x, y, z) is the locator.
 * X/Z: ±{@link TRIAL_CHAMBER_EXPORT_XZ_RADIUS}. Y: y−{@link TRIAL_CHAMBER_EXPORT_Y_BELOW} … y+{@link TRIAL_CHAMBER_EXPORT_Y_ABOVE}.
 */
export function getTrialChamberCuboid(x: number, z: number, y: number): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } {
  const r = TRIAL_CHAMBER_EXPORT_XZ_RADIUS
  return {
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    minY: y - TRIAL_CHAMBER_EXPORT_Y_BELOW,
    maxY: y + TRIAL_CHAMBER_EXPORT_Y_ABOVE
  }
}

const STRUCTURE_NAME_GENERATORS: Record<StructureType, () => string> = {
  [STRUCTURE_TYPES.JUNGLE_TEMPLE]: generateJunglePyramidName,
  [STRUCTURE_TYPES.IGLOO]: generateIglooName,
  [STRUCTURE_TYPES.DESERT_PYRAMID]: generateDesertPyramidName,
  [STRUCTURE_TYPES.DESERT_WELL]: generateDesertWellName,
  [STRUCTURE_TYPES.PILLAGER_OUTPOST]: generatePillagerOutpostName,
  [STRUCTURE_TYPES.ANCIENT_CITY]: generateAncientCityName,
  [STRUCTURE_TYPES.TRAIL_RUINS]: generateTrailRuinsName,
  [STRUCTURE_TYPES.BURIED_TREASURE]: generateBuriedTreasureName,
  [STRUCTURE_TYPES.WOODLAND_MANSION]: generateWoodlandMansionName,
  [STRUCTURE_TYPES.SWAMP_HUT]: generateSwampHutName,
  [STRUCTURE_TYPES.SHIPWRECK]: generateShipwreckName,
  [STRUCTURE_TYPES.OCEAN_RUIN]: generateOceanRuinName,
  [STRUCTURE_TYPES.OCEAN_MONUMENT]: generateOceanMonumentName,
  [STRUCTURE_TYPES.RUINED_PORTAL]: generateRuinedPortalName,
  [STRUCTURE_TYPES.RUINED_PORTAL_NETHER]: generateRuinedPortalName,
  [STRUCTURE_TYPES.BASTION_REMNANT]: generateBastionRemnantName,
  [STRUCTURE_TYPES.FORTRESS]: generateNetherFortressName,
  [STRUCTURE_TYPES.STRONGHOLD]: generateStrongholdName,
  [STRUCTURE_TYPES.TRIAL_CHAMBERS]: generateTrialChamberName,
}

export interface VillageData {
  x: number
  z: number
  /** Present when CSV uses seed;structure;x;y;z;details */
  y?: number
  details: string
  type: string
  boundaryPoints?: { x: number; z: number }[]
  boundaryMinY?: number
  boundaryMaxY?: number
}

function csvRowHasYColumn(headerLine: string): boolean {
  const line = headerLine.trim().toLowerCase()
  return line.includes('x;y;z') || /^seed[^;]*;structure[^;]*;x[^;]*;y[^;]*;z/i.test(line)
}

export function parseVillageCSV(csvContent: string): VillageData[] {
  const lines = csvContent.split('\n')
  const villages: VillageData[] = []

  let dataStartIndex = 0
  let hasYColumn = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('Sep=') || line.startsWith('#')) {
      continue
    }
    if (line.startsWith('seed') && line.includes('structure') && line.includes('x') && line.includes('z')) {
      hasYColumn = csvRowHasYColumn(line)
      dataStartIndex = i + 1
      break
    }
  }

  for (let i = dataStartIndex; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('Sep=') || line.startsWith('#')) continue

    const parts = line.split(';')
    if (hasYColumn && parts.length >= 6) {
      const [, structure, xs, ys, zs] = parts
      const details = parts.slice(5).join(';')
      const yNum = parseInt(ys, 10)
      villages.push({
        x: parseInt(xs, 10),
        z: parseInt(zs, 10),
        ...(!Number.isNaN(yNum) ? { y: yNum } : {}),
        details,
        type: structure
      })
    } else if (!hasYColumn && parts.length >= 5) {
      const [, structure, xs, zs] = parts
      const details = parts.slice(4).join(';')
      villages.push({
        x: parseInt(xs, 10),
        z: parseInt(zs, 10),
        details,
        type: structure
      })
    }
  }

  return villages
}

/** `structure` column value for region heart CSV export/import (seed-map style). */
export const REGION_HEART_CSV_STRUCTURE = 'region_heart'

/** Parsed CSV rows whose structure column is {@link REGION_HEART_CSV_STRUCTURE} (case-insensitive). Supports `x;z` or `x;y;z` headers. */
export function parseRegionHeartImportRows(csvContent: string): VillageData[] {
  return parseVillageCSV(csvContent).filter(
    r => r.type.trim().toLowerCase() === REGION_HEART_CSV_STRUCTURE
  )
}

/** `structure` column value for region nerve CSV export/import (seed-map style). */
export const REGION_NERVE_CSV_STRUCTURE = 'region_nerve'

/** Parsed CSV rows whose structure column is {@link REGION_NERVE_CSV_STRUCTURE} (case-insensitive). */
export function parseRegionNerveImportRows(csvContent: string): VillageData[] {
  return parseVillageCSV(csvContent).filter(
    r => r.type.trim().toLowerCase() === REGION_NERVE_CSV_STRUCTURE
  )
}

/** `structure` column value for region soul CSV export/import (seed-map style). */
export const REGION_SOUL_CSV_STRUCTURE = 'region_soul'

/** Parsed CSV rows whose structure column is {@link REGION_SOUL_CSV_STRUCTURE} (case-insensitive). */
export function parseRegionSoulImportRows(csvContent: string): VillageData[] {
  return parseVillageCSV(csvContent).filter(
    r => r.type.trim().toLowerCase() === REGION_SOUL_CSV_STRUCTURE
  )
}

const REGION_HEART_CSV_BOUNDS_PADDING = 256

function sanitizeVillageFormatCsvField(value: string): string {
  return value.replace(/;/g, ',').replace(/\r?\n/g, ' ')
}

/**
 * Build a CSV in the same layout as seed-map village exports:
 * `Sep=;`, `#X1`…`#Z2` bounds, header `seed;structure;x;z;details`, then one row per region heart.
 * Returns `null` if no regions have a heart set.
 */
export function buildRegionHeartsVillageFormatCSV(regions: Region[], seed: string | undefined): string | null {
  const withHearts = regions.filter(r => r.centerPoint != null && r.points.length >= 3)
  if (withHearts.length === 0) return null

  const seedStr = sanitizeVillageFormatCsvField(
    seed != null && seed.trim() !== '' ? seed.trim() : '0'
  )

  type Row = { x: number; z: number; details: string; sortName: string }
  const rows: Row[] = withHearts.map(r => {
    const cp = r.centerPoint!
    return {
      x: Math.round(cp.x),
      z: Math.round(cp.z),
      details: sanitizeVillageFormatCsvField(r.name),
      sortName: r.name
    }
  })

  const minX = Math.min(...rows.map(r => r.x))
  const maxX = Math.max(...rows.map(r => r.x))
  const minZ = Math.min(...rows.map(r => r.z))
  const maxZ = Math.max(...rows.map(r => r.z))
  const p = REGION_HEART_CSV_BOUNDS_PADDING
  const x1 = minX - p
  const z1 = minZ - p
  const x2 = maxX + p
  const z2 = maxZ + p

  rows.sort((a, b) => a.sortName.localeCompare(b.sortName))

  const lines: string[] = [
    'Sep=;',
    `#X1;${x1}`,
    `#Z1;${z1}`,
    `#X2;${x2}`,
    `#Z2;${z2}`,
    'seed;structure;x;z;details',
    ...rows.map(r => `${seedStr};${REGION_HEART_CSV_STRUCTURE};${r.x};${r.z};${r.details}`)
  ]

  return lines.join('\n')
}

/**
 * Same layout as {@link buildRegionHeartsVillageFormatCSV} but for `region_nerve` rows.
 * Returns `null` if no regions have a nerve set.
 */
export function buildRegionNervesVillageFormatCSV(regions: Region[], seed: string | undefined): string | null {
  const withNerves = regions.filter(r => r.nervePoint != null && r.points.length >= 3)
  if (withNerves.length === 0) return null

  const seedStr = sanitizeVillageFormatCsvField(
    seed != null && seed.trim() !== '' ? seed.trim() : '0'
  )

  type Row = { x: number; z: number; details: string; sortName: string }
  const rows: Row[] = withNerves.map(r => {
    const np = r.nervePoint!
    return {
      x: Math.round(np.x),
      z: Math.round(np.z),
      details: sanitizeVillageFormatCsvField(r.name),
      sortName: r.name
    }
  })

  const minX = Math.min(...rows.map(r => r.x))
  const maxX = Math.max(...rows.map(r => r.x))
  const minZ = Math.min(...rows.map(r => r.z))
  const maxZ = Math.max(...rows.map(r => r.z))
  const p = REGION_HEART_CSV_BOUNDS_PADDING
  const x1 = minX - p
  const z1 = minZ - p
  const x2 = maxX + p
  const z2 = maxZ + p

  rows.sort((a, b) => a.sortName.localeCompare(b.sortName))

  const lines: string[] = [
    'Sep=;',
    `#X1;${x1}`,
    `#Z1;${z1}`,
    `#X2;${x2}`,
    `#Z2;${z2}`,
    'seed;structure;x;z;details',
    ...rows.map(r => `${seedStr};${REGION_NERVE_CSV_STRUCTURE};${r.x};${r.z};${r.details}`)
  ]

  return lines.join('\n')
}

/**
 * Same layout as {@link buildRegionHeartsVillageFormatCSV} but for `region_soul` rows.
 * Returns `null` if no regions have a soul set.
 */
export function buildRegionSoulsVillageFormatCSV(regions: Region[], seed: string | undefined): string | null {
  const withSouls = regions.filter(r => r.soulPoint != null && r.points.length >= 3)
  if (withSouls.length === 0) return null

  const seedStr = sanitizeVillageFormatCsvField(
    seed != null && seed.trim() !== '' ? seed.trim() : '0'
  )

  type Row = { x: number; z: number; details: string; sortName: string }
  const rows: Row[] = withSouls.map(r => {
    const sp = r.soulPoint!
    return {
      x: Math.round(sp.x),
      z: Math.round(sp.z),
      details: sanitizeVillageFormatCsvField(r.name),
      sortName: r.name
    }
  })

  const minX = Math.min(...rows.map(r => r.x))
  const maxX = Math.max(...rows.map(r => r.x))
  const minZ = Math.min(...rows.map(r => r.z))
  const maxZ = Math.max(...rows.map(r => r.z))
  const p = REGION_HEART_CSV_BOUNDS_PADDING
  const x1 = minX - p
  const z1 = minZ - p
  const x2 = maxX + p
  const z2 = maxZ + p

  rows.sort((a, b) => a.sortName.localeCompare(b.sortName))

  const lines: string[] = [
    'Sep=;',
    `#X1;${x1}`,
    `#Z1;${z1}`,
    `#X2;${x2}`,
    `#Z2;${z2}`,
    'seed;structure;x;z;details',
    ...rows.map(r => `${seedStr};${REGION_SOUL_CSV_STRUCTURE};${r.x};${r.z};${r.details}`)
  ]

  return lines.join('\n')
}

export function findParentRegion(village: VillageData, regions: Region[]): Region | null {
  // Find the first region that contains this village
  for (const region of regions) {
    if (region.points.length >= 3 && isPointInPolygon({ x: village.x, z: village.z }, region.points)) {
      return region
    }
  }
  return null
}

export function createVillageSubregion(village: VillageData, index: number, parentRegionId?: string, existingNames: Set<string> = new Set(), dimension: 'overworld' | 'nether' | 'end' = 'overworld'): Subregion {
  let generatedName = generateVillageNameByWorldType(dimension)
  let attempts = 0
  const maxAttempts = 100 // Prevent infinite loops
  
  // Keep generating names until we find a unique one
  while (existingNames.has(generatedName) && attempts < maxAttempts) {
    generatedName = generateVillageNameByWorldType(dimension)
    attempts++
  }
  
  // If we still have a duplicate after max attempts, append a number
  if (existingNames.has(generatedName)) {
    let counter = 1
    let baseName = generatedName
    while (existingNames.has(generatedName) && counter < 1000) {
      generatedName = `${baseName} ${counter}`
      counter++
    }
  }
  
  return {
    id: `village_${index}`,
    name: generatedName,
    x: village.x,
    z: village.z,
    ...(village.y !== undefined ? { y: village.y } : {}),
    radius: 64, // Default village radius
    type: 'village',
    details: village.details, // Keep original details for reference
    parentRegionId
  }
}

export function createStructureSubregion(
  row: VillageData,
  index: number,
  structureType: StructureType,
  parentRegionId?: string,
  takenSlugs: Set<string> = new Set(),
  usedPiglinNames: Set<string> = new Set()
): Subregion {
  const generateName =
    structureType === STRUCTURE_TYPES.BASTION_REMNANT
      ? () => generateBastionRemnantName(usedPiglinNames)
      : STRUCTURE_NAME_GENERATORS[structureType]
  const allocated = allocateUniqueDisplayName(generateName, takenSlugs)
  const piglinName = extractBastionPiglinName(allocated.name)
  if (piglinName) usedPiglinNames.add(piglinName)
  const y =
    structureType === STRUCTURE_TYPES.ANCIENT_CITY
      ? ANCIENT_CITY_IMPORT_Y
      : structureType === STRUCTURE_TYPES.OCEAN_MONUMENT
        ? OCEAN_MONUMENT_IMPORT_Y
        : row.y
  return {
    id: `structure_${structureType}_${index}`,
    name: allocated.name,
    x: row.x,
    z: row.z,
    ...(y !== undefined ? { y } : {}),
    radius: 64,
    type: 'structure',
    structureType,
    details: row.details,
    parentRegionId,
    ...(allocated.suffixed ? { nameNeedsReview: true } : {}),
    ...(row.boundaryPoints && row.boundaryMinY !== undefined && row.boundaryMaxY !== undefined
      ? {
          boundaryPoints: row.boundaryPoints,
          boundaryMinY: row.boundaryMinY,
          boundaryMaxY: row.boundaryMaxY
        }
      : {})
  }
}

/** Same numeric suffix rule as {@link allocateUniqueDisplayName} when a typed name still collides. */
function uniqueSubregionDisplayNameAmong(base: string, takenSlugs: Set<string>): { name: string; suffixed: boolean } {
  if (!isRegionSlugTaken(base, takenSlugs)) {
    reserveRegionSlug(base, takenSlugs)
    return { name: base, suffixed: false }
  }
  let counter = 1
  while (counter < 1000) {
    const candidate = `${base} ${counter}`
    if (!isRegionSlugTaken(candidate, takenSlugs)) {
      reserveRegionSlug(candidate, takenSlugs)
      return { name: candidate, suffixed: true }
    }
    counter++
  }
  return { name: base, suffixed: false }
}

/** Single manual structure: same as CSV row via {@link createStructureSubregion}, with explicit id and optional display name. */
export function buildManualStructureSubregion(options: {
  structureType: StructureType
  x: number
  z: number
  y: number
  parentRegionId: string
  takenSlugs: Set<string>
  usedPiglinNames?: Set<string>
  subregionId: string
  name?: string
}): Subregion {
  const row: VillageData = {
    x: options.x,
    z: options.z,
    y: options.y,
    details: '',
    type: options.structureType,
  }
  const sub = createStructureSubregion(
    row,
    0,
    options.structureType,
    options.parentRegionId,
    options.takenSlugs,
    options.usedPiglinNames
  )
  const typedName = options.name?.trim()
  if (!typedName) return { ...sub, id: options.subregionId }
  options.takenSlugs.delete(nameToRegionId(sub.name))
  const generatedPiglin = extractBastionPiglinName(sub.name)
  if (generatedPiglin) options.usedPiglinNames?.delete(generatedPiglin)
  const unique = uniqueSubregionDisplayNameAmong(typedName, options.takenSlugs)
  const typedPiglin = extractBastionPiglinName(unique.name)
  if (typedPiglin) options.usedPiglinNames?.add(typedPiglin)
  const next: Subregion = {
    ...sub,
    id: options.subregionId,
    name: unique.name,
  }
  if (unique.suffixed) next.nameNeedsReview = true
  else delete next.nameNeedsReview
  return next
}

/**
 * Lowercase id for regions.yml / WorldGuard: only `a-z`, `0-9`, `_`, `-`.
 * Replaces `&` with `and`, strips apostrophes, maps other non-alphanumeric runs to underscores, collapses repeats.
 */
export function nameToRegionId(name: string): string {
  return name
    .replace(/\s*&\s*/g, ' and ')
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/** WorldGuard region key for subregions in regions.yml (normalized display name only; no structure-type prefix). */
export function yamlSubregionRegionId(subregion: Subregion): string {
  return nameToRegionId(subregion.name)
}

export type TakenRegionSlugExclude = {
  structureType?: StructureType
  subregionId?: string
}

/** Ids that share regions.yml: region names, heart/nerve/soul keys, and subregion slugs. */
export function collectTakenRegionSlugs(regions: Region[], exclude?: TakenRegionSlugExclude): Set<string> {
  const taken = new Set<string>()
  for (const region of regions) {
    const regionSlug = nameToRegionId(region.name)
    if (regionSlug) taken.add(regionSlug)
    if (region.centerPoint != null && regionSlug) taken.add(`heart_of_${regionSlug}`)
    if (region.nervePoint != null && regionSlug) taken.add(`nerve_of_${regionSlug}`)
    if (region.soulPoint != null && regionSlug) taken.add(`soul_of_${regionSlug}`)
    for (const sub of region.subregions ?? []) {
      if (exclude?.structureType && sub.type === 'structure' && sub.structureType === exclude.structureType) continue
      if (exclude?.subregionId && sub.id === exclude.subregionId) continue
      const slug = nameToRegionId(sub.name)
      if (slug) taken.add(slug)
    }
  }
  return taken
}

/** Piglin names already used by bastion remnant titles in the project. */
export function collectUsedBastionPiglinNames(regions: Region[], exclude?: TakenRegionSlugExclude): Set<string> {
  const used = new Set<string>()
  for (const region of regions) {
    for (const sub of region.subregions ?? []) {
      if (sub.type !== 'structure' || sub.structureType !== STRUCTURE_TYPES.BASTION_REMNANT) continue
      if (exclude?.structureType && sub.structureType === exclude.structureType) continue
      if (exclude?.subregionId && sub.id === exclude.subregionId) continue
      const piglin = extractBastionPiglinName(sub.name)
      if (piglin) used.add(piglin)
    }
  }
  return used
}

export type DuplicateRegionIdMember = {
  slug: string
  kind: 'region' | 'heart' | 'nerve' | 'soul' | 'village' | 'structure'
  label: string
  regionId: string
  regionName: string
  subregionId?: string
  structureType?: StructureType
}

export type DuplicateRegionIdGroup = {
  slug: string
  members: DuplicateRegionIdMember[]
}

/** Groups of exported ids used more than once across regions, hearts, nerves, souls, villages, and structures. */
export function findDuplicateRegionIds(regions: Region[]): DuplicateRegionIdGroup[] {
  const bySlug = new Map<string, DuplicateRegionIdMember[]>()
  const add = (member: DuplicateRegionIdMember) => {
    if (!member.slug) return
    const list = bySlug.get(member.slug)
    if (list) list.push(member)
    else bySlug.set(member.slug, [member])
  }
  for (const region of regions) {
    const regionSlug = nameToRegionId(region.name)
    add({
      slug: regionSlug,
      kind: 'region',
      label: region.name,
      regionId: region.id,
      regionName: region.name,
    })
    if (region.centerPoint != null && regionSlug) {
      add({
        slug: `heart_of_${regionSlug}`,
        kind: 'heart',
        label: `Heart of ${region.name}`,
        regionId: region.id,
        regionName: region.name,
      })
    }
    if (region.nervePoint != null && regionSlug) {
      add({
        slug: `nerve_of_${regionSlug}`,
        kind: 'nerve',
        label: `Nerve of ${region.name}`,
        regionId: region.id,
        regionName: region.name,
      })
    }
    if (region.soulPoint != null && regionSlug) {
      add({
        slug: `soul_of_${regionSlug}`,
        kind: 'soul',
        label: `Soul of ${region.name}`,
        regionId: region.id,
        regionName: region.name,
      })
    }
    for (const sub of region.subregions ?? []) {
      const slug = nameToRegionId(sub.name)
      add({
        slug,
        kind: sub.type === 'structure' ? 'structure' : 'village',
        label: sub.name,
        regionId: region.id,
        regionName: region.name,
        subregionId: sub.id,
        structureType: sub.structureType,
      })
    }
  }
  return [...bySlug.entries()]
    .filter(([, members]) => members.length > 1)
    .map(([slug, members]) => ({ slug, members }))
    .sort((a, b) => a.slug.localeCompare(b.slug))
}

function isRegionSlugTaken(name: string, takenSlugs: Set<string>): boolean {
  const slug = nameToRegionId(name)
  return slug === '' || takenSlugs.has(slug)
}

function reserveRegionSlug(name: string, takenSlugs: Set<string>): void {
  const slug = nameToRegionId(name)
  if (slug) takenSlugs.add(slug)
}

export type AllocatedDisplayName = {
  name: string
  suffixed: boolean
}

/**
 * Rolls `generate` until the slug is free (up to 100 times). If every roll collides,
 * appends ` 1`, ` 2`, … and reports that a numeric suffix was required.
 * Inserts the chosen slug into `takenSlugs`.
 */
export function allocateUniqueDisplayName(generate: () => string, takenSlugs: Set<string>): AllocatedDisplayName {
  let generatedName = generate()
  let attempts = 0
  const maxAttempts = 100
  while (isRegionSlugTaken(generatedName, takenSlugs) && attempts < maxAttempts) {
    generatedName = generate()
    attempts++
  }
  let suffixed = false
  if (isRegionSlugTaken(generatedName, takenSlugs)) {
    suffixed = true
    const baseName = generatedName
    let counter = 1
    while (counter < 1000) {
      const candidate = `${baseName} ${counter}`
      if (!isRegionSlugTaken(candidate, takenSlugs)) {
        generatedName = candidate
        break
      }
      counter++
    }
  }
  reserveRegionSlug(generatedName, takenSlugs)
  return { name: generatedName, suffixed }
}

/** True when a rename would reuse an exported id. The caller's own slug must already be excluded. */
export function subregionRenameRejected(newName: string, takenSlugs: Set<string>): boolean {
  return isRegionSlugTaken(newName.trim(), takenSlugs)
}

export function generateSubregionYAML(subregion: Subregion, parentRegionName: string, dimension: 'overworld' | 'nether' | 'end' = 'overworld', useModernWorldHeight: boolean = true, useGreetingsAndFarewells: boolean = false, greetingSize: 'large' | 'small' | 'chat' = 'large'): string | null {
  const subregionName = yamlSubregionRegionId(subregion)
  const parentRegionNameForYAML = nameToRegionId(parentRegionName)
  
  const isVillage = subregion.type === 'village'
  const isStructure = subregion.type === 'structure'
  const isJungleTemple = isStructure && subregion.structureType === STRUCTURE_TYPES.JUNGLE_TEMPLE
  const isDesertPyramid = isStructure && subregion.structureType === STRUCTURE_TYPES.DESERT_PYRAMID
  const isPillagerOutpost = isStructure && subregion.structureType === STRUCTURE_TYPES.PILLAGER_OUTPOST
  const isAncientCity = isStructure && subregion.structureType === STRUCTURE_TYPES.ANCIENT_CITY
  const isIgloo = isStructure && subregion.structureType === STRUCTURE_TYPES.IGLOO
  const isTrailRuins = isStructure && subregion.structureType === STRUCTURE_TYPES.TRAIL_RUINS
  const isDesertWell = isStructure && subregion.structureType === STRUCTURE_TYPES.DESERT_WELL
  const isBuriedTreasure = isStructure && subregion.structureType === STRUCTURE_TYPES.BURIED_TREASURE
  const isWoodlandMansion = isStructure && subregion.structureType === STRUCTURE_TYPES.WOODLAND_MANSION
  const isSwampHut = isStructure && subregion.structureType === STRUCTURE_TYPES.SWAMP_HUT
  const isShipwreck = isStructure && subregion.structureType === STRUCTURE_TYPES.SHIPWRECK
  const isOceanRuin = isStructure && subregion.structureType === STRUCTURE_TYPES.OCEAN_RUIN
  const isOceanMonument = isStructure && subregion.structureType === STRUCTURE_TYPES.OCEAN_MONUMENT
  const isRuinedPortal = isStructure && (
    subregion.structureType === STRUCTURE_TYPES.RUINED_PORTAL ||
    subregion.structureType === STRUCTURE_TYPES.RUINED_PORTAL_NETHER
  )
  const isBastionRemnant = isStructure && subregion.structureType === STRUCTURE_TYPES.BASTION_REMNANT
  const isFortress = isStructure && subregion.structureType === STRUCTURE_TYPES.FORTRESS
  const isStronghold = isStructure && subregion.structureType === STRUCTURE_TYPES.STRONGHOLD
  const isTrialChambers = isStructure && subregion.structureType === STRUCTURE_TYPES.TRIAL_CHAMBERS

  if (isStructure && !isStructureTypeAllowed(dimension, subregion.structureType)) {
    return null
  }

  const polygonal = isStructure && isPolygonalStructure(subregion)

  if (isStructure && !polygonal && subregion.y === undefined) {
    return null
  }

  let minX: number
  let maxX: number
  let minZ: number
  let maxZ: number
  let minY: number
  let maxY: number

  const worldMinY = dimension === 'nether' ? NETHER_WORLD_MIN_Y : (useModernWorldHeight ? -64 : 0)
  const worldMaxY = dimension === 'nether' ? NETHER_WORLD_MAX_Y : (useModernWorldHeight ? 320 : 255)

  if (isJungleTemple && subregion.y !== undefined) {
    const cuboid = getJunglePyramidCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isDesertPyramid && subregion.y !== undefined) {
    const cuboid = getDesertPyramidCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isPillagerOutpost && subregion.y !== undefined) {
    const cuboid = getPillagerOutpostCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isAncientCity && subregion.y !== undefined) {
    const cuboid = getAncientCityCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isIgloo && subregion.y !== undefined) {
    const cuboid = getIglooCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isTrailRuins && subregion.y !== undefined) {
    const cuboid = getTrailRuinsCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isDesertWell && subregion.y !== undefined) {
    // Desert wells: CSV coordinates are the center of the structure.
    minX = subregion.x - 3
    maxX = subregion.x + 3
    minZ = subregion.z - 3
    maxZ = subregion.z + 3
    minY = subregion.y - 10
    maxY = subregion.y + 1
  } else if (isBuriedTreasure && subregion.y !== undefined) {
    const cuboid = getBuriedTreasureCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isWoodlandMansion && subregion.y !== undefined) {
    const cuboid = getWoodlandMansionCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isSwampHut && subregion.y !== undefined) {
    const cuboid = getSwampHutCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isShipwreck && subregion.y !== undefined) {
    const cuboid = getShipwreckCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isOceanRuin && subregion.y !== undefined) {
    const cuboid = getOceanRuinCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isOceanMonument && subregion.y !== undefined) {
    const cuboid = getOceanMonumentCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isRuinedPortal && subregion.y !== undefined) {
    const cuboid = getRuinedPortalCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isBastionRemnant && subregion.y !== undefined) {
    const cuboid = getBastionRemnantCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isFortress && subregion.y !== undefined) {
    const cuboid = getFortressCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isStronghold && subregion.y !== undefined) {
    const cuboid = getStrongholdCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isTrialChambers && subregion.y !== undefined) {
    const cuboid = getTrialChamberCuboid(subregion.x, subregion.z, subregion.y)
    minX = cuboid.minX
    maxX = cuboid.maxX
    minZ = cuboid.minZ
    maxZ = cuboid.maxZ
    minY = Math.max(worldMinY, cuboid.minY)
    maxY = Math.min(worldMaxY, cuboid.maxY)
  } else if (isVillage && subregion.y !== undefined) {
    // Villages: use village Y to size the WorldGuard cuboid.
    // Auto behavior: min = y-35, max = y+45.
    // Custom height behavior: min/max use ceil(height/2) on both sides.
    minX = subregion.x - subregion.radius
    maxX = subregion.x + subregion.radius
    minZ = subregion.z - subregion.radius
    maxZ = subregion.z + subregion.radius
    if (subregion.height !== undefined) {
      const halfHeight = Math.ceil(subregion.height / 2)
      minY = subregion.y - halfHeight
      maxY = subregion.y + halfHeight
    } else {
      minY = subregion.y - 35
      maxY = subregion.y + 45
    }
  } else {
    // Fallback (no structure Y for non-jungle structures; no village Y from legacy CSVs).
    minY = worldMinY
    maxY = worldMaxY
    minX = subregion.x - subregion.radius
    maxX = subregion.x + subregion.radius
    minZ = subregion.z - subregion.radius
    maxZ = subregion.z + subregion.radius
  }

  const greetingText = isVillage ? 'Welcome to' : 'Entering'
  const locationLabel = isVillage ? `${subregion.name} village` : subregion.name

  let flags: string
  if (useGreetingsAndFarewells) {
    if (greetingSize === 'chat') {
      flags = `      greeting: §2Entering §7${locationLabel}\n      farewell: §6Leaving §7${locationLabel}\n      passthrough: allow`
    } else {
      let greetingLine1: string
      let greetingLine2: string
      let farewellLine1: string
      let farewellLine2: string
      
      if (greetingSize === 'large') {
        greetingLine1 = `§f${isVillage ? greetingText + ' ' : ''}${locationLabel}`
        greetingLine2 = `§f`
        farewellLine1 = `§fLeaving ${locationLabel}`
        farewellLine2 = `§f`
      } else {
        greetingLine1 = `§f`
        greetingLine2 = `§f${isVillage ? greetingText + ' ' : ''}${locationLabel}`
        farewellLine1 = `§f`
        farewellLine2 = `§fLeaving ${locationLabel}`
      }
      
      flags = `      greeting-title: |-\n        ${greetingLine1}\n        ${greetingLine2}\n      farewell-title: |-\n        ${farewellLine1}\n        ${farewellLine2}\n      passthrough: allow`
    }
  } else {
    flags = `{passthrough: allow}`
  }

  if (polygonal && subregion.boundaryPoints && subregion.boundaryMinY !== undefined && subregion.boundaryMaxY !== undefined) {
    const polyMinY = Math.max(worldMinY, subregion.boundaryMinY)
    const polyMaxY = Math.min(worldMaxY, subregion.boundaryMaxY)
    const points = subregion.boundaryPoints
      .map(point => `      - {x: ${Math.round(point.x)}, z: ${Math.round(point.z)}}`)
      .join('\n')
    return `  ${subregionName}:
    type: poly2d
    priority: 10
    parent: ${parentRegionNameForYAML}
    ${useGreetingsAndFarewells ? `flags:\n${flags}` : `flags: ${flags}`}
    min-y: ${polyMinY}
    max-y: ${polyMaxY}
    points:
${points}`
  }

  return `  ${subregionName}:
    type: cuboid
    priority: 10
    parent: ${parentRegionNameForYAML}
    ${useGreetingsAndFarewells ? `flags:\n${flags}` : `flags: ${flags}`}
    min: {x: ${minX}, y: ${minY}, z: ${minZ}}
    max: {x: ${maxX}, y: ${maxY}, z: ${maxZ}}`
}
