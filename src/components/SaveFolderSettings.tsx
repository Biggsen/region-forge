import { useEffect, useState } from 'react'
import { FolderOpen, Settings } from 'lucide-react'
import { Button } from './Button'
import { BaseModal } from './BaseModal'
import {
  clearSaveFolder,
  isSaveFolderAccessSupported,
  loadSaveFolderNames,
  pickSaveFolder,
  pickSaveFolderParent,
  SAVE_FOLDER_PATH_DEPTH,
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

interface PendingParentPick {
  kind: SaveFolderKind
  parent: FileSystemDirectoryHandle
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
  const [pendingParent, setPendingParent] = useState<PendingParentPick | null>(null)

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

  const pendingRow = pendingParent
    ? FOLDER_ROWS.find(row => row.kind === pendingParent.kind)
    : null

  const handlePickParent = async (kind: SaveFolderKind) => {
    setBusyKind(kind)
    try {
      const parent = await pickSaveFolderParent(kind)
      if (!parent) return
      setPendingParent({ kind, parent })
    } catch (error) {
      console.error('Failed to choose parent folder:', error)
      onShowToast('Could not use that parent folder. Try choosing it again.', 'error')
    } finally {
      setBusyKind(null)
    }
  }

  const handlePickSaveFolder = async () => {
    if (!pendingParent) return
    const { kind, parent } = pendingParent
    setBusyKind(kind)
    try {
      const name = await pickSaveFolder(kind, parent)
      if (!name) return
      setFolderNames(current => ({ ...current, [kind]: name }))
      setPendingParent(null)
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
            Choose a parent folder, then the save folder. Settings uses that parent to show more of the path. Folders chosen earlier keep the short name until you choose them again.
          </p>
          {!supported && (
            <p className="text-amber-400 text-sm">
              This browser cannot write to a chosen folder. Saves will keep using downloads.
            </p>
          )}

          {FOLDER_ROWS.map((row) => {
            const folderName = folderNames[row.kind]
            const busy = busyKind === row.kind
            const foldersBack = SAVE_FOLDER_PATH_DEPTH[row.kind]
            return (
              <div key={row.kind} className="space-y-2">
                <div>
                  <h5 className="text-sm font-medium text-white">{row.label}</h5>
                  <p className="text-gray-400 text-xs mt-0.5">
                    {row.hint} Shows {foldersBack} folders back when a parent is stored.
                  </p>
                </div>
                <p className="text-sm text-gray-300 truncate" title={folderName ?? undefined}>
                  {folderName ?? 'No folder chosen'}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary-outline"
                    onClick={() => { void handlePickParent(row.kind) }}
                    disabled={!supported || busyKind !== null || pendingParent !== null}
                    className="flex-1"
                    leftIcon={<FolderOpen size={16} />}
                  >
                    {busy ? 'Choosing...' : folderName ? 'Change folder' : 'Choose folder'}
                  </Button>
                  {folderName && (
                    <Button
                      variant="ghost"
                      onClick={() => { void handleClear(row.kind) }}
                      disabled={busyKind !== null || pendingParent !== null}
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

      <BaseModal
        isOpen={pendingParent !== null}
        onClose={() => {
          if (busyKind === null) setPendingParent(null)
        }}
        title="Choose the save folder"
        size="md"
        closeOnBackdropClick={busyKind === null}
      >
        {pendingParent && pendingRow && (
          <div className="space-y-4">
            <p className="text-gray-300 text-sm">
              Parent folder: <span className="text-white">{pendingParent.parent.name}</span>.
              Now choose the {pendingRow.label.toLowerCase()} folder. It should sit inside that parent so Settings can show {SAVE_FOLDER_PATH_DEPTH[pendingParent.kind]} folders back.
            </p>
            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                onClick={() => { void handlePickSaveFolder() }}
                disabled={busyKind !== null}
                className="w-full"
                leftIcon={<FolderOpen size={16} />}
              >
                {busyKind === pendingParent.kind ? 'Choosing...' : 'Choose save folder'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setPendingParent(null)}
                disabled={busyKind !== null}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </BaseModal>
    </div>
  )
}
