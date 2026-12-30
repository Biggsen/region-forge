import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SPAWN_STORAGE_KEY } from '../utils/persistenceUtils'
import { useSpawn } from './useSpawn'

function readStoredSpawn() {
  const raw = localStorage.getItem(SPAWN_STORAGE_KEY)
  return raw ? JSON.parse(raw) : null
}

describe('useSpawn', () => {
  beforeEach(() => {
    localStorage.removeItem(SPAWN_STORAGE_KEY)
  })

  afterEach(() => {
    localStorage.removeItem(SPAWN_STORAGE_KEY)
  })

  it('loads spawn from localStorage on mount', () => {
    localStorage.setItem(SPAWN_STORAGE_KEY, JSON.stringify({ x: 10, z: 20, y: 64, radius: 40 }))
    const { result } = renderHook(() => useSpawn())

    expect(result.current.spawnState.coordinates).toEqual({ x: 10, z: 20, y: 64 })
    expect(result.current.spawnState.radius).toBe(40)
  })

  it('keeps the new coordinates when radius is updated in the same turn', () => {
    const { result } = renderHook(() => useSpawn())

    act(() => {
      result.current.setSpawnCoordinates({ x: 1, z: 2, y: 3 })
    })
    act(() => {
      result.current.setSpawnCoordinates({ x: 100, z: 200, y: 70 })
      result.current.setSpawnRadius(80)
    })

    expect(result.current.spawnState.coordinates).toEqual({ x: 100, z: 200, y: 70 })
    expect(result.current.spawnState.radius).toBe(80)
    expect(readStoredSpawn()).toEqual({ x: 100, z: 200, y: 70, radius: 80 })
  })

  it('replaces spawn from a project file, including clearing it', () => {
    const { result } = renderHook(() => useSpawn())

    act(() => {
      result.current.replaceSpawn({ x: 5, z: 6, y: 12, radius: 24 })
    })
    expect(result.current.spawnState.coordinates).toEqual({ x: 5, z: 6, y: 12 })
    expect(result.current.spawnState.radius).toBe(24)
    expect(readStoredSpawn()).toEqual({ x: 5, z: 6, y: 12, radius: 24 })

    act(() => {
      result.current.replaceSpawn({ x: 50, z: 60, y: 8, radius: 16 })
    })
    expect(result.current.spawnState.coordinates).toEqual({ x: 50, z: 60, y: 8 })
    expect(readStoredSpawn()).toEqual({ x: 50, z: 60, y: 8, radius: 16 })

    act(() => {
      result.current.replaceSpawn(null)
    })
    expect(result.current.spawnState.coordinates).toBeNull()
    expect(result.current.spawnState.radius).toBe(50)
    expect(readStoredSpawn()).toBeNull()
  })
})
