import { Region, MapState, StructureType, STRUCTURE_TYPES, type AmpActivation, type Subregion } from '../types'
import { getCatalogueItem } from './minecraftUtils'
import { getEffectiveMapImage } from './mapStateUtils'
import { scanBiomes } from './biomeScanner'
import { generateRegionYAML } from './polygonUtils'
import { generateSubregionYAML, nameToRegionId, yamlSubregionRegionId } from './villageUtils'
import { isStructureTypeAllowed } from './structureCompatibility'
import { ExportSettings, loadExportSettings } from './persistenceUtils'
import {
  formatSavedFilesToast,
  getSaveFolderName,
  saveFilesToConfiguredFolder,
  type SaveFolderKind,
} from './saveFolderAccess'
import { promptSaveDestination } from './saveDestinationPrompt'
import yaml from 'js-yaml'
import {
  currentProjectReleaseSnapshot,
  publishRegionsYaml,
  type RegionsYamlPreambleStats,
  type ReleaseDescriptionContext,
  type YamlRelease,
} from './yamlRelease'


export interface MapExportData {
  version: string
  /** High-water mark of regions.yml releases. Older readers still see a number. */
  regionForgeYamlGeneration?: number
  projectId?: string
  yamlReleases?: YamlRelease[]
  worldName: string
  /** Legacy project files stored dimension here instead of `dimension`. */
  worldType?: string
  seed?: string
  dimension?: string
  worldSize?: number
  imageSize?: { width: number; height: number }
  regions: Region[]
  mapState: Omit<MapState, 'image'> & { imageSrc?: string }
  spawnCoordinates?: { x: number; z: number; y?: number; radius?: number } | null
  exportDate: string
  imageData?: string
  terrainImageData?: string
  biomeImageData?: string
  imageFilename?: string
  terrainImageFilename?: string
  biomeImageFilename?: string
  exportSettings?: ExportSettings
}

/** Map project JSON `version` and regions.yml `app-version` header. */
export const REGION_FORGE_APP_VERSION = '1.0.0'


// Export complete map with embedded image data
export async function exportCompleteMap(
  regions: Region[], 
  mapState: MapState, 
  worldName: string, 
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void,
  spawnCoordinates?: { x: number; z: number; y?: number; radius?: number } | null, 
  dimension?: 'overworld' | 'nether' | 'end', 
  seed?: string, 
  worldSize?: number, 
  imageSize?: { width: number; height: number }
): Promise<boolean> {
  const effectiveImage = getEffectiveMapImage(mapState)
  if (!effectiveImage) {
    onShowToast('No map image loaded. Please load an image first.', 'error')
    return false
  }

  try {
    let imageData: string | null = null
    let terrainImageData: string | null = null
    let biomeImageData: string | null = null
    const hasDual = mapState.terrainImage && mapState.biomeImage

    const toBase64 = (img: HTMLImageElement): string | null => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return null
        ctx.drawImage(img, 0, 0)
        return canvas.toDataURL('image/png')
      } catch {
        return null
      }
    }

    if (hasDual) {
      terrainImageData = toBase64(mapState.terrainImage!)
      biomeImageData = toBase64(mapState.biomeImage!)
    } else {
      imageData = toBase64(effectiveImage)
    }

    if (!hasDual && !imageData) {
      const userConfirmed = confirm(
        'The map image is from a different origin and cannot be embedded.\n\nContinue with export (image will be omitted)?'
      )
      if (!userConfirmed) return false
    }

    const exportSettings = loadExportSettings()
    const dateStr = new Date().toISOString().split('T')[0]
    let releaseSnapshot: ReturnType<typeof currentProjectReleaseSnapshot>
    try {
      releaseSnapshot = currentProjectReleaseSnapshot()
    } catch (error) {
      console.error('Failed to read YAML release history:', error)
      onShowToast('Could not read release history, so the project file was not saved.', 'error')
      return false
    }

    const exportData: MapExportData = {
      version: REGION_FORGE_APP_VERSION,
      regionForgeYamlGeneration: releaseSnapshot.regionForgeYamlGeneration,
      projectId: releaseSnapshot.projectId,
      yamlReleases: releaseSnapshot.yamlReleases,
      worldName,
      seed,
      dimension,
      worldSize,
      imageSize,
      regions,
      mapState: {
        scale: mapState.scale,
        offsetX: mapState.offsetX,
        offsetY: mapState.offsetY,
        isDragging: mapState.isDragging,
        lastMousePos: mapState.lastMousePos,
        originSelected: mapState.originSelected,
        originOffset: mapState.originOffset,
        imageSrc: (effectiveImage as any)?.src || undefined
      },
      spawnCoordinates,
      exportDate: new Date().toISOString(),
      imageData: imageData || undefined,
      terrainImageData: terrainImageData || undefined,
      biomeImageData: biomeImageData || undefined,
      imageFilename: imageData ? `map-image-${dateStr}.png` : undefined,
      terrainImageFilename: terrainImageData ? `terrain-${dateStr}.png` : undefined,
      biomeImageFilename: biomeImageData ? `biome-${dateStr}.png` : undefined,
      exportSettings: exportSettings || undefined
    }

    const dataStr = JSON.stringify(exportData, null, 2)
    const worldNameSlug = worldName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
    const date = new Date().toISOString().split('T')[0]
    const dimensionSlug = dimension || 'overworld'
    const filename = `${worldNameSlug}-${dimensionSlug}-${date}-project.json`

    const delivered = await deliverExportedFiles(
      'saveProject',
      [{ filename, content: dataStr, mime: 'application/json' }],
      onShowToast
    )
    return delivered === 'saved' || delivered === 'downloaded'
  } catch (error) {
    console.error('Error exporting complete map:', error)
    onShowToast('Failed to export complete map. Please try again.', 'error')
    return false
  }
}

