import { useEffect, useMemo, useRef, useState } from 'react'
import { Key } from 'lucide-react'
import { useAppContext } from '../../context/AppContext'
import { Button } from '../Button'
import { MinecraftItemPicker } from '../MinecraftItemPicker'
import { getCatalogueItem, getCatalogueItems } from '../../utils/minecraftUtils'
import {
  AMP_ACTIVATION_MAX_PRICE,
  AMP_ACTIVATION_MIN_PRICE,
  AMP_STRUCTURE_MAX_DISTANCE,
  AMP_STRUCTURE_MIN_DISTANCE,
  displayStructureDistance,
  getEligibleActivationItemIds,
  horizontalDistance,
  itemIdTakenByOtherAmp,
  listNamedStructures,
  listPlacedAmps,
  planBulkActivationAssignments,
  planBulkStructureAssignments,
  planIndividualActivation,
  planIndividualStructure,
  structureIdTakenByOtherAmp,
  type NamedStructure,
  type PlacedAmp
} from '../../utils/ampActivationUtils'
import { buildAmpClueExport, readAmpClueImport } from '../../utils/ampClueUtils'
import type { AmpKind } from '../../types'

const TABS: { kind: AmpKind; label: string }[] = [
  { kind: 'heart', label: 'Hearts' },
  { kind: 'nerve', label: 'Nerves' },
  { kind: 'soul', label: 'Souls' }
]

type AmpActivationSectionProps = {
  expanded: boolean
  onToggleExpanded: () => void
}

function priceLabel(itemId: string | null): string {
  if (!itemId) return '—'
  const price = getCatalogueItem(itemId)?.unitBuy
  return price === undefined ? '—' : String(price)
}

function pickerValue(itemId: string | null): { id: string; name: string } | null {
  if (!itemId) return null
  const item = getCatalogueItem(itemId)
  return { id: itemId, name: item?.name ?? itemId }
}

function structureDetail(amp: PlacedAmp, structure: NamedStructure): string {
  const distance = displayStructureDistance(horizontalDistance(amp.x, amp.z, structure.x, structure.z))
  return `${structure.typeLabel} · ${distance} blocks`
}

function clueKey(amp: PlacedAmp): string {
  return `${amp.kind}:${amp.regionId}`
}

