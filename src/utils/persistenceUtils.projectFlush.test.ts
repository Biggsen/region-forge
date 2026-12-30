import { afterEach, describe, expect, it } from 'vitest'
import {
  clearProjectSavedData,
  SPAWN_STORAGE_KEY,
  YAML_RELEASES_STORAGE_KEY,
} from './persistenceUtils'

describe('clearProjectSavedData', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('removes project session keys and leaves UI preferences', () => {
    localStorage.setItem(SPAWN_STORAGE_KEY, JSON.stringify({ x: 1, z: 2, y: 3, radius: 50 }))
    localStorage.setItem(YAML_RELEASES_STORAGE_KEY, JSON.stringify({ projectId: 'old', releases: [] }))
    localStorage.setItem('mc-region-maker-world-name', 'Old World')
    localStorage.setItem('mc-region-maker-world-seed', JSON.stringify({ seed: '123', dimension: 'nether' }))
    localStorage.setItem('mc-region-maker-export-settings', JSON.stringify({ includeVillages: true }))
    localStorage.setItem('mc-region-maker-image-details', JSON.stringify({ worldSize: 8 }))
    localStorage.setItem('mc-region-maker-regions', JSON.stringify([{ id: 'r1' }]))
    localStorage.setItem('mc-region-maker-map-state', JSON.stringify({ scale: 2 }))
    localStorage.setItem('mc-region-maker-active-tab', 'export')
    localStorage.setItem('mc-region-maker-region-fill-opacity', '0.4')

    clearProjectSavedData()

    expect(localStorage.getItem(SPAWN_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(YAML_RELEASES_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem('mc-region-maker-world-name')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-world-seed')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-export-settings')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-image-details')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-regions')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-map-state')).toBeNull()
    expect(localStorage.getItem('mc-region-maker-active-tab')).toBe('export')
    expect(localStorage.getItem('mc-region-maker-region-fill-opacity')).toBe('0.4')
  })
})
