import { useState, useCallback, useEffect, useRef } from 'react'
import { Region, ChallengeLevel, StructureType, STRUCTURE_TYPES, type AmpKind } from '../types'
import { DEFAULT_EDIT_MODE, editModeForMove, editModeForSplit } from '../utils/editModeUtils'
import { useRegionHighlight } from './useRegionHighlight'
import { useRegionEditMode } from './useRegionEditMode'
import { useRegionDrawing } from './useRegionDrawing'
import { generateId, generateRegionYAML, moveRegionPoints, calculateRegionCenter, warpRegionPoints, resizeRegionPoints, doublePolygonVertices, halvePolygonVertices, simplifyPolygonVertices, splitPolygon, findClosestPointOnPolygonEdge } from '../utils/polygonUtils'
import { saveRegions, loadRegions, saveSelectedRegion, loadSelectedRegion, migrateRegionsForLegacyStructureIds } from '../utils/persistenceUtils'
import { applyActivationAssignments, applyClueUpdates, applyStructureAssignments, clearLocationCluesForStructure, regionWithCluesCleared, withAnchorPoint, type ActivationAssignment, type ClueUpdate, type StructureAssignment } from '../utils/ampActivationUtils'
import { parseVillageCSV, createVillageSubregion, createStructureSubregion, findParentRegion, ANCIENT_CITY_IMPORT_Y, OCEAN_MONUMENT_IMPORT_Y, buildManualStructureSubregion, parseRegionHeartImportRows, parseRegionNerveImportRows, parseRegionSoulImportRows, collectTakenRegionSlugs, collectUsedBastionPiglinNames, subregionRenameRejected } from '../utils/villageUtils'
import { parseStructureCSV } from '../utils/structureCsv'
import { applyStructureLocatorUpdate, validateStructureBoundary } from '../utils/structureBoundary'
import { generateVillageNameByWorldType } from '../utils/nameGenerator'
import { isStructureTypeAllowed } from '../utils/structureCompatibility'

type ImportVillagesOptions = {
  preserveExistingNames?: boolean
}

