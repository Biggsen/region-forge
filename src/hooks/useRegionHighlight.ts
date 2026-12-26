import { useState, useCallback, useEffect } from 'react'
import type { HighlightMode, StructureType } from '../types'
import { DEFAULT_HIGHLIGHT_MODE } from '../utils/highlightModeUtils'
import { loadHighlightMode, saveHighlightMode } from '../utils/persistenceUtils'

export function useRegionHighlight() {
  const [highlightMode, setHighlightMode] = useState<HighlightMode>(() => loadHighlightMode(DEFAULT_HIGHLIGHT_MODE))

  useEffect(() => {
    saveHighlightMode(highlightMode)
  }, [highlightMode])

  const setStructureTypeVisible = useCallback((structureType: StructureType, visible: boolean) => {
    setHighlightMode(prev => ({
      ...prev,
      visibleStructureTypes: { ...prev.visibleStructureTypes, [structureType]: visible },
    }))
  }, [])

  const setHighlightedStructureType = useCallback((structureType: StructureType | null) => {
    setHighlightMode(prev => ({ ...prev, highlightedStructureType: structureType }))
  }, [])

  const toggleHighlightAll = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, highlightAll: !prev.highlightAll }))
  }, [])

  const toggleShowRegions = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showRegions: !prev.showRegions }))
  }, [])

  const toggleShowVillages = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showVillages: !prev.showVillages }))
  }, [])

  const toggleShowStructures = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showStructures: !prev.showStructures }))
  }, [])

  const toggleShowHearts = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showHearts: !prev.showHearts }))
  }, [])

  const toggleShowNerves = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showNerves: !prev.showNerves }))
  }, [])

  const toggleShowSouls = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showSouls: !prev.showSouls }))
  }, [])

  const toggleShowChallengeLevels = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showChallengeLevels: !prev.showChallengeLevels }))
  }, [])

  const toggleShowGrid = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showGrid: !prev.showGrid }))
  }, [])

  const toggleShowNames = useCallback(() => {
    setHighlightMode(prev => ({ ...prev, showNames: !prev.showNames }))
  }, [])

  return {
    highlightMode,
    setHighlightMode,
    setStructureTypeVisible,
    setHighlightedStructureType,
    toggleHighlightAll,
    toggleShowRegions,
    toggleShowVillages,
    toggleShowStructures,
    toggleShowHearts,
    toggleShowNerves,
    toggleShowSouls,
    toggleShowChallengeLevels,
    toggleShowGrid,
    toggleShowNames,
  }
}
