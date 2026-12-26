export type Dimension = 'overworld' | 'nether' | 'end'

export const DIMENSION_LOCK_MESSAGE =
  'Dimension cannot be changed while the project contains region data or a spawn location.'

export function getValidDimension(value: string | undefined): Dimension {
  if (value === 'overworld' || value === 'nether' || value === 'end') {
    return value
  }
  return 'overworld'
}

/** Locked when any region exists, including disabled ones, or a spawn location is set. */
export function isDimensionSwitchLocked(
  regions: readonly unknown[],
  spawnCoordinates: unknown
): boolean {
  return regions.length > 0 || spawnCoordinates != null
}
