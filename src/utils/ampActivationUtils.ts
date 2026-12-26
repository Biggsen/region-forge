import type { AmpActivation, AmpKind, Region, StructureType, Subregion } from '../types'
import { STRUCTURE_TYPES } from '../types'
import { getCatalogueItems, isValidUnitBuy } from './minecraftUtils'

export const AMP_ACTIVATION_MIN_PRICE = 30
export const AMP_ACTIVATION_MAX_PRICE = 120

export const AMP_STRUCTURE_MIN_DISTANCE = 250
export const AMP_STRUCTURE_MAX_DISTANCE = 1000

const STRUCTURE_TYPE_LABELS: Record<StructureType, string> = {
  [STRUCTURE_TYPES.JUNGLE_TEMPLE]: 'Jungle Temple',
  [STRUCTURE_TYPES.IGLOO]: 'Igloo',
  [STRUCTURE_TYPES.DESERT_PYRAMID]: 'Desert Pyramid',
  [STRUCTURE_TYPES.DESERT_WELL]: 'Desert Well',
  [STRUCTURE_TYPES.PILLAGER_OUTPOST]: 'Pillager Outpost',
  [STRUCTURE_TYPES.ANCIENT_CITY]: 'Ancient City',
  [STRUCTURE_TYPES.TRAIL_RUINS]: 'Trail Ruins',
  [STRUCTURE_TYPES.BURIED_TREASURE]: 'Buried Treasure',
  [STRUCTURE_TYPES.WOODLAND_MANSION]: 'Woodland Mansion',
  [STRUCTURE_TYPES.SWAMP_HUT]: 'Swamp Hut',
  [STRUCTURE_TYPES.SHIPWRECK]: 'Shipwreck',
  [STRUCTURE_TYPES.OCEAN_RUIN]: 'Ocean Ruin',
  [STRUCTURE_TYPES.OCEAN_MONUMENT]: 'Ocean Monument',
  [STRUCTURE_TYPES.RUINED_PORTAL]: 'Ruined Portal',
  [STRUCTURE_TYPES.NETHER_FORTRESS]: 'Nether Fortress',
  [STRUCTURE_TYPES.BASTION]: 'Bastion Remnant',
  [STRUCTURE_TYPES.NETHER_RUINED_PORTAL]: 'Nether Ruined Portal',
}

export type ActivationAssignment = {
  regionId: string
  kind: AmpKind
  itemId: string | null
}

export type StructureAssignment = {
  regionId: string
  kind: AmpKind
  structureId: string | null
}

export type PlacedAmp = {
  regionId: string
  regionName: string
  kind: AmpKind
  itemId: string | null
  structureId: string | null
  locationClue: string | null
  activationClue: string | null
  x: number
  z: number
}

export type ClueUpdate = {
  regionId: string
  kind: AmpKind
  /** `null` clears the clue. Leave the field out to keep the stored text. */
  locationClue?: string | null
  /** `null` clears the clue. Leave the field out to keep the stored text. */
  activationClue?: string | null
}

export type NamedStructure = {
  id: string
  name: string
  structureType: string
  typeLabel: string
  x: number
  z: number
  parentRegionName: string
}

type AnchorPoint = { x: number; z: number; y?: number }

const AMP_KINDS: AmpKind[] = ['heart', 'nerve', 'soul']

export function isInActivationPriceRange(price: number): boolean {
  return price >= AMP_ACTIVATION_MIN_PRICE && price <= AMP_ACTIVATION_MAX_PRICE
}

export function eligibleActivationItemIds(
  items: { id: string; unitBuy?: number }[]
): string[] {
  return items
    .filter(item => item.unitBuy !== undefined && isValidUnitBuy(item.unitBuy) && isInActivationPriceRange(item.unitBuy))
    .map(item => item.id)
}

export function getEligibleActivationItemIds(): string[] {
  return eligibleActivationItemIds(getCatalogueItems())
}

