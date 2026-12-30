import { useEffect, useState } from 'react'
import { FolderOpen, Settings } from 'lucide-react'
import { Button } from './Button'
import {
  clearSaveFolder,
  isSaveFolderAccessSupported,
  loadSaveFolderNames,
  pickSaveFolder,
  SAVE_FOLDERS_UPDATED_EVENT,
  type SaveFolderKind,
  type SaveFolderNames,
} from '../utils/saveFolderAccess'

const FOLDER_ROWS: Array<{ kind: SaveFolderKind; label: string; hint: string }> = [
  { kind: 'saveProject', label: 'Save project', hint: 'Header Save writes the project JSON here.' },
  { kind: 'exportRegions', label: 'Export regions', hint: 'regions.yml and test exports write here.' },
  { kind: 'exportMeta', label: 'Export meta', hint: 'regions-meta.yml writes here.' },
]

const EMPTY_NAMES: SaveFolderNames = {
  saveProject: null,
  exportRegions: null,
  exportMeta: null,
}

interface SaveFolderSettingsProps {
  expanded: boolean
  onToggleExpanded: () => void
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void
}

export function SaveFolderSettings({ expanded, onToggleExpanded, onShowToast }: SaveFolderSettingsProps) {
  const supported = isSaveFolderAccessSupported()
  const [folderNames, setFolderNames] = useState<SaveFolderNames>(EMPTY_NAMES)
  const [busyKind, setBusyKind] = useState<SaveFolderKind | null>(null)

  useEffect(() => {
    let cancelled = false
    const refresh = () => {
      loadSaveFolderNames().then((names) => {
        if (!cancelled) setFolderNames(names)
      })
    }
    refresh()
    window.addEventListener(SAVE_FOLDERS_UPDATED_EVENT, refresh)
    return () => {
      cancelled = true
      window.removeEventListener(SAVE_FOLDERS_UPDATED_EVENT, refresh)
    }
  }, [])

  const handlePick = async (kind: SaveFolderKind) => {
    setBusyKind(kind)
    try {
      const name = await pickSaveFolder(kind)
      if (!name) return
      setFolderNames(current => ({ ...current, [kind]: name }))
      onShowToast(`Using ${name} for ${FOLDER_ROWS.find(row => row.kind === kind)?.label ?? 'saves'}`, 'success')
    } catch (error) {
      console.error('Failed to choose save folder:', error)
      onShowToast('Could not use that folder. Try choosing it again.', 'error')
    } finally {
      setBusyKind(null)
    }
  }

  const handleClear = async (kind: SaveFolderKind) => {
    setBusyKind(kind)
    try {
      await clearSaveFolder(kind)
      setFolderNames(current => ({ ...current, [kind]: null }))
    } catch (error) {
      console.error('Failed to clear save folder:', error)
      onShowToast('Could not clear that folder.', 'error')
    } finally {
      setBusyKind(null)
    }
  }

  return (
    <div>
      <button
        onClick={onToggleExpanded}
        className="flex items-center justify-between w-full text-left text-sm font-medium text-gray-300 mb-2 px-3 py-2 rounded-md border border-gunmetal bg-gray-700/50 hover:bg-gray-600/50 hover:text-white hover:border-gray-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lapis-lazuli focus:border-lapis-lazuli"
      >
        <span className="flex items-center gap-2">
          <Settings className="w-4 h-4" />
          Settings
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
          <p className="text-gray-400 text-sm">
            Choose a folder for each save. The browser shows the folder name, not the full path.
          </p>
          {!supported && (
            <p className="text-amber-400 text-sm">
              This browser cannot write to a chosen folder. Saves will keep using downloads.
            </p>
          )}

          {FOLDER_ROWS.map((row) => {
            const folderName = folderNames[row.kind]
            const busy = busyKind === row.kind
            return (
              <div key={row.kind} className="space-y-2">
                <div>
                  <h5 className="text-sm font-medium text-white">{row.label}</h5>
                  <p className="text-gray-400 text-xs mt-0.5">{row.hint}</p>
                </div>
                <p className="text-sm text-gray-300 truncate" title={folderName ?? undefined}>
                  {folderName ?? 'No folder chosen'}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary-outline"
                    onClick={() => { void handlePick(row.kind) }}
                    disabled={!supported || busyKind !== null}
                    className="flex-1"
                    leftIcon={<FolderOpen size={16} />}
                  >
                    {busy ? 'Choosing...' : folderName ? 'Change folder' : 'Choose folder'}
                  </Button>
                  {folderName && (
                    <Button
                      variant="ghost"
                      onClick={() => { void handleClear(row.kind) }}
                      disabled={busyKind !== null}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
