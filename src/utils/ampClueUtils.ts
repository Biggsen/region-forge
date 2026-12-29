import type { AmpKind, Region } from '../types'
import { AMP_CLUE_INSTRUCTIONS } from './ampClueInstructions'
import { getCatalogueItem } from './minecraftUtils'
import {
  applyClueUpdates,
  listNamedStructures,
  listPlacedAmps,
  type ClueUpdate,
  type NamedStructure,
  type PlacedAmp
} from './ampActivationUtils'

export const AMP_CLUE_SCHEMA_VERSION = 1

const AMP_LABEL: Record<AmpKind, string> = {
  heart: 'Heart',
  nerve: 'Nerve',
  soul: 'Soul'
}

const AMP_TYPES = new Set<AmpKind>(['heart', 'nerve', 'soul'])

export function ampDisplayName(kind: AmpKind, regionName: string): string {
  return `${AMP_LABEL[kind]} of ${regionName}`
}

export const AMP_CLUE_OUTPUT_SCHEMA = {
  schemaVersion: AMP_CLUE_SCHEMA_VERSION,
  clues: [
    {
      regionId: '<existing-region-id>',
      regionName: '<current-region-name>',
      ampType: 'heart',
      itemId: '<existing-item-id>',
      structureId: '<existing-subregion-id>',
      structureName: '<current-structure-name>',
      locationClue: 'Include only when a location clue was requested.',
      activationClue: 'Include only when an activation clue was requested. Omit this field when the item cannot be identified reliably.'
    }
  ]
}

export type AmpClueExportRecord = {
  regionId: string
  regionName: string
  ampType: AmpKind
  ampName: string
  itemId: string
  itemName: string
  structureId: string
  structureName: string
  structureType: string
  structureParentRegionName?: string
  locationClue?: string
  activationClue?: string
  needsLocationClue: boolean
  needsActivationClue: boolean
}

export type AmpClueExportDocument = {
  schemaVersion: number
  worldName: string
  dimension: 'overworld' | 'nether' | 'end'
  instructions: string
  outputSchema: typeof AMP_CLUE_OUTPUT_SCHEMA
  referenceClues: string[]
  amps: AmpClueExportRecord[]
}

type EligibleAmp = {
  amp: PlacedAmp
  structure: NamedStructure
}

function clueStructures(regions: Region[], dimension: 'overworld' | 'nether' | 'end'): NamedStructure[] {
  return dimension === 'end' ? [] : listNamedStructures(regions)
}

function eligibleAmps(regions: Region[], dimension: 'overworld' | 'nether' | 'end'): EligibleAmp[] {
  const structures = clueStructures(regions, dimension)
  const byId = new Map(structures.map(structure => [structure.id, structure]))
  const eligible: EligibleAmp[] = []
  for (const amp of listPlacedAmps(regions)) {
    if (dimension === 'nether' && amp.kind !== 'heart') continue
    if (!amp.itemId || !amp.structureId) continue
    const structure = byId.get(amp.structureId)
    if (!structure) continue
    eligible.push({ amp, structure })
  }
  return eligible
}

function referenceClues(regions: Region[], dimension: 'overworld' | 'nether' | 'end'): string[] {
  const structures = clueStructures(regions, dimension)
  const live = new Set(structures.map(structure => structure.id))
  const seen = new Set<string>()
  const clues: string[] = []
  const add = (clue: string | null) => {
    if (!clue || seen.has(clue)) return
    seen.add(clue)
    clues.push(clue)
  }
  for (const amp of listPlacedAmps(regions)) {
    if (dimension === 'nether' && amp.kind !== 'heart') continue
    if (amp.structureId && live.has(amp.structureId)) add(amp.locationClue)
    if (amp.itemId) add(amp.activationClue)
  }
  return clues
}

function exportRecord(entry: EligibleAmp, missingOnly: boolean): AmpClueExportRecord | null {
  const { amp, structure } = entry
  const needsLocation = !amp.locationClue
  const needsActivation = !amp.activationClue
  if (missingOnly && !needsLocation && !needsActivation) return null
  const record: AmpClueExportRecord = {
    regionId: amp.regionId,
    regionName: amp.regionName,
    ampType: amp.kind,
    ampName: ampDisplayName(amp.kind, amp.regionName),
    itemId: amp.itemId ?? '',
    itemName: getCatalogueItem(amp.itemId ?? '')?.name ?? amp.itemId ?? '',
    structureId: structure.id,
    structureName: structure.name,
    structureType: structure.typeLabel,
    needsLocationClue: missingOnly ? needsLocation : true,
    needsActivationClue: missingOnly ? needsActivation : true
  }
  if (structure.parentRegionName) record.structureParentRegionName = structure.parentRegionName
  if (amp.locationClue) record.locationClue = amp.locationClue
  if (amp.activationClue) record.activationClue = amp.activationClue
  return record
}

export function ampClueExportFilename(worldName: string, dimension: 'overworld' | 'nether' | 'end', now = new Date()): string {
  const slug = worldName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase().replace(/-+/g, '-').replace(/^-|-$/g, '')
  const date = now.toISOString().slice(0, 10)
  return `${slug || 'world'}-${dimension}-${date}-amp-clue-generation.json`
}

