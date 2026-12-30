import { useRef, useCallback, useState } from 'react'
import { useAppContext } from '../context/AppContext'
import { importMapData, loadImageFromSrc, loadImageFromBase64, type MapExportData } from '../utils/exportUtils'
import {
  DEFAULT_EXPORT_SETTINGS,
  flushProjectBrowserData,
  saveExportSettings,
  saveImageDetails,
  type ExportSettings,
  type ImageDetails,
} from '../utils/persistenceUtils'
import { validateImageDimensions } from '../utils/imageValidation'
import { getValidDimension } from '../utils/dimensionUtils'
import {
  describeReleaseImportConflict,
  detectReleaseImportConflict,
  readReleaseState,
  releaseStateFromProjectFile,
  type YamlReleaseState,
} from '../utils/yamlRelease'

export interface UseProjectImportOptions {
  markAsSaved: () => void
  replaceReleaseState: (state: YamlReleaseState) => void
}

function sanitizeImportedExportSettings(
  exportSettings: ExportSettings & { randomMobSpawn?: boolean }
): ExportSettings {
  const { randomMobSpawn: _rm, ...sanitized } = exportSettings
  const s = sanitized as Partial<ExportSettings>
  return {
    ...DEFAULT_EXPORT_SETTINGS,
    ...(sanitized as ExportSettings),
    excludeDescriptionsFromRegionsMeta: s.excludeDescriptionsFromRegionsMeta ?? false,
    includeNerveRegions: s.includeNerveRegions ?? false,
    includeSoulRegions: s.includeSoulRegions ?? false,
  }
}