function presentId(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  return value
}

function presentClue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export function normalizeAmpActivation(value: unknown): AmpActivation | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const itemId = presentId(record.itemId)
  const structureId = presentId(record.structureId)
  if (!itemId && !structureId) return null
  const activation: AmpActivation = {}
  if (itemId) activation.itemId = itemId
  if (structureId) activation.structureId = structureId
  const locationClue = presentClue(record.locationClue)
  const activationClue = presentClue(record.activationClue)
  if (locationClue) activation.locationClue = locationClue
  if (activationClue) activation.activationClue = activationClue
  return activation
}

function readActivation(region: Region, kind: AmpKind): AmpActivation | null {
  const raw = kind === 'heart' ? region.heartActivation : kind === 'nerve' ? region.nerveActivation : region.soulActivation
  return normalizeAmpActivation(raw)
}

function withActivation(region: Region, kind: AmpKind, activation: AmpActivation | null): Region {
  if (kind === 'heart') return { ...region, heartActivation: activation }
  if (kind === 'nerve') return { ...region, nerveActivation: activation }
  return { ...region, soulActivation: activation }
}

function sameActivation(a: AmpActivation | null, b: AmpActivation | null): boolean {
  if (!a || !b) return a === b
  return a.itemId === b.itemId
    && a.structureId === b.structureId
    && a.locationClue === b.locationClue
    && a.activationClue === b.activationClue
}

function withIds(existing: AmpActivation | null, itemId: string | undefined, structureId: string | undefined): AmpActivation | null {
  if (!itemId && !structureId) return null
  const next: AmpActivation = {}
  if (itemId) next.itemId = itemId
  if (structureId) next.structureId = structureId
  return next
}

function mergeActivationField(
  existing: AmpActivation | null,
  field: 'itemId' | 'structureId',
  value: string | null
): AmpActivation | null {
  const itemId = field === 'itemId' ? presentId(value) : existing?.itemId
  const structureId = field === 'structureId' ? presentId(value) : existing?.structureId
  const next = withIds(existing, itemId, structureId)
  if (!next) return null
  const itemChanged = field === 'itemId' && itemId !== existing?.itemId
  const structureChanged = field === 'structureId' && structureId !== existing?.structureId
  if (!structureChanged && existing?.locationClue) next.locationClue = existing.locationClue
  if (!itemChanged && existing?.activationClue) next.activationClue = existing.activationClue
  return next
}

function hasPlacedPolygon(region: Region): boolean {
  return region.points.length >= 3
}

function anchorPoint(region: Region, kind: AmpKind): AnchorPoint | null | undefined {
  if (kind === 'heart') return region.centerPoint
  if (kind === 'nerve') return region.nervePoint
  return region.soulPoint
}

/** Replaces one AMP's coordinates. Removing the point also removes its activation record. */
export function withAnchorPoint(region: Region, kind: AmpKind, point: AnchorPoint | null): Region {
  if (kind === 'heart') {
    if (point === null) return { ...region, centerPoint: null, heartActivation: null }
    return { ...region, centerPoint: point }
  }
  if (kind === 'nerve') {
    if (point === null) return { ...region, nervePoint: null, nerveActivation: null }
    return { ...region, nervePoint: point }
  }
  if (point === null) return { ...region, soulPoint: null, soulActivation: null }
  return { ...region, soulPoint: point }
}

export function listPlacedAmps(regions: Region[]): PlacedAmp[] {
  const placed: PlacedAmp[] = []
  for (const region of regions) {
    if (!hasPlacedPolygon(region)) continue
    for (const kind of AMP_KINDS) {
      const point = anchorPoint(region, kind)
      if (point == null) continue
      const activation = readActivation(region, kind)
      placed.push({
        regionId: region.id,
        regionName: region.name,
        kind,
        itemId: activation?.itemId ?? null,
        structureId: activation?.structureId ?? null,
        locationClue: activation?.locationClue ?? null,
        activationClue: activation?.activationClue ?? null,
        x: point.x,
        z: point.z
      })
    }
  }
  return placed
}

