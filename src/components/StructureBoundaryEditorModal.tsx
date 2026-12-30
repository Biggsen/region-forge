import { useCallback, useEffect, useRef, useState } from 'react'
import { BaseModal } from './BaseModal'
import { Button } from './Button'
import {
  findClosestEdgeIndex,
  previewStructureBoundarySimplify,
  STRUCTURE_BOUNDARY_SIMPLIFY_MAX,
  STRUCTURE_BOUNDARY_SIMPLIFY_MIN,
  validateStructureBoundary,
  type BoundaryPoint
} from '../utils/structureBoundary'
import type { Dimension } from '../utils/dimensionUtils'

const CANVAS_WIDTH = 520
const CANVAS_HEIGHT = 360
const VERTEX_HIT_PX = 8
const EDGE_HIT_PX = 7
const NETHER_WORLD_BOUND = 1000
const OVERWORLD_WORLD_BOUND = 4000

export type StructureBoundaryEditorValue = {
  x: number
  y?: number
  z: number
  boundaryPoints: BoundaryPoint[]
  boundaryMinY: number
  boundaryMaxY: number
}

type StructureBoundaryEditorModalProps = {
  isOpen: boolean
  name: string
  structureKey: string
  session: 'edit' | 'preview'
  dimension: Dimension
  initial: StructureBoundaryEditorValue
  previewIndex?: number
  previewCount?: number
  onPreviewStep?: (delta: -1 | 1) => void
  onCancel: () => void
  onSave: (value: StructureBoundaryEditorValue) => string | null
}

function isInsideWorldBound(x: number, z: number, worldBound: number): boolean {
  return x >= -worldBound && x <= worldBound && z >= -worldBound && z <= worldBound
}

function parseOptionalInt(value: string): number | undefined | null {
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  const n = Number(trimmed)
  if (!Number.isInteger(n)) return null
  return n
}

function parseRequiredInt(value: string): number | null {
  const n = Number(value.trim())
  return Number.isInteger(n) ? n : null
}

