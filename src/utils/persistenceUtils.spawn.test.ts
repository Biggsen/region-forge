import { afterEach, describe, expect, it } from 'vitest'
import { clearSavedData, SPAWN_STORAGE_KEY } from './persistenceUtils'

describe('clearSavedData spawn', () => {
  afterEach(() => {
    localStorage.removeItem(SPAWN_STORAGE_KEY)
  })

  it('removes persisted spawn coordinates', () => {
    localStorage.setItem(SPAWN_STORAGE_KEY, JSON.stringify({ x: 9, z: 8, y: 7, radius: 50 }))
    clearSavedData()
    expect(localStorage.getItem(SPAWN_STORAGE_KEY)).toBeNull()
  })
})
