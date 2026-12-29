import type { BoundaryPoint } from './structureBoundary'

function copyPoints(points: BoundaryPoint[]): BoundaryPoint[] {
  return points.map(point => ({ x: point.x, z: point.z }))
}

function pointsEqual(a: BoundaryPoint, b: BoundaryPoint): boolean {
  return a.x === b.x && a.z === b.z
}

function cross(a: BoundaryPoint, b: BoundaryPoint, c: BoundaryPoint): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
}

function signedArea(points: BoundaryPoint[]): number {
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    area += points[i].x * points[j].z - points[j].x * points[i].z
  }
  return area / 2
}

function isAxisAligned(a: BoundaryPoint, b: BoundaryPoint): boolean {
  return a.x === b.x || a.z === b.z
}

export function ringIsRectilinear(points: BoundaryPoint[]): boolean {
  if (points.length < 4) return false
  for (let i = 0; i < points.length; i++) {
    if (!isAxisAligned(points[i], points[(i + 1) % points.length])) return false
  }
  return true
}

function cleanRing(points: BoundaryPoint[]): BoundaryPoint[] {
  if (points.length === 0) return []
  const deduped: BoundaryPoint[] = []
  for (const point of points) {
    const prev = deduped[deduped.length - 1]
    if (!prev || !pointsEqual(prev, point)) deduped.push({ x: point.x, z: point.z })
  }
  if (deduped.length > 1 && pointsEqual(deduped[0], deduped[deduped.length - 1])) deduped.pop()
  if (deduped.length < 3) return deduped

  const cleaned: BoundaryPoint[] = []
  for (let i = 0; i < deduped.length; i++) {
    const prev = deduped[(i - 1 + deduped.length) % deduped.length]
    const current = deduped[i]
    const next = deduped[(i + 1) % deduped.length]
    const collinear = (prev.x === current.x && current.x === next.x) || (prev.z === current.z && current.z === next.z)
    if (!collinear) cleaned.push(current)
  }
  return cleaned.length >= 3 ? cleaned : deduped
}

function orthogonalizeRing(points: BoundaryPoint[]): BoundaryPoint[] {
  const ccw = signedArea(points) > 0
  const result: BoundaryPoint[] = []
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    result.push({ x: a.x, z: a.z })
    if (isAxisAligned(a, b)) continue
    const horizFirst = { x: b.x, z: a.z }
    const vertFirst = { x: a.x, z: b.z }
    const horizFirstIsInner = ccw ? cross(a, b, horizFirst) > 0 : cross(a, b, horizFirst) < 0
    const corner = horizFirstIsInner ? vertFirst : horizFirst
    result.push(corner)
  }
  return cleanRing(result)
}

function onSegment(a: BoundaryPoint, b: BoundaryPoint, point: BoundaryPoint): boolean {
  if (cross(a, b, point) !== 0) return false
  return (
    point.x >= Math.min(a.x, b.x) &&
    point.x <= Math.max(a.x, b.x) &&
    point.z >= Math.min(a.z, b.z) &&
    point.z <= Math.max(a.z, b.z)
  )
}

function pointInsideOrOn(point: BoundaryPoint, ring: BoundaryPoint[]): boolean {
  for (let i = 0; i < ring.length; i++) {
    if (onSegment(ring[i], ring[(i + 1) % ring.length], point)) return true
  }
  let inside = false
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    if (a.z === b.z) continue
    const intersects = (a.z > point.z) !== (b.z > point.z)
      && point.x < ((b.x - a.x) * (point.z - a.z)) / (b.z - a.z) + a.x
    if (intersects) inside = !inside
  }
  return inside
}

function coversRing(candidate: BoundaryPoint[], covered: BoundaryPoint[]): boolean {
  return covered.every(point => pointInsideOrOn(point, candidate))
}

function edgeLength(a: BoundaryPoint, b: BoundaryPoint): number {
  return Math.abs(b.x - a.x) + Math.abs(b.z - a.z)
}

function shiftWallRun(
  ring: BoundaryPoint[],
  startIndex: number,
  axis: 'x' | 'z',
  from: number,
  to: number
): BoundaryPoint[] {
  const next = ring.map(point => ({ x: point.x, z: point.z }))
  const n = next.length
  const seen = new Set<number>()
  const walk = (index: number, step: number) => {
    let i = index
    while (!seen.has(i) && next[i][axis] === from) {
      seen.add(i)
      next[i][axis] = to
      i = (i + step + n) % n
    }
  }
  if (next[startIndex][axis] === from) {
    walk(startIndex, 1)
    walk((startIndex - 1 + n) % n, -1)
  }
  return next
}

function collapseShortFeatures(points: BoundaryPoint[], tolerance: number): BoundaryPoint[] {
  let ring = cleanRing(points)
  for (let guard = 0; guard < 256; guard++) {
    ring = cleanRing(ring)
    if (ring.length < 4 || !ringIsRectilinear(ring)) break
    const ccw = signedArea(ring) > 0
    const convex = ccw ? 1 : -1
    let collapsed = false

    for (let i = 0; i < ring.length; i++) {
      const p = ring[(i - 1 + ring.length) % ring.length]
      const a = ring[i]
      const b = ring[(i + 1) % ring.length]
      const q = ring[(i + 2) % ring.length]
      const length = edgeLength(a, b)
      if (length <= 0 || length > tolerance) continue

      const turnA = Math.sign(cross(p, a, b))
      const turnB = Math.sign(cross(a, b, q))
      if (turnA === 0 || turnB === 0) continue

      let next: BoundaryPoint[] | null = null
      if (turnA !== turnB) {
        if (a.x === b.x) {
          const interiorPositiveZ = ccw ? p.x < a.x : p.x > a.x
          const target = interiorPositiveZ ? Math.min(a.z, b.z) : Math.max(a.z, b.z)
          const from = target === a.z ? b.z : a.z
          const start = a.z === from ? i : (i + 1) % ring.length
          next = shiftWallRun(ring, start, 'z', from, target)
        } else if (a.z === b.z) {
          const interiorPositiveX = ccw ? p.z > a.z : p.z < a.z
          const target = interiorPositiveX ? Math.min(a.x, b.x) : Math.max(a.x, b.x)
          const from = target === a.x ? b.x : a.x
          const start = a.x === from ? i : (i + 1) % ring.length
          next = shiftWallRun(ring, start, 'x', from, target)
        }
      } else {
        const notch = turnA !== convex
        if (notch) {
          next = ring.filter((_, index) => index !== i && index !== (i + 1) % ring.length)
        }
      }

      if (!next) continue
      const cleaned = cleanRing(next)
      const keepsCoverage = cleaned.length >= 4
        && ringIsRectilinear(cleaned)
        && Math.abs(signedArea(cleaned)) + 1e-6 >= Math.abs(signedArea(ring))
        && Math.sign(signedArea(cleaned)) === Math.sign(signedArea(ring))
        && coversRing(cleaned, ring)
      if (keepsCoverage) {
        ring = cleaned
        collapsed = true
        break
      }
    }

    if (!collapsed) break
  }
  return ring
}

export function simplifyStructureBoundaryOrthogonal(
  points: BoundaryPoint[],
  tolerance: number
): BoundaryPoint[] {
  const original = copyPoints(points)
  if (points.length < 3 || tolerance <= 0) return original

  const squared = orthogonalizeRing(original)
  if (squared.length < 4 || !coversRing(squared, original)) return original
  const collapsed = collapseShortFeatures(squared, tolerance)
  if (collapsed.length >= 4 && coversRing(collapsed, squared)) return collapsed
  return squared
}