export function StructureBoundaryEditorModal({
  isOpen,
  name,
  structureKey,
  session,
  dimension,
  initial,
  previewIndex = 0,
  previewCount = 0,
  onPreviewStep,
  onCancel,
  onSave
}: StructureBoundaryEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const originalGhostRef = useRef<HTMLCanvasElement | null>(null)
  const [originalPoints, setOriginalPoints] = useState<BoundaryPoint[]>(initial.boundaryPoints)
  const [basePoints, setBasePoints] = useState<BoundaryPoint[]>(initial.boundaryPoints)
  const [points, setPoints] = useState<BoundaryPoint[]>(initial.boundaryPoints)
  const pointsRef = useRef(points)
  pointsRef.current = points
  const [simplifyAmount, setSimplifyAmount] = useState(STRUCTURE_BOUNDARY_SIMPLIFY_MIN)
  const [showOriginalShape, setShowOriginalShape] = useState(false)
  const [minY, setMinY] = useState(String(initial.boundaryMinY))
  const [maxY, setMaxY] = useState(String(initial.boundaryMaxY))
  const [locX, setLocX] = useState(String(initial.x))
  const [locY, setLocY] = useState(initial.y !== undefined ? String(initial.y) : '')
  const [locZ, setLocZ] = useState(String(initial.z))
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState({ scale: 1, offsetX: 0, offsetY: 0 })
  const [isSpacePressed, setIsSpacePressed] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const [previewEditing, setPreviewEditing] = useState(false)
  const spacePressedRef = useRef(false)
  const dragRef = useRef<{
    mode: 'vertex' | 'pan'
    index?: number
    lastX: number
    lastY: number
    startX: number
    startY: number
    fromSpace?: boolean
  } | null>(null)

  const isPreviewSession = session === 'preview'
  const isEditing = session === 'edit' || previewEditing
  const canStepPreview = isPreviewSession && !previewEditing && previewCount > 1
  const isNetherPreview = dimension === 'nether'
  const worldBound = isNetherPreview ? NETHER_WORLD_BOUND : OVERWORLD_WORLD_BOUND
  const insideFill = isNetherPreview ? '#dc2626' : '#166534'
  const insideVertexFill = isNetherPreview ? '#fecaca' : '#bbf7d0'
  const insideVertexStroke = isNetherPreview ? '#450a0a' : '#14532d'

  const initialRef = useRef(initial)
  initialRef.current = initial

  useEffect(() => {
    if (!isOpen) return
    setPreviewEditing(false)
  }, [isOpen, structureKey, session])

  useEffect(() => {
    if (!isOpen || previewEditing) return
    const current = initialRef.current
    const nextPoints = current.boundaryPoints.map(p => ({ x: p.x, z: p.z }))
    setOriginalPoints(nextPoints)
    setBasePoints(nextPoints)
    setPoints(nextPoints)
    pointsRef.current = nextPoints
    setSimplifyAmount(STRUCTURE_BOUNDARY_SIMPLIFY_MIN)
    setShowOriginalShape(false)
    setMinY(String(current.boundaryMinY))
    setMaxY(String(current.boundaryMaxY))
    setLocX(String(current.x))
    setLocY(current.y !== undefined ? String(current.y) : '')
    setLocZ(String(current.z))
    setSelectedIndex(null)
    setError(null)
    spacePressedRef.current = false
    setIsSpacePressed(false)
    setIsPanning(false)
    dragRef.current = null
  }, [isOpen, structureKey, session, previewEditing])

  const worldToPreview = useCallback((x: number, z: number) => ({ x, y: z }), [])

  const previewToWorld = useCallback((px: number, py: number) => ({
    x: Math.round(px),
    z: Math.round(py)
  }), [])

  useEffect(() => {
    if (!isOpen || previewEditing) return
    const current = initialRef.current
    const previewPoints = session === 'edit'
      ? [...current.boundaryPoints.map(p => worldToPreview(p.x, p.z)), worldToPreview(current.x, current.z)]
      : current.boundaryPoints.map(p => worldToPreview(p.x, p.z))
    const xs = previewPoints.map(p => p.x)
    const ys = previewPoints.map(p => p.y)
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)
    const minZ = Math.min(...ys)
    const maxZ = Math.max(...ys)
    const width = Math.max(8, maxX - minX)
    const height = Math.max(8, maxZ - minZ)
    const pad = 28
    const scale = Math.min((CANVAS_WIDTH - pad * 2) / width, (CANVAS_HEIGHT - pad * 2) / height)
    const offsetX = CANVAS_WIDTH / 2 - ((minX + maxX) / 2) * scale
    const offsetY = CANVAS_HEIGHT / 2 - ((minZ + maxZ) / 2) * scale
    setView({ scale, offsetX, offsetY })
  }, [isOpen, structureKey, session, previewEditing, worldToPreview])

  const previewToCanvas = useCallback((px: number, py: number) => ({
    x: px * view.scale + view.offsetX,
    y: py * view.scale + view.offsetY
  }), [view])

  const canvasToPreview = useCallback((cx: number, cy: number) => ({
    x: (cx - view.offsetX) / view.scale,
    y: (cy - view.offsetY) / view.scale
  }), [view])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !isOpen) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    const boundMin = previewToCanvas(-worldBound, -worldBound)
    const boundMax = previewToCanvas(worldBound, worldBound)
    ctx.fillStyle = insideFill
    ctx.fillRect(boundMin.x, boundMin.y, boundMax.x - boundMin.x, boundMax.y - boundMin.y)

    const traceRing = (ring: BoundaryPoint[]) => {
      ctx.beginPath()
      ring.forEach((point, index) => {
        const preview = worldToPreview(point.x, point.z)
        const canvasPoint = previewToCanvas(preview.x, preview.y)
        if (index === 0) ctx.moveTo(canvasPoint.x, canvasPoint.y)
        else ctx.lineTo(canvasPoint.x, canvasPoint.y)
      })
      ctx.closePath()
    }

    if (isEditing && showOriginalShape && originalPoints.length > 2) {
      const ghost = originalGhostRef.current ?? document.createElement('canvas')
      originalGhostRef.current = ghost
      ghost.width = CANVAS_WIDTH
      ghost.height = CANVAS_HEIGHT
      const ghostCtx = ghost.getContext('2d')
      if (ghostCtx) {
        ghostCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
        ghostCtx.beginPath()
        originalPoints.forEach((point, index) => {
          const preview = worldToPreview(point.x, point.z)
          const canvasPoint = previewToCanvas(preview.x, preview.y)
          if (index === 0) ghostCtx.moveTo(canvasPoint.x, canvasPoint.y)
          else ghostCtx.lineTo(canvasPoint.x, canvasPoint.y)
        })
        ghostCtx.closePath()
        ghostCtx.fillStyle = 'rgba(251, 191, 36, 0.45)'
        ghostCtx.fill()
        ctx.drawImage(ghost, 0, 0)
      }
    }

    if (points.length > 0) {
      traceRing(points)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
      ctx.fill()
      ctx.strokeStyle = '#7dd3fc'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    if (isEditing && points.length > 0) {
      points.forEach((point, index) => {
        const preview = worldToPreview(point.x, point.z)
        const canvasPoint = previewToCanvas(preview.x, preview.y)
        ctx.beginPath()
        ctx.arc(canvasPoint.x, canvasPoint.y, index === selectedIndex ? 6 : 4, 0, Math.PI * 2)
        const inside = isInsideWorldBound(point.x, point.z, worldBound)
        ctx.fillStyle = index === selectedIndex ? '#fbbf24' : inside ? insideVertexFill : '#000000'
        ctx.fill()
        ctx.strokeStyle = inside ? insideVertexStroke : '#f8fafc'
        ctx.lineWidth = 1
        ctx.stroke()
      })
    }

    if (isEditing) {
      const locatorX = parseRequiredInt(locX)
      const locatorZ = parseRequiredInt(locZ)
      if (locatorX !== null && locatorZ !== null) {
        const preview = worldToPreview(locatorX, locatorZ)
        const canvasPoint = previewToCanvas(preview.x, preview.y)
        ctx.beginPath()
        ctx.arc(canvasPoint.x, canvasPoint.y, 5, 0, Math.PI * 2)
        ctx.fillStyle = '#f97316'
        ctx.fill()
        ctx.strokeStyle = '#fff7ed'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }
  }, [isOpen, points, originalPoints, showOriginalShape, selectedIndex, view, locX, locZ, worldToPreview, previewToCanvas, isEditing, worldBound, insideFill, insideVertexFill, insideVertexStroke])

  const hitVertex = (cx: number, cy: number): number | null => {
    for (let i = 0; i < points.length; i++) {
      const preview = worldToPreview(points[i].x, points[i].z)
      const canvasPoint = previewToCanvas(preview.x, preview.y)
      if (Math.hypot(canvasPoint.x - cx, canvasPoint.y - cy) <= VERTEX_HIT_PX) return i
    }
    return null
  }

  const canvasEventPoint = (event: { clientX: number; clientY: number }, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT
    }
  }

  const removeVertexAt = (index: number) => {
    if (points.length <= 3) {
      setError('Polygon needs at least 3 vertices')
      return
    }
    const next = points.filter((_, pointIndex) => pointIndex !== index)
    pointsRef.current = next
    setPoints(next)
    setBasePoints(next.map(p => ({ x: p.x, z: p.z })))
    setSimplifyAmount(STRUCTURE_BOUNDARY_SIMPLIFY_MIN)
    setSelectedIndex(null)
    setError(null)
  }

  const handleDoubleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isEditing) return
    event.preventDefault()
    if (spacePressedRef.current) return
    const point = canvasEventPoint(event, event.currentTarget)
    const vertex = hitVertex(point.x, point.y)
    if (vertex === null) return
    dragRef.current = null
    removeVertexAt(vertex)
  }

  const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    const point = canvasEventPoint(event, event.currentTarget)
    if (spacePressedRef.current || !isEditing) {
      dragRef.current = {
        mode: 'pan',
        lastX: point.x,
        lastY: point.y,
        startX: point.x,
        startY: point.y,
        fromSpace: true
      }
      setIsPanning(true)
      return
    }
    const vertex = hitVertex(point.x, point.y)
    if (vertex !== null) {
      setSelectedIndex(vertex)
      dragRef.current = { mode: 'vertex', index: vertex, lastX: point.x, lastY: point.y, startX: point.x, startY: point.y }
      return
    }
    dragRef.current = { mode: 'pan', lastX: point.x, lastY: point.y, startX: point.x, startY: point.y }
    setIsPanning(true)
  }

  useEffect(() => {
    if (!isOpen) return

    const handleWindowMove = (event: MouseEvent) => {
      const canvas = canvasRef.current
      const drag = dragRef.current
      if (!canvas || !drag) return
      const point = canvasEventPoint(event, canvas)
      if (drag.mode === 'pan') {
        const dx = point.x - drag.lastX
        const dy = point.y - drag.lastY
        drag.lastX = point.x
        drag.lastY = point.y
        setView(prev => ({
          ...prev,
          offsetX: prev.offsetX + dx,
          offsetY: prev.offsetY + dy
        }))
        return
      }
      if (!isEditing) return
      if (drag.mode === 'vertex' && drag.index !== undefined) {
        const preview = canvasToPreview(point.x, point.y)
        const world = previewToWorld(preview.x, preview.y)
        setPoints(prev => {
          const next = prev.map((p, i) => (i === drag.index ? world : p))
          pointsRef.current = next
          return next
        })
      }
    }

    const handleWindowUp = (event: MouseEvent) => {
      const canvas = canvasRef.current
      const drag = dragRef.current
      dragRef.current = null
      setIsPanning(false)
      if (!isEditing) return
      if (drag?.mode === 'vertex') {
        const point = canvas ? canvasEventPoint(event, canvas) : null
        const moved = point ? Math.hypot(point.x - drag.startX, point.y - drag.startY) > 3 : false
        if (moved) {
          setBasePoints(pointsRef.current.map(p => ({ x: p.x, z: p.z })))
          setSimplifyAmount(STRUCTURE_BOUNDARY_SIMPLIFY_MIN)
        }
        return
      }
      if (!canvas || !drag || drag.mode !== 'pan') return
      const point = canvasEventPoint(event, canvas)
      if (drag.fromSpace || Math.hypot(point.x - drag.startX, point.y - drag.startY) > 3) return
      const preview = canvasToPreview(point.x, point.y)
      const world = previewToWorld(preview.x, preview.y)
      const closest = findClosestEdgeIndex(world, points)
      const edgePreviewA = worldToPreview(points[closest.index].x, points[closest.index].z)
      const edgePreviewB = worldToPreview(
        points[(closest.index + 1) % points.length].x,
        points[(closest.index + 1) % points.length].z
      )
      const a = previewToCanvas(edgePreviewA.x, edgePreviewA.y)
      const b = previewToCanvas(edgePreviewB.x, edgePreviewB.y)
      const dx = b.x - a.x
      const dy = b.y - a.y
      const lengthSq = dx * dx + dy * dy
      const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq))
      const dist = Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
      if (dist <= EDGE_HIT_PX) {
        const next = [...points]
        next.splice(closest.index + 1, 0, closest.point)
        setPoints(next)
        setBasePoints(next.map(p => ({ x: p.x, z: p.z })))
        setSimplifyAmount(STRUCTURE_BOUNDARY_SIMPLIFY_MIN)
        setSelectedIndex(closest.index + 1)
      } else {
        setSelectedIndex(null)
      }
    }

    window.addEventListener('mousemove', handleWindowMove)
    window.addEventListener('mouseup', handleWindowUp)
    return () => {
      window.removeEventListener('mousemove', handleWindowMove)
      window.removeEventListener('mouseup', handleWindowUp)
    }
  }, [isOpen, points, canvasToPreview, previewToWorld, worldToPreview, previewToCanvas, isEditing])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if (canStepPreview && !typing && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault()
        onPreviewStep?.(event.key === 'ArrowLeft' ? -1 : 1)
        return
      }
      if (event.code !== 'Space' || spacePressedRef.current) return
      if (typing) return
      event.preventDefault()
      spacePressedRef.current = true
      setIsSpacePressed(true)
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      spacePressedRef.current = false
      setIsSpacePressed(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [isOpen, canStepPreview, onPreviewStep])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !isOpen) return

    const handleWheelEvent = (event: WheelEvent) => {
      event.preventDefault()
      const point = canvasEventPoint(event, canvas)
      const factor = event.deltaY < 0 ? 1.1 : 0.9
      setView(prev => {
        const nextScale = Math.max(0.2, Math.min(40, prev.scale * factor))
        const previewX = (point.x - prev.offsetX) / prev.scale
        const previewY = (point.y - prev.offsetY) / prev.scale
        return {
          scale: nextScale,
          offsetX: point.x - previewX * nextScale,
          offsetY: point.y - previewY * nextScale
        }
      })
    }

    canvas.addEventListener('wheel', handleWheelEvent, { passive: false })
    return () => {
      canvas.removeEventListener('wheel', handleWheelEvent)
    }
  }, [isOpen])

  const applySimplifyPreview = (amount: number) => {
    const nextAmount = Math.max(
      STRUCTURE_BOUNDARY_SIMPLIFY_MIN,
      Math.min(STRUCTURE_BOUNDARY_SIMPLIFY_MAX, amount)
    )
    setSimplifyAmount(nextAmount)
    setPoints(previewStructureBoundarySimplify(basePoints, nextAmount))
    setSelectedIndex(null)
    setError(null)
  }

  const handleCancel = () => {
    if (isPreviewSession && previewEditing) {
      setPreviewEditing(false)
      return
    }
    onCancel()
  }

  const handleSave = () => {
    const x = parseRequiredInt(locX)
    const z = parseRequiredInt(locZ)
    const y = parseOptionalInt(locY)
    const parsedMinY = parseRequiredInt(minY)
    const parsedMaxY = parseRequiredInt(maxY)
    if (x === null || z === null || y === null || parsedMinY === null || parsedMaxY === null) {
      setError('Locator and Y bounds must be integers')
      return
    }
    const validated = validateStructureBoundary(points, parsedMinY, parsedMaxY)
    if (!validated.ok) {
      setError(validated.reason)
      return
    }
    const saveError = onSave({
      x,
      z,
      ...(y !== undefined ? { y } : {}),
      boundaryPoints: validated.boundary.points,
      boundaryMinY: validated.boundary.minY,
      boundaryMaxY: validated.boundary.maxY
    })
    if (saveError) {
      setError(saveError)
      return
    }
    if (isPreviewSession) setPreviewEditing(false)
  }

  const insideHint = isNetherPreview
    ? 'Red is inside X/Z ±1000. Black is outside.'
    : 'Green is inside X/Z ±4000. Black is outside.'
  const hint = isEditing
    ? `${insideHint} Drag vertices to move them. Click an edge to add a vertex. Double-click a vertex to remove it. Drag empty space or hold Space to pan, and use the wheel to zoom.`
    : `${insideHint} Left and right arrows move through this structure family. Drag or hold Space to pan, and use the wheel to zoom.`

  const canvasCursor = isPanning ? 'cursor-grabbing' : isSpacePressed || !isEditing ? 'cursor-grab' : 'cursor-crosshair'

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleCancel}
      title={isPreviewSession ? 'Preview structure boundary' : 'Edit structure boundary'}
      size="3xl"
      closeOnBackdropClick={false}
    >
      <div className="space-y-3 text-sm text-gray-300">
        <div className="flex items-center justify-between gap-2">
          <p className="text-white font-medium">{name}</p>
          {isPreviewSession && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onPreviewStep?.(-1)}
                disabled={!canStepPreview}
              >
                Previous
              </Button>
              <span className="text-xs text-gray-400 tabular-nums">
                {previewIndex + 1} / {previewCount}
              </span>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onPreviewStep?.(1)}
                disabled={!canStepPreview}
              >
                Next
              </Button>
            </div>
          )}
        </div>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className={`w-full h-auto rounded border border-gray-600 bg-gray-900 ${canvasCursor}`}
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
        />
        <p className="text-xs text-gray-500">{hint} {isEditing ? `${points.length} vertices.` : ''}</p>
        {isEditing && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium text-gray-300">Vertices</h4>
                <span className="text-xs text-gray-400">
                  {simplifyAmount === STRUCTURE_BOUNDARY_SIMPLIFY_MIN ? 'No simplify' : `Simplify ${simplifyAmount}`}
                </span>
              </div>
              <input
                type="range"
                min={STRUCTURE_BOUNDARY_SIMPLIFY_MIN}
                max={STRUCTURE_BOUNDARY_SIMPLIFY_MAX}
                step={1}
                value={simplifyAmount}
                onChange={e => applySimplifyPreview(Number(e.target.value))}
                disabled={basePoints.length < 3}
                aria-label="Simplify"
                className="slider w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1 mb-2">
                <span>None</span>
                <span>High</span>
              </div>
              <label className="flex items-center space-x-2 mb-2">
                <input
                  type="checkbox"
                  checked={showOriginalShape}
                  onChange={e => setShowOriginalShape(e.target.checked)}
                />
                <span>Show original shape</span>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-xs text-gray-400">Locator X</span>
                <input className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white" value={locX} onChange={e => setLocX(e.target.value)} />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-gray-400">Locator Y</span>
                <input className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white" value={locY} onChange={e => setLocY(e.target.value)} />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-gray-400">Locator Z</span>
                <input className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white" value={locZ} onChange={e => setLocZ(e.target.value)} />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-gray-400">Min Y</span>
                <input className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white" value={minY} onChange={e => setMinY(e.target.value)} />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-gray-400">Max Y</span>
                <input className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white" value={maxY} onChange={e => setMaxY(e.target.value)} />
              </label>
            </div>
          </>
        )}
        {error && <p className="text-red-300 text-xs">{error}</p>}
        <div className="flex gap-2 pt-1">
          {isPreviewSession && !previewEditing ? (
            <>
              <Button type="button" variant="ghost" className="flex-1" onClick={onCancel}>Close</Button>
              <Button type="button" variant="secondary" className="flex-1" onClick={() => setPreviewEditing(true)}>Edit</Button>
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" className="flex-1" onClick={handleCancel}>Cancel</Button>
              <Button type="button" variant="secondary" className="flex-1" onClick={handleSave}>Save</Button>
            </>
          )}
        </div>
      </div>
    </BaseModal>
  )
}
