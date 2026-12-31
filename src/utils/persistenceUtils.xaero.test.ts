import { afterEach, describe, expect, it } from 'vitest'
import {
  loadXaeroExportPreferences,
  saveXaeroExportPreferences,
  XAERO_EXPORT_SETTINGS_STORAGE_KEY,
} from './persistenceUtils'
import { defaultXaeroExportPreferences } from './xaeroWaypointExport'

describe('Xaero export preferences', () => {
  afterEach(() => {
    localStorage.removeItem(XAERO_EXPORT_SETTINGS_STORAGE_KEY)
  })

  it('returns defaults when nothing is stored', () => {
    expect(loadXaeroExportPreferences()).toEqual(defaultXaeroExportPreferences())
  })

  it('persists family selection and colours across loads', () => {
    const preferences = defaultXaeroExportPreferences()
    preferences.selectedFamilies.heart = false
    preferences.colors.village = 1
    saveXaeroExportPreferences(preferences)

    expect(loadXaeroExportPreferences()).toMatchObject({
      selectedFamilies: { heart: false, village: true },
      colors: { village: 1, heart: 4 },
    })
  })

  it('ignores invalid stored colours and keeps defaults for missing families', () => {
    localStorage.setItem(
      XAERO_EXPORT_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        selectedFamilies: { heart: false },
        colors: { heart: 99, village: 2 },
      })
    )

    const loaded = loadXaeroExportPreferences()
    expect(loaded.selectedFamilies.heart).toBe(false)
    expect(loaded.colors.heart).toBe(4)
    expect(loaded.colors.village).toBe(2)
    expect(loaded.selectedFamilies.nerve).toBe(true)
  })
})
