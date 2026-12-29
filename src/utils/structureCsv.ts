import {
  parseVerticesCell,
  validateStructureBoundary,
  type BoundaryPoint
} from './structureBoundary'

export type StructureCsvRow = {
  x: number
  z: number
  y?: number
  details: string
  type: string
  boundaryPoints?: BoundaryPoint[]
  boundaryMinY?: number
  boundaryMaxY?: number
}

export type StructureCsvRejectedRow = {
  line: number
  reason: string
  x?: number
  z?: number
}

export type StructureCsvParseResult = {
  rows: StructureCsvRow[]
  rejected: StructureCsvRejectedRow[]
}

function splitCsvLine(line: string): string[] {
  return line.split(';')
}

function headerIndexMap(headerLine: string): Map<string, number> {
  const map = new Map<string, number>()
  splitCsvLine(headerLine).forEach((name, index) => {
    map.set(name.trim().toLowerCase(), index)
  })
  return map
}

function parseOptionalInt(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined
  const trimmed = raw.trim()
  if (trimmed === '') return undefined
  const value = Number(trimmed)
  if (!Number.isInteger(value) || !Number.isFinite(value)) return undefined
  return value
}

function cell(parts: string[], index: number | undefined): string {
  if (index === undefined) return ''
  return parts[index] ?? ''
}

function detailsFromRow(parts: string[], detailsIndex: number, polygonalHeader: boolean): string {
  if (!polygonalHeader) {
    return parts.slice(detailsIndex).join(';')
  }
  return parts.slice(detailsIndex, Math.max(detailsIndex, parts.length - 3)).join(';')
}

function polygonCellsFromRow(parts: string[]): { minY: string; maxY: string; vertices: string } {
  return {
    minY: parts[parts.length - 3] ?? '',
    maxY: parts[parts.length - 2] ?? '',
    vertices: parts[parts.length - 1] ?? ''
  }
}

export function parseStructureCSV(csvContent: string): StructureCsvParseResult {
  const lines = csvContent.split('\n')
  const rows: StructureCsvRow[] = []
  const rejected: StructureCsvRejectedRow[] = []

  let headerLine: string | null = null
  let dataStartIndex = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('Sep=') || line.startsWith('#')) continue
    if (line.toLowerCase().startsWith('seed') && line.toLowerCase().includes('structure') && line.toLowerCase().includes('x') && line.toLowerCase().includes('z')) {
      headerLine = line
      dataStartIndex = i + 1
      break
    }
  }

  if (!headerLine) {
    return { rows, rejected }
  }

  const columns = headerIndexMap(headerLine)
  const xIndex = columns.get('x')
  const zIndex = columns.get('z')
  const yIndex = columns.get('y')
  const detailsIndex = columns.get('details')
  const typeIndex = columns.get('structure')
  const minYIndex = columns.get('miny')
  const maxYIndex = columns.get('maxy')
  const verticesIndex = columns.get('vertices')
  const polygonColumnCount = [minYIndex, maxYIndex, verticesIndex].filter(index => index !== undefined).length

  if (xIndex === undefined || zIndex === undefined || detailsIndex === undefined || typeIndex === undefined) {
    throw new Error('Structure CSV header is missing required columns')
  }
  if (polygonColumnCount !== 0 && polygonColumnCount !== 3) {
    throw new Error('Structure CSV header must include minY, maxY, and vertices together')
  }

  const polygonalHeader = polygonColumnCount === 3

  for (let i = dataStartIndex; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trim()
    if (!line || line.startsWith('Sep=') || line.startsWith('#')) continue

    const parts = splitCsvLine(line)
    const x = parseOptionalInt(cell(parts, xIndex))
    const z = parseOptionalInt(cell(parts, zIndex))
    if (x === undefined || z === undefined) {
      rejected.push({ line: i + 1, reason: 'Locator x and z must be integers' })
      continue
    }

    const yRaw = yIndex === undefined ? '' : cell(parts, yIndex)
    const y = parseOptionalInt(yRaw)
    if (yRaw.trim() !== '' && y === undefined) {
      rejected.push({ line: i + 1, reason: 'Locator y must be an integer', x, z })
      continue
    }

    if (polygonalHeader && parts.length < 9) {
      rejected.push({ line: i + 1, reason: 'Polygonal CSV row is missing columns', x, z })
      continue
    }

    const details = detailsFromRow(parts, detailsIndex, polygonalHeader)
    const type = cell(parts, typeIndex)
    const row: StructureCsvRow = {
      x,
      z,
      ...(y !== undefined ? { y } : {}),
      details,
      type
    }

    if (!polygonalHeader) {
      rows.push(row)
      continue
    }

    const polygonCells = polygonCellsFromRow(parts)
    const minYEmpty = polygonCells.minY.trim() === ''
    const maxYEmpty = polygonCells.maxY.trim() === ''
    const verticesEmpty = polygonCells.vertices.trim() === ''
    if (minYEmpty && maxYEmpty && verticesEmpty) {
      rows.push(row)
      continue
    }
    if (minYEmpty || maxYEmpty || verticesEmpty) {
      rejected.push({ line: i + 1, reason: 'Polygonal rows need minY, maxY, and vertices together', x, z })
      continue
    }

    const minY = parseOptionalInt(polygonCells.minY)
    const maxY = parseOptionalInt(polygonCells.maxY)
    const points = parseVerticesCell(polygonCells.vertices)
    if (minY === undefined || maxY === undefined || points === null) {
      rejected.push({ line: i + 1, reason: 'Polygon minY, maxY, and vertices must be valid integers', x, z })
      continue
    }

    const validated = validateStructureBoundary(points, minY, maxY)
    if (!validated.ok) {
      rejected.push({ line: i + 1, reason: validated.reason, x, z })
      continue
    }

    rows.push({
      ...row,
      boundaryPoints: validated.boundary.points,
      boundaryMinY: validated.boundary.minY,
      boundaryMaxY: validated.boundary.maxY
    })
  }

  return { rows, rejected }
}