function clueCount(amp: PlacedAmp, structureResolved: boolean): number {
  const location = structureResolved && amp.locationClue ? 1 : 0
  const activation = amp.itemId && amp.activationClue ? 1 : 0
  return location + activation
}

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function ClueText({
  label,
  value,
  placeholder,
  onSave
}: {
  label: string
  value: string
  placeholder: string
  onSave: (value: string) => boolean
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  useEffect(() => {
    if (!editing) setDraft(value)
  }, [editing, value])
  const linkClass = 'text-xs text-gray-400 hover:text-gray-300 underline cursor-pointer focus:outline-none'
  const fieldClass = 'w-full bg-input-bg text-input-text px-3 py-2 rounded border border-input-border focus:outline-none focus:border-lapis-lighter placeholder:text-gray-500 resize-y text-sm'

  if (!editing) {
    return (
      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-gray-400">{label}</span>
          <button
            type="button"
            className={linkClass}
            onClick={() => {
              setDraft(value)
              setEditing(true)
            }}
          >
            Edit
          </button>
        </div>
        <p className={`text-sm whitespace-pre-wrap break-words ${value ? 'text-gray-200' : 'text-gray-500'}`}>
          {value || 'No clue yet'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <span className="block text-xs text-gray-400">{label}</span>
      <textarea
        value={draft}
        rows={3}
        autoFocus
        onChange={event => setDraft(event.target.value)}
        placeholder={placeholder}
        className={fieldClass}
      />
      <div className="flex gap-3">
        <button
          type="button"
          className={linkClass}
          onClick={() => {
            if (onSave(draft)) setEditing(false)
          }}
        >
          Save
        </button>
        <button
          type="button"
          className={linkClass}
          onClick={() => {
            setDraft(value)
            setEditing(false)
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function ClueFields({
  amp,
  onSave
}: {
  amp: PlacedAmp
  onSave: (amp: PlacedAmp, field: 'locationClue' | 'activationClue', value: string) => boolean
}) {
  return (
    <div className="space-y-3">
      <ClueText
        label="Location clue"
        value={amp.locationClue ?? ''}
        placeholder="Revealed at the AMP"
        onSave={value => onSave(amp, 'locationClue', value)}
      />
      <ClueText
        label="Activation clue"
        value={amp.activationClue ?? ''}
        placeholder="Revealed at the structure"
        onSave={value => onSave(amp, 'activationClue', value)}
      />
    </div>
  )
}

export function AmpActivationSection({ expanded, onToggleExpanded }: AmpActivationSectionProps) {
  const { regions, toast, dimension, worldName } = useAppContext()
  const [tab, setTab] = useState<AmpKind>('heart')
  const [missingOnly, setMissingOnly] = useState(true)
  const [openClues, setOpenClues] = useState<Set<string>>(new Set())
  const clueFileRef = useRef<HTMLInputElement>(null)

  const catalogue = useMemo(() => getCatalogueItems(), [])
  const eligibleIds = useMemo(() => getEligibleActivationItemIds(), [])
  const placed = useMemo(() => {
    const all = listPlacedAmps(regions.regions)
    return dimension === 'nether' ? all.filter(amp => amp.kind === 'heart') : all
  }, [dimension, regions.regions])
  const structures = useMemo(
    () => (dimension === 'end' ? [] : listNamedStructures(regions.regions)),
    [dimension, regions.regions]
  )
  const visibleTabs = useMemo(
    () => (dimension === 'nether' ? TABS.filter(entry => entry.kind === 'heart') : TABS),
    [dimension]
  )

  useEffect(() => {
    if (dimension === 'nether' && tab !== 'heart') setTab('heart')
  }, [dimension, tab])
  const structureById = useMemo(() => new Map(structures.map(structure => [structure.id, structure])), [structures])
  const rows = useMemo(
    () =>
      placed
        .filter(amp => amp.kind === tab)
        .sort((a, b) => a.regionName.localeCompare(b.regionName) || a.regionId.localeCompare(b.regionId)),
    [placed, tab]
  )
  const assignedCount = rows.filter(amp => amp.itemId).length
  const allAssigned = placed.length > 0 && placed.every(amp => amp.itemId)
  const structureResolved = (amp: PlacedAmp) => amp.structureId != null && structureById.has(amp.structureId)
  const allStructuresAssigned = placed.length > 0 && placed.every(structureResolved)
  const tabLabel = TABS.find(entry => entry.kind === tab)?.label.toLowerCase() ?? 'AMPs'

  const handleCreateAll = () => {
    const plan = planBulkActivationAssignments(placed, eligibleIds)
    if (!plan.ok) {
      toast.showToast(
        `Need ${plan.needed} unique items priced from ${AMP_ACTIVATION_MIN_PRICE} to ${AMP_ACTIVATION_MAX_PRICE}, and the catalogue has ${plan.available}. No assignments were changed.`,
        'error'
      )
      return
    }
    const hasExisting = placed.some(amp => amp.itemId)
    if (hasExisting) {
      const confirmed = confirm(
        `Replace every heart, nerve and soul activation item in this world? Manual choices will be replaced with items priced from ${AMP_ACTIVATION_MIN_PRICE} to ${AMP_ACTIVATION_MAX_PRICE}.`
      )
      if (!confirmed) return
    }
    regions.setAmpActivations(plan.assignments)
    toast.showToast(
      plan.assignments.length === 1
        ? 'Activation item assigned to 1 AMP.'
        : `Activation items assigned to ${plan.assignments.length} AMPs.`,
      'success'
    )
  }

  const handleRandomise = (amp: PlacedAmp) => {
    const itemId = planIndividualActivation(placed, { regionId: amp.regionId, kind: amp.kind }, eligibleIds)
    if (!itemId) {
      toast.showToast(
        `No other item priced from ${AMP_ACTIVATION_MIN_PRICE} to ${AMP_ACTIVATION_MAX_PRICE} is free for this AMP.`,
        'error'
      )
      return
    }
    regions.setAmpActivations([{ regionId: amp.regionId, kind: amp.kind, itemId }])
  }

  const handleSelect = (amp: PlacedAmp, item: { id: string; name: string } | null) => {
    if (item && itemIdTakenByOtherAmp(placed, amp.regionId, amp.kind, item.id)) {
      toast.showToast('That item is already assigned to another AMP.', 'error')
      return
    }
    regions.setAmpActivations([{ regionId: amp.regionId, kind: amp.kind, itemId: item?.id ?? null }])
  }

  const handleGenerateStructures = () => {
    const hasExisting = placed.some(amp => amp.structureId)
    if (hasExisting) {
      const confirmed = confirm(
        `Replace every heart, nerve and soul structure assignment in this world? The new run replaces existing choices, including manual ones outside ${AMP_STRUCTURE_MIN_DISTANCE} to ${AMP_STRUCTURE_MAX_DISTANCE} blocks, and some AMPs may end up unassigned.`
      )
      if (!confirmed) return
    }
    const plan = planBulkStructureAssignments(placed, structures)
    regions.setAmpStructures(plan.assignments)
    const assigned = plan.assignments.length - plan.unassigned
    if (assigned === 0) {
      toast.showToast(
        hasExisting
          ? `No structures could be assigned within ${AMP_STRUCTURE_MIN_DISTANCE} to ${AMP_STRUCTURE_MAX_DISTANCE} blocks. Existing structure choices were cleared.`
          : `No structures could be assigned within ${AMP_STRUCTURE_MIN_DISTANCE} to ${AMP_STRUCTURE_MAX_DISTANCE} blocks.`,
        'error'
      )
      return
    }
    const assignedLabel = assigned === 1 ? '1 AMP' : `${assigned} AMPs`
    toast.showToast(
      plan.unassigned === 0
        ? `Structures assigned to ${assignedLabel}.`
        : `Structures assigned to ${assignedLabel}. ${plan.unassigned} could not be assigned within ${AMP_STRUCTURE_MIN_DISTANCE} to ${AMP_STRUCTURE_MAX_DISTANCE} blocks.`,
      'success'
    )
  }

  const handleRandomiseStructure = (amp: PlacedAmp) => {
    const taken = new Set<string>()
    for (const other of placed) {
      if (!other.structureId) continue
      if (other.regionId === amp.regionId && other.kind === amp.kind) continue
      taken.add(other.structureId)
    }
    const structureId = planIndividualStructure(amp, structures, taken)
    if (!structureId) {
      toast.showToast(
        `No other structure between ${AMP_STRUCTURE_MIN_DISTANCE} and ${AMP_STRUCTURE_MAX_DISTANCE} blocks is free for this AMP.`,
        'error'
      )
      return
    }
    regions.setAmpStructures([{ regionId: amp.regionId, kind: amp.kind, structureId }])
  }

  const handleSelectStructure = (amp: PlacedAmp, structure: { id: string; name: string } | null) => {
    if (structure && structureIdTakenByOtherAmp(placed, amp.regionId, amp.kind, structure.id)) {
      toast.showToast('That structure is already assigned to another AMP.', 'error')
      return
    }
    regions.setAmpStructures([{ regionId: amp.regionId, kind: amp.kind, structureId: structure?.id ?? null }])
  }

  const toggleClues = (amp: PlacedAmp) => {
    const key = clueKey(amp)
    setOpenClues(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleClue = (amp: PlacedAmp, field: 'locationClue' | 'activationClue', value: string): boolean => {
    const trimmed = value.trim()
    const current = field === 'locationClue' ? amp.locationClue ?? '' : amp.activationClue ?? ''
    if (trimmed === current) return true
    if (trimmed && !amp.itemId && !amp.structureId) {
      toast.showToast('Assign an item or a structure before saving a clue.', 'error')
      return false
    }
    regions.setAmpClues([{ regionId: amp.regionId, kind: amp.kind, [field]: trimmed || null }])
    return true
  }

  const handleExportClues = () => {
    const result = buildAmpClueExport({
      regions: regions.regions,
      worldName: worldName.worldName,
      dimension,
      missingOnly
    })
    if (!result.ok) {
      toast.showToast(result.message, 'error')
      return
    }
    downloadJson(result.filename, result.document)
  }

  const handleImportClues = async (file: File) => {
    const plan = readAmpClueImport(await file.text(), regions.regions, dimension)
    if (!plan.ok) {
      toast.showToast(plan.message, 'error')
      return
    }
    if (plan.updates.length === 0) {
      toast.showToast(
        plan.skipped === 0
          ? 'The file had no clue records.'
          : `No clues were imported. Skipped ${plan.skipped} ${plan.skipped === 1 ? 'record' : 'records'}.`,
        'error'
      )
      return
    }
    if (plan.overwriteAmpCount > 0) {
      const label = plan.overwriteAmpCount === 1 ? 'AMP' : 'AMPs'
      const confirmed = confirm(`This import replaces existing clues on ${plan.overwriteAmpCount} ${label}. Clues left out of the file are kept.`)
      if (!confirmed) return
    }
    regions.setAmpClues(plan.updates)
    const ampLabel = plan.ampCount === 1 ? 'AMP' : 'AMPs'
    toast.showToast(
      `Updated ${plan.ampCount} ${ampLabel}. Location clues: ${plan.locationCount}. Activation clues: ${plan.activationCount}. Skipped: ${plan.skipped}.`,
      'success'
    )
  }

  return (
    <div>
      <button
        onClick={onToggleExpanded}
        className="flex items-center justify-between w-full text-left text-sm font-medium text-gray-300 mb-2 px-3 py-2 rounded-md border border-gunmetal bg-gray-700/50 hover:bg-gray-600/50 hover:text-white hover:border-gray-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lapis-lazuli focus:border-lapis-lazuli"
      >
        <span className="flex items-center gap-2">
          <Key className="w-4 h-4" />
          AMP Activation
        </span>
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
      {expanded && (
        <div className="ml-4 space-y-4">
          <p className="text-sm text-gray-300">
            Assign an activation item and a structure to each placed {dimension === 'nether' ? 'heart' : 'heart, nerve and soul'}. Random items use prices from {AMP_ACTIVATION_MIN_PRICE} to {AMP_ACTIVATION_MAX_PRICE}. Random structures are {AMP_STRUCTURE_MIN_DISTANCE} to {AMP_STRUCTURE_MAX_DISTANCE} blocks away.
          </p>
          <Button
            variant="primary"
            className="w-full"
            onClick={handleCreateAll}
            disabled={placed.length === 0}
            title={placed.length === 0 ? (dimension === 'nether' ? 'No hearts are placed' : 'No hearts, nerves, or souls are placed') : undefined}
          >
            {allAssigned ? 'Regenerate all activation items' : 'Create all activation items'}
          </Button>
          <Button
            variant="primary"
            className="w-full"
            onClick={handleGenerateStructures}
            disabled={placed.length === 0}
            title={placed.length === 0 ? (dimension === 'nether' ? 'No hearts are placed' : 'No hearts, nerves, or souls are placed') : undefined}
          >
            {allStructuresAssigned ? 'Regenerate all structures' : 'Generate all structures'}
          </Button>
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={missingOnly}
              onChange={event => setMissingOnly(event.target.checked)}
              className="w-4 h-4 text-lapis-lazuli bg-gray-700 border-gunmetal rounded focus:ring-lapis-lazuli focus:ring-2"
            />
            <span className="text-sm text-gray-300">Export missing clues only</span>
          </label>
          <Button variant="secondary" className="w-full" onClick={handleExportClues}>
            Export clue data
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => clueFileRef.current?.click()}>
            Import clues
          </Button>
          <input
            ref={clueFileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={event => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void handleImportClues(file)
            }}
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex rounded-md border border-gunmetal overflow-hidden">
              {visibleTabs.map(entry => (
                <button
                  key={entry.kind}
                  type="button"
                  onClick={() => setTab(entry.kind)}
                  className={`px-3 py-1.5 text-sm transition-colors ${
                    tab === entry.kind
                      ? 'bg-lapis-lazuli text-white'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600/50 hover:text-white'
                  }`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-gray-400 tabular-nums">
              {assignedCount} / {rows.length}
            </span>
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-gray-500">No {tabLabel} placed.</p>
          ) : (
            <div className="bg-gray-800/50 px-3 py-2 border border-gray-600 rounded-md max-h-96 overflow-y-auto">
              <div className="space-y-3">
              {rows.map(amp => {
                const options = catalogue.map(item => ({
                  id: item.id,
                  name: item.name,
                  price: item.unitBuy,
                  unavailable: itemIdTakenByOtherAmp(placed, amp.regionId, amp.kind, item.id)
                }))
                const assignedStructure = amp.structureId ? structureById.get(amp.structureId) : undefined
                const structureMissing = amp.structureId != null && !assignedStructure
                const structureOptions = structures
                  .map(structure => ({
                    structure,
                    distance: horizontalDistance(amp.x, amp.z, structure.x, structure.z)
                  }))
                  .sort((a, b) => a.distance - b.distance || a.structure.name.localeCompare(b.structure.name) || a.structure.id.localeCompare(b.structure.id))
                  .map(({ structure, distance }) => ({
                    id: structure.id,
                    name: structure.name,
                    detail: `${structure.typeLabel} · ${displayStructureDistance(distance)} blocks`,
                    searchText: `${structure.name} ${structure.typeLabel} ${structure.structureType}`,
                    unavailable: structureIdTakenByOtherAmp(placed, amp.regionId, amp.kind, structure.id)
                  }))
                return (
                  <div key={`${amp.kind}-${amp.regionId}`} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm text-white font-medium min-w-0 truncate">{amp.regionName}</span>
                      <span className="text-xs text-gray-400 shrink-0">{priceLabel(amp.itemId)}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <MinecraftItemPicker
                          value={pickerValue(amp.itemId)}
                          options={options}
                          onChange={item => handleSelect(amp, item)}
                          placeholder="Select item..."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRandomise(amp)}
                        className="text-base leading-none p-2 rounded border border-gunmetal bg-gray-700/50 transition-colors hover:bg-gray-600/50 shrink-0"
                        title="Random activation item"
                        aria-label="Random activation item"
                      >
                        🎲
                      </button>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <MinecraftItemPicker
                          value={
                            assignedStructure
                              ? { id: assignedStructure.id, name: assignedStructure.name }
                              : structureMissing
                                ? { id: amp.structureId ?? '', name: 'Missing structure' }
                                : null
                          }
                          options={structureOptions}
                          onChange={structure => handleSelectStructure(amp, structure)}
                          placeholder="Select structure..."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRandomiseStructure(amp)}
                        className="text-base leading-none p-2 rounded border border-gunmetal bg-gray-700/50 transition-colors hover:bg-gray-600/50 shrink-0"
                        title="Random structure"
                        aria-label="Random structure"
                      >
                        🎲
                      </button>
                    </div>
                    {assignedStructure && (
                      <p className="text-xs text-gray-400">{structureDetail(amp, assignedStructure)}</p>
                    )}
                    {structureMissing && (
                      <p className="text-xs text-gray-500">Structure no longer in this project</p>
                    )}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => toggleClues(amp)}
                        className="flex items-center justify-between w-full text-left text-sm font-medium text-gray-300 px-3 py-2 rounded-md border border-gunmetal bg-gray-700/50 hover:bg-gray-600/50 hover:text-white hover:border-gray-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lapis-lazuli focus:border-lapis-lazuli"
                      >
                        <span className="flex items-center gap-2">
                          <svg
                            className={`w-4 h-4 transition-transform duration-200 ${openClues.has(clueKey(amp)) ? 'rotate-90' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                          Activation Clues
                        </span>
                        <span className="text-xs text-gray-400 tabular-nums">{clueCount(amp, Boolean(assignedStructure))}/2</span>
                      </button>
                      {openClues.has(clueKey(amp)) && (
                        <div className="mt-2 ml-4">
                          <ClueFields amp={amp} onSave={handleClue} />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
