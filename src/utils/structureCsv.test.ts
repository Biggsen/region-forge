import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseStructureCSV } from './structureCsv'

const fixturePath = resolve(dirname(fileURLToPath(import.meta.url)), '../test/fixtures/bastion_remnants.csv')
const fortressFixturePath = resolve(dirname(fileURLToPath(import.meta.url)), '../test/fixtures/fortresses.csv')
const netherPortalFixturePath = resolve(dirname(fileURLToPath(import.meta.url)), '../test/fixtures/ruined_portals_nether.csv')
const strongholdFixturePath = resolve(dirname(fileURLToPath(import.meta.url)), '../test/fixtures/strongholds.csv')
const trialChamberFixturePath = resolve(dirname(fileURLToPath(import.meta.url)), '../test/fixtures/trial_chambers.csv')

describe('parseStructureCSV', () => {
  it('parses the legacy cuboid header without a y column', () => {
    const result = parseStructureCSV(`seed;structure;x;z;details
1;bastion_remnant;100;200;bridge
`)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({ x: 100, z: 200, details: 'bridge', type: 'bastion_remnant' })
    expect(result.rows[0].y).toBeUndefined()
    expect(result.rows[0].boundaryPoints).toBeUndefined()
  })

  it('parses the cuboid header with y', () => {
    const result = parseStructureCSV(`seed;structure;x;y;z;details
1;bastion_remnant;-704;64;-608;bridge
`)
    expect(result.rows[0]).toMatchObject({ x: -704, y: 64, z: -608, details: 'bridge' })
  })

  it('keeps cuboid details intact and ignores trailing netherrack columns', () => {
    const result = parseStructureCSV(`seed;structure;x;y;z;details;netherrack_x;netherrack_y;netherrack_z
1094103210;ruined_portal_nether;-452;68;-590;nether:ruined_portal_5;-460;60;-598
`)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows[0]).toMatchObject({
      x: -452,
      y: 68,
      z: -590,
      details: 'nether:ruined_portal_5',
      type: 'ruined_portal_nether'
    })
    expect(result.rows[0].boundaryPoints).toBeUndefined()
  })

  it('parses polygonal rows and empty locator y', () => {
    const result = parseStructureCSV(`seed;structure;x;y;z;details;minY;maxY;vertices
1;bastion_remnant;0;;-976;hoglin_stable;29;77;-2,-1007|49,-1007|49,-956|-2,-956
`)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows[0].y).toBeUndefined()
    expect(result.rows[0].boundaryMinY).toBe(29)
    expect(result.rows[0].boundaryMaxY).toBe(77)
    expect(result.rows[0].boundaryPoints).toHaveLength(4)
  })

  it('allows mixed cuboid and polygonal rows', () => {
    const result = parseStructureCSV(`seed;structure;x;y;z;details;minY;maxY;vertices
1;bastion_remnant;-704;64;-608;bridge;;;
1;bastion_remnant;0;;-976;hoglin_stable;29;77;-2,-1007|49,-1007|49,-956|-2,-956
`)
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0].boundaryPoints).toBeUndefined()
    expect(result.rows[1].boundaryPoints).toHaveLength(4)
  })

  it('rejects partial or invalid polygon rows without cuboid fallback', () => {
    const result = parseStructureCSV(`seed;structure;x;y;z;details;minY;maxY;vertices
1;bastion_remnant;0;;-976;hoglin_stable;29;;-2,-1007|49,-1007|49,-956|-2,-956
1;bastion_remnant;1;;1;bad;10;20;0,0|1,0|2,0
1;bastion_remnant;2;;2;bowtie;10;20;0,0|2,2|0,2|2,0
`)
    expect(result.rows).toHaveLength(0)
    expect(result.rejected).toHaveLength(3)
  })

  it('parses the Bastion fixture as polygonal rows', () => {
    const csv = readFileSync(fixturePath, 'utf8')
    const result = parseStructureCSV(csv)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(3)
    expect(result.rows.every(row => row.boundaryPoints && row.boundaryPoints.length >= 3)).toBe(true)
    expect(result.rows[0]).toMatchObject({ x: -704, z: -608, details: 'bridge', boundaryMinY: 29, boundaryMaxY: 97 })
    expect(result.rows[0].y).toBeUndefined()
  })

  it('parses the Fortress fixture as polygonal rows', () => {
    const csv = readFileSync(fortressFixturePath, 'utf8')
    const result = parseStructureCSV(csv)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(3)
    expect(result.rows.every(row => row.type === 'fortress' && row.boundaryPoints && row.boundaryPoints.length >= 3)).toBe(true)
    expect(result.rows[0]).toMatchObject({ x: -704, z: -608, details: 'size=12', boundaryMinY: 28, boundaryMaxY: 70 })
    expect(result.rows[0].y).toBeUndefined()
  })

  it('parses the Stronghold fixture as polygonal rows', () => {
    const csv = readFileSync(strongholdFixturePath, 'utf8')
    const result = parseStructureCSV(csv)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(3)
    expect(result.rows.every(row => row.type === 'stronghold' && row.boundaryPoints && row.boundaryPoints.length >= 3)).toBe(true)
    expect(result.rows[0]).toMatchObject({ x: -1516, z: 372, boundaryMinY: 8, boundaryMaxY: 42 })
    expect(result.rows[0].y).toBeUndefined()
  })

  it('parses a locator-only stronghold row with no y', () => {
    const result = parseStructureCSV(`seed;structure;x;z;details
1094103210;stronghold;-1516;372;
`)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({ x: -1516, z: 372, details: '', type: 'stronghold' })
    expect(result.rows[0].y).toBeUndefined()
    expect(result.rows[0].boundaryPoints).toBeUndefined()
  })

  it('parses the Trial Chamber fixture as polygonal rows', () => {
    const csv = readFileSync(trialChamberFixturePath, 'utf8')
    const result = parseStructureCSV(csv)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(3)
    expect(result.rows.every(row => row.type === 'trial_chambers' && row.boundaryPoints && row.boundaryPoints.length >= 3)).toBe(true)
    expect(result.rows[0]).toMatchObject({ x: -1516, z: 372, boundaryMinY: -34, boundaryMaxY: -6 })
    expect(result.rows[0].y).toBeUndefined()
  })

  it('parses a locator-only trial chamber row with no y', () => {
    const result = parseStructureCSV(`seed;structure;x;z;details
1094103210;trial_chambers;-1516;372;
`)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({ x: -1516, z: 372, details: '', type: 'trial_chambers' })
    expect(result.rows[0].y).toBeUndefined()
    expect(result.rows[0].boundaryPoints).toBeUndefined()
  })

  it('parses the Nether ruined portal fixture as cuboid rows', () => {
    const csv = readFileSync(netherPortalFixturePath, 'utf8')
    const result = parseStructureCSV(csv)
    expect(result.rejected).toHaveLength(0)
    expect(result.rows).toHaveLength(8)
    expect(result.rows.every(row => row.type === 'ruined_portal_nether' && row.y !== undefined && row.boundaryPoints === undefined)).toBe(true)
    expect(result.rows[0]).toMatchObject({
      x: -452,
      y: 68,
      z: -590,
      details: 'nether:ruined_portal_5'
    })
  })
})
