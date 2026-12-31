import { MapState, Region, HighlightMode, StructureType, STRUCTURE_TYPES } from '../types'
import { clearDanglingLocationClues, normalizeAmpActivation } from './ampActivationUtils'
import { validateImageDimensions } from './imageValidation'
import { sanitizeStructureBoundaryFields } from './structureBoundary'
import { clearAllSaveFolders } from './saveFolderAccess'
import {
  defaultXaeroExportPreferences,
  isXaeroColorId,
  XAERO_FAMILY_IDS,
  type XaeroExportPreferences,
} from './xaeroWaypointExport'

export interface ImageDetails {
  seed?: string
  dimension?: string
  worldSize?: number
  imageSize?: { width: number; height: number }
}

export interface ExportSettings {
  includeVillages: boolean
  includeStructures: boolean
  includeHeartRegions: boolean
  includeNerveRegions: boolean
  includeSoulRegions: boolean
  includeSpawnRegion: boolean
  useModernWorldHeight: boolean
  useGreetingsAndFarewells: boolean
  greetingSize: 'large' | 'small' | 'chat'
  includeChallengeLevelSubheading: boolean
  /** When true, regions-meta.yml omits all `description` fields. */
  excludeDescriptionsFromRegionsMeta: boolean
}

export type StructureTableSort = {
  column: 'type' | 'count' | 'regions'
  dir: 'asc' | 'desc'
}

export type AdvancedPanelSectionsState = {
  isOtherRegionTypesExpanded: boolean
  isWaterExpanded: boolean
  isPluginsExpanded: boolean
  isVillagesExpanded: boolean
  isStructuresExpanded: boolean
  isImportExpanded: boolean
  isRegionSpecificExpanded: boolean
  isRegionNervesExpanded: boolean
  isRegionSoulsExpanded: boolean
  isRegionDescriptionExpanded: boolean
  isBiomeDataExpanded: boolean
  isWorldBiomeDataExpanded: boolean
  isMinecraftDataExpanded: boolean
  isRegionThemeExpanded: boolean
  isLoreInstructionsExpanded: boolean
  isAmpActivationExpanded: boolean
  isSettingsExpanded: boolean
  isWorldRegionsCategoryExpanded: boolean
  isExplorationCategoryExpanded: boolean
  isBiomeDataCategoryExpanded: boolean
  isLoreCategoryExpanded: boolean
  isAmpsCategoryExpanded: boolean
  isConfigurationCategoryExpanded: boolean
}

/** Pre–Phase-1 `structureType` string; normalize to `STRUCTURE_TYPES.JUNGLE_TEMPLE` on load. */
const LEGACY_JUNGLE_PYRAMID_STRUCTURE_TYPE = 'jungle_pyramid'

export function migrateRegionsForLegacyStructureIds(regions: Region[]): Region[] {
  const migrated = regions.map(region => ({
    ...region,
    nervePoint: region.nervePoint ?? null,
    soulPoint: region.soulPoint ?? null,
    heartActivation: normalizeAmpActivation(region.heartActivation),
    nerveActivation: normalizeAmpActivation(region.nerveActivation),
    soulActivation: normalizeAmpActivation(region.soulActivation),
    subregions: region.subregions?.map(sub => {
      if (sub.type !== 'structure') return sub
      const st = sub.structureType as string | undefined
      const withType =
        st === LEGACY_JUNGLE_PYRAMID_STRUCTURE_TYPE
          ? { ...sub, structureType: STRUCTURE_TYPES.JUNGLE_TEMPLE }
          : sub
      return sanitizeStructureBoundaryFields(withType)
    }),
  }))
  return clearDanglingLocationClues(migrated)
}

export const YAML_RELEASES_STORAGE_KEY = 'mc-region-maker-yaml-releases'
export const SPAWN_STORAGE_KEY = 'mc-region-maker-spawn'

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  includeVillages: false,
  includeStructures: true,
  includeHeartRegions: false,
  includeNerveRegions: false,
  includeSoulRegions: false,
  includeSpawnRegion: true,
  useModernWorldHeight: true,
  useGreetingsAndFarewells: false,
  greetingSize: 'large',
  includeChallengeLevelSubheading: false,
  excludeDescriptionsFromRegionsMeta: false,
}