export function itemIdTakenByOtherAmp(
  placed: PlacedAmp[],
  regionId: string,
  kind: AmpKind,
  itemId: string
): boolean {
  return placed.some(amp => amp.itemId === itemId && (amp.regionId !== regionId || amp.kind !== kind))
}

export function structureIdTakenByOtherAmp(
  placed: PlacedAmp[],
  regionId: string,
  kind: AmpKind,
  structureId: string
): boolean {
  return placed.some(amp => amp.structureId === structureId && (amp.regionId !== regionId || amp.kind !== kind))
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const swap = copy[i]
    copy[i] = copy[j]
    copy[j] = swap
  }
  return copy
}

export function planBulkActivationAssignments(
  placed: PlacedAmp[],
  eligibleIds: string[],
  rng: () => number = Math.random
): { ok: true; assignments: ActivationAssignment[] } | { ok: false; needed: number; available: number } {
  const uniqueEligible = [...new Set(eligibleIds)]
  if (uniqueEligible.length < placed.length) {
    return { ok: false, needed: placed.length, available: uniqueEligible.length }
  }
  const shuffled = shuffle(uniqueEligible, rng)
  return {
    ok: true,
    assignments: placed.map((amp, index) => ({
      regionId: amp.regionId,
      kind: amp.kind,
      itemId: shuffled[index]
    }))
  }
}

export function planIndividualActivation(
  placed: PlacedAmp[],
  target: { regionId: string; kind: AmpKind },
  eligibleIds: string[],
  rng: () => number = Math.random
): string | null {
  const excluded = new Set<string>()
  for (const amp of placed) {
    if (amp.itemId) excluded.add(amp.itemId)
  }
  const current = placed.find(amp => amp.regionId === target.regionId && amp.kind === target.kind)
  if (current?.itemId) excluded.add(current.itemId)
  const choices = [...new Set(eligibleIds)].filter(id => !excluded.has(id))
  if (choices.length === 0) return null
  const index = Math.min(choices.length - 1, Math.floor(rng() * choices.length))
  return choices[index]
}

function applyFieldAssignments(
  regions: Region[],
  assignments: { regionId: string; kind: AmpKind }[],
  field: 'itemId' | 'structureId',
  valueOf: (assignment: { regionId: string; kind: AmpKind }) => string | null
): Region[] {
  if (assignments.length === 0) return regions
  const byRegion = new Map<string, { regionId: string; kind: AmpKind }[]>()
  for (const assignment of assignments) {
    const list = byRegion.get(assignment.regionId) ?? []
    list.push(assignment)
    byRegion.set(assignment.regionId, list)
  }
  let changed = false
  const nextRegions = regions.map(region => {
    const updates = byRegion.get(region.id)
    if (!updates) return region
    let next = region
    for (const update of updates) {
      if (anchorPoint(next, update.kind) == null) continue
      const existing = readActivation(next, update.kind)
      const activation = mergeActivationField(existing, field, valueOf(update))
      if (sameActivation(existing, activation)) continue
      next = withActivation(next, update.kind, activation)
      changed = true
    }
    return next
  })
  return changed ? nextRegions : regions
}

export function applyActivationAssignments(regions: Region[], assignments: ActivationAssignment[]): Region[] {
  return applyFieldAssignments(regions, assignments, 'itemId', assignment => (assignment as ActivationAssignment).itemId)
}

export function applyStructureAssignments(regions: Region[], assignments: StructureAssignment[]): Region[] {
  return applyFieldAssignments(regions, assignments, 'structureId', assignment => (assignment as StructureAssignment).structureId)
}

function activationWithoutClues(value: AmpActivation | null | undefined): AmpActivation | null {
  const activation = normalizeAmpActivation(value)
  if (!activation) return null
  const next: AmpActivation = {}
  if (activation.itemId) next.itemId = activation.itemId
  if (activation.structureId) next.structureId = activation.structureId
  return next
}

