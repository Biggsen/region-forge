import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_MODE } from './highlightModeUtils'
import { loadHighlightMode } from './persistenceUtils'

const HIGHLIGHT_MODE_KEY = 'mc-region-maker-highlight-mode'

describe('loadHighlightMode showStructures', () => {
  afterEach(() => {
    localStorage.removeItem(HIGHLIGHT_MODE_KEY)
  })

  it('copies showVillages when saved showStructures is absent', () => {
    localStorage.setItem(HIGHLIGHT_MODE_KEY, JSON.stringify({ showVillages: false }))
    expect(loadHighlightMode(DEFAULT_HIGHLIGHT_MODE).showStructures).toBe(false)
  })

  it('keeps an explicit showStructures value', () => {
    localStorage.setItem(
      HIGHLIGHT_MODE_KEY,
      JSON.stringify({ showVillages: false, showStructures: true })
    )
    expect(loadHighlightMode(DEFAULT_HIGHLIGHT_MODE).showStructures).toBe(true)
  })
})