const STORAGE_KEYS = {
  MAP_STATE: 'mc-region-maker-map-state',
  REGIONS: 'mc-region-maker-regions',
  SELECTED_REGION: 'mc-region-maker-selected-region',
  IMAGE_DETAILS: 'mc-region-maker-image-details',
  ACTIVE_TAB: 'mc-region-maker-active-tab',
  WORLD_NAME: 'mc-region-maker-world-name',
  WORLD_TYPE: 'mc-region-maker-world-type',
  WORLD_SEED: 'mc-region-maker-world-seed',
  EXPORT_SETTINGS: 'mc-region-maker-export-settings',
  REGION_SORT: 'mc-region-maker-region-sort',
  REGION_FILL_OPACITY: 'mc-region-maker-region-fill-opacity',
  HIGHLIGHT_MODE: 'mc-region-maker-highlight-mode',
  STRUCTURE_TABLE_SORT: 'mc-region-maker-structure-table-sort',
  ADVANCED_PANEL_SECTIONS: 'mc-region-maker-advanced-panel-sections',
  YAML_RELEASES: YAML_RELEASES_STORAGE_KEY,
  SPAWN: SPAWN_STORAGE_KEY,
  XAERO_EXPORT_SETTINGS: 'mc-region-maker-xaero-export-settings',
}

const PROJECT_STORAGE_KEYS = [
  STORAGE_KEYS.MAP_STATE,
  STORAGE_KEYS.REGIONS,
  STORAGE_KEYS.SELECTED_REGION,
  STORAGE_KEYS.IMAGE_DETAILS,
  STORAGE_KEYS.WORLD_NAME,
  STORAGE_KEYS.WORLD_TYPE,
  STORAGE_KEYS.WORLD_SEED,
  STORAGE_KEYS.EXPORT_SETTINGS,
  STORAGE_KEYS.YAML_RELEASES,
  STORAGE_KEYS.SPAWN,
] as const

// Get image source URL for storage
export function getImageSource(image: HTMLImageElement): string {
  return image.src
}

// Load image from source URL
export function loadImageFromSource(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const validation = validateImageDimensions(image.width, image.height)
      if (!validation.isValid) {
        reject(new Error(validation.error || 'Image validation failed'))
      } else {
        resolve(image)
      }
    }
    image.onerror = reject
    image.src = src
  })
}

function serializeImageForStorage(image: HTMLImageElement | null): string | null {
  if (!image) return null
  const src = getImageSource(image)
  return src.startsWith('file://') ? null : src
}

// Save map state to localStorage
export async function saveMapState(mapState: MapState): Promise<void> {
  try {
    const stateToSave: Record<string, unknown> = { ...mapState }

    const imageSrc = mapState.image ? serializeImageForStorage(mapState.image) : null
    const terrainImageSrc = mapState.terrainImage ? serializeImageForStorage(mapState.terrainImage) : null
    const biomeImageSrc = mapState.biomeImage ? serializeImageForStorage(mapState.biomeImage) : null

    stateToSave.image = imageSrc ?? null
    stateToSave.terrainImage = terrainImageSrc ?? null
    stateToSave.biomeImage = biomeImageSrc ?? null

    localStorage.setItem(STORAGE_KEYS.MAP_STATE, JSON.stringify(stateToSave))
  } catch (error) {
    console.error('Failed to save map state:', error)
  }
}

// Load map state from localStorage
export async function loadMapState(): Promise<MapState | null> {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.MAP_STATE)
    if (!saved) return null

    const parsed = JSON.parse(saved)
    const terrainSrc = typeof parsed.terrainImage === 'string' ? parsed.terrainImage : parsed.terrainImageSrc

    if (parsed.imageOpacity === undefined) parsed.imageOpacity = 1
    if (parsed.terrainVisible === undefined) parsed.terrainVisible = true
    if (parsed.terrainOpacity === undefined) parsed.terrainOpacity = 1
    if (parsed.biomeVisible === undefined) parsed.biomeVisible = true
    if (parsed.biomeOpacity === undefined) parsed.biomeOpacity = 0.8

    const biomeSrc = typeof parsed.biomeImage === 'string' ? parsed.biomeImage : parsed.biomeImageSrc
    const imageSrc = typeof parsed.image === 'string' ? parsed.image : null

    if (terrainSrc) {
      parsed.terrainImage = await loadImageFromSource(terrainSrc)
    } else {
      parsed.terrainImage = null
    }

    if (biomeSrc) {
      parsed.biomeImage = await loadImageFromSource(biomeSrc)
    } else {
      parsed.biomeImage = null
    }

    if (imageSrc && !terrainSrc) {
      parsed.image = await loadImageFromSource(imageSrc)
      if (!parsed.terrainImage) parsed.terrainImage = parsed.image
    } else {
      if (!parsed.image && parsed.terrainImage) parsed.image = parsed.terrainImage
    }

    // Dual-layer saves still store `image` as a URL string alongside terrain/biome strings.
    // The branch above skips loading `image` when `terrainSrc` exists, but `parsed.image`
    // stays a string (truthy), so it never gets replaced by an HTMLImageElement.
    if (typeof parsed.image === 'string') {
      if (parsed.terrainImage) {
        parsed.image = parsed.terrainImage
      } else if (parsed.biomeImage) {
        parsed.image = parsed.biomeImage
      } else if (imageSrc) {
        parsed.image = await loadImageFromSource(imageSrc)
      } else {
        parsed.image = null
      }
    }

    return parsed as MapState
  } catch (error) {
    console.error('Failed to load map state:', error)
    return null
  }
}