function activationWithoutLocationClue(value: AmpActivation | null | undefined): AmpActivation | null {
  const activation = normalizeAmpActivation(value)
  if (!activation) return null
  const next: AmpActivation = {}
  if (activation.itemId) next.itemId = activation.itemId
  if (activation.structureId) next.structureId = activation.structureId
  if (activation.activationClue) next.activationClue = activation.activationClue
  return next
}

/** Drops both clues. Used when the AMP's region is renamed. */
export function regionWithCluesCleared(region: Region): Region {
  return {
    ...region,
    heartActivation: activationWithoutClues(region.heartActivation),
    nerveActivation: activationWithoutClues(region.nerveActivation),
    soulActivation: activationWithoutClues(region.soulActivation)
  }
}

/** Drops location clues that name a structure whose id is being renamed or removed. */
export function clearLocationCluesForStructure(regions: Region[], structureId: string): Region[] {
  let changed = false
  const nextRegions = regions.map(region => {
    let next = region
    for (const kind of AMP_KINDS) {
      const activation = readActivation(next, kind)
      if (activation?.structureId !== structureId || !activation.locationClue) continue
      next = withActivation(next, kind, activationWithoutLocationClue(activation))
      changed = true
    }
    return next
  })
  return changed ? nextRegions : regions
}

/** A deleted structure never returns with the same id, so its location clue cannot stay valid. */
export function clearDanglingLocationClues(regions: Region[]): Region[] {
  const live = new Set(listNamedStructures(regions).map(structure => structure.id))
  let changed = false
  const nextRegions = regions.map(region => {
    let next = region
    for (const kind of AMP_KINDS) {
      const activation = readActivation(next, kind)
      if (!activation?.structureId || !activation.locationClue || live.has(activation.structureId)) continue
      next = withActivation(next, kind, activationWithoutLocationClue(activation))
      changed = true
    }
    return next
  })
  return changed ? nextRegions : regions
}

function mergeClues(existing: AmpActivation, update: ClueUpdate): AmpActivation | null {
  const next = withIds(existing, existing.itemId, existing.structureId)
  if (!next) return null
  const locationClue = update.locationClue === undefined ? existing.locationClue : presentClue(update.locationClue)
  const activationClue = update.activationClue === undefined ? existing.activationClue : presentClue(update.activationClue)
  if (locationClue) next.locationClue = locationClue
  if (activationClue) next.activationClue = activationClue
  return next
}

export function applyClueUpdates(regions: Region[], updates: ClueUpdate[]): Region[] {
  if (updates.length === 0) return regions
  const byRegion = new Map<string, ClueUpdate[]>()
  for (const update of updates) {
    const list = byRegion.get(update.regionId) ?? []
    list.push(update)
    byRegion.set(update.regionId, list)
  }
  let changed = false
  const nextRegions = regions.map(region => {
    const list = byRegion.get(region.id)
    if (!list) return region
    let next = region
    for (const update of list) {
      if (anchorPoint(next, update.kind) == null) continue
      const existing = readActivation(next, update.kind)
      if (!existing) continue
      const activation = mergeClues(existing, update)
      if (sameActivation(existing, activation)) continue
      next = withActivation(next, update.kind, activation)
      changed = true
    }
    return next
  })
  return changed ? nextRegions : regions
}

export function structureTypeLabel(structureType: string | undefined): string {
  if (!structureType) return 'Structure'
  return STRUCTURE_TYPE_LABELS[structureType as StructureType] ?? structureType
}

