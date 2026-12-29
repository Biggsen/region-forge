import type { Subregion } from '../types'
import { calculatePolygonArea } from './polygonUtils'
import { simplifyStructureBoundaryOrthogonal } from './structureBoundarySimplify'

/** Slider floor: keep the original structure vertices. */
export const STRUCTURE_BOUNDARY_SIMPLIFY_MIN = 0
/** Slider ceiling for structure simplify, in world units. Raise this to allow a stronger cleanup. */
export const STRUCTURE_BOUNDARY_SIMPLIFY_MAX = 16
/** Default orthogonal simplify band used by structure simplify helpers, in world units. */
export const STRUCTURE_BOUNDARY_SIMPLIFY_TOLERANCE = 4

export type BoundaryPoint = { x: number; z: number }

export type StructureBoundary = {
  points: BoundaryPoint[]
  minY: number
  maxY: number
}

export type BoundaryValidationResult =
  | { ok: true; boundary: StructureBoundary }
  | { ok: false; reason: string }

function isFiniteInteger(value: number): boolean {
  return Number.isInteger(value) && Number.isFinite(value)
}

function pointsEqual(a: BoundaryPoint, b: BoundaryPoint): boolean {
  return a.x === b.x && a.z === b.z
}

function cross(ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
}

function onSegment(a: BoundaryPoint, b: BoundaryPoint, c: BoundaryPoint): boolean {
  return (
    Math.min(a.x, c.x) <= b.x &&
    b.x <= Math.max(a.x, c.x) &&
    Math.min(a.z, c.z) <= b.z &&
    b.z <= Math.max(a.z, c.z)
  )
}

function segmentsIntersect(a: BoundaryPoint, b: BoundaryPoint, c: BoundaryPoint, d: BoundaryPoint): boolean {
  const o1 = cross(a.x, a.z, b.x, b.z, c.x, c.z)
  const o2 = cross(a.x, a.z, b.x, b.z, d.x, d.z)
  const o3 = cross(c.x, c.z, d.x, d.z, a.x, a.z)
  const o4 = cross(c.x, c.z, d.x, d.z, b.x, b.z)

  if (o1 === 0 && onSegment(a, c, b)) return true
  if (o2 === 0 && onSegment(a, d, b)) return true
  if (o3 === 0 && onSegment(c, a, d)) return true
  if (o4 === 0 && onSegment(c, b, d)) return true
  return (o1 > 0) !== (o2 > 0) && (o3 > 0) !== (o4 > 0)
}

export function polygonSelfIntersects(points: BoundaryPoint[]): boolean {
  const n = points.length
  if (n < 4) return false
  for (let i = 0; i < n; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    for (let j = i + 1; j < n; j++) {
      const adjacent = j === i || (j + 1) % n === i || (i + 1) % n === j
      if (adjacent) continue
      const c = points[j]
      const d = points[(j + 1) % n]
      if (segmentsIntersect(a, b, c, d)) return true
    }
  }
  return false
}

export function polygonIsCollinear(points: BoundaryPoint[]): boolean {
  if (points.length < 3) return true
  const origin = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    if (cross(origin.x, origin.z, points[i].x, points[i].z, points[i + 1].x, points[i + 1].z) !== 0) {
      return false
    }
  }
  return true
}

export function parseVerticesCell(raw: string): BoundaryPoint[] | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const parts = trimmed.split('|')
  const points: BoundaryPoint[] = []
  for (const part of parts) {
    const pair = part.trim().split(',')
    if (pair.length !== 2) return null
    const x = Number(pair[0].trim())
    const z = Number(pair[1].trim())
    if (!isFiniteInteger(x) || !isFiniteInteger(z)) return null
    points.push({ x, z })
  }
  return points
}

export function validateStructureBoundary(
  points: BoundaryPoint[],
  minY: number,
  maxY: number
): BoundaryValidationResult {
  if (!Array.isArray(points) || points.length < 3) {
    return { ok: false, reason: 'Polygon needs at least 3 vertices' }
  }
  if (!isFiniteInteger(minY) || !isFiniteInteger(maxY)) {
    return { ok: false, reason: 'minY and maxY must be integers' }
  }
  if (minY > maxY) {
    return { ok: false, reason: 'minY must be less than or equal to maxY' }
  }
  for (const point of points) {
    if (!isFiniteInteger(point.x) || !isFiniteInteger(point.z)) {
      return { ok: false, reason: 'Vertices must be integer block coordinates' }
    }
  }
  for (let i = 0; i < points.length; i++) {
    if (pointsEqual(points[i], points[(i + 1) % points.length])) {
      return { ok: false, reason: 'Polygon has consecutive duplicate vertices' }
    }
  }
  if (polygonIsCollinear(points) || calculatePolygonArea(points) === 0) {
    return { ok: false, reason: 'Polygon has zero area' }
  }
  if (polygonSelfIntersects(points)) {
    return { ok: false, reason: 'Polygon self-intersects' }
  }
  return { ok: true, boundary: { points: points.map(p => ({ x: p.x, z: p.z })), minY, maxY } }
}

