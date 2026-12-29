import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BaseModal } from './BaseModal'
import { Button } from './Button'
import type { MapState } from '../types'
import { getEffectiveMapImage } from '../utils/mapStateUtils'
import { pixelToWorld, worldToPixel } from '../utils/coordinateUtils'
import {
  findClosestEdgeIndex,
  validateStructureBoundary,
  type BoundaryPoint
} from '../utils/structureBoundary'

const CANVAS_WIDTH = 520
const CANVAS_HEIGHT = 360
const VERTEX_HIT_PX = 8
const EDGE_HIT_PX = 7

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
  mapState: MapState
  initial: StructureBoundaryEditorValue
  onCancel: () => void
  onSave: (value: StructureBoundaryEditorValue) => string | null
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
  mapState,
  initial,
  onCancel,
  onSave
}: StructureBoundaryEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [points, setPoints] = useState<BoundaryPoint[]>(initial.boundaryPoints)
  const [minY, setMinY] = useState(String(initial.boundaryMinY))
  const [maxY, setMaxY] = useState(String(initial.boundaryMaxY))
  const [locX, setLocX] = useState(String(initial.x))
  const [locY, setLocY] = useState(initial.y !== undefined ? String(initial.y) : '')
  const [locZ, setLocZ] = useState(String(initial.z))
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState({ scale: 1, offsetX: 0, offsetY: 0 })
  const dragRef = useRef<{
    mode: 'vertex' | 'pan'
    index?: number
    lastX: number
    lastY: number
    startX: number
    startY: number
  } | null>(null)

  const image = getEffectiveMapImage(mapState)
  const originOffset = mapState.originOffset
  const useMap = Boolean(image && mapState.originSelected && originOffset)

  useEffect(() => {
    if (!isOpen) return
    setPoints(initial.boundaryPoints.map(p => ({ x: p.x, z: p.z })))
    setMinY(String(initial.boundaryMinY))
    setMaxY(String(initial.boundaryMaxY))
    setLocX(String(initial.x))
    setLocY(initial.y !== undefined ? String(initial.y) : '')
    setLocZ(String(initial.z))
    setSelectedIndex(null)
    setError(null)
  }, [isOpen, initial])

  const worldToPreview = useCallback((x: number, z: number) => {
    if (useMap && image) {
      return worldToPixel(x, z, image.width, image.height, originOffset)
    }
    return { x, y: z }
  }, [useMap, image, originOffset])

  const previewToWorld = useCallback((px: number, py: number) => {
    if (useMap && image) {
      const world = pixelToWorld(px, py, image.width, image.height, originOffset)
      return { x: Math.round(world.x), z: Math.round(world.z) }
    }
    return { x: Math.round(px), z: Math.round(py) }
  }, [useMap, image, originOffset])

  const fitView = useCallback(() => {
    const locatorX = parseRequiredInt(locX) ?? initial.x
    const locatorZ = parseRequiredInt(locZ) ?? initial.z
    const previewPoints = [
      ...points.map(p => worldToPreview(p.x, p.z)),
      worldToPreview(locatorX, locatorZ)
    ]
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
  }, [points, locX, locZ, initial.x, initial.z, worldToPreview])

  useEffect(() => {
    if (isOpen) fitView()
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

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
    ctx.fillStyle = '#111827'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    if (useMap && image) {
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY)
      ctx.drawImage(image, 0, 0)
      ctx.restore()
    }

    if (points.length > 0) {
      ctx.beginPath()
      points.forEach((point, index) => {
        const preview = worldToPreview(point.x, point.z)
        const canvasPoint = previewToCanvas(preview.x, preview.y)
        if (index === 0) ctx.moveTo(canvasPoint.x, canvasPoint.y)
        else ctx.lineTo(canvasPoint.x, canvasPoint.y)
      })
      ctx.closePath()
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
      ctx.fill()
      ctx.strokeStyle = '#7dd3fc'
      ctx.lineWidth = 2
      ctx.stroke()

      points.forEach((point, index) => {
        const preview = worldToPreview(point.x, point.z)
        const canvasPoint = previewToCanvas(preview.x, preview.y)
        ctx.beginPath()
        ctx.arc(canvasPoint.x, canvasPoint.y, index === selectedIndex ? 6 : 4, 0, Math.PI * 2)
        ctx.fillStyle = index === selectedIndex ? '#fbbf24' : '#e0f2fe'
        ctx.fill()
        ctx.strokeStyle = '#0f172a'
        ctx.lineWidth = 1
        ctx.stroke()
      })
    }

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
  }, [isOpen, points, selectedIndex, view, useMap, image, locX, locZ, worldToPreview, previewToCanvas])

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

  const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const point = canvasEventPoint(event, event.currentTarget)
    const vertex = hitVertex(point.x, point.y)
    if (vertex !== null) {
      setSelectedIndex(vertex)
      dragRef.current = { mode: 'vertex', index: vertex, lastX: point.x, lastY: point.y, startX: point.x, startY: point.y }
      return
    }
    dragRef.current = { mode: 'pan', lastX: point.x, lastY: point.y, startX: point.x, startY: point.y }
  }

  useEffect(() => {
    if (!isOpen) return

    const handleWindowMove = (event: MouseEvent) => {
      const canvas = canvasRef.current
      const drag = dragRef.current
      if (!canvas || !drag) return
      const point = canvasEventPoint(event, canvas)
      if (drag.mode === 'pan') {
        setView(prev => ({
          ...prev,
          offsetX: prev.offsetX + (point.x - drag.lastX),
          offsetY: prev.offsetY + (point.y - drag.lastY)
        }))
        drag.lastX = point.x
        drag.lastY = point.y
        return
      }
      if (drag.mode === 'vertex' && drag.index !== undefined) {
        const preview = canvasToPreview(point.x, point.y)
        const world = previewToWorld(preview.x, preview.y)
        setPoints(prev => prev.map((p, i) => (i === drag.index ? world : p)))
      }
    }

    const handleWindowUp = (event: MouseEvent) => {
      const canvas = canvasRef.current
      const drag = dragRef.current
      dragRef.current = null
      if (!canvas || !drag || drag.mode !== 'pan') return
      const point = canvasEventPoint(event, canvas)
      if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 3) return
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
  }, [isOpen, points, canvasToPreview, previewToWorld, worldToPreview, previewToCanvas])

  const handleWheel = (event: React.WheelEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    const point = canvasEventPoint(event, event.currentTarget)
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

  const removeSelected = () => {
    if (selectedIndex === null) return
    if (points.length <= 3) {
      setError('Polygon needs at least 3 vertices')
      return
    }
    setPoints(prev => prev.filter((_, index) => index !== selectedIndex))
    setSelectedIndex(null)
    setError(null)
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
    }
  }

  const hint = useMemo(() => {
    if (!useMap) return 'No terrain map or origin is loaded, so the polygon is shown on a blank canvas.'
    return 'Drag vertices to move them. Click an edge to add a vertex. Drag empty space to pan, and use the wheel to zoom.'
  }, [useMap])

  return (
    <BaseModal isOpen={isOpen} onClose={onCancel} title="Edit structure boundary" size="3xl" closeOnBackdropClick={false}>
      <div className="space-y-3 text-sm text-gray-300">
        <p className="text-white font-medium">{name}</p>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-auto rounded border border-gray-600 bg-gray-900 cursor-crosshair"
          onMouseDown={handleMouseDown}
          onWheel={handleWheel}
        />
        <p className="text-xs text-gray-500">{hint}</p>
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
          <div className="flex items-end">
            <Button type="button" variant="ghost" className="w-full" onClick={removeSelected} disabled={selectedIndex === null}>
              Remove vertex
            </Button>
          </div>
        </div>
        {error && <p className="text-red-300 text-xs">{error}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="button" variant="ghost" className="flex-1" onClick={onCancel}>Cancel</Button>
          <Button type="button" variant="secondary" className="flex-1" onClick={handleSave}>Save</Button>
        </div>
      </div>
    </BaseModal>
  )
}
