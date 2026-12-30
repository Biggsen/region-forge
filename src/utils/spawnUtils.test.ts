import { describe, it, expect } from 'vitest'
import { getSpawnExportData, spawnFromProjectFile } from './spawnUtils'
import type { SpawnState } from '../types'

describe('getSpawnExportData', () => {
  it('returns null when coordinates are null', () => {
    const state: SpawnState = {
      coordinates: null,
      isPlacing: false,
      radius: 50,
    }
    expect(getSpawnExportData(state)).toBeNull()
  })

  it('returns spawn export object when coordinates exist', () => {
    const state: SpawnState = {
      coordinates: { x: 100, z: -200, y: 64 },
      isPlacing: false,
      radius: 75,
    }
    expect(getSpawnExportData(state)).toEqual({
      x: 100,
      z: -200,
      y: 64,
      radius: 75,
    })
  })

  it('uses radius from spawnState', () => {
    const state: SpawnState = {
      coordinates: { x: 0, z: 0, y: 0 },
      isPlacing: false,
      radius: 100,
    }
    expect(getSpawnExportData(state)?.radius).toBe(100)
  })
})

describe('spawnFromProjectFile', () => {
  it('clears spawn when the project file has none', () => {
    expect(spawnFromProjectFile(null)).toEqual({ coordinates: null, radius: 50 })
    expect(spawnFromProjectFile(undefined)).toEqual({ coordinates: null, radius: 50 })
  })

  it('uses the imported coordinates and radius', () => {
    expect(spawnFromProjectFile({ x: 12, z: -8, y: 70, radius: 32 })).toEqual({
      coordinates: { x: 12, z: -8, y: 70 },
      radius: 32,
    })
  })

  it('defaults missing y and radius instead of keeping previous project values', () => {
    expect(spawnFromProjectFile({ x: 4, z: 9 })).toEqual({
      coordinates: { x: 4, z: 9, y: 0 },
      radius: 50,
    })
  })
})
