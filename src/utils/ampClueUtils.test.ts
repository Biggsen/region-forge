import { describe, expect, it } from 'vitest'
import type { Region } from '../types'
import { AMP_CLUE_INSTRUCTIONS } from './ampClueInstructions'
import { importAmpClues, readAmpClueImport, buildAmpClueExport, ampClueExportFilename } from './ampClueUtils'

function region(partial: Partial<Region> & Pick<Region, 'id' | 'name'>): Region {
  return {
    points: [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 0, z: 10 }
    ],
    ...partial
  }
}

function world(): Region[] {
  return [
    region({
      id: 'alpha',
      name: 'Alpha',
      centerPoint: { x: 0, z: 0 },
      nervePoint: { x: 20, z: 0 },
      heartActivation: {
        itemId: 'diamond',
        structureId: 'hut-1',
        locationClue: 'Cold Hut keeps the note.'
      },
      nerveActivation: {
        itemId: 'tnt',
        structureId: 'portal-1',
        locationClue: 'The portal holds the rest.',
        activationClue: 'Something that burns.'
      },
      subregions: [
        { id: 'hut-1', name: 'Cold Hut', x: 400, z: 0, radius: 16, type: 'structure', structureType: 'swamp_hut' }
      ]
    }),
    region({
      id: 'beta',
      name: 'Beta',
      disabled: true,
      soulPoint: { x: 0, z: 30 },
      soulActivation: { itemId: 'spore_blossom' },
      subregions: [
        { id: 'portal-1', name: 'Twilight Breach', x: 500, z: 0, radius: 16, type: 'structure', structureType: 'ruined_portal' }
      ]
    })
  ]
}

describe('AMP clue export', () => {
  it('names the file with the world, dimension and date', () => {
    expect(ampClueExportFilename('Charidh', 'overworld', new Date('2026-11-30T12:00:00Z'))).toBe(
      'charidh-overworld-2026-11-30-amp-clue-generation.json'
    )
  })

  it('requests only missing clues and keeps finished clues as reference', () => {
    const result = buildAmpClueExport({
      regions: world(),
      worldName: 'Charidh',
      dimension: 'overworld',
      missingOnly: true
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.document.instructions).toBe(AMP_CLUE_INSTRUCTIONS)
    expect(result.document.instructions).toContain('omit its activation clue rather than invent properties')
    expect(result.document.outputSchema.clues[0].regionName).toBe('<current-region-name>')
    expect(result.document.outputSchema.clues[0].structureName).toBe('<current-structure-name>')
    expect(result.document.amps.map(amp => amp.ampType)).toEqual(['heart'])
    expect(result.document.amps[0]).toMatchObject({
      regionId: 'alpha',
      regionName: 'Alpha',
      ampName: 'Heart of Alpha',
      itemId: 'diamond',
      structureId: 'hut-1',
      structureName: 'Cold Hut',
      structureType: 'Swamp Hut',
      structureParentRegionName: 'Alpha',
      locationClue: 'Cold Hut keeps the note.',
      needsLocationClue: false,
      needsActivationClue: true
    })
    expect(result.document.referenceClues).toEqual([
      'Cold Hut keeps the note.',
      'The portal holds the rest.',
      'Something that burns.'
    ])
  })

  it('requests both clues for every eligible AMP when missing-only is off', () => {
    const result = buildAmpClueExport({
      regions: world(),
      worldName: 'Charidh',
      dimension: 'overworld',
      missingOnly: false
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.document.amps.map(amp => `${amp.ampType}:${amp.needsLocationClue}:${amp.needsActivationClue}`)).toEqual([
      'heart:true:true',
      'nerve:true:true'
    ])
  })

  it('exports nether heart clues when a named structure is assigned', () => {
    const result = buildAmpClueExport({
      regions: world(),
      worldName: 'Charidh',
      dimension: 'nether',
      missingOnly: false
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.document.amps.map(amp => amp.ampType)).toEqual(['heart'])
    expect(result.document.amps[0]).toMatchObject({
      regionId: 'alpha',
      structureId: 'hut-1',
      structureName: 'Cold Hut'
    })
  })

  it('does not export end clues because structures stay unavailable there', () => {
    const result = buildAmpClueExport({
      regions: world(),
      worldName: 'Charidh',
      dimension: 'end',
      missingOnly: false
    })
    expect(result.ok).toBe(false)
  })
})

describe('AMP clue import', () => {
  function file(clues: unknown[], schemaVersion: unknown = 1): string {
    return JSON.stringify({ schemaVersion, clues })
  }

  const record = {
    regionId: 'alpha',
    regionName: 'Alpha',
    ampType: 'heart',
    itemId: 'diamond',
    structureId: 'hut-1',
    structureName: 'Cold Hut',
    activationClue: 'A clear gem.'
  }

  it('writes the supplied clue and leaves the other clue alone', () => {
    const plan = readAmpClueImport(file([record]), world(), 'overworld')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.locationCount).toBe(0)
    expect(plan.activationCount).toBe(1)
    expect(plan.overwriteAmpCount).toBe(0)
    const next = importAmpClues(world(), plan)
    expect(next[0].heartActivation).toEqual({
      itemId: 'diamond',
      structureId: 'hut-1',
      locationClue: 'Cold Hut keeps the note.',
      activationClue: 'A clear gem.'
    })
  })

  it('rejects a renamed region or structure and still imports the other records', () => {
    const plan = readAmpClueImport(file([
      { ...record, regionName: 'Old Alpha' },
      {
        regionId: 'alpha',
        regionName: 'Alpha',
        ampType: 'nerve',
        itemId: 'tnt',
        structureId: 'portal-1',
        structureName: 'Twilight Breach',
        locationClue: 'A new direction.'
      },
      {
        regionId: 'alpha',
        regionName: 'Alpha',
        ampType: 'nerve',
        itemId: 'tnt',
        structureId: 'portal-1',
        structureName: 'Twilight Breach',
        locationClue: 'A later duplicate.'
      }
    ]), world(), 'overworld')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.skipped).toBe(2)
    expect(plan.overwriteAmpCount).toBe(1)
    expect(plan.updates).toEqual([
      { regionId: 'alpha', kind: 'nerve', locationClue: 'A new direction.' }
    ])
  })

  it('rejects a record whose item or structure id no longer matches', () => {
    const plan = readAmpClueImport(file([
      { ...record, itemId: 'emerald' },
      { ...record, structureId: 'other-hut' }
    ]), world(), 'overworld')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.updates).toEqual([])
    expect(plan.skipped).toBe(2)
  })

  it('keeps the first record for an AMP and skips a later duplicate', () => {
    const plan = readAmpClueImport(file([
      record,
      { ...record, activationClue: 'A second guess.' }
    ]), world(), 'overworld')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.updates).toEqual([{ regionId: 'alpha', kind: 'heart', activationClue: 'A clear gem.' }])
    expect(plan.skipped).toBe(1)
  })

  it('changes nothing when the file is malformed or the schema is unsupported', () => {
    expect(readAmpClueImport('{', world(), 'overworld').ok).toBe(false)
    expect(readAmpClueImport(file([record], 2), world(), 'overworld').ok).toBe(false)
    expect(world()[0].heartActivation?.activationClue).toBeUndefined()
  })
})
