export type ChallengeLevel = 'easy' | 'normal' | 'hard' | 'severe' | 'deadly'

export const STRUCTURE_TYPES = {
  JUNGLE_TEMPLE: 'jungle_temple',
  IGLOO: 'igloo',
  DESERT_PYRAMID: 'desert_pyramid',
  DESERT_WELL: 'desert_well',
  PILLAGER_OUTPOST: 'pillager_outpost',
  ANCIENT_CITY: 'ancient_city',
  TRAIL_RUINS: 'trail_ruins',
  BURIED_TREASURE: 'buried_treasure',
  WOODLAND_MANSION: 'woodland_mansion',
  SWAMP_HUT: 'swamp_hut',
  SHIPWRECK: 'shipwreck',
  OCEAN_RUIN: 'ocean_ruin',
  OCEAN_MONUMENT: 'ocean_monument',
  RUINED_PORTAL: 'ruined_portal',
  RUINED_PORTAL_NETHER: 'ruined_portal_nether',
  BASTION_REMNANT: 'bastion_remnant',
  FORTRESS: 'fortress',
  STRONGHOLD: 'stronghold',
  TRIAL_CHAMBERS: 'trial_chambers',
} as const

export type StructureType = typeof STRUCTURE_TYPES[keyof typeof STRUCTURE_TYPES]

/** Item, structure and clues bound to one placed AMP. Either id may stand alone; the record is omitted when both ids are absent. */
export type AmpActivation = {
  itemId?: string
  structureId?: string
  locationClue?: string
  activationClue?: string
}

export type AmpKind = 'heart' | 'nerve' | 'soul'

export type Region = {
  id: string
  name: string
  description?: string
  points: { x: number; z: number }[]
  originalPoints?: { x: number; z: number }[]
  scaleFactor?: number
  centerPoint?: { x: number; z: number; y?: number } | null
  /** Optional nerve anchor (parallel to centerPoint / heart); separate WG nerve_of_* cuboid when exported. */
  nervePoint?: { x: number; z: number; y?: number } | null
  /** Optional soul anchor (parallel to nerve); separate WG soul_of_* cuboid when exported. Overworld only. */
  soulPoint?: { x: number; z: number; y?: number } | null
  /** Activation item for the placed heart. Cleared when `centerPoint` is removed. */
  heartActivation?: AmpActivation | null
  /** Activation item for the placed nerve. Cleared when `nervePoint` is removed. */
  nerveActivation?: AmpActivation | null
  /** Activation item for the placed soul. Cleared when `soulPoint` is removed. */
  soulActivation?: AmpActivation | null
  labelPosition?: { x: number; z: number } | null
  subregions?: Subregion[]
  challengeLevel?: ChallengeLevel
  hasSpawn?: boolean
  /** When true, regions-meta exports as kind: water with discover.method: on_enter. */
  isWater?: boolean
  disabled?: boolean
  minecraftCategory?: string
  minecraftItems?: { id: string; name: string }[]
  regionTheme?: { a: string; b: string }[]
}

export type Subregion = {
  id: string
  name: string
  x: number
  z: number
  radius: number
  type: 'village' | 'structure'
  /** Specific structure kind for type === 'structure'. Used for display and future icon key. */
  structureType?: StructureType
  /** Optional Y coordinate (structures need it for some YAML; villages/teleport). */
  y?: number
  /** Optional vertical span for village export cuboid; undefined uses auto defaults. */
  height?: number
  details?: string
  parentRegionId?: string
  /** True when a numeric suffix was added so the exported id stayed unique. */
  nameNeedsReview?: boolean
  /** Optional polygonal X/Z boundary. Present with boundaryMinY and boundaryMaxY. */
  boundaryPoints?: { x: number; z: number }[]
  /** Inclusive WorldGuard min-y for a polygonal structure boundary. */
  boundaryMinY?: number
  /** Inclusive WorldGuard max-y for a polygonal structure boundary. */
  boundaryMaxY?: number
}

export type WorldCoordinate = {
  x: number
  z: number
}

/** Spawn position: x/z from map or manual, y manual only (default 0). */
export type SpawnCoordinate = {
  x: number
  z: number
  y: number
}

export type PixelCoordinate = {
  x: number
  y: number
}

export type SpawnState = {
  coordinates: SpawnCoordinate | null
  isPlacing: boolean
  radius: number
}

export type MapState = {
  image: HTMLImageElement | null
  terrainImage: HTMLImageElement | null
  biomeImage: HTMLImageElement | null
  terrainVisible: boolean
  terrainOpacity: number
  biomeVisible: boolean
  biomeOpacity: number
  scale: number
  offsetX: number
  offsetY: number
  isDragging: boolean
  lastMousePos: { x: number; y: number } | null
  originSelected: boolean
  originOffset: { x: number; y: number } | null
  imageOpacity: number
}

export type EditMode = {
  isEditing: boolean
  editingRegionId: string | null
  draggingPointIndex: number | null
  isMovingRegion: boolean
  movingRegionId: string | null
  moveStartPosition: { x: number; z: number } | null
  originalRegionPoints: { x: number; z: number }[] | null
  isSplittingRegion: boolean
  splittingRegionId: string | null
  splitPoints: { x: number; z: number }[]
}

export type HighlightMode = {
  highlightAll: boolean
  showRegions: boolean
  showVillages: boolean
  showStructures: boolean
  showHearts: boolean
  showNerves: boolean
  showSouls: boolean
  showChallengeLevels: boolean
  showGrid: boolean
  showNames: boolean
  /** Per-structure-type visibility on the map. Undefined or true = show, false = hide. */
  visibleStructureTypes?: Partial<Record<StructureType, boolean>>
  /** When set, this structure type is highlighted on the map (e.g. ring around markers). */
  highlightedStructureType?: StructureType | null
}

export type CustomMarker = {
  id: string
  coordinates: WorldCoordinate
  type?: 'custom' | 'orphaned_village'
  details?: string
  villageType?: string
}