// Save regions to localStorage
export function saveRegions(regions: Region[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.REGIONS, JSON.stringify(regions))
  } catch (error) {
    console.error('Failed to save regions:', error)
  }
}

// Load regions from localStorage
export function loadRegions(): Region[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.REGIONS)
    const regions = saved ? JSON.parse(saved) : []
    return migrateRegionsForLegacyStructureIds(regions as Region[])
  } catch (error) {
    console.error('Failed to load regions:', error)
    return []
  }
}

// Save selected region ID
export function saveSelectedRegion(regionId: string | null): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTED_REGION, JSON.stringify(regionId))
  } catch (error) {
    console.error('Failed to save selected region:', error)
  }
}

// Load selected region ID
export function loadSelectedRegion(): string | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_REGION)
    return saved ? JSON.parse(saved) : null
  } catch (error) {
    console.error('Failed to load selected region:', error)
    return null
  }
}

export type RegionSortBy = 'name' | 'size' | 'newest'
export type RegionSortOrder = 'asc' | 'desc'

export function saveRegionSort(sortBy: RegionSortBy, sortOrder: RegionSortOrder): void {
  try {
    localStorage.setItem(STORAGE_KEYS.REGION_SORT, JSON.stringify({ sortBy, sortOrder }))
  } catch (error) {
    console.error('Failed to save region sort:', error)
  }
}

export function loadRegionSort(): { sortBy: RegionSortBy; sortOrder: RegionSortOrder } {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.REGION_SORT)
    if (!saved) return { sortBy: 'newest', sortOrder: 'desc' }
    const parsed = JSON.parse(saved)
    const sortBy = ['name', 'size', 'newest'].includes(parsed?.sortBy) ? parsed.sortBy : 'newest'
    const sortOrder = parsed?.sortOrder === 'asc' || parsed?.sortOrder === 'desc' ? parsed.sortOrder : 'desc'
    return { sortBy, sortOrder }
  } catch (error) {
    console.error('Failed to load region sort:', error)
    return { sortBy: 'newest', sortOrder: 'desc' }
  }
}

export function saveRegionFillOpacity(value: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.REGION_FILL_OPACITY, JSON.stringify(value))
  } catch (error) {
    console.error('Failed to save region fill opacity:', error)
  }
}

export function loadRegionFillOpacity(): number {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.REGION_FILL_OPACITY)
    if (!saved) return 0.2
    const parsed = parseFloat(saved)
    return isNaN(parsed) || parsed < 0 ? 0 : parsed > 1 ? 1 : parsed
  } catch (error) {
    console.error('Failed to load region fill opacity:', error)
    return 0.2
  }
}

// Save image details to localStorage
export function saveImageDetails(imageDetails: ImageDetails): void {
  try {
    localStorage.setItem(STORAGE_KEYS.IMAGE_DETAILS, JSON.stringify(imageDetails))
  } catch (error) {
    console.error('Failed to save image details:', error)
  }
}

// Load image details from localStorage
export function loadImageDetails(): ImageDetails | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.IMAGE_DETAILS)
    return saved ? JSON.parse(saved) : null
  } catch (error) {
    console.error('Failed to load image details:', error)
    return null
  }
}

// Save active tab to localStorage
export function saveActiveTab(tab: 'map' | 'regions' | 'export' | 'advanced'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tab)
  } catch (error) {
    console.error('Failed to save active tab:', error)
  }
}

