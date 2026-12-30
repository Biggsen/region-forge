import { STRUCTURE_TYPES, type StructureType } from '../types'
import type { Dimension } from './dimensionUtils'

const OVERWORLD_STRUCTURE_TYPES: StructureType[] = [
  STRUCTURE_TYPES.JUNGLE_TEMPLE,
  STRUCTURE_TYPES.IGLOO,
  STRUCTURE_TYPES.DESERT_PYRAMID,
  STRUCTURE_TYPES.DESERT_WELL,
  STRUCTURE_TYPES.PILLAGER_OUTPOST,
  STRUCTURE_TYPES.ANCIENT_CITY,
  STRUCTURE_TYPES.TRAIL_RUINS,
  STRUCTURE_TYPES.BURIED_TREASURE,
  STRUCTURE_TYPES.WOODLAND_MANSION,
  STRUCTURE_TYPES.SWAMP_HUT,
  STRUCTURE_TYPES.SHIPWRECK,
  STRUCTURE_TYPES.OCEAN_RUIN,
  STRUCTURE_TYPES.OCEAN_MONUMENT,
  STRUCTURE_TYPES.RUINED_PORTAL,
  STRUCTURE_TYPES.STRONGHOLD,
  STRUCTURE_TYPES.TRIAL_CHAMBERS,
]

const NETHER_STRUCTURE_TYPES: StructureType[] = [
  STRUCTURE_TYPES.BASTION_REMNANT,
  STRUCTURE_TYPES.FORTRESS,
  STRUCTURE_TYPES.RUINED_PORTAL_NETHER,
]

/** Structure families allowed on the open map. End uses the overworld catalogue. */
export function structureTypesForDimension(dimension: Dimension): StructureType[] {
  if (dimension === 'nether') return NETHER_STRUCTURE_TYPES
  return OVERWORLD_STRUCTURE_TYPES
}

export function isStructureTypeAllowed(
  dimension: Dimension,
  structureType: string | undefined
): boolean {
  if (!structureType) return false
  return structureTypesForDimension(dimension).includes(structureType as StructureType)
}
