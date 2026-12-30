import { useState, useCallback, useEffect, useRef } from 'react'

const WORLD_SEED_STORAGE_KEY = 'mc-region-maker-world-seed'
const WORLD_TYPE_STORAGE_KEY = 'mc-region-maker-world-type'

export interface SeedInfo {
  seed?: string
  dimension?: 'overworld' | 'nether' | 'end'
}

export function useSeedInfo() {
  const [seedInfo, setSeedInfo] = useState<SeedInfo>({})
  const hydrationGenerationRef = useRef(0)

  // Load seed info from localStorage on mount and migrate worldType if needed
  useEffect(() => {
    const generation = hydrationGenerationRef.current
    try {
      const saved = localStorage.getItem(WORLD_SEED_STORAGE_KEY)
      let parsed: SeedInfo = {}
      if (saved) {
        parsed = JSON.parse(saved) || {}
      }
      
      // Migration: if dimension doesn't exist but worldType does, copy it
      if (!parsed.dimension) {
        const oldWorldType = localStorage.getItem(WORLD_TYPE_STORAGE_KEY)
        if (oldWorldType === 'overworld' || oldWorldType === 'nether') {
          parsed.dimension = oldWorldType as 'overworld' | 'nether'
          // Save the migrated data
          localStorage.setItem(WORLD_SEED_STORAGE_KEY, JSON.stringify(parsed))
          // Clear the old worldType from localStorage
          localStorage.removeItem(WORLD_TYPE_STORAGE_KEY)
        }
      }

      if (generation !== hydrationGenerationRef.current) return
      setSeedInfo(parsed)
    } catch (error) {
      console.warn('Failed to load seed info from localStorage:', error)
    }
  }, [])

  const persistSeedInfo = (info: SeedInfo) => {
    try {
      if (info.seed === undefined && info.dimension === undefined) {
        localStorage.removeItem(WORLD_SEED_STORAGE_KEY)
      } else {
        localStorage.setItem(WORLD_SEED_STORAGE_KEY, JSON.stringify(info))
      }
    } catch (error) {
      console.warn('Failed to save seed info to localStorage:', error)
    }
  }

  const updateSeedInfo = useCallback((info: Partial<SeedInfo>) => {
    setSeedInfo(prev => {
      const updated = { ...prev, ...info }
      persistSeedInfo(updated)
      return updated
    })
  }, [])

  const replaceSeedInfo = useCallback((info: SeedInfo) => {
    hydrationGenerationRef.current += 1
    const next: SeedInfo = {
      seed: info.seed,
      dimension: info.dimension,
    }
    persistSeedInfo(next)
    setSeedInfo(next)
  }, [])

  return {
    seedInfo,
    updateSeedInfo,
    replaceSeedInfo
  }
}