export function buildAmpClueExport(input: {
  regions: Region[]
  worldName: string
  dimension: 'overworld' | 'nether' | 'end'
  missingOnly: boolean
}): { ok: true; filename: string; document: AmpClueExportDocument } | { ok: false; message: string } {
  const eligible = eligibleAmps(input.regions, input.dimension)
  if (eligible.length === 0) {
    return { ok: false, message: 'No placed AMP has both an activation item and a structure, so there is nothing to export.' }
  }
  const amps = eligible.flatMap(entry => {
    const record = exportRecord(entry, input.missingOnly)
    return record ? [record] : []
  })
  if (amps.length === 0) {
    return { ok: false, message: 'Every eligible AMP already has both clues.' }
  }
  return {
    ok: true,
    filename: ampClueExportFilename(input.worldName, input.dimension),
    document: {
      schemaVersion: AMP_CLUE_SCHEMA_VERSION,
      worldName: input.worldName.trim() || 'world',
      dimension: input.dimension,
      instructions: AMP_CLUE_INSTRUCTIONS,
      outputSchema: AMP_CLUE_OUTPUT_SCHEMA,
      referenceClues: referenceClues(input.regions, input.dimension),
      amps
    }
  }
}

export type ClueImportPlan = {
  ok: true
  updates: ClueUpdate[]
  skipped: number
  overwriteAmpCount: number
  locationCount: number
  activationCount: number
  ampCount: number
}

export type ClueImportResult = ClueImportPlan | { ok: false; message: string }

function clueText(value: unknown): { ok: true; text?: string } | { ok: false } {
  if (value === undefined || value === null) return { ok: true }
  if (typeof value !== 'string') return { ok: false }
  const trimmed = value.trim()
  return trimmed ? { ok: true, text: trimmed } : { ok: true }
}

function readRecord(
  record: unknown,
  regions: Region[],
  structures: Map<string, NamedStructure>,
  seen: Set<string>,
  dimension: 'overworld' | 'nether' | 'end'
): { update?: ClueUpdate; overwrite: boolean; location: boolean; activation: boolean; skip: boolean } {
  if (!record || typeof record !== 'object') return { overwrite: false, location: false, activation: false, skip: true }
  const row = record as Record<string, unknown>
  const regionId = typeof row.regionId === 'string' ? row.regionId : ''
  const ampType = row.ampType
  const itemId = typeof row.itemId === 'string' ? row.itemId : ''
  const structureId = typeof row.structureId === 'string' ? row.structureId : ''
  const regionName = typeof row.regionName === 'string' ? row.regionName.trim() : ''
  const structureName = typeof row.structureName === 'string' ? row.structureName.trim() : ''
  if (!regionId || !AMP_TYPES.has(ampType as AmpKind) || !itemId || !structureId || !regionName || !structureName) {
    return { overwrite: false, location: false, activation: false, skip: true }
  }
  const key = `${regionId}:${ampType}`
  if (seen.has(key)) return { overwrite: false, location: false, activation: false, skip: true }
  seen.add(key)
  const kind = ampType as AmpKind
  if (dimension === 'nether' && kind !== 'heart') {
    return { overwrite: false, location: false, activation: false, skip: true }
  }
  const placed = listPlacedAmps(regions).find(amp => amp.regionId === regionId && amp.kind === kind)
  const structure = structures.get(structureId)
  if (!placed || placed.regionName.trim() !== regionName) return { overwrite: false, location: false, activation: false, skip: true }
  if (placed.itemId !== itemId || placed.structureId !== structureId) return { overwrite: false, location: false, activation: false, skip: true }
  if (!structure || structure.name !== structureName) return { overwrite: false, location: false, activation: false, skip: true }
  const location = clueText(row.locationClue)
  const activation = clueText(row.activationClue)
  if (!location.ok || !activation.ok) return { overwrite: false, location: false, activation: false, skip: true }
  const update: ClueUpdate = { regionId, kind }
  let overwrite = false
  let wroteLocation = false
  let wroteActivation = false
  if (location.text && location.text !== placed.locationClue) {
    update.locationClue = location.text
    wroteLocation = true
    if (placed.locationClue) overwrite = true
  }
  if (activation.text && activation.text !== placed.activationClue) {
    update.activationClue = activation.text
    wroteActivation = true
    if (placed.activationClue) overwrite = true
  }
  if (!wroteLocation && !wroteActivation) return { overwrite: false, location: false, activation: false, skip: true }
  return { update, overwrite, location: wroteLocation, activation: wroteActivation, skip: false }
}

export function readAmpClueImport(
  text: string,
  regions: Region[],
  dimension: 'overworld' | 'nether' | 'end'
): ClueImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, message: 'That file is not valid JSON. Nothing was changed.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: 'That file is not a clue export. Nothing was changed.' }
  }
  const root = parsed as Record<string, unknown>
  if (root.schemaVersion !== AMP_CLUE_SCHEMA_VERSION) {
    return { ok: false, message: 'This clue file uses an unsupported schema. Nothing was changed.' }
  }
  if (!Array.isArray(root.clues)) {
    return { ok: false, message: 'That file has no clue list. Nothing was changed.' }
  }
  const structures = new Map(clueStructures(regions, dimension).map(structure => [structure.id, structure]))
  const seen = new Set<string>()
  const updates: ClueUpdate[] = []
  let skipped = 0
  let overwriteAmpCount = 0
  let locationCount = 0
  let activationCount = 0
  for (const record of root.clues) {
    const result = readRecord(record, regions, structures, seen, dimension)
    if (result.skip || !result.update) {
      skipped += 1
      continue
    }
    updates.push(result.update)
    if (result.overwrite) overwriteAmpCount += 1
    if (result.location) locationCount += 1
    if (result.activation) activationCount += 1
  }
  return {
    ok: true,
    updates,
    skipped,
    overwriteAmpCount,
    locationCount,
    activationCount,
    ampCount: updates.length
  }
}

export function importAmpClues(regions: Region[], plan: ClueImportPlan): Region[] {
  return applyClueUpdates(regions, plan.updates)
}