export function useRegions(dimension: 'overworld' | 'nether' | 'end' = 'overworld') {
  const [regions, setRegions] = useState<Region[]>([])
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isolatedRegionId, setIsolatedRegionId] = useState<string | null>(null)
  const hydrationGenerationRef = useRef(0)

  const highlight = useRegionHighlight()
  const editModeApi = useRegionEditMode()
  const { editMode, setEditMode } = editModeApi

  // Load saved data on mount
  useEffect(() => {
    const generation = hydrationGenerationRef.current
    const savedRegions = loadRegions()
    const savedSelectedRegion = loadSelectedRegion()
    
    // Migrate old challenge level names to new difficulty band names
    const migrateChallengLevel = (level?: string): ChallengeLevel => {
      const oldToNew: Record<string, ChallengeLevel> = {
        'Vanilla': 'easy',
        'Bronze': 'normal',
        'Silver': 'hard',
        'Gold': 'severe',
        'Platinum': 'deadly'
      }
      if (!level) return 'easy'
      return oldToNew[level] || (level as ChallengeLevel)
    }

    // Migrate existing regions to include centerPoint, challengeLevel, hasSpawn, isWater, originalPoints, scaleFactor, and labelPosition
    const migratedRegions = savedRegions.map(region => ({
      ...region,
      centerPoint: region.centerPoint || null,
      nervePoint: region.nervePoint ?? null,
      soulPoint: region.soulPoint ?? null,
      challengeLevel: migrateChallengLevel(region.challengeLevel),
      hasSpawn: region.hasSpawn || false,
      isWater: region.isWater ?? false,
      originalPoints: region.originalPoints || region.points, // Use current points as original if not set
      scaleFactor: region.scaleFactor || 1.0, // Default to 100% scale
      labelPosition: region.labelPosition ?? null
    }))

    if (generation !== hydrationGenerationRef.current) {
      setIsInitialized(true)
      return
    }
    
    setRegions(migratedRegions)
    setSelectedRegionId(savedSelectedRegion)
    setIsInitialized(true)
  }, [])

  // Save regions whenever they change (but not during initial load)
  useEffect(() => {
    if (isInitialized) {
      saveRegions(regions)
    }
  }, [regions, isInitialized])

  // Save selected region whenever it changes (but not during initial load)
  useEffect(() => {
    if (isInitialized) {
      saveSelectedRegion(selectedRegionId)
    }
  }, [selectedRegionId, isInitialized])

  const addRegion = useCallback((region: Omit<Region, 'id'>) => {
    // Check for duplicate names (case-insensitive)
    const trimmedName = region.name.trim()
    const isDuplicate = regions.some(r => r.name.trim().toLowerCase() === trimmedName.toLowerCase())
    
    if (isDuplicate) {
      return false // Return false if duplicate name exists
    }
    
    const newRegion: Region = {
      ...region,
      name: trimmedName,
      id: generateId(),
      originalPoints: region.points, // Store original points for resizing
      scaleFactor: region.scaleFactor || 1.0 // Default to 100% scale
    }
    setRegions(prev => [...prev, newRegion])
    setSelectedRegionId(newRegion.id)
    return true // Return true on success
  }, [regions])

  const drawing = useRegionDrawing({
    onAddRegion: addRegion,
    onExitEditMode: editModeApi.stopEditMode
  })
  const { drawingRegion, freehandEnabled, setFreehandEnabled, startDrawingRegion, addPointToDrawing, finishDrawingRegion, cancelDrawingRegion } = drawing

  const updateRegion = useCallback((id: string, updates: Partial<Region>) => {
    // Check for duplicate names if name is being updated (case-insensitive)
    if (updates.name !== undefined) {
      const trimmedName = updates.name.trim()
      const isDuplicate = regions.some(r => 
        r.id !== id && r.name.trim().toLowerCase() === trimmedName.toLowerCase()
      )
      
      if (isDuplicate) {
        return false // Return false if duplicate name exists
      }
      
      updates.name = trimmedName
    }
    
    setRegions(prev => prev.map(region => {
      if (region.id !== id) return region
      const next = { ...region, ...updates }
      if (updates.name !== undefined && updates.name !== region.name) return regionWithCluesCleared(next)
      return next
    }))
    return true // Return true on success
  }, [regions])

  const deleteRegion = useCallback((id: string) => {
    setRegions(prev => prev.filter(region => region.id !== id))
    if (selectedRegionId === id) {
      setSelectedRegionId(null)
    }
    if (isolatedRegionId === id) {
      setIsolatedRegionId(null)
    }
    if (editMode.editingRegionId === id) {
      setEditMode(DEFAULT_EDIT_MODE)
    }
  }, [selectedRegionId, editMode.editingRegionId, isolatedRegionId, setEditMode])

  const getSelectedRegion = useCallback(() => {
    return regions.find(region => region.id === selectedRegionId) || null
  }, [regions, selectedRegionId])

  const getRegionYAML = useCallback((regionId: string, includeVillages: boolean = true) => {
    const region = regions.find(r => r.id === regionId)
    return region ? generateRegionYAML(region, includeVillages, true, true, true, true, dimension) : ''
  }, [regions, dimension])

  const replaceRegions = useCallback((newRegions: Region[]) => {
    hydrationGenerationRef.current += 1
    setRegions(migrateRegionsForLegacyStructureIds(newRegions))
    setIsInitialized(true)
  }, [])

  const startEditMode = useCallback((regionId: string) => {
    editModeApi.startEditMode(regionId)
    setSelectedRegionId(regionId)
  }, [editModeApi])

  const updatePointPosition = useCallback((regionId: string, pointIndex: number, x: number, z: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        const newPoints = [...region.points]
        newPoints[pointIndex] = { x, z }
        return { ...region, points: newPoints }
      }
      return region
    }))
  }, [])

  const addPointToRegion = useCallback((regionId: string, pointIndex: number, x: number, z: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        const newPoints = [...region.points]
        newPoints.splice(pointIndex, 0, { x, z })
        return { ...region, points: newPoints }
      }
      return region
    }))
  }, [])

  const removePointFromRegion = useCallback((regionId: string, pointIndex: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        const newPoints = [...region.points]
        newPoints.splice(pointIndex, 1)
        // Ensure we have at least 3 points for a valid polygon
        if (newPoints.length >= 3) {
          return { ...region, points: newPoints }
        }
        // If less than 3 points, don't update (prevent invalid polygon)
        return region
      }
      return region
    }))
  }, [])

  const warpRegion = useCallback((regionId: string, centerX: number, centerZ: number, radius: number, strength: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        const newPoints = warpRegionPoints(region.points, centerX, centerZ, radius, strength)
        return { ...region, points: newPoints }
      }
      return region
    }))
  }, [])

  const resizeRegion = useCallback((regionId: string, scaleFactor: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        // Calculate relative scale change from current scale factor
        const currentScaleFactor = region.scaleFactor || 1.0
        const relativeScaleFactor = scaleFactor / currentScaleFactor
        
        // Use current points for scaling to maintain current position
        const pointsToScale = region.points
        const center = calculateRegionCenter(region)
        const newPoints = resizeRegionPoints(pointsToScale, center.x, center.z, relativeScaleFactor)
        return { ...region, points: newPoints, scaleFactor }
      }
      return region
    }))
  }, [])

  const doubleRegionVertices = useCallback((regionId: string) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        return { ...region, points: doublePolygonVertices(region.points) }
      }
      return region
    }))
  }, [])

  const halveRegionVertices = useCallback((regionId: string) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        return { ...region, points: halvePolygonVertices(region.points) }
      }
      return region
    }))
  }, [])

  const simplifyRegionVertices = useCallback((regionId: string, tolerance: number) => {
    setRegions(prev => prev.map(region => {
      if (region.id === regionId) {
        return { ...region, points: simplifyPolygonVertices(region.points, tolerance) }
      }
      return region
    }))
  }, [])

  // Move region functions
  const startMoveRegion = useCallback((regionId: string, startX: number, startZ: number) => {
    const region = regions.find(r => r.id === regionId)
    if (!region) return
    setEditMode(editModeForMove(regionId, startX, startZ, [...region.points]))
    setSelectedRegionId(regionId)
  }, [regions])

  const updateMoveRegion = useCallback((currentX: number, currentZ: number) => {
    if (!editMode.isMovingRegion || !editMode.movingRegionId || !editMode.moveStartPosition || !editMode.originalRegionPoints) return

    const offsetX = currentX - editMode.moveStartPosition.x
    const offsetZ = currentZ - editMode.moveStartPosition.z

    setRegions(prev => prev.map(region => {
      if (region.id === editMode.movingRegionId) {
        // Use original points for preview, not the current modified points
        const newPoints = moveRegionPoints(editMode.originalRegionPoints!, offsetX, offsetZ)
        return { ...region, points: newPoints }
      }
      return region
    }))
  }, [editMode.isMovingRegion, editMode.movingRegionId, editMode.moveStartPosition, editMode.originalRegionPoints])

  const moveRegionToPosition = useCallback((regionId: string, targetX: number, targetZ: number) => {
    const region = regions.find(r => r.id === regionId)
    if (!region) return

    // Calculate the current center of the region
    const currentCenter = calculateRegionCenter(region)
    
    // Calculate the offset needed to move the center to the target position
    const offsetX = targetX - currentCenter.x
    const offsetZ = targetZ - currentCenter.z

    setRegions(prev => prev.map(r => {
      if (r.id === regionId) {
        const newPoints = moveRegionPoints(r.points, offsetX, offsetZ)
        return { ...r, points: newPoints }
      }
      return r
    }))
  }, [regions])

  const finishMoveRegion = editModeApi.finishMoveRegion

  const cancelMoveRegion = useCallback(() => {
    if (!editMode.movingRegionId || !editMode.originalRegionPoints) return
    setRegions(prev => prev.map(region => {
      if (region.id === editMode.movingRegionId) {
        return { ...region, points: [...editMode.originalRegionPoints!] }
      }
      return region
    }))
    editModeApi.finishMoveRegion()
  }, [editMode.movingRegionId, editMode.originalRegionPoints, editModeApi])

  const { highlightMode, pingedSubregionId, pingStructure, setStructureTypeVisible, setAllStructureTypesVisible, setHighlightedStructureType, toggleHighlightAll, toggleShowRegions, toggleShowVillages, toggleShowStructures, toggleShowHearts, toggleShowNerves, toggleShowSouls, toggleShowChallengeLevels, toggleShowGrid, toggleShowNames } = highlight
  const stopEditMode = editModeApi.stopEditMode
  const startDraggingPoint = editModeApi.startDraggingPoint
  const stopDraggingPoint = editModeApi.stopDraggingPoint

  const importVillagesFromCSV = useCallback((csvContent: string, options: ImportVillagesOptions = {}) => {
    try {
      const { preserveExistingNames = false } = options
      const villages = parseVillageCSV(csvContent)
      const results = {
        added: 0,
        skipped: 0,
        orphaned: 0,
        orphanedVillages: [] as { x: number; z: number; y?: number; details: string; type: string }[]
      }
      
      // Track existing village names to ensure uniqueness
      const existingVillageNames = new Set<string>()
      const existingVillagesByRegion = new Map<string, Region['subregions']>()
      const existingVillageCursorByRegion = new Map<string, number>()
      if (preserveExistingNames) {
        regions.forEach(region => {
          const villagesInRegion = (region.subregions || []).filter(sub => sub.type === 'village')
          existingVillagesByRegion.set(region.id, villagesInRegion)
        })
      }
      
      // Clear existing villages first
      setRegions(prev => prev.map(region => ({
        ...region,
        subregions: (region.subregions || []).filter(sub => sub.type !== 'village')
      })))
      
      villages.forEach((village, index) => {
        const parentRegion = findParentRegion(village, regions)
        
        if (parentRegion) {
          let subregion = createVillageSubregion(village, index, parentRegion.id, existingVillageNames, dimension)
          if (preserveExistingNames) {
            const existingVillagesInRegion = existingVillagesByRegion.get(parentRegion.id) || []
            const cursor = existingVillageCursorByRegion.get(parentRegion.id) || 0
            const existingVillage = existingVillagesInRegion[cursor]
            if (existingVillage) {
              subregion = {
                ...subregion,
                id: existingVillage.id,
                name: existingVillage.name,
                ...(existingVillage.height !== undefined ? { height: existingVillage.height } : {})
              }
            }
            existingVillageCursorByRegion.set(parentRegion.id, cursor + 1)
          }
          
          // Add the new village name to our tracking set
          existingVillageNames.add(subregion.name)
          
          setRegions(prev => prev.map(region => 
            region.id === parentRegion.id 
              ? { 
                  ...region, 
                  subregions: [...(region.subregions || []), subregion] 
                }
              : region
          ))
          results.added++
        } else {
          results.orphaned++
          results.orphanedVillages.push({
            x: village.x,
            z: village.z,
            ...(village.y !== undefined ? { y: village.y } : {}),
            details: village.details,
            type: village.type
          })
        }
      })
      
      return results
    } catch (error) {
      console.error('Failed to import villages:', error)
      throw new Error('Failed to parse village CSV data')
    }
  }, [regions, dimension])

  const importStructuresFromCSV = useCallback((csvContent: string, structureType: StructureType) => {
    if (!isStructureTypeAllowed(dimension, structureType)) {
      throw new Error(`Structure type ${structureType} is not available in this dimension`)
    }
    try {
      const parsed = parseStructureCSV(csvContent)
      const rows = parsed.rows
      const results = {
        added: 0,
        orphaned: 0,
        rejected: parsed.rejected.length,
        rejectedRows: parsed.rejected,
        orphanedVillages: [] as { x: number; z: number; y?: number; details: string; type: string }[],
        suffixed: [] as { name: string; regionName: string; structureType: StructureType }[],
        cancelled: false
      }
      const removedIds = new Set<string>()
      for (const region of regions) {
        for (const sub of region.subregions ?? []) {
          if (sub.type === 'structure' && sub.structureType === structureType) removedIds.add(sub.id)
        }
      }
      const clearedAssignments: StructureAssignment[] = []
      for (const region of regions) {
        const activations: { kind: AmpKind; structureId?: string }[] = [
          { kind: 'heart', structureId: region.heartActivation?.structureId },
          { kind: 'nerve', structureId: region.nerveActivation?.structureId },
          { kind: 'soul', structureId: region.soulActivation?.structureId }
        ]
        for (const activation of activations) {
          if (activation.structureId && removedIds.has(activation.structureId)) {
            clearedAssignments.push({ regionId: region.id, kind: activation.kind, structureId: null })
          }
        }
      }
      if (clearedAssignments.length > 0) {
        const count = clearedAssignments.length
        const assignments = count === 1
          ? '1 AMP structure assignment and its associated location clue'
          : `${count} AMP structure assignments and their associated location clues`
        const confirmed = confirm(
          `Re-importing these structures will clear ${assignments}. Activation items and activation clues will be preserved.`
        )
        if (!confirmed) return { ...results, cancelled: true }
      }
      const takenSlugs = collectTakenRegionSlugs(regions, { structureType })
      const usedPiglinNames = collectUsedBastionPiglinNames(regions, { structureType })

      setRegions(prev => {
        const stripped = prev.map(region => ({
          ...region,
          subregions: (region.subregions || []).filter(
            sub => !(sub.type === 'structure' && sub.structureType === structureType)
          )
        }))
        return clearedAssignments.length === 0 ? stripped : applyStructureAssignments(stripped, clearedAssignments)
      })

      rows.forEach((row, index) => {
        const parentRegion = findParentRegion(row, regions)
        if (parentRegion) {
          const subregion = createStructureSubregion(row, index, structureType, parentRegion.id, takenSlugs, usedPiglinNames)
          if (subregion.nameNeedsReview) {
            results.suffixed.push({
              name: subregion.name,
              regionName: parentRegion.name,
              structureType
            })
          }
          setRegions(prev => prev.map(region =>
            region.id === parentRegion.id
              ? { ...region, subregions: [...(region.subregions || []), subregion] }
              : region
          ))
          results.added++
        } else {
          results.orphaned++
          const orphanY =
            structureType === STRUCTURE_TYPES.ANCIENT_CITY
              ? ANCIENT_CITY_IMPORT_Y
              : structureType === STRUCTURE_TYPES.OCEAN_MONUMENT
                ? OCEAN_MONUMENT_IMPORT_Y
                : row.y
          results.orphanedVillages.push({
            x: row.x,
            z: row.z,
            ...(orphanY !== undefined ? { y: orphanY } : {}),
            details: row.details,
            type: structureType
          })
        }
      })

      setStructureTypeVisible(structureType, true)
      return results
    } catch (error) {
      console.error('Failed to import structures:', error)
      throw new Error(`Failed to parse structure CSV data for ${structureType}`)
    }
  }, [regions, dimension, setStructureTypeVisible])

  const importHeartsFromCSV = useCallback((csvContent: string) => {
    const rows = parseRegionHeartImportRows(csvContent)
    const results = { heartRows: rows.length, regionsUpdated: 0, orphaned: 0 }
    if (rows.length === 0) {
      return results
    }
    const regionsSnapshot = regions
    const updates = new Map<string, { x: number; z: number; y?: number }>()
    for (const row of rows) {
      const parent = findParentRegion(row, regionsSnapshot)
      if (!parent) {
        results.orphaned++
        continue
      }
      const cp: { x: number; z: number; y?: number } = { x: row.x, z: row.z }
      if (row.y !== undefined && !Number.isNaN(row.y)) {
        cp.y = row.y
      }
      updates.set(parent.id, cp)
    }
    results.regionsUpdated = updates.size
    setRegions(prev =>
      prev.map(r => {
        const cp = updates.get(r.id)
        return cp ? withAnchorPoint(r, 'heart', cp) : r
      })
    )
    return results
  }, [regions])

  const importNervesFromCSV = useCallback((csvContent: string) => {
    const rows = parseRegionNerveImportRows(csvContent)
    const results = { nerveRows: rows.length, regionsUpdated: 0, orphaned: 0 }
    if (rows.length === 0) {
      return results
    }
    const regionsSnapshot = regions
    const updates = new Map<string, { x: number; z: number; y?: number }>()
    for (const row of rows) {
      const parent = findParentRegion(row, regionsSnapshot)
      if (!parent) {
        results.orphaned++
        continue
      }
      const np: { x: number; z: number; y?: number } = { x: row.x, z: row.z }
      if (row.y !== undefined && !Number.isNaN(row.y)) {
        np.y = row.y
      }
      updates.set(parent.id, np)
    }
    results.regionsUpdated = updates.size
    setRegions(prev =>
      prev.map(r => {
        const np = updates.get(r.id)
        return np ? withAnchorPoint(r, 'nerve', np) : r
      })
    )
    return results
  }, [regions])

  const importSoulsFromCSV = useCallback((csvContent: string) => {
    const rows = parseRegionSoulImportRows(csvContent)
    const results = { soulRows: rows.length, regionsUpdated: 0, orphaned: 0 }
    if (rows.length === 0) {
      return results
    }
    const regionsSnapshot = regions
    const updates = new Map<string, { x: number; z: number; y?: number }>()
    for (const row of rows) {
      const parent = findParentRegion(row, regionsSnapshot)
      if (!parent) {
        results.orphaned++
        continue
      }
      const sp: { x: number; z: number; y?: number } = { x: row.x, z: row.z }
      if (row.y !== undefined && !Number.isNaN(row.y)) {
        sp.y = row.y
      }
      updates.set(parent.id, sp)
    }
    results.regionsUpdated = updates.size
    setRegions(prev =>
      prev.map(r => {
        const sp = updates.get(r.id)
        return sp ? withAnchorPoint(r, 'soul', sp) : r
      })
    )
    return results
  }, [regions])

  const addManualStructureSubregion = useCallback(
    (
      regionId: string,
      payload: {
        structureType: StructureType
        x: number
        z: number
        y: number
        name?: string
      }
    ): boolean => {
      if (!isStructureTypeAllowed(dimension, payload.structureType)) return false
      let added = false
      setRegions(prev => {
        const region = prev.find(r => r.id === regionId)
        if (!region) return prev
        added = true
        const takenSlugs = collectTakenRegionSlugs(prev)
        const usedPiglinNames = collectUsedBastionPiglinNames(prev)
        const sub = buildManualStructureSubregion({
          structureType: payload.structureType,
          x: payload.x,
          z: payload.z,
          y: payload.y,
          parentRegionId: regionId,
          takenSlugs,
          usedPiglinNames,
          subregionId: `structure_${payload.structureType}_${generateId()}`,
          name: payload.name,
        })
        return prev.map(r =>
          r.id === regionId ? { ...r, subregions: [...(r.subregions || []), sub] } : r
        )
      })
      return added
    },
    [dimension]
  )

  const removeSubregionFromRegion = useCallback((regionId: string, subregionId: string) => {
    setRegions(prev => clearLocationCluesForStructure(
      prev.map(region =>
        region.id === regionId
          ? {
              ...region,
              subregions: (region.subregions || []).filter(sub => sub.id !== subregionId)
            }
          : region
      ),
      subregionId
    ))
  }, [])

  const updateSubregionName = useCallback((regionId: string, subregionId: string, newName: string): boolean => {
    const trimmedName = newName.trim()
    const takenSlugs = collectTakenRegionSlugs(regions, { subregionId })
    if (subregionRenameRejected(trimmedName, takenSlugs)) return false

    setRegions(prev => {
      let nameChanged = false
      const renamed = prev.map(region =>
        region.id === regionId
          ? {
              ...region,
              subregions: (region.subregions || []).map(sub => {
                if (sub.id !== subregionId) return sub
                if (sub.name.trim() !== trimmedName) nameChanged = true
                const next = { ...sub, name: trimmedName }
                delete next.nameNeedsReview
                return next
              })
            }
          : region
      )
      return nameChanged ? clearLocationCluesForStructure(renamed, subregionId) : renamed
    })
    return true
  }, [regions])

  const updateStructureSubregionY = useCallback((regionId: string, subregionId: string, y: number | undefined) => {
    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub =>
              sub.id === subregionId && sub.type === 'structure'
                ? applyStructureLocatorUpdate(sub, { y })
                : sub
            )
          }
        : region
    ))
  }, [])

  const updateStructureSubregionX = useCallback((regionId: string, subregionId: string, x: number) => {
    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub =>
              sub.id === subregionId && sub.type === 'structure'
                ? applyStructureLocatorUpdate(sub, { x })
                : sub
            )
          }
        : region
    ))
  }, [])

  const updateStructureSubregionZ = useCallback((regionId: string, subregionId: string, z: number) => {
    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub =>
              sub.id === subregionId && sub.type === 'structure'
                ? applyStructureLocatorUpdate(sub, { z })
                : sub
            )
          }
        : region
    ))
  }, [])

  const updateStructureBoundary = useCallback((
    regionId: string,
    subregionId: string,
    update: {
      x: number
      z: number
      y?: number
      boundaryPoints: { x: number; z: number }[]
      boundaryMinY: number
      boundaryMaxY: number
    }
  ): boolean => {
    const validated = validateStructureBoundary(update.boundaryPoints, update.boundaryMinY, update.boundaryMaxY)
    if (!validated.ok) return false
    if (!Number.isInteger(update.x) || !Number.isInteger(update.z)) return false
    if (update.y !== undefined && !Number.isInteger(update.y)) return false

    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub => {
              if (sub.id !== subregionId || sub.type !== 'structure') return sub
              const next = {
                ...sub,
                x: update.x,
                z: update.z,
                boundaryPoints: validated.boundary.points,
                boundaryMinY: validated.boundary.minY,
                boundaryMaxY: validated.boundary.maxY
              }
              if (update.y === undefined) {
                delete next.y
              } else {
                next.y = update.y
              }
              return next
            })
          }
        : region
    ))
    return true
  }, [])

  const updateVillageSubregionY = useCallback((regionId: string, subregionId: string, y: number | undefined) => {
    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub =>
              sub.id === subregionId && sub.type === 'village'
                ? { ...sub, y }
                : sub
            )
          }
        : region
    ))
  }, [])

  const updateVillageSubregionHeight = useCallback((regionId: string, subregionId: string, height: number | undefined) => {
    setRegions(prev => prev.map(region =>
      region.id === regionId
        ? {
            ...region,
            subregions: (region.subregions || []).map(sub =>
              sub.id === subregionId && sub.type === 'village'
                ? { ...sub, height }
                : sub
            )
          }
        : region
    ))
  }, [])

  const regenerateVillageNames = useCallback(() => {
    setRegions(prev => {
      // Track existing village names to ensure uniqueness
      const existingVillageNames = new Set<string>()
      
      return prev.map(region => {
        if (region.subregions && region.subregions.length > 0) {
          return {
            ...region,
            subregions: region.subregions.map(subregion => {
              if (subregion.type === 'village') {
                // Generate a unique name for this village
                let newName = generateVillageNameByWorldType(dimension)
                let attempts = 0
                const maxAttempts = 100
                
                // Keep generating names until we find a unique one
                while (existingVillageNames.has(newName) && attempts < maxAttempts) {
                  newName = generateVillageNameByWorldType(dimension)
                  attempts++
                }
                
                // If we still have a duplicate after max attempts, append a number
                if (existingVillageNames.has(newName)) {
                  let counter = 1
                  let baseName = newName
                  while (existingVillageNames.has(newName) && counter < 1000) {
                    newName = `${baseName} ${counter}`
                    counter++
                  }
                }
                
                // Add the new name to our tracking set
                existingVillageNames.add(newName)
                
                return {
                  ...subregion,
                  name: newName
                }
              }
              return subregion
            })
          }
        }
        return region
      })
    })
  }, [])

  const setAmpActivations = useCallback((assignments: ActivationAssignment[]) => {
    setRegions(prev => applyActivationAssignments(prev, assignments))
  }, [])

  const setAmpStructures = useCallback((assignments: StructureAssignment[]) => {
    setRegions(prev => applyStructureAssignments(prev, assignments))
  }, [])

  const setAmpClues = useCallback((updates: ClueUpdate[]) => {
    setRegions(prev => applyClueUpdates(prev, updates))
  }, [])

  const setCustomCenterPoint = useCallback((regionId: string, centerPoint: { x: number; z: number; y?: number } | null) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId) return region
        if (centerPoint === null) return withAnchorPoint(region, 'heart', null)
        const prevHeart = region.centerPoint
        const next: { x: number; z: number; y?: number } = {
          x: centerPoint.x,
          z: centerPoint.z
        }
        if (centerPoint.y !== undefined) {
          next.y = centerPoint.y
        } else if (prevHeart?.y !== undefined) {
          next.y = prevHeart.y
        }
        return withAnchorPoint(region, 'heart', next)
      })
    )
  }, [])

  const updateRegionHeartX = useCallback((regionId: string, _subregionId: string, x: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.centerPoint
          ? { ...region, centerPoint: { ...region.centerPoint, x } }
          : region
      )
    )
  }, [])

  const updateRegionHeartZ = useCallback((regionId: string, _subregionId: string, z: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.centerPoint
          ? { ...region, centerPoint: { ...region.centerPoint, z } }
          : region
      )
    )
  }, [])

  const updateRegionHeartY = useCallback((regionId: string, _subregionId: string, y: number | undefined) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId || !region.centerPoint) return region
        const { y: _drop, ...rest } = region.centerPoint
        const centerPoint = y === undefined ? rest : { ...rest, y }
        return { ...region, centerPoint }
      })
    )
  }, [])

  const setCustomNervePoint = useCallback((regionId: string, nervePoint: { x: number; z: number; y?: number } | null) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId) return region
        if (nervePoint === null) return withAnchorPoint(region, 'nerve', null)
        const prevNerve = region.nervePoint
        const next: { x: number; z: number; y?: number } = {
          x: nervePoint.x,
          z: nervePoint.z
        }
        if (nervePoint.y !== undefined) {
          next.y = nervePoint.y
        } else if (prevNerve?.y !== undefined) {
          next.y = prevNerve.y
        }
        return withAnchorPoint(region, 'nerve', next)
      })
    )
  }, [])

  const updateRegionNerveX = useCallback((regionId: string, _subregionId: string, x: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.nervePoint
          ? { ...region, nervePoint: { ...region.nervePoint, x } }
          : region
      )
    )
  }, [])

  const updateRegionNerveZ = useCallback((regionId: string, _subregionId: string, z: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.nervePoint
          ? { ...region, nervePoint: { ...region.nervePoint, z } }
          : region
      )
    )
  }, [])

  const updateRegionNerveY = useCallback((regionId: string, _subregionId: string, y: number | undefined) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId || !region.nervePoint) return region
        const { y: _drop, ...rest } = region.nervePoint
        const nervePoint = y === undefined ? rest : { ...rest, y }
        return { ...region, nervePoint }
      })
    )
  }, [])

  const setCustomSoulPoint = useCallback((regionId: string, soulPoint: { x: number; z: number; y?: number } | null) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId) return region
        if (soulPoint === null) return withAnchorPoint(region, 'soul', null)
        const prevSoul = region.soulPoint
        const next: { x: number; z: number; y?: number } = {
          x: soulPoint.x,
          z: soulPoint.z
        }
        if (soulPoint.y !== undefined) {
          next.y = soulPoint.y
        } else if (prevSoul?.y !== undefined) {
          next.y = prevSoul.y
        }
        return withAnchorPoint(region, 'soul', next)
      })
    )
  }, [])

  const updateRegionSoulX = useCallback((regionId: string, _subregionId: string, x: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.soulPoint
          ? { ...region, soulPoint: { ...region.soulPoint, x } }
          : region
      )
    )
  }, [])

  const updateRegionSoulZ = useCallback((regionId: string, _subregionId: string, z: number) => {
    setRegions(prev =>
      prev.map(region =>
        region.id === regionId && region.soulPoint
          ? { ...region, soulPoint: { ...region.soulPoint, z } }
          : region
      )
    )
  }, [])

  const updateRegionSoulY = useCallback((regionId: string, _subregionId: string, y: number | undefined) => {
    setRegions(prev =>
      prev.map(region => {
        if (region.id !== regionId || !region.soulPoint) return region
        const { y: _drop, ...rest } = region.soulPoint
        const soulPoint = y === undefined ? rest : { ...rest, y }
        return { ...region, soulPoint }
      })
    )
  }, [])

  // Split region functions
  const startSplitRegion = useCallback((regionId: string) => {
    setEditMode(editModeForSplit(regionId))
    setSelectedRegionId(regionId)
  }, [])

  const addSplitPoint = useCallback((x: number, z: number) => {
    if (!editMode.isSplittingRegion || !editMode.splittingRegionId) return
    const region = regions.find(r => r.id === editMode.splittingRegionId)
    if (!region) return
    const closestPoint = findClosestPointOnPolygonEdge({ x, z }, region.points)
    editModeApi.addSplitPoint(closestPoint)
  }, [editMode.isSplittingRegion, editMode.splittingRegionId, regions, editModeApi])

  const finishSplitRegion = useCallback(() => {
    if (!editMode.isSplittingRegion || !editMode.splittingRegionId || editMode.splitPoints.length !== 2) return

    const region = regions.find(r => r.id === editMode.splittingRegionId)
    if (!region) return

    const [leftPoints, rightPoints] = splitPolygon(region.points, editMode.splitPoints[0], editMode.splitPoints[1])
    
    if (leftPoints.length >= 3 && rightPoints.length >= 3) {
      // Create two new regions
      const leftRegion: Region = {
        ...region,
        id: generateId(),
        name: `${region.name} (Left)`,
        points: leftPoints,
        originalPoints: leftPoints,
        scaleFactor: 1.0
      }
      
      const rightRegion: Region = {
        ...region,
        id: generateId(),
        name: `${region.name} (Right)`,
        points: rightPoints,
        originalPoints: rightPoints,
        scaleFactor: 1.0
      }

      // Replace the original region with the two new ones
      setRegions(prev => prev.map(r => 
        r.id === editMode.splittingRegionId ? leftRegion : r
      ).concat(rightRegion))
      
      setSelectedRegionId(leftRegion.id)
    }

    setEditMode(DEFAULT_EDIT_MODE)
  }, [editMode, regions])

  const cancelSplitRegion = editModeApi.cancelSplitRegion

  const randomizeChallengeLevels = useCallback(() => {
    // Find regions with spawn and exclude them from randomization
    // Also exclude disabled regions - they keep their current level
    const spawnRegions = regions.filter(region => region.hasSpawn && !region.disabled)
    const regionsToRandomize = regions.filter(region => !region.hasSpawn && !region.disabled)
    
    // Define the balanced distribution
    const distribution = {
      deadly: 2,
      severe: 4,
      hard: 6,
      normal: 8,
      easy: Math.max(0, regionsToRandomize.length - 20) // Rest go to easy
    }
    
    // Create array of challenge levels based on distribution
    const challengeLevels: ChallengeLevel[] = []
    Object.entries(distribution).forEach(([level, count]) => {
      for (let i = 0; i < count; i++) {
        challengeLevels.push(level as ChallengeLevel)
      }
    })
    
    // Shuffle the array
    const shuffledLevels = [...challengeLevels].sort(() => Math.random() - 0.5)
    
    // Apply challenge levels to non-spawn regions
    regionsToRandomize.forEach((region, index) => {
      const challengeLevel = shuffledLevels[index] || 'easy'
      updateRegion(region.id, { challengeLevel })
    })
    
    // Ensure spawn regions are always easy
    spawnRegions.forEach(region => {
      updateRegion(region.id, { challengeLevel: 'easy' })
    })
  }, [regions, updateRegion])

  return {
    regions,
    selectedRegionId,
    hoveredRegionId,
    drawingRegion,
    freehandEnabled,
    editMode,
    highlightMode,
    isolatedRegionId,
    setIsolatedRegionId,
    addRegion,
    updateRegion,
    deleteRegion,
    setSelectedRegionId,
    setHoveredRegionId,
    replaceRegions,
    startDrawingRegion,
    addPointToDrawing,
    finishDrawingRegion,
    cancelDrawingRegion,
    setFreehandEnabled,
    getSelectedRegion,
    getRegionYAML,
    startEditMode,
    stopEditMode,
    startDraggingPoint,
    stopDraggingPoint,
    updatePointPosition,
    addPointToRegion,
    removePointFromRegion,
    startMoveRegion,
    updateMoveRegion,
    moveRegionToPosition,
    finishMoveRegion,
    cancelMoveRegion,
    pingedSubregionId,
    pingStructure,
    setStructureTypeVisible,
    setAllStructureTypesVisible,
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
    importVillagesFromCSV,
    importStructuresFromCSV,
    importHeartsFromCSV,
    importNervesFromCSV,
    importSoulsFromCSV,
    addManualStructureSubregion,
    removeSubregionFromRegion,
    updateSubregionName,
    updateStructureSubregionY,
    updateStructureSubregionX,
    updateStructureSubregionZ,
    updateStructureBoundary,
    updateVillageSubregionY,
    updateVillageSubregionHeight,
    regenerateVillageNames,
    setAmpActivations,
    setAmpStructures,
    setAmpClues,
    setCustomCenterPoint,
    setCustomNervePoint,
    setCustomSoulPoint,
    updateRegionHeartX,
    updateRegionHeartY,
    updateRegionHeartZ,
    updateRegionNerveX,
    updateRegionNerveY,
    updateRegionNerveZ,
    updateRegionSoulX,
    updateRegionSoulY,
    updateRegionSoulZ,
    warpRegion,
    resizeRegion,
    doubleRegionVertices,
    halveRegionVertices,
    simplifyRegionVertices,
    startSplitRegion,
    addSplitPoint,
    finishSplitRegion,
    cancelSplitRegion,
    randomizeChallengeLevels
  }
}