// Load active tab from localStorage
export function loadActiveTab(): 'map' | 'regions' | 'export' | 'advanced' {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB)
    if (saved && ['map', 'regions', 'export', 'advanced'].includes(saved)) {
      return saved as 'map' | 'regions' | 'export' | 'advanced'
    }
    return 'map' // Default to map tab
  } catch (error) {
    console.error('Failed to load active tab:', error)
    return 'map'
  }
}

// Save export settings to localStorage
export function saveExportSettings(settings: ExportSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EXPORT_SETTINGS, JSON.stringify(settings))
  } catch (error) {
    console.error('Failed to save export settings:', error)
  }
}

export const XAERO_EXPORT_SETTINGS_STORAGE_KEY = STORAGE_KEYS.XAERO_EXPORT_SETTINGS

function sanitizeXaeroExportPreferences(raw: unknown): XaeroExportPreferences {
  const defaults = defaultXaeroExportPreferences()
  if (!raw || typeof raw !== 'object') return defaults
  const parsed = raw as Partial<XaeroExportPreferences>
  const selectedFamilies = { ...defaults.selectedFamilies }
  const colors = { ...defaults.colors }
  for (const family of XAERO_FAMILY_IDS) {
    const selected = parsed.selectedFamilies?.[family]
    if (typeof selected === 'boolean') selectedFamilies[family] = selected
    const color = parsed.colors?.[family]
    if (isXaeroColorId(color)) colors[family] = color
  }
  return { selectedFamilies, colors }
}

export function loadXaeroExportPreferences(): XaeroExportPreferences {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.XAERO_EXPORT_SETTINGS)
    if (!saved) return defaultXaeroExportPreferences()
    return sanitizeXaeroExportPreferences(JSON.parse(saved))
  } catch (error) {
    console.error('Failed to load Xaero export settings:', error)
    return defaultXaeroExportPreferences()
  }
}

export function saveXaeroExportPreferences(preferences: XaeroExportPreferences): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.XAERO_EXPORT_SETTINGS,
      JSON.stringify(sanitizeXaeroExportPreferences(preferences))
    )
  } catch (error) {
    console.error('Failed to save Xaero export settings:', error)
  }
}

// Load export settings from localStorage
export function loadExportSettings(): ExportSettings | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.EXPORT_SETTINGS)
    if (!saved) return null
    const parsed = JSON.parse(saved) as Partial<ExportSettings>
    if (parsed.includeStructures === undefined) {
      parsed.includeStructures = true
    }
    if (parsed.excludeDescriptionsFromRegionsMeta === undefined) {
      parsed.excludeDescriptionsFromRegionsMeta = false
    }
    if (parsed.includeNerveRegions === undefined) {
      parsed.includeNerveRegions = false
    }
    if (parsed.includeSoulRegions === undefined) {
      parsed.includeSoulRegions = false
    }
    return parsed as ExportSettings
  } catch (error) {
    console.error('Failed to load export settings:', error)
    return null
  }
}

export function saveHighlightMode(mode: HighlightMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HIGHLIGHT_MODE, JSON.stringify(mode))
  } catch (error) {
    console.error('Failed to save highlight mode:', error)
  }
}