// Build filename prefix from world name, dimension and date (same pattern as project save)
export function exportFilenamePrefix(worldName: string, dimension: 'overworld' | 'nether' | 'end'): string {
  const worldNameSlug = worldName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
  const date = new Date().toISOString().split('T')[0]
  const dimensionSlug = dimension || 'overworld'
  return `${worldNameSlug}-${dimensionSlug}-${date}`
}

export function getRegionsYmlExportStats(
  regions: Region[],
  includeVillages: boolean,
  includeStructures: boolean,
  includeHeartRegions: boolean,
  includeNerveRegions: boolean,
  includeSoulRegions: boolean,
  includeSpawnRegion: boolean,
  spawnCoordinates: { x: number; z: number; y?: number; radius?: number } | null | undefined,
  effectiveDimension: 'overworld' | 'nether' | 'end',
  useModernWorldHeight: boolean,
  useGreetingsAndFarewells: boolean,
  greetingSize: 'large' | 'small' | 'chat'
): RegionsYamlPreambleStats {
  const enabledRegions = regions.filter((region) => !region.disabled)
  const spawnIncluded = !!(
    includeSpawnRegion &&
    spawnCoordinates?.radius &&
    effectiveDimension === 'overworld'
  )

  let villageCount = 0
  let structureCount = 0
  for (const region of enabledRegions) {
    if (!region.subregions?.length || (!includeVillages && !includeStructures)) continue
    for (const sub of region.subregions) {
      const wantVillage = sub.type === 'village' && includeVillages
      const wantStructure = sub.type === 'structure' && includeStructures
      if (!wantVillage && !wantStructure) continue
      const block = generateSubregionYAML(
        sub,
        region.name,
        effectiveDimension,
        useModernWorldHeight,
        useGreetingsAndFarewells,
        greetingSize
      )
      if (block === null) continue
      if (sub.type === 'village') villageCount++
      else structureCount++
    }
  }

  const heartCount = includeHeartRegions
    ? enabledRegions.filter((r) => r.centerPoint != null).length
    : 0

  const nerveCount =
    includeNerveRegions && effectiveDimension === 'overworld'
      ? enabledRegions.filter((r) => r.nervePoint != null).length
      : 0

  const soulCount =
    includeSoulRegions && effectiveDimension === 'overworld'
      ? enabledRegions.filter((r) => r.soulPoint != null).length
      : 0

  return {
    regionCount: enabledRegions.length,
    villageCount,
    structureCount,
    heartCount,
    nerveCount,
    soulCount,
    spawn: spawnIncluded,
  }
}

export function buildRegionsYamlBody(
  regions: Region[],
  includeVillages: boolean,
  includeStructures: boolean,
  includeHeartRegions: boolean,
  includeNerveRegions: boolean,
  includeSoulRegions: boolean,
  includeSpawnRegion: boolean,
  spawnCoordinates: { x: number; z: number; y?: number; radius?: number } | null | undefined,
  dimension: 'overworld' | 'nether' | 'end',
  useModernWorldHeight: boolean,
  useGreetingsAndFarewells: boolean,
  greetingSize: 'large' | 'small' | 'chat',
  includeChallengeLevelSubheading: boolean
): string {
  const enabledRegions = regions.filter(region => !region.disabled)
  let yamlContent = 'regions:\n'

  if (includeSpawnRegion && spawnCoordinates && spawnCoordinates.radius && dimension === 'overworld') {
    const spawnRegion = generateSpawnRegionYAML(spawnCoordinates as { x: number; z: number; y: number; radius: number }, useModernWorldHeight)
    yamlContent += spawnRegion
    if (enabledRegions.length > 0) {
      yamlContent += '\n'
    }
  }

  enabledRegions.forEach((region, index) => {
    yamlContent += generateRegionYAML(region, includeVillages, includeStructures, includeHeartRegions, includeNerveRegions, includeSoulRegions, dimension, useModernWorldHeight, useGreetingsAndFarewells, greetingSize, includeChallengeLevelSubheading)
    if (index < enabledRegions.length - 1) {
      yamlContent += '\n'
    }
  })

  return yamlContent
}