export function useProjectImport({
  markAsSaved,
  replaceReleaseState,
}: UseProjectImportOptions) {
  const {
    regions,
    mapState,
    worldName,
    spawn,
    seedInfo,
    toast,
    customMarkers,
    mapCanvas,
    biomeLabelVisibility,
  } = useAppContext()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<{
    data: MapExportData
    releaseState: YamlReleaseState
    message: string
  } | null>(null)

  const resetLiveProjectState = useCallback(() => {
    mapState.resetMapState()
    regions.replaceRegions([])
    regions.setSelectedRegionId(null)
    regions.setHoveredRegionId(null)
    regions.setIsolatedRegionId(null)
    regions.cancelDrawingRegion()
    regions.stopEditMode()
    spawn.replaceSpawn(null)
    spawn.cancelPlacingSpawn()
    worldName.updateWorldName('world')
    seedInfo.replaceSeedInfo({})
    customMarkers.resetCustomMarkers()
    mapCanvas.resetMapCanvasModes()
    biomeLabelVisibility.clearHiddenBiomes()
  }, [regions, mapState, worldName, spawn, seedInfo, customMarkers, mapCanvas, biomeLabelVisibility])

  const applyImportedProject = useCallback(async (importData: MapExportData, releaseState: YamlReleaseState) => {
    try {
      replaceReleaseState(releaseState)
    } catch (error) {
      toast.showToast('Could not save release history, so the project was not loaded.', 'error')
      console.error('Import error:', error)
      return
    }

    resetLiveProjectState()

    try {
      await flushProjectBrowserData()
    } catch (error) {
      toast.showToast('Could not clear the previous project data, so the project was not loaded.', 'error')
      console.error('Import error:', error)
      return
    }

    try {
      replaceReleaseState(releaseState)
    } catch (error) {
      toast.showToast('Could not save release history, so the project was not loaded.', 'error')
      console.error('Import error:', error)
      return
    }

    try {
      if (importData.terrainImageData && importData.biomeImageData) {
        try {
          const [terrainImg, biomeImg] = await Promise.all([
            loadImageFromBase64(importData.terrainImageData),
            loadImageFromBase64(importData.biomeImageData)
          ])
          const tVal = validateImageDimensions(terrainImg.width, terrainImg.height)
          const bVal = validateImageDimensions(biomeImg.width, biomeImg.height)
          if (!tVal.isValid || !bVal.isValid) {
            toast.showToast(tVal.error || bVal.error || 'Image validation failed', 'error')
          } else if (terrainImg.width !== biomeImg.width || terrainImg.height !== biomeImg.height) {
            toast.showToast('Terrain and biome layers have mismatched dimensions', 'error')
          } else {
            mapState.setTerrainImage(terrainImg)
            mapState.setBiomeImage(biomeImg)
          }
        } catch {
          console.warn('Failed to load dual layers, continuing without images')
        }
      } else if (importData.terrainImageData) {
        try {
          const image = await loadImageFromBase64(importData.terrainImageData)
          const validation = validateImageDimensions(image.width, image.height)
          if (!validation.isValid) {
            toast.showToast(validation.error || 'Image validation failed', 'error')
          } else {
            mapState.setTerrainImage(image)
            mapState.setBiomeImage(null)
          }
        } catch {
          console.warn('Failed to load terrain image, continuing without image')
        }
      } else if ('imageData' in importData && importData.imageData) {
        try {
          const image = await loadImageFromBase64(importData.imageData)
          const validation = validateImageDimensions(image.width, image.height)
          if (!validation.isValid) {
            toast.showToast(validation.error || 'Image validation failed', 'error')
          } else {
            mapState.setImage(image)
          }
        } catch {
          console.warn('Failed to load embedded image, continuing without image')
        }
      } else if (importData.mapState.imageSrc) {
        try {
          const image = await loadImageFromSrc(importData.mapState.imageSrc)
          const validation = validateImageDimensions(image.width, image.height)
          if (!validation.isValid) {
            toast.showToast(validation.error || 'Image validation failed', 'error')
          } else {
            mapState.setImage(image)
          }
        } catch {
          console.warn('Failed to load image from import, continuing without image')
        }
      }

      mapState.setScale(importData.mapState.scale)
      mapState.setOffset(importData.mapState.offsetX, importData.mapState.offsetY)
      mapState.setOriginSelected(importData.mapState.originSelected)
      mapState.setOriginOffset(importData.mapState.originOffset ?? null)

      regions.replaceRegions(importData.regions)
      regions.setSelectedRegionId(null)
      worldName.updateWorldName(importData.worldName || 'world')

      spawn.replaceSpawn(importData.spawnCoordinates ?? null)

      seedInfo.replaceSeedInfo({
        seed: importData.seed,
        dimension: getValidDimension(importData.dimension || importData.worldType)
      })

      const importedDetails: ImageDetails = {}
      if (importData.worldSize !== undefined) {
        importedDetails.worldSize = importData.worldSize
      }
      if (importData.imageSize !== undefined) {
        importedDetails.imageSize = importData.imageSize
      }
      if (importData.seed !== undefined) {
        importedDetails.seed = importData.seed
      }
      importedDetails.dimension = getValidDimension(importData.dimension || importData.worldType)
      saveImageDetails(importedDetails)
      window.dispatchEvent(new Event('imageDetailsUpdated'))

      saveExportSettings(
        importData.exportSettings
          ? sanitizeImportedExportSettings(importData.exportSettings as ExportSettings & { randomMobSpawn?: boolean })
          : DEFAULT_EXPORT_SETTINGS
      )
      window.dispatchEvent(new Event('exportSettingsUpdated'))

      markAsSaved()
      toast.showToast('Project file loaded successfully', 'success')
    } catch (error) {
      toast.showToast('Failed to load project file. Please make sure it\'s a valid project file.', 'error')
      console.error('Import error:', error)
    }
  }, [
    regions,
    mapState,
    worldName,
    spawn,
    seedInfo,
    toast,
    markAsSaved,
    replaceReleaseState,
    resetLiveProjectState,
  ])

  const handleFileImport = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''

    try {
      const importData = await importMapData(file)
      const releaseState = releaseStateFromProjectFile(importData, () => crypto.randomUUID())
      const conflict = detectReleaseImportConflict(readReleaseState(), releaseState)
      if (conflict) {
        setPendingImport({
          data: importData,
          releaseState,
          message: describeReleaseImportConflict(conflict),
        })
        return
      }
      await applyImportedProject(importData, releaseState)
    } catch (error) {
      toast.showToast('Failed to load project file. Please make sure it\'s a valid project file.', 'error')
      console.error('Import error:', error)
    }
  }, [applyImportedProject, toast])

  const confirmReleaseConflict = useCallback(() => {
    if (!pendingImport) return
    const { data, releaseState } = pendingImport
    setPendingImport(null)
    void applyImportedProject(data, releaseState)
  }, [pendingImport, applyImportedProject])

  const cancelReleaseConflict = useCallback(() => {
    setPendingImport(null)
  }, [])

  return {
    fileInputRef,
    handleFileImport,
    releaseConflict: pendingImport ? { message: pendingImport.message } : null,
    confirmReleaseConflict,
    cancelReleaseConflict,
  }
}
