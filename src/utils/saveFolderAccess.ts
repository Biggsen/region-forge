export type SaveFolderKind = 'saveProject' | 'exportRegions' | 'exportMeta'

export type SaveFolderNames = Record<SaveFolderKind, string | null>

export type SaveFilesToFolderResult =
  | { status: 'saved'; folderName: string; filenames: string[] }
  | { status: 'unset' }
  | { status: 'unsupported' }
  | { status: 'denied'; folderName: string }
  | { status: 'error'; message: string }

const DB_NAME = 'mc-region-maker-save-folders'
const STORE_NAME = 'handles'
const DB_VERSION = 1

const PICKER_IDS: Record<SaveFolderKind, string> = {
  saveProject: 'region-forge-save-project',
  exportRegions: 'region-forge-export-regions',
  exportMeta: 'region-forge-export-meta',
}

const SAVE_FOLDER_KINDS: SaveFolderKind[] = ['saveProject', 'exportRegions', 'exportMeta']

export const SAVE_FOLDER_PATH_DEPTH: Record<SaveFolderKind, number> = {
  saveProject: 2,
  exportRegions: 3,
  exportMeta: 2,
}

type SaveFolderStoreKey = SaveFolderKind | `${SaveFolderKind}Parent`

const memoryHandles = new Map<SaveFolderKind, FileSystemDirectoryHandle>()
const memoryParentHandles = new Map<SaveFolderKind, FileSystemDirectoryHandle>()

export const SAVE_FOLDERS_UPDATED_EVENT = 'saveFoldersUpdated'

export function isSaveFolderAccessSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

function notifySaveFoldersUpdated(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(SAVE_FOLDERS_UPDATED_EVENT))
}

export function formatSavedFilesToast(filenames: string[], folderName: string): string {
  if (filenames.length === 1) {
    return `Saved ${filenames[0]} to ${folderName}`
  }
  if (filenames.length === 2) {
    return `Saved ${filenames[0]} and ${filenames[1]} to ${folderName}`
  }
  return `Saved ${filenames.join(', ')} to ${folderName}`
}

export function formatSaveFolderLabel(kind: SaveFolderKind, segments: string[]): string {
  if (segments.length === 0) return ''
  const keep = SAVE_FOLDER_PATH_DEPTH[kind] + 1
  const shown = segments.slice(-keep)
  const label = shown.join('/')
  return segments.length > shown.length ? `…/${label}` : label
}

function parentStoreKey(kind: SaveFolderKind): `${SaveFolderKind}Parent` {
  return `${kind}Parent`
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open folder storage'))
  })
}

async function idbGet(key: SaveFolderStoreKey): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(key)
      request.onsuccess = () => {
        resolve((request.result as FileSystemDirectoryHandle | undefined) ?? null)
      }
      request.onerror = () => reject(request.error ?? new Error('Could not read folder'))
    })
  } finally {
    db.close()
  }
}

async function idbPut(key: SaveFolderStoreKey, handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not store folder'))
      tx.objectStore(STORE_NAME).put(handle, key)
    })
  } finally {
    db.close()
  }
}

async function idbDelete(key: SaveFolderStoreKey): Promise<void> {
  const db = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not clear folder'))
      tx.objectStore(STORE_NAME).delete(key)
    })
  } finally {
    db.close()
  }
}

async function idbClear(): Promise<void> {
  const db = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not clear folders'))
      tx.objectStore(STORE_NAME).clear()
    })
  } finally {
    db.close()
  }
}

async function readStoredHandle(kind: SaveFolderKind): Promise<FileSystemDirectoryHandle | null> {
  const cached = memoryHandles.get(kind)
  if (cached) return cached

  try {
    const stored = await idbGet(kind)
    if (stored) {
      memoryHandles.set(kind, stored)
      return stored
    }
  } catch (error) {
    console.error('Failed to load save folder:', error)
  }
  return null
}

async function readStoredParentHandle(kind: SaveFolderKind): Promise<FileSystemDirectoryHandle | null> {
  const cached = memoryParentHandles.get(kind)
  if (cached) return cached

  try {
    const stored = await idbGet(parentStoreKey(kind))
    if (stored) {
      memoryParentHandles.set(kind, stored)
      return stored
    }
  } catch (error) {
    console.error('Failed to load save folder parent:', error)
  }
  return null
}

async function writeStoredHandle(kind: SaveFolderKind, handle: FileSystemDirectoryHandle): Promise<void> {
  memoryHandles.set(kind, handle)
  try {
    await idbPut(kind, handle)
  } catch (error) {
    console.error('Failed to persist save folder:', error)
  }
}

async function writeStoredParentHandle(kind: SaveFolderKind, handle: FileSystemDirectoryHandle): Promise<void> {
  memoryParentHandles.set(kind, handle)
  try {
    await idbPut(parentStoreKey(kind), handle)
  } catch (error) {
    console.error('Failed to persist save folder parent:', error)
  }
}

async function deleteStoredParentHandle(kind: SaveFolderKind): Promise<void> {
  memoryParentHandles.delete(kind)
  try {
    await idbDelete(parentStoreKey(kind))
  } catch (error) {
    console.error('Failed to clear save folder parent:', error)
  }
}

async function deleteStoredHandle(kind: SaveFolderKind): Promise<void> {
  memoryHandles.delete(kind)
  try {
    await idbDelete(kind)
  } catch (error) {
    console.error('Failed to clear save folder:', error)
  }
  await deleteStoredParentHandle(kind)
}

async function queryPermission(
  handle: FileSystemDirectoryHandle,
  mode: 'read' | 'readwrite'
): Promise<PermissionState | null> {
  if (typeof handle.queryPermission !== 'function') return 'granted'
  return handle.queryPermission({ mode })
}