export type RegionsYamlExportResult =
  | { status: 'downloaded' | 'saved'; yaml: string; generation: number }
  | { status: 'empty' | 'cancelled' | 'storage' | 'conflict' | 'folder' }

export type ExportRegionsYAMLOptions = {
  promptDescription?: (context: ReleaseDescriptionContext) => string | null | Promise<string | null>
}

function downloadTextFile(content: string, filename: string, mime: string): void {
  const dataBlob = new Blob([content], { type: mime })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(dataBlob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export function downloadXaeroWaypointsFile(
  content: string,
  worldName: string,
  dimension: 'overworld' | 'nether' | 'end'
): string {
  const filename = `${exportFilenamePrefix(worldName, dimension)}-xaero-waypoints.txt`
  downloadTextFile(content, filename, 'text/plain')
  return filename
}

async function chooseSaveDestination(
  kind: SaveFolderKind,
  filenames: string[]
): Promise<'stored' | 'custom' | 'cancel' | 'download'> {
  const folderName = await getSaveFolderName(kind)
  if (!folderName) return 'download'

  return promptSaveDestination({ kind, folderName, filenames })
}

function downloadExportedFiles(files: Array<{ filename: string; content: string; mime: string }>): void {
  for (const file of files) {
    downloadTextFile(file.content, file.filename, file.mime)
  }
}

async function deliverExportedFiles(
  kind: SaveFolderKind,
  files: Array<{ filename: string; content: string; mime: string }>,
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void,
  savedToast?: (folderName: string, filenames: string[]) => string,
  destination?: 'stored' | 'custom' | 'cancel' | 'download'
): Promise<'saved' | 'downloaded' | 'failed' | 'cancelled'> {
  const choice = destination ?? await chooseSaveDestination(kind, files.map(file => file.filename))
  if (choice === 'cancel') {
    return 'cancelled'
  }
  if (choice === 'custom' || choice === 'download') {
    downloadExportedFiles(files)
    return 'downloaded'
  }

  const folderResult = await saveFilesToConfiguredFolder(
    kind,
    files.map(({ filename, content }) => ({ filename, content }))
  )

  if (folderResult.status === 'saved') {
    onShowToast(
      savedToast
        ? savedToast(folderResult.folderName, folderResult.filenames)
        : formatSavedFilesToast(folderResult.filenames, folderResult.folderName),
      'success'
    )
    return 'saved'
  }

  if (folderResult.status === 'unset' || folderResult.status === 'unsupported') {
    downloadExportedFiles(files)
    return 'downloaded'
  }

  if (folderResult.status === 'denied') {
    onShowToast(`Could not write to ${folderResult.folderName}. Choose the folder again in Settings.`, 'error')
    return 'failed'
  }

  onShowToast(folderResult.message, 'error')
  return 'failed'
}

function defaultReleaseDescriptionPrompt(context: ReleaseDescriptionContext): string | null {
  const message = context.existing
    ? 'Edit the release description, or delete it. Cancel aborts the download.'
    : `This will create release ${context.generation}. Describe what changed, or leave it blank. Cancel aborts the download.`
  return window.prompt(message, context.description)
}

// Export all regions to YAML file in WorldGuard format
export async function exportRegionsYAML(
  regions: Region[], 
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void,
  includeVillages: boolean = true,
  includeStructures: boolean = true,
  includeHeartRegions: boolean = true,
  includeNerveRegions: boolean = true,
  includeSoulRegions: boolean = true,
  includeSpawnRegion: boolean = false,
  spawnCoordinates?: { x: number; z: number; y?: number; radius?: number } | null,
  dimension?: 'overworld' | 'nether' | 'end',
  worldName: string = 'world',
  useModernWorldHeight: boolean = true,
  useGreetingsAndFarewells: boolean = false,
  greetingSize: 'large' | 'small' | 'chat' = 'large',
  includeChallengeLevelSubheading: boolean = false,
  options?: ExportRegionsYAMLOptions
): Promise<RegionsYamlExportResult> {
  const effectiveDimension = dimension || 'overworld'
  const enabledRegions = regions.filter(region => !region.disabled)

  if (enabledRegions.length === 0 && (!includeSpawnRegion || effectiveDimension === 'nether' || effectiveDimension === 'end')) {
    onShowToast('No regions to export', 'error')
    return { status: 'empty' }
  }

  const body = buildRegionsYamlBody(
    regions,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    spawnCoordinates,
    effectiveDimension,
    useModernWorldHeight,
    useGreetingsAndFarewells,
    greetingSize,
    includeChallengeLevelSubheading
  )
  const stats = getRegionsYmlExportStats(
    regions,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    spawnCoordinates,
    effectiveDimension,
    useModernWorldHeight,
    useGreetingsAndFarewells,
    greetingSize
  )
  const datedName = `${exportFilenamePrefix(worldName, effectiveDimension)}-regions.yml`
  let destination: 'stored' | 'custom' | 'cancel' | 'download' = 'download'
  const promptDescription = options?.promptDescription ?? defaultReleaseDescriptionPrompt

  const published = await publishRegionsYaml({
    body,
    worldName,
    dimension: effectiveDimension,
    stats,
    appVersion: REGION_FORGE_APP_VERSION,
    promptDescription: async (context) => {
      const description = await promptDescription(context)
      if (description == null) return null
      destination = await chooseSaveDestination('exportRegions', [datedName, 'regions.yml'])
      if (destination === 'cancel') return null
      return description
    },
  })

  if (!published.ok) {
    if (published.reason === 'storage') {
      onShowToast('Could not save this release, so the file was not downloaded.', 'error')
    } else if (published.reason === 'conflict') {
      onShowToast('Release history changed before it could be saved, so the file was not downloaded.', 'error')
    }
    return { status: published.reason }
  }

  const delivered = await deliverExportedFiles(
    'exportRegions',
    [
      { filename: datedName, content: published.yaml, mime: 'text/yaml' },
      { filename: 'regions.yml', content: published.yaml, mime: 'text/yaml' },
    ],
    onShowToast,
    undefined,
    destination
  )
  if (delivered === 'failed') {
    return { status: 'folder' }
  }
  if (delivered === 'cancelled') {
    return { status: 'cancelled' }
  }
  return { status: delivered, yaml: published.yaml, generation: published.generation }
}

/** Download the current regions body once, without writing a release. */
export async function exportTestRegionsYAML(
  regions: Region[],
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void,
  includeVillages: boolean = true,
  includeStructures: boolean = true,
  includeHeartRegions: boolean = true,
  includeNerveRegions: boolean = true,
  includeSoulRegions: boolean = true,
  includeSpawnRegion: boolean = false,
  spawnCoordinates?: { x: number; z: number; y?: number; radius?: number } | null,
  dimension?: 'overworld' | 'nether' | 'end',
  worldName: string = 'world',
  useModernWorldHeight: boolean = true,
  useGreetingsAndFarewells: boolean = false,
  greetingSize: 'large' | 'small' | 'chat' = 'large',
  includeChallengeLevelSubheading: boolean = false
): Promise<{ status: 'downloaded' | 'saved' | 'empty' | 'folder' | 'cancelled' }> {
  const effectiveDimension = dimension || 'overworld'
  const enabledRegions = regions.filter(region => !region.disabled)

  if (enabledRegions.length === 0 && (!includeSpawnRegion || effectiveDimension === 'nether' || effectiveDimension === 'end')) {
    onShowToast('No regions to export', 'error')
    return { status: 'empty' }
  }

  const body = buildRegionsYamlBody(
    regions,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    spawnCoordinates,
    effectiveDimension,
    useModernWorldHeight,
    useGreetingsAndFarewells,
    greetingSize,
    includeChallengeLevelSubheading
  )
  const stats = getRegionsYmlExportStats(
    regions,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    spawnCoordinates,
    effectiveDimension,
    useModernWorldHeight,
    useGreetingsAndFarewells,
    greetingSize
  )
  const project = worldName.replace(/[\n\r;]/g, ' ').trim()
  const header = [
    `# Generated by Region Forge ${REGION_FORGE_APP_VERSION}`,
    `# Project: ${project}`,
    '# Generation: unreleased',
    `# region-forge: export-type=regions-yml-test; dimension=${effectiveDimension}; regions=${stats.regionCount}; villages=${stats.villageCount}; structures=${stats.structureCount}; hearts=${stats.heartCount}; nerves=${stats.nerveCount}; souls=${stats.soulCount}; spawn=${stats.spawn}`,
  ].join('\n')
  const delivered = await deliverExportedFiles(
    'exportRegions',
    [{ filename: 'regions-test.yml', content: `${header}\n${body}`, mime: 'text/yaml' }],
    onShowToast,
    (folderName) => `Saved regions-test.yml to ${folderName} without creating a release.`
  )
  if (delivered === 'failed') {
    return { status: 'folder' }
  }
  if (delivered === 'cancelled') {
    return { status: 'cancelled' }
  }
  if (delivered === 'downloaded') {
    onShowToast('Downloaded regions-test.yml without creating a release.', 'info')
  }
  return { status: delivered }
}

// Generate spawn region YAML
function generateSpawnRegionYAML(spawnCoordinates: { x: number; z: number; y: number; radius: number }, useModernWorldHeight: boolean = true): string {
  const { x, z, y, radius } = spawnCoordinates

  const worldMinY = useModernWorldHeight ? -64 : 0
  const worldMaxY = useModernWorldHeight ? 320 : 255

  // Calculate cuboid bounds based on spawn point and radius (XZ and Y use radius)
  const minX = x - radius
  const maxX = x + radius
  const minZ = z - radius
  const maxZ = z + radius
  const minY = Math.max(worldMinY, y - radius)
  const maxY = Math.min(worldMaxY, y + radius)
  
  let yaml = `  spawn:\n`
  yaml += `    min: {x: ${minX}, y: ${minY}, z: ${minZ}}\n`
  yaml += `    max: {x: ${maxX}, y: ${maxY}, z: ${maxZ}}\n`
  yaml += `    members: {}\n`
  yaml += `    flags:\n`
  yaml += `      build: deny\n`
  yaml += `      pvp: deny\n`
  yaml += `      mob-spawning: deny\n`
  yaml += `      creeper-explosion: deny\n`
  yaml += `      other-explosion: deny\n`
  yaml += `      tnt: deny\n`
  yaml += `      greeting: "§2You are in Spawn. This area is safe and protected."\n`
  yaml += `      farewell: "§6You have left Spawn. Your journey begins."\n`
  yaml += `      invincible: allow\n`
  yaml += `    owners: {}\n`
  yaml += `    type: cuboid\n`
  yaml += `    priority: 10\n`
  
  return yaml
}

// Challenge levels are now stored directly as difficulty band names (easy, normal, hard, severe, deadly)
// This mapping provides backward compatibility for imports with old names
const LEGACY_CHALLENGE_TO_BAND: Record<string, string> = {
  Vanilla: 'easy',
  Bronze: 'normal',
  Silver: 'hard',
  Gold: 'severe',
  Platinum: 'deadly'
}

// Migrate old challenge level name to new difficulty band name
function migrateChallengLevel(level?: string): string | undefined {
  if (!level) return undefined
  return LEGACY_CHALLENGE_TO_BAND[level] || level
}

function toRegionId(name: string): string {
  return nameToRegionId(name)
}

/** Plural label, eCore short label, and AA counter (no `Custom.` prefix) per regions-meta §7.1. */
const STRUCTURE_FAMILY_META: Record<StructureType, { label: string; shortLabel: string; counter: string }> = {
  [STRUCTURE_TYPES.ANCIENT_CITY]: { label: 'Ancient Cities', shortLabel: 'Ancient Cities', counter: 'ancient_cities_found' },
  [STRUCTURE_TYPES.BURIED_TREASURE]: { label: 'Buried Treasures', shortLabel: 'Treasures', counter: 'buried_treasures_found' },
  [STRUCTURE_TYPES.DESERT_PYRAMID]: { label: 'Desert Pyramids', shortLabel: 'Desert Pyramids', counter: 'desert_pyramids_found' },
  [STRUCTURE_TYPES.DESERT_WELL]: { label: 'Desert Wells', shortLabel: 'Desert Wells', counter: 'desert_wells_found' },
  [STRUCTURE_TYPES.IGLOO]: { label: 'Igloos', shortLabel: 'Igloos', counter: 'igloos_found' },
  [STRUCTURE_TYPES.JUNGLE_TEMPLE]: { label: 'Jungle Temples', shortLabel: 'Temples', counter: 'jungle_temples_found' },
  [STRUCTURE_TYPES.PILLAGER_OUTPOST]: { label: 'Pillager Outposts', shortLabel: 'Outposts', counter: 'pillager_outposts_found' },
  [STRUCTURE_TYPES.TRAIL_RUINS]: { label: 'Trail Ruins', shortLabel: 'Trail Ruins', counter: 'trail_ruins_found' },
  [STRUCTURE_TYPES.WOODLAND_MANSION]: { label: 'Woodland Mansions', shortLabel: 'Mansions', counter: 'woodland_mansions_found' },
  [STRUCTURE_TYPES.SWAMP_HUT]: { label: 'Swamp Huts', shortLabel: 'Swamp Huts', counter: 'swamp_huts_found' },
  [STRUCTURE_TYPES.SHIPWRECK]: { label: 'Shipwrecks', shortLabel: 'Shipwrecks', counter: 'shipwrecks_found' },
  [STRUCTURE_TYPES.OCEAN_RUIN]: { label: 'Ocean Ruins', shortLabel: 'Ocean Ruins', counter: 'ocean_ruins_found' },
  [STRUCTURE_TYPES.OCEAN_MONUMENT]: { label: 'Ocean Monuments', shortLabel: 'Monuments', counter: 'ocean_monuments_found' },
  [STRUCTURE_TYPES.RUINED_PORTAL]: { label: 'Ruined Portals', shortLabel: 'Portals', counter: 'ruined_portals_found' },
  [STRUCTURE_TYPES.RUINED_PORTAL_NETHER]: { label: 'Nether Ruined Portals', shortLabel: 'Nether Portals', counter: 'nether_ruined_portals_found' },
  [STRUCTURE_TYPES.BASTION_REMNANT]: { label: 'Bastion Remnants', shortLabel: 'Bastions', counter: 'bastions_found' },
  [STRUCTURE_TYPES.FORTRESS]: { label: 'Nether Fortresses', shortLabel: 'Fortresses', counter: 'fortresses_found' },
  [STRUCTURE_TYPES.STRONGHOLD]: { label: 'Strongholds', shortLabel: 'Strongholds', counter: 'strongholds_found' },
  [STRUCTURE_TYPES.TRIAL_CHAMBERS]: { label: 'Trial Chambers', shortLabel: 'Trial Chambers', counter: 'trial_chambers_found' },
}

function pickStructureFamilies(usedTypes: Set<StructureType>): Record<string, { label: string; shortLabel: string; counter: string }> {
  const out: Record<string, { label: string; shortLabel: string; counter: string }> = {}
  for (const t of [...usedTypes].sort()) {
    const meta = STRUCTURE_FAMILY_META[t]
    if (meta) out[t] = { label: meta.label, shortLabel: meta.shortLabel, counter: meta.counter }
  }
  return out
}

function convertDescriptionToLiteralBlock(yamlStr: string): string {
  const regex = /^(\s*(?:description|locationClue|activationClue):)\s*"((?:[^"\\]|\\.)*)"\s*$/gm
  return yamlStr.replace(regex, (_, prefix, quoted) => {
    const unescaped = quoted
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
    const lines = unescaped.split('\n')
    const baseIndent = prefix.match(/^(\s*)/)![1]
    const blockIndent = baseIndent + '  '
    const blockContent = lines.map((l) => blockIndent + l).join('\n')
    return `${prefix} |\n${blockContent}`
  })
}

