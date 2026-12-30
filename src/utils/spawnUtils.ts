import type { SpawnCoordinate, SpawnState } from '../types'

export type SpawnExportData = {
  x: number
  z: number
  y: number
  radius: number
}

export const DEFAULT_SPAWN_Y = 0
export const DEFAULT_SPAWN_RADIUS = 50

export type ProjectSpawnCoordinates = {
  x: number
  z: number
  y?: number
  radius?: number
} | null | undefined

export function spawnFromProjectFile(spawnCoordinates: ProjectSpawnCoordinates): {
  coordinates: SpawnCoordinate | null
  radius: number
} {
  if (
    !spawnCoordinates ||
    typeof spawnCoordinates.x !== 'number' ||
    typeof spawnCoordinates.z !== 'number'
  ) {
    return { coordinates: null, radius: DEFAULT_SPAWN_RADIUS }
  }

  return {
    coordinates: {
      x: spawnCoordinates.x,
      z: spawnCoordinates.z,
      y: typeof spawnCoordinates.y === 'number' ? spawnCoordinates.y : DEFAULT_SPAWN_Y,
    },
    radius:
      typeof spawnCoordinates.radius === 'number' && spawnCoordinates.radius > 0
        ? spawnCoordinates.radius
        : DEFAULT_SPAWN_RADIUS,
  }
}

export function getSpawnExportData(spawnState: SpawnState): SpawnExportData | null {
  if (!spawnState.coordinates) return null
  return {
    x: spawnState.coordinates.x,
    z: spawnState.coordinates.z,
    y: spawnState.coordinates.y,
    radius: spawnState.radius,
  }
}
