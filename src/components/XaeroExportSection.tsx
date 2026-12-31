import { useEffect, useMemo, useState } from 'react'
import { useAppContext } from '../context/AppContext'
import { downloadXaeroWaypointsFile } from '../utils/exportUtils'
import { loadXaeroExportPreferences, saveXaeroExportPreferences } from '../utils/persistenceUtils'
import {
  buildXaeroWaypointFile,
  xaeroFamiliesForDimension,
  XAERO_COLORS,
  XAERO_FAMILY_STYLES,
  type XaeroExportPreferences,
  type XaeroFamilyId,
} from '../utils/xaeroWaypointExport'
import { Button } from './Button'

function xaeroFolderHint(dimension: 'overworld' | 'nether' | 'end'): string {
  if (dimension === 'nether') return 'dim%-1'
  if (dimension === 'end') return 'dim%1'
  return 'dim%0'
}

export function XaeroExportSection() {
  const { regions, worldName, dimension, toast } = useAppContext()
  const [preferences, setPreferences] = useState<XaeroExportPreferences>(loadXaeroExportPreferences)
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    setPreferences(loadXaeroExportPreferences())
    setIsInitialized(true)
  }, [])

  useEffect(() => {
    if (!isInitialized) return
    saveXaeroExportPreferences(preferences)
  }, [isInitialized, preferences])

  const families = useMemo(() => xaeroFamiliesForDimension(dimension), [dimension])
  const enabledRegions = regions.regions.filter((region) => !region.disabled)
  const canExport = enabledRegions.length > 0 && families.some((family) => preferences.selectedFamilies[family])

  const setFamilySelected = (family: XaeroFamilyId, selected: boolean) => {
    setPreferences((current) => ({
      ...current,
      selectedFamilies: { ...current.selectedFamilies, [family]: selected },
    }))
  }

  const setFamilyColor = (family: XaeroFamilyId, color: number) => {
    setPreferences((current) => ({
      ...current,
      colors: { ...current.colors, [family]: color },
    }))
  }

  const handleExport = () => {
    const result = buildXaeroWaypointFile(regions.regions, dimension, preferences)
    if (result.waypointCount === 0) {
      toast.showToast(
        result.skippedCount > 0
          ? `No waypoints exported. Skipped ${result.skippedCount} without valid XYZ coordinates.`
          : 'No waypoints to export for the selected families.',
        'error'
      )
      return
    }

    const filename = downloadXaeroWaypointsFile(result.content, worldName.worldName, dimension)
    if (result.skippedCount > 0) {
      toast.showToast(
        `Downloaded ${filename}. Skipped ${result.skippedCount} without valid XYZ coordinates.`,
        'warning'
      )
      return
    }
    toast.showToast(`Downloaded ${filename} with ${result.waypointCount} waypoints.`, 'success')
  }

  return (
    <div className="border-t border-gunmetal pt-4 mt-4 space-y-4">
      <div>
        <h4 className="text-md font-medium text-white mb-2">Xaero waypoints</h4>
        <p className="text-gray-400 text-sm">
          Export Hearts, Nerves, Souls, villages, and structures for the current dimension as a Xaero Minimap waypoint file.
        </p>
      </div>

      <div className="space-y-2">
        {families.map((family) => {
          const style = XAERO_FAMILY_STYLES[family]
          const colorId = preferences.colors[family]
          const color = XAERO_COLORS.find((entry) => entry.id === colorId) ?? XAERO_COLORS[style.color]
          return (
            <div key={family} className="flex items-center gap-3">
              <input
                type="checkbox"
                id={`xaero-family-${family}`}
                checked={preferences.selectedFamilies[family]}
                onChange={(e) => setFamilySelected(family, e.target.checked)}
                className="w-4 h-4 text-lapis-lazuli bg-gray-700 border-gunmetal rounded focus:ring-lapis-lazuli focus:ring-2"
              />
              <label htmlFor={`xaero-family-${family}`} className="text-white flex-1 min-w-0">
                {style.label}
              </label>
              <span
                className="w-4 h-4 rounded-sm border border-white/20 shrink-0"
                style={{ backgroundColor: color.hex }}
                title={`${color.name} (${color.id})`}
              />
              <select
                aria-label={`${style.label} colour`}
                value={colorId}
                onChange={(e) => setFamilyColor(family, Number(e.target.value))}
                className="bg-gray-700 border border-gunmetal rounded px-2 py-1 text-sm text-white"
              >
                {XAERO_COLORS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.id} {entry.name}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>

      <p className="text-gray-400 text-xs">
        Copy the downloaded file into <code className="text-gray-300 bg-gray-700 px-1 rounded">xaero/minimap/&lt;world&gt;/{xaeroFolderHint(dimension)}</code> and rename it to <code className="text-gray-300 bg-gray-700 px-1 rounded">mw$default_1.txt</code>. Existing Xaero files are left unchanged.
      </p>

      <Button onClick={handleExport} disabled={!canExport} variant="secondary" className="w-full">
        Generate Xaero waypoints
      </Button>
    </div>
  )
}