function getStandardWorldName(dimension: 'overworld' | 'nether' | 'end'): string {
  switch (dimension) {
    case 'overworld':
      return 'world'
    case 'nether':
      return 'world_nether'
    case 'end':
      return 'world_the_end'
    default:
      return 'world'
  }
}

export type RegionsMetaCoords = { x: number; z: number; y?: number }

export type RegionsMetaActivationItem = { id: string; name: string }

export type RegionsMetaRegionRow = {
  id: string
  world: string
  kind: string
  discover: { method: string }
  structureType?: string
  coords?: RegionsMetaCoords
  biomes?: { biome: string; percentage: number }[]
  category?: string
  items?: { id: string; name: string }[]
  activationItem?: RegionsMetaActivationItem
  activationStructure?: string
  locationClue?: string
  activationClue?: string
  theme?: { a: string; b: string }[]
  description?: string
}

function trimmedClue(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** Structures the AMP export can name, including those on disabled parents. Keyed by internal subregion id. */
function metaStructuresById(regions: Region[]): Map<string, Subregion> {
  const byId = new Map<string, Subregion>()
  for (const region of regions) {
    for (const sub of region.subregions ?? []) {
      if (sub.type !== 'structure' || byId.has(sub.id)) continue
      if (!yamlSubregionRegionId(sub)) continue
      byId.set(sub.id, sub)
    }
  }
  return byId
}

function assignAmpActivationMeta(
  row: RegionsMetaRegionRow,
  activation: AmpActivation | null | undefined,
  structures: Map<string, Subregion>
) {
  const item = metaActivationItem(activation)
  if (item) row.activationItem = item
  const structureId = activation?.structureId?.trim()
  const structure = structureId ? structures.get(structureId) : undefined
  if (structure) row.activationStructure = yamlSubregionRegionId(structure)
  const locationClue = trimmedClue(activation?.locationClue)
  if (structure && locationClue) row.locationClue = locationClue
  const activationClue = trimmedClue(activation?.activationClue)
  if (activation?.itemId?.trim() && activationClue) row.activationClue = activationClue
}

/** Catalogue id and display name for an AMP activation item. Omitted when unset. */
export function metaActivationItem(
  activation: AmpActivation | null | undefined
): RegionsMetaActivationItem | undefined {
  const itemId = activation?.itemId?.trim()
  if (!itemId) return undefined
  return { id: itemId, name: getCatalogueItem(itemId)?.name ?? itemId }
}

/** Block coords for regions-meta §3.9; omits `y` when unset. */
export function metaCoordsFromAnchor(
  anchor: { x: number; z: number; y?: number } | null | undefined
): RegionsMetaCoords | undefined {
  if (anchor == null) return undefined
  const coords: RegionsMetaCoords = {
    x: Math.round(anchor.x),
    z: Math.round(anchor.z),
  }
  if (anchor.y !== undefined && !Number.isNaN(anchor.y)) {
    coords.y = Math.round(anchor.y)
  }
  return coords
}

export function isRegionsMetaWater(
  region: Region,
  dimension: 'overworld' | 'nether' | 'end'
): boolean {
  return region.isWater === true && dimension === 'overworld'
}

export interface BuildRegionsMetaParams {
  regions: Region[]
  dimension: 'overworld' | 'nether' | 'end'
  spawnState: { coordinates: { x: number; z: number; y: number } | null; radius: number }
  includeVillages: boolean
  includeStructures: boolean
  includeHeartRegions: boolean
  includeNerveRegions: boolean
  includeSoulRegions: boolean
  includeSpawnRegion: boolean
  mapState?: MapState | null
  excludeDescriptions?: boolean
}

export function buildRegionsMetaRoot(params: BuildRegionsMetaParams): Record<string, unknown> | null {
  const {
    regions,
    dimension: dim,
    spawnState,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    mapState,
    excludeDescriptions,
  } = params

  const hasSpawnCoords = !!spawnState.coordinates
  const hasSpawnRegion = dim === 'overworld' && includeSpawnRegion && hasSpawnCoords && !!spawnState.radius
  const enabledRegions = regions.filter(region => !region.disabled)
  const biomeImage = mapState?.biomeImage ?? mapState?.terrainImage ?? mapState?.image ?? null
  const originOffset = mapState?.originOffset ?? null

  const metaRegions: RegionsMetaRegionRow[] = []
  const usedStructureTypes = new Set<StructureType>()
  const structuresById = metaStructuresById(regions)

  if (hasSpawnRegion) {
    metaRegions.push({
      id: 'spawn',
      world: dim,
      kind: 'system',
      discover: { method: 'disabled' },
    })
  }

  for (const region of enabledRegions) {
    const mainId = toRegionId(region.name)
    const isWater = isRegionsMetaWater(region, dim)
    const regionEntry: RegionsMetaRegionRow = {
      id: mainId,
      world: dim,
      kind: isWater ? 'water' : 'region',
      discover: {
        method: region.hasSpawn === true ? 'first_join' : 'on_enter',
      },
    }
    if (region.description && !excludeDescriptions) regionEntry.description = region.description
    if (region.minecraftCategory) regionEntry.category = region.minecraftCategory
    if (region.minecraftItems && region.minecraftItems.length > 0) regionEntry.items = region.minecraftItems
    if (region.regionTheme && region.regionTheme.length > 0) regionEntry.theme = region.regionTheme
    if (dim !== 'end' && biomeImage && region.points.length >= 3) {
      const breakdown = scanBiomes(region, biomeImage, originOffset)
      if (breakdown && breakdown.length > 0) {
        regionEntry.biomes = breakdown.map(({ biome, percentage }) => ({ biome, percentage }))
      }
    }
    metaRegions.push(regionEntry)

    if (includeHeartRegions && region.centerPoint != null) {
      const heartRow: RegionsMetaRegionRow = {
        id: `heart_of_${mainId}`,
        world: dim,
        kind: 'heart',
        discover: { method: 'on_enter' },
      }
      const heartCoords = metaCoordsFromAnchor(region.centerPoint)
      if (heartCoords) heartRow.coords = heartCoords
      assignAmpActivationMeta(heartRow, region.heartActivation, structuresById)
      metaRegions.push(heartRow)
    }

    if (includeNerveRegions && region.nervePoint != null && dim === 'overworld') {
      const nerveRow: RegionsMetaRegionRow = {
        id: `nerve_of_${mainId}`,
        world: dim,
        kind: 'nerve',
        discover: { method: 'on_enter' },
      }
      const nerveCoords = metaCoordsFromAnchor(region.nervePoint)
      if (nerveCoords) nerveRow.coords = nerveCoords
      assignAmpActivationMeta(nerveRow, region.nerveActivation, structuresById)
      metaRegions.push(nerveRow)
    }

    if (includeSoulRegions && region.soulPoint != null && dim === 'overworld') {
      const soulRow: RegionsMetaRegionRow = {
        id: `soul_of_${mainId}`,
        world: dim,
        kind: 'soul',
        discover: { method: 'on_enter' },
      }
      const soulCoords = metaCoordsFromAnchor(region.soulPoint)
      if (soulCoords) soulRow.coords = soulCoords
      assignAmpActivationMeta(soulRow, region.soulActivation, structuresById)
      metaRegions.push(soulRow)
    }

    if ((includeVillages || includeStructures) && region.subregions) {
      for (const sub of region.subregions) {
        if (sub.type === 'village' && includeVillages && dim !== 'nether') {
          const villageRow: RegionsMetaRegionRow = {
            id: toRegionId(sub.name),
            world: dim,
            kind: 'village',
            discover: { method: 'on_enter' },
          }
          const villageCoords = metaCoordsFromAnchor({ x: sub.x, z: sub.z, y: sub.y })
          if (villageCoords) villageRow.coords = villageCoords
          metaRegions.push(villageRow)
        }
        if (
          sub.type === 'structure' &&
          includeStructures &&
          sub.structureType &&
          isStructureTypeAllowed(dim, sub.structureType)
        ) {
          usedStructureTypes.add(sub.structureType)
          const structureRow: RegionsMetaRegionRow = {
            id: yamlSubregionRegionId(sub),
            world: dim,
            kind: 'structure',
            structureType: sub.structureType,
            discover: { method: 'on_enter' },
          }
          const structureCoords = metaCoordsFromAnchor({ x: sub.x, z: sub.z, y: sub.y })
          if (structureCoords) structureRow.coords = structureCoords
          metaRegions.push(structureRow)
        }
      }
    }
  }

  if (metaRegions.length === 0) return null

  const root: Record<string, unknown> = {
    format: 1,
    world: dim,
    regions: metaRegions,
  }

  if (usedStructureTypes.size > 0) {
    root.structureFamilies = pickStructureFamilies(usedStructureTypes)
  }

  if (dim === 'overworld' && hasSpawnCoords) {
    root.spawnCenter = {
      world: getStandardWorldName(dim),
      x: spawnState.coordinates!.x,
      y: spawnState.coordinates!.y,
      z: spawnState.coordinates!.z,
    }
  }

  const spawnStartRegion = enabledRegions.find(r => r.hasSpawn === true && r.isWater !== true)
  const hasSpawnRegionWithHasSpawn = dim === 'overworld' && hasSpawnCoords && !!spawnStartRegion
  if (hasSpawnRegionWithHasSpawn) {
    const startRegion = spawnStartRegion!
    root.onboarding = {
      startRegionId: toRegionId(startRegion.name),
      teleport: {
        world: getStandardWorldName(dim),
        x: spawnState.coordinates!.x,
        y: spawnState.coordinates!.y,
        z: spawnState.coordinates!.z,
      },
    }
  }

  const regionBands: Record<string, string> = {}
  for (const r of enabledRegions) {
    if (r.challengeLevel) {
      const band = migrateChallengLevel(r.challengeLevel)
      if (band) {
        regionBands[toRegionId(r.name)] = band
      }
    }
  }
  const hasVillagesForLevelled = includeVillages && enabledRegions.some(r => r.subregions?.some(s => s.type === 'village'))
  if (Object.keys(regionBands).length > 0 || hasVillagesForLevelled) {
    root.levelledMobs = {
      ...(dim !== 'nether' ? { villageBandStrategy: 'easy' as const } : {}),
      ...(Object.keys(regionBands).length > 0 ? { regionBands } : {}),
    }
  }

  return root
}

export async function exportRegionsMetaYAML(
  regions: Region[],
  dimension: 'overworld' | 'nether' | 'end',
  worldName: string,
  spawnState: { coordinates: { x: number; z: number; y: number } | null; radius: number },
  includeVillages: boolean,
  includeStructures: boolean,
  includeHeartRegions: boolean,
  includeNerveRegions: boolean,
  includeSoulRegions: boolean,
  includeSpawnRegion: boolean,
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void,
  mapState?: MapState | null,
  excludeDescriptions?: boolean
): Promise<void> {
  const root = buildRegionsMetaRoot({
    regions,
    dimension,
    spawnState,
    includeVillages,
    includeStructures,
    includeHeartRegions,
    includeNerveRegions,
    includeSoulRegions,
    includeSpawnRegion,
    mapState,
    excludeDescriptions,
  })

  if (!root) {
    onShowToast('No regions to export', 'error')
    return
  }

  const prefix = exportFilenamePrefix(worldName, dimension)
  const filename = `${prefix}-regions-meta.yml`
  try {
    let yamlStr = yaml.dump(root, { lineWidth: -1, noRefs: true })
    yamlStr = convertDescriptionToLiteralBlock(yamlStr)
    await deliverExportedFiles(
      'exportMeta',
      [{ filename, content: yamlStr, mime: 'text/yaml' }],
      onShowToast
    )
  } catch {
    onShowToast(`Failed to generate ${filename}`, 'error')
  }
}

// Import map data from JSON file
export function importMapData(file: File): Promise<MapExportData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string
        const data: MapExportData = JSON.parse(content)
        
        // Validate the imported data
        if (!data.version || !data.regions || !data.mapState) {
          throw new Error('Invalid file format')
        }
        
        // Handle legacy imports that don't have worldName
        if (!data.worldName) {
          data.worldName = 'world'
        }
        
        // Migrate old challenge level names to new difficulty band names; ensure labelPosition is preserved
        data.regions = data.regions.map(region => ({
          ...region,
          challengeLevel: migrateChallengLevel(region.challengeLevel) as Region['challengeLevel'],
          labelPosition: region.labelPosition ?? null
        }))
        
        resolve(data)
      } catch (error) {
        reject(new Error('Failed to parse import file'))
      }
    }
    
    reader.onerror = () => {
      reject(new Error('Failed to read import file'))
    }
    
    reader.readAsText(file)
  })
}

// Load image from base64 data (for complete map imports)
export function loadImageFromBase64(base64Data: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = base64Data
  })
}

// Load image from source URL (for imports)
export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    // Set crossOrigin to anonymous to allow canvas export if the server supports CORS
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

// Validate imported data structure
export function validateImportData(data: any): data is MapExportData {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof data.version === 'string' &&
    Array.isArray(data.regions) &&
    typeof data.mapState === 'object' &&
    data.mapState !== null &&
    typeof data.exportDate === 'string'
  )
}
