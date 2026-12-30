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

const memoryHandles = new Map<SaveFolderKind, FileSystemDirectoryHandle>()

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

async function idbGet(kind: SaveFolderKind): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(kind)
      request.onsuccess = () => {
        resolve((request.result as FileSystemDirectoryHandle | undefined) ?? null)
      }
      request.onerror = () => reject(request.error ?? new Error('Could not read folder'))
    })
  } finally {
    db.close()
  }
}

async function idbPut(kind: SaveFolderKind, handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not store folder'))
      tx.objectStore(STORE_NAME).put(handle, kind)
    })
  } finally {
    db.close()
  }
}

async function idbDelete(kind: SaveFolderKind): Promise<void> {
  const db = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not clear folder'))
      tx.objectStore(STORE_NAME).delete(kind)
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

async function writeStoredHandle(kind: SaveFolderKind, handle: FileSystemDirectoryHandle): Promise<void> {
  memoryHandles.set(kind, handle)
  try {
    await idbPut(kind, handle)
  } catch (error) {
    console.error('Failed to persist save folder:', error)
  }
}

async function deleteStoredHandle(kind: SaveFolderKind): Promise<void> {
  memoryHandles.delete(kind)
  try {
    await idbDelete(kind)
  } catch (error) {
    console.error('Failed to clear save folder:', error)
  }
}

async function ensureWritePermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const descriptor: FileSystemHandlePermissionDescriptor = { mode: 'readwrite' }
  if (typeof handle.queryPermission === 'function') {
    const current = await handle.queryPermission(descriptor)
    if (current === 'granted') return true
  }
  if (typeof handle.requestPermission === 'function') {
    const next = await handle.requestPermission(descriptor)
    return next === 'granted'
  }
  return true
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

export async function getSaveFolderName(kind: SaveFolderKind): Promise<string | null> {
  if (!isSaveFolderAccessSupported()) return null
  const handle = await readStoredHandle(kind)
  return handle?.name ?? null
}

export async function loadSaveFolderNames(): Promise<SaveFolderNames> {
  const kinds: SaveFolderKind[] = ['saveProject', 'exportRegions', 'exportMeta']
  const names = {
    saveProject: null,
    exportRegions: null,
    exportMeta: null,
  } as SaveFolderNames

  await Promise.all(kinds.map(async (kind) => {
    const handle = await readStoredHandle(kind)
    names[kind] = handle?.name ?? null
  }))

  return names
}

export async function pickSaveFolder(kind: SaveFolderKind): Promise<string | null> {
  if (!isSaveFolderAccessSupported() || !window.showDirectoryPicker) {
    throw new Error('This browser cannot choose a save folder.')
  }

  try {
    const handle = await window.showDirectoryPicker({
      id: PICKER_IDS[kind],
      mode: 'readwrite',
    })
    const granted = await ensureWritePermission(handle)
    if (!granted) {
      throw new Error('Folder access was not granted.')
    }
    await writeStoredHandle(kind, handle)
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

  try {
    const granted = await ensureWritePermission(directory)
    if (!granted) {
      return { status: 'denied', folderName: directory.name }
    }

    for (const file of files) {
      await writeFileToDirectory(directory, file.filename, file.content)
    }

    return {
      status: 'saved',
      folderName: directory.name,
      filenames: files.map(file => file.filename),
    }
  } catch (error) {
    console.error('Failed to save files to folder:', error)
    return {
      status: 'error',
      message: `Could not save to ${directory.name}. Choose the folder again in Settings.`,
    }
  }
}

export function resetSaveFolderMemoryForTests(): void {
  memoryHandles.clear()
}
