import { useState, useCallback, useEffect, useRef } from 'react'
import { SpawnState, SpawnCoordinate } from '../types'
import { SPAWN_STORAGE_KEY } from '../utils/persistenceUtils'
import {
  DEFAULT_SPAWN_RADIUS,
  DEFAULT_SPAWN_Y,
  spawnFromProjectFile,
  type ProjectSpawnCoordinates,
} from '../utils/spawnUtils'

function toSpawnCoordinate(
  coords: { x: number; z: number; y?: number },
  existingY?: number
): SpawnCoordinate {
  const y = typeof coords.y === 'number' ? coords.y : (existingY ?? DEFAULT_SPAWN_Y)
  return { x: coords.x, z: coords.z, y }
}

function persistSpawn(coordinates: SpawnCoordinate | null, radius: number): void {
  try {
    if (coordinates) {
      localStorage.setItem(SPAWN_STORAGE_KEY, JSON.stringify({ ...coordinates, radius }))
    } else {
      localStorage.removeItem(SPAWN_STORAGE_KEY)
    }
  } catch (error) {
    console.warn('Failed to save spawn data to localStorage:', error)
  }
}

function readStoredSpawn(): { coordinates: SpawnCoordinate; radius: number } | null {
  try {
    const savedSpawn = localStorage.getItem(SPAWN_STORAGE_KEY)
    if (!savedSpawn) return null
    const parsedSpawn = JSON.parse(savedSpawn)
    if (parsedSpawn && typeof parsedSpawn.x === 'number' && typeof parsedSpawn.z === 'number') {
      const y = typeof parsedSpawn.y === 'number' ? parsedSpawn.y : DEFAULT_SPAWN_Y
      return {
        coordinates: { x: parsedSpawn.x, z: parsedSpawn.z, y },
        radius: parsedSpawn.radius || DEFAULT_SPAWN_RADIUS,
      }
    }
  } catch (error) {
    console.warn('Failed to load spawn data from localStorage:', error)
  }
  return null
}

const INITIAL_SPAWN_STATE: SpawnState = {
  coordinates: null,
  isPlacing: false,
  radius: DEFAULT_SPAWN_RADIUS,
}

export function useSpawn() {
  const [spawnState, setSpawnState] = useState<SpawnState>(INITIAL_SPAWN_STATE)
  const spawnStateRef = useRef(spawnState)
  const hydrationGenerationRef = useRef(0)
  spawnStateRef.current = spawnState

  const commitSpawnState = useCallback((next: SpawnState) => {
    spawnStateRef.current = next
    setSpawnState(next)
    persistSpawn(next.coordinates, next.radius)
  }, [])

  // Load spawn coordinates and radius from localStorage on mount
  useEffect(() => {
    const generation = hydrationGenerationRef.current
    const stored = readStoredSpawn()
    if (generation !== hydrationGenerationRef.current) return
    if (!stored) return
    const next: SpawnState = {
      coordinates: stored.coordinates,
      isPlacing: false,
      radius: stored.radius,
    }
    spawnStateRef.current = next
    setSpawnState(next)
  }, [])

  const setSpawnCoordinates = useCallback((coordinates: SpawnCoordinate | { x: number; z: number; y?: number } | null) => {
    const prev = spawnStateRef.current
    const nextCoords = coordinates
      ? toSpawnCoordinate(coordinates, prev.coordinates?.y)
      : null
    commitSpawnState({
      ...prev,
      coordinates: nextCoords,
      isPlacing: false,
    })
  }, [commitSpawnState])

  const setSpawnRadius = useCallback((radius: number) => {
    const prev = spawnStateRef.current
    commitSpawnState({
      ...prev,
      radius,
    })
  }, [commitSpawnState])

  const replaceSpawn = useCallback((spawnCoordinates: ProjectSpawnCoordinates) => {
    hydrationGenerationRef.current += 1
    const imported = spawnFromProjectFile(spawnCoordinates)
    commitSpawnState({
      coordinates: imported.coordinates,
      isPlacing: false,
      radius: imported.radius,
    })
  }, [commitSpawnState])

  const startPlacingSpawn = useCallback(() => {
    setSpawnState(prev => {
      const next = {
        ...prev,
        isPlacing: true
      }
      spawnStateRef.current = next
      return next
    })
  }, [])

  const cancelPlacingSpawn = useCallback(() => {
    setSpawnState(prev => {
      const next = {
        ...prev,
        isPlacing: false
      }
      spawnStateRef.current = next
      return next
    })
  }, [])

  return {
    spawnState,
    setSpawnCoordinates,
    setSpawnRadius,
    replaceSpawn,
    startPlacingSpawn,
    cancelPlacingSpawn
  }
}