async function ensurePermission(
  handle: FileSystemDirectoryHandle,
  mode: 'read' | 'readwrite'
): Promise<boolean> {
  const current = await queryPermission(handle, mode)
  if (current === 'granted') return true
  if (typeof handle.requestPermission === 'function') {
    const next = await handle.requestPermission({ mode })
    return next === 'granted'
  }
  return current === null
}

async function ensureWritePermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  return ensurePermission(handle, 'readwrite')
}

async function writeFileToDirectory(
  directory: FileSystemDirectoryHandle,
  filename: string,
  content: string
): Promise<void> {
  const fileHandle = await directory.getFileHandle(filename, { create: true })
  const writable = await fileHandle.createWritable()
  try {
    await writable.write(content)
  } finally {
    await writable.close()
  }
}

async function resolveFolderSegments(
  parent: FileSystemDirectoryHandle,
  folder: FileSystemDirectoryHandle
): Promise<string[] | null> {
  if (typeof parent.isSameEntry === 'function') {
    try {
      if (await parent.isSameEntry(folder)) return [folder.name]
    } catch {
      // Fall through to resolve().
    }
  }

  if (typeof parent.resolve !== 'function') return null

  const relative = await parent.resolve(folder)
  if (relative === null) return null
  if (relative.length === 0) return [folder.name]
  return [parent.name, ...relative]
}

async function getSaveFolderLabel(
  kind: SaveFolderKind,
  folder: FileSystemDirectoryHandle
): Promise<string> {
  const parent = await readStoredParentHandle(kind)
  if (!parent) return folder.name

  try {
    const permission = await queryPermission(parent, 'read')
    if (permission !== 'granted' && permission !== null) return folder.name
    const segments = await resolveFolderSegments(parent, folder)
    if (!segments) return folder.name
    return formatSaveFolderLabel(kind, segments)
  } catch (error) {
    console.error('Failed to resolve save folder path:', error)
    return folder.name
  }
}

export async function getSaveFolderName(kind: SaveFolderKind): Promise<string | null> {
  if (!isSaveFolderAccessSupported()) return null
  const handle = await readStoredHandle(kind)
  if (!handle) return null
  return getSaveFolderLabel(kind, handle)
}

export async function loadSaveFolderNames(): Promise<SaveFolderNames> {
  const names = {
    saveProject: null,
    exportRegions: null,
    exportMeta: null,
  } as SaveFolderNames

  await Promise.all(SAVE_FOLDER_KINDS.map(async (kind) => {
    const handle = await readStoredHandle(kind)
    names[kind] = handle ? await getSaveFolderLabel(kind, handle) : null
  }))

  return names
}

export async function pickSaveFolderParent(kind: SaveFolderKind): Promise<FileSystemDirectoryHandle | null> {
  if (!isSaveFolderAccessSupported() || !window.showDirectoryPicker) {
    throw new Error('This browser cannot choose a save folder.')
  }

  try {
    const handle = await window.showDirectoryPicker({
      id: `${PICKER_IDS[kind]}-parent`,
      mode: 'read',
    })
    const granted = await ensurePermission(handle, 'read')
    if (!granted) {
      throw new Error('Folder access was not granted.')
    }
    return handle
  } catch (error) {
    if (isAbortError(error)) return null
    throw error
  }
}

export async function pickSaveFolder(
  kind: SaveFolderKind,
  parent: FileSystemDirectoryHandle
): Promise<string | null> {
  if (!isSaveFolderAccessSupported() || !window.showDirectoryPicker) {
    throw new Error('This browser cannot choose a save folder.')
  }

  try {
    const handle = await window.showDirectoryPicker({
      id: PICKER_IDS[kind],
      mode: 'readwrite',
      startIn: parent,
    })
    const granted = await ensureWritePermission(handle)
    if (!granted) {
      throw new Error('Folder access was not granted.')
    }

    await writeStoredHandle(kind, handle)

    const segments = await resolveFolderSegments(parent, handle)
    if (segments) {
      await writeStoredParentHandle(kind, parent)
      return formatSaveFolderLabel(kind, segments)
    }

    await deleteStoredParentHandle(kind)
    return handle.name
  } catch (error) {
    if (isAbortError(error)) return null
    throw error
  }
}

export async function clearSaveFolder(kind: SaveFolderKind): Promise<void> {
  await deleteStoredHandle(kind)
}

export async function clearAllSaveFolders(): Promise<void> {
  memoryHandles.clear()
  memoryParentHandles.clear()
  try {
    await idbClear()
  } catch (error) {
    console.error('Failed to clear save folders:', error)
  }
  notifySaveFoldersUpdated()
}

export async function saveFilesToConfiguredFolder(
  kind: SaveFolderKind,
  files: Array<{ filename: string; content: string }>
): Promise<SaveFilesToFolderResult> {
  if (!isSaveFolderAccessSupported()) {
    return { status: 'unsupported' }
  }

  const directory = await readStoredHandle(kind)
  if (!directory) {
    return { status: 'unset' }
  }

  const folderName = await getSaveFolderLabel(kind, directory)

  try {
    const granted = await ensureWritePermission(directory)
    if (!granted) {
      return { status: 'denied', folderName }
    }

    for (const file of files) {
      await writeFileToDirectory(directory, file.filename, file.content)
    }

    return {
      status: 'saved',
      folderName,
      filenames: files.map(file => file.filename),
    }
  } catch (error) {
    console.error('Failed to save files to folder:', error)
    return {
      status: 'error',
      message: `Could not save to ${folderName}. Choose the folder again in Settings.`,
    }
  }
}

export function resetSaveFolderMemoryForTests(): void {
  memoryHandles.clear()
  memoryParentHandles.clear()
}