export function loadHighlightMode(defaultMode: HighlightMode): HighlightMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.HIGHLIGHT_MODE)
    if (!saved) return defaultMode

    const parsed = JSON.parse(saved) as Partial<HighlightMode> & { showCenterPoints?: boolean }
    const legacyAnchors = typeof parsed.showCenterPoints === 'boolean' ? parsed.showCenterPoints : undefined
    delete parsed.showCenterPoints
    const structureTypes = Object.values(STRUCTURE_TYPES) as StructureType[]
    const visibleStructureTypes: Partial<Record<StructureType, boolean>> = { ...(defaultMode.visibleStructureTypes || {}) }
    for (const structureType of structureTypes) {
      const raw = parsed.visibleStructureTypes?.[structureType]
      if (typeof raw === 'boolean') {
        visibleStructureTypes[structureType] = raw
      }
    }

    const legacyVis = (parsed.visibleStructureTypes as Record<string, unknown> | undefined)?.[
      LEGACY_JUNGLE_PYRAMID_STRUCTURE_TYPE
    ]
    if (
      typeof legacyVis === 'boolean' &&
      visibleStructureTypes[STRUCTURE_TYPES.JUNGLE_TEMPLE] === undefined
    ) {
      visibleStructureTypes[STRUCTURE_TYPES.JUNGLE_TEMPLE] = legacyVis
    }

    const rawHighlight = parsed.highlightedStructureType as string | null | undefined
    const highlightedStructureType =
      rawHighlight === LEGACY_JUNGLE_PYRAMID_STRUCTURE_TYPE
        ? STRUCTURE_TYPES.JUNGLE_TEMPLE
        : rawHighlight && structureTypes.includes(rawHighlight as StructureType)
          ? (rawHighlight as StructureType)
          : null

    return {
      ...defaultMode,
      ...parsed,
      showStructures: typeof parsed.showStructures === 'boolean'
        ? parsed.showStructures
        : typeof parsed.showVillages === 'boolean'
          ? parsed.showVillages
          : defaultMode.showStructures,
      showHearts: typeof parsed.showHearts === 'boolean' ? parsed.showHearts : (legacyAnchors ?? defaultMode.showHearts),
      showNerves: typeof parsed.showNerves === 'boolean' ? parsed.showNerves : (legacyAnchors ?? defaultMode.showNerves),
      showSouls: typeof parsed.showSouls === 'boolean' ? parsed.showSouls : (legacyAnchors ?? defaultMode.showSouls),
      visibleStructureTypes,
      highlightedStructureType,
    }
  } catch (error) {
    console.error('Failed to load highlight mode:', error)
    return defaultMode
  }
}

export function saveStructureTableSort(sort: StructureTableSort): void {
  try {
    localStorage.setItem(STORAGE_KEYS.STRUCTURE_TABLE_SORT, JSON.stringify(sort))
  } catch (error) {
    console.error('Failed to save structure table sort:', error)
  }
}

export function loadStructureTableSort(): StructureTableSort {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.STRUCTURE_TABLE_SORT)
    if (!saved) return { column: 'type', dir: 'asc' }
    const parsed = JSON.parse(saved) as Partial<StructureTableSort>
    const column = parsed.column === 'type' || parsed.column === 'count' || parsed.column === 'regions' ? parsed.column : 'type'
    const dir = parsed.dir === 'asc' || parsed.dir === 'desc' ? parsed.dir : 'asc'
    return { column, dir }
  } catch (error) {
    console.error('Failed to load structure table sort:', error)
    return { column: 'type', dir: 'asc' }
  }
}

export function saveAdvancedPanelSectionsState(state: AdvancedPanelSectionsState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ADVANCED_PANEL_SECTIONS, JSON.stringify(state))
  } catch (error) {
    console.error('Failed to save advanced panel sections state:', error)
  }
}