export function applyStructureLocatorUpdate(
  subregion: Subregion,
  update: { x?: number; z?: number; y?: number }
): Subregion {
  return {
    ...subregion,
    ...(update.x !== undefined ? { x: update.x } : {}),
    ...(update.z !== undefined ? { z: update.z } : {}),
    ...('y' in update ? { y: update.y } : {})
  }
}

export function previewStructureBoundarySimplify(
  points: BoundaryPoint[],
  tolerance: number
): BoundaryPoint[] {
  const copy = points.map(point => ({ x: point.x, z: point.z }))
  if (tolerance <= STRUCTURE_BOUNDARY_SIMPLIFY_MIN) return copy
  return simplifyStructureBoundaryOrthogonal(copy, tolerance)
}

export function simplifyStructureBoundaryPoints(
  points: BoundaryPoint[],
  minY: number,
  maxY: number,
  tolerance: number = STRUCTURE_BOUNDARY_SIMPLIFY_TOLERANCE
): BoundaryValidationResult {
  return validateStructureBoundary(previewStructureBoundarySimplify(points, tolerance), minY, maxY)
}

export function isPolygonalStructure(subregion: Subregion): boolean {
  if (subregion.type !== 'structure') return false
  if (!subregion.boundaryPoints || subregion.boundaryMinY === undefined || subregion.boundaryMaxY === undefined) {
    return false
  }
  return validateStructureBoundary(subregion.boundaryPoints, subregion.boundaryMinY, subregion.boundaryMaxY).ok
}

export function sanitizeStructureBoundaryFields(subregion: Subregion): Subregion {
  if (subregion.type !== 'structure') return subregion
  if (
    subregion.boundaryPoints === undefined &&
    subregion.boundaryMinY === undefined &&
    subregion.boundaryMaxY === undefined
  ) {
    return subregion
  }
  if (
    !subregion.boundaryPoints ||
    subregion.boundaryMinY === undefined ||
    subregion.boundaryMaxY === undefined
  ) {
    const next = { ...subregion }
    delete next.boundaryPoints
    delete next.boundaryMinY
    delete next.boundaryMaxY
    return next
  }
  const validated = validateStructureBoundary(
    subregion.boundaryPoints,
    subregion.boundaryMinY,
    subregion.boundaryMaxY
  )
  if (!validated.ok) {
    const next = { ...subregion }
    delete next.boundaryPoints
    delete next.boundaryMinY
    delete next.boundaryMaxY
    return next
  }
  return {
    ...subregion,
    boundaryPoints: validated.boundary.points,
    boundaryMinY: validated.boundary.minY,
    boundaryMaxY: validated.boundary.maxY
  }
}

export function findClosestEdgeIndex(
  point: BoundaryPoint,
  polygon: BoundaryPoint[]
): { index: number; point: BoundaryPoint } {
  let bestIndex = 0
  let bestPoint = polygon[0]
  let minDistance = Math.hypot(point.x - polygon[0].x, point.z - polygon[0].z)

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i]
    const p2 = polygon[(i + 1) % polygon.length]
    const dx = p2.x - p1.x
    const dz = p2.z - p1.z
    const lengthSq = dx * dx + dz * dz
    const candidate =
      lengthSq === 0
        ? p1
        : {
            x: p1.x + Math.max(0, Math.min(1, ((point.x - p1.x) * dx + (point.z - p1.z) * dz) / lengthSq)) * dx,
            z: p1.z + Math.max(0, Math.min(1, ((point.x - p1.x) * dx + (point.z - p1.z) * dz) / lengthSq)) * dz
          }
    const distance = Math.hypot(point.x - candidate.x, point.z - candidate.z)
    if (distance < minDistance) {
      minDistance = distance
      bestIndex = i
      bestPoint = { x: Math.round(candidate.x), z: Math.round(candidate.z) }
    }
  }

  return { index: bestIndex, point: bestPoint }
}