export function listNamedStructures(regions: Region[]): NamedStructure[] {
  const seen = new Set<string>()
  const structures: NamedStructure[] = []
  for (const region of regions) {
    for (const sub of region.subregions ?? []) {
      const named = namedStructure(sub, region.name)
      if (!named || seen.has(named.id)) continue
      if (sub.structureType === STRUCTURE_TYPES.NETHER_FORTRESS || sub.structureType === STRUCTURE_TYPES.BASTION || sub.structureType === STRUCTURE_TYPES.NETHER_RUINED_PORTAL) continue
      seen.add(named.id)
      structures.push(named)
    }
  }
  return structures
}

function namedStructure(sub: Subregion, parentRegionName: string): NamedStructure | null {
  if (sub.type !== 'structure') return null
  const name = sub.name.trim()
  if (!name) return null
  return {
    id: sub.id,
    name,
    structureType: sub.structureType ?? '',
    typeLabel: structureTypeLabel(sub.structureType),
    x: sub.x,
    z: sub.z,
    parentRegionName: parentRegionName.trim()
  }
}

export function horizontalDistance(ax: number, az: number, sx: number, sz: number): number {
  return Math.hypot(ax - sx, az - sz)
}

export function isInStructureDistance(distance: number): boolean {
  return distance >= AMP_STRUCTURE_MIN_DISTANCE && distance <= AMP_STRUCTURE_MAX_DISTANCE
}

export function displayStructureDistance(distance: number): number {
  return Math.round(distance)
}

function structuresInRange(
  amp: { x: number; z: number },
  structures: { id: string; x: number; z: number }[]
): string[] {
  return structures
    .filter(structure => isInStructureDistance(horizontalDistance(amp.x, amp.z, structure.x, structure.z)))
    .map(structure => structure.id)
}

/** Shuffles both sides, then finds a maximum cardinality matching. Unmatched AMPs stay unassigned. */
export function planBulkStructureAssignments(
  amps: { regionId: string; kind: AmpKind; x: number; z: number }[],
  structures: { id: string; x: number; z: number }[],
  rng: () => number = Math.random
): { assignments: StructureAssignment[]; unassigned: number } {
  const uniqueStructures: { id: string; x: number; z: number }[] = []
  const seen = new Set<string>()
  for (const structure of structures) {
    if (seen.has(structure.id)) continue
    seen.add(structure.id)
    uniqueStructures.push(structure)
  }
  const adjacency = amps.map(amp => shuffle(structuresInRange(amp, uniqueStructures), rng))
  const order = shuffle(amps.map((_, index) => index), rng)
  const structureOwner = new Map<string, number>()

  const visit = (ampIndex: number, seenStructures: Set<string>): boolean => {
    for (const structureId of adjacency[ampIndex]) {
      if (seenStructures.has(structureId)) continue
      seenStructures.add(structureId)
      const owner = structureOwner.get(structureId)
      if (owner === undefined || visit(owner, seenStructures)) {
        structureOwner.set(structureId, ampIndex)
        return true
      }
    }
    return false
  }

  for (const ampIndex of order) {
    visit(ampIndex, new Set())
  }

  const matched = new Map<number, string>()
  for (const [structureId, ampIndex] of structureOwner) {
    matched.set(ampIndex, structureId)
  }

  const assignments = amps.map((amp, index) => ({
    regionId: amp.regionId,
    kind: amp.kind,
    structureId: matched.get(index) ?? null
  }))
  return {
    assignments,
    unassigned: assignments.filter(assignment => assignment.structureId === null).length
  }
}

export function planIndividualStructure(
  amp: { x: number; z: number; structureId: string | null },
  structures: { id: string; x: number; z: number }[],
  takenIds: Set<string>,
  rng: () => number = Math.random
): string | null {
  const choices = structures.filter(structure => {
    if (structure.id === amp.structureId) return false
    if (takenIds.has(structure.id)) return false
    return isInStructureDistance(horizontalDistance(amp.x, amp.z, structure.x, structure.z))
  })
  if (choices.length === 0) return null
  const index = Math.min(choices.length - 1, Math.floor(rng() * choices.length))
  return choices[index].id
}