export function loadAdvancedPanelSectionsState(defaultState: AdvancedPanelSectionsState): AdvancedPanelSectionsState {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ADVANCED_PANEL_SECTIONS)
    if (!saved) return defaultState
    const parsed = JSON.parse(saved) as Partial<AdvancedPanelSectionsState>
    return {
      isOtherRegionTypesExpanded: typeof parsed.isOtherRegionTypesExpanded === 'boolean' ? parsed.isOtherRegionTypesExpanded : defaultState.isOtherRegionTypesExpanded,
      isWaterExpanded: typeof parsed.isWaterExpanded === 'boolean' ? parsed.isWaterExpanded : defaultState.isWaterExpanded,
      isPluginsExpanded: typeof parsed.isPluginsExpanded === 'boolean' ? parsed.isPluginsExpanded : defaultState.isPluginsExpanded,
      isVillagesExpanded: typeof parsed.isVillagesExpanded === 'boolean' ? parsed.isVillagesExpanded : defaultState.isVillagesExpanded,
      isStructuresExpanded: typeof parsed.isStructuresExpanded === 'boolean' ? parsed.isStructuresExpanded : defaultState.isStructuresExpanded,
      isImportExpanded: typeof parsed.isImportExpanded === 'boolean' ? parsed.isImportExpanded : defaultState.isImportExpanded,
      isRegionSpecificExpanded: typeof parsed.isRegionSpecificExpanded === 'boolean' ? parsed.isRegionSpecificExpanded : defaultState.isRegionSpecificExpanded,
      isRegionNervesExpanded: typeof parsed.isRegionNervesExpanded === 'boolean' ? parsed.isRegionNervesExpanded : defaultState.isRegionNervesExpanded,
      isRegionSoulsExpanded: typeof parsed.isRegionSoulsExpanded === 'boolean' ? parsed.isRegionSoulsExpanded : defaultState.isRegionSoulsExpanded,
      isRegionDescriptionExpanded: typeof parsed.isRegionDescriptionExpanded === 'boolean' ? parsed.isRegionDescriptionExpanded : defaultState.isRegionDescriptionExpanded,
      isBiomeDataExpanded: typeof parsed.isBiomeDataExpanded === 'boolean' ? parsed.isBiomeDataExpanded : defaultState.isBiomeDataExpanded,
      isWorldBiomeDataExpanded: typeof parsed.isWorldBiomeDataExpanded === 'boolean' ? parsed.isWorldBiomeDataExpanded : defaultState.isWorldBiomeDataExpanded,
      isMinecraftDataExpanded: typeof parsed.isMinecraftDataExpanded === 'boolean' ? parsed.isMinecraftDataExpanded : defaultState.isMinecraftDataExpanded,
      isRegionThemeExpanded: typeof parsed.isRegionThemeExpanded === 'boolean' ? parsed.isRegionThemeExpanded : defaultState.isRegionThemeExpanded,
      isLoreInstructionsExpanded: typeof parsed.isLoreInstructionsExpanded === 'boolean' ? parsed.isLoreInstructionsExpanded : defaultState.isLoreInstructionsExpanded,
      isAmpActivationExpanded: typeof parsed.isAmpActivationExpanded === 'boolean' ? parsed.isAmpActivationExpanded : defaultState.isAmpActivationExpanded,
      isSettingsExpanded: typeof parsed.isSettingsExpanded === 'boolean' ? parsed.isSettingsExpanded : defaultState.isSettingsExpanded,
      isWorldRegionsCategoryExpanded: typeof parsed.isWorldRegionsCategoryExpanded === 'boolean' ? parsed.isWorldRegionsCategoryExpanded : defaultState.isWorldRegionsCategoryExpanded,
      isExplorationCategoryExpanded: typeof parsed.isExplorationCategoryExpanded === 'boolean' ? parsed.isExplorationCategoryExpanded : defaultState.isExplorationCategoryExpanded,
      isBiomeDataCategoryExpanded: typeof parsed.isBiomeDataCategoryExpanded === 'boolean' ? parsed.isBiomeDataCategoryExpanded : defaultState.isBiomeDataCategoryExpanded,
      isLoreCategoryExpanded: typeof parsed.isLoreCategoryExpanded === 'boolean' ? parsed.isLoreCategoryExpanded : defaultState.isLoreCategoryExpanded,
      isAmpsCategoryExpanded: typeof parsed.isAmpsCategoryExpanded === 'boolean' ? parsed.isAmpsCategoryExpanded : defaultState.isAmpsCategoryExpanded,
      isConfigurationCategoryExpanded: typeof parsed.isConfigurationCategoryExpanded === 'boolean' ? parsed.isConfigurationCategoryExpanded : defaultState.isConfigurationCategoryExpanded,
    }
  } catch (error) {
    console.error('Failed to load advanced panel sections state:', error)
    return defaultState
  }
}

export function loadYamlReleaseState(): { projectId: string; releases: unknown[] } | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.YAML_RELEASES)
    if (!saved) return null
    const parsed: unknown = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object') return null
    const projectId = (parsed as { projectId?: unknown }).projectId
    const releases = (parsed as { releases?: unknown }).releases
    if (typeof projectId !== 'string' || projectId.trim() === '' || !Array.isArray(releases)) return null
    return { projectId, releases }
  } catch (error) {
    console.error('Failed to load YAML release history:', error)
    return null
  }
}

export function saveYamlReleaseState(state: { projectId: string; releases: unknown[] }): void {
  localStorage.setItem(STORAGE_KEYS.YAML_RELEASES, JSON.stringify(state))
}

export function clearProjectSavedData(): void {
  PROJECT_STORAGE_KEYS.forEach(key => {
    localStorage.removeItem(key)
  })
}

export async function flushProjectBrowserData(): Promise<void> {
  clearProjectSavedData()
  await clearAllSaveFolders()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('exportSettingsUpdated'))
    window.dispatchEvent(new Event('imageDetailsUpdated'))
  }
}

// Clear all saved data
export function clearSavedData(): void {
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key)
  })
}
