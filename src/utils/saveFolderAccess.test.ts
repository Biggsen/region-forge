import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearAllSaveFolders,
  clearSaveFolder,
  formatSaveFolderLabel,
  formatSavedFilesToast,
  loadSaveFolderNames,
  pickSaveFolder,
  pickSaveFolderParent,
  resetSaveFolderMemoryForTests,
  saveFilesToConfiguredFolder,
} from './saveFolderAccess'

type MemoryStore = Map<string, unknown>

function installMemoryIndexedDB(store: MemoryStore) {
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => undefined,
    close: () => undefined,
    transaction: () => {
      const tx: {
        oncomplete: (() => void) | null
        onerror: (() => void) | null
        error: Error | null
        objectStore: () => {
          get: (key: string) => { onsuccess: (() => void) | null; onerror: (() => void) | null; result: unknown }
          put: (value: unknown, key: string) => void
          delete: (key: string) => void
          clear: () => void
        }
      } = {
        oncomplete: null,
        onerror: null,
        error: null,
        objectStore: () => ({
          get: (key: string) => {
            const request = {
              onsuccess: null as (() => void) | null,
              onerror: null as (() => void) | null,
              result: store.get(key),
            }
            queueMicrotask(() => request.onsuccess?.())
            return request
          },
          put: (value: unknown, key: string) => {
            store.set(key, value)
            queueMicrotask(() => tx.oncomplete?.())
          },
          delete: (key: string) => {
            store.delete(key)
            queueMicrotask(() => tx.oncomplete?.())
          },
          clear: () => {
            store.clear()
            queueMicrotask(() => tx.oncomplete?.())
          },
        }),
      }
      return tx
    },
  }

  vi.stubGlobal('indexedDB', {
    open: () => {
      const request = {
        result: db,
        error: null,
        onupgradeneeded: null as (() => void) | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      }
      queueMicrotask(() => request.onsuccess?.())
      return request
    },
  })
}

function createDirectoryHandle(
  name: string,
  files: Map<string, string> = new Map(),
  relativePaths: Map<FileSystemDirectoryHandle, string[] | null> = new Map()
) {
  const handle = {
    kind: 'directory' as const,
    name,
    queryPermission: vi.fn(async () => 'granted' as PermissionState),
    requestPermission: vi.fn(async () => 'granted' as PermissionState),
    isSameEntry: async (other: FileSystemDirectoryHandle) => other.name === name && other.kind === 'directory',
    resolve: async (other: FileSystemDirectoryHandle) => {
      if (other.name === name) return []
      return relativePaths.get(other) ?? null
    },
    getFileHandle: vi.fn(async (filename: string) => ({
      kind: 'file' as const,
      name: filename,
      createWritable: async () => ({
        write: async (content: string) => {
          files.set(filename, content)
        },
        close: async () => undefined,
      }),
    })),
  }
  return handle as typeof handle & FileSystemDirectoryHandle
}

async function pickFolderWithParent(
  kind: 'saveProject' | 'exportRegions' | 'exportMeta',
  parent: FileSystemDirectoryHandle,
  folder: FileSystemDirectoryHandle
) {
  vi.stubGlobal('showDirectoryPicker', vi.fn()
    .mockResolvedValueOnce(parent)
    .mockResolvedValueOnce(folder))
  await expect(pickSaveFolderParent(kind)).resolves.toBe(parent)
  return pickSaveFolder(kind, parent)
}

describe('formatSavedFilesToast', () => {
  it('names one file and the folder', () => {
    expect(formatSavedFilesToast(['regions.yml'], 'WorldGuard')).toBe('Saved regions.yml to WorldGuard')
  })

  it('names two files and the folder', () => {
    expect(formatSavedFilesToast(['world-regions.yml', 'regions.yml'], 'WorldGuard')).toBe(
      'Saved world-regions.yml and regions.yml to WorldGuard'
    )
  })
})

describe('formatSaveFolderLabel', () => {
  it('shows two folders back for project and meta folders', () => {
    expect(formatSaveFolderLabel('saveProject', ['servers', 'world', 'projects', 'saves'])).toBe(
      '…/world/projects/saves'
    )
    expect(formatSaveFolderLabel('exportMeta', ['world', 'plugin', 'meta'])).toBe(
      'world/plugin/meta'
    )
  })

  it('shows three folders back for regions.yml folders', () => {
    expect(formatSaveFolderLabel('exportRegions', ['servers', 'world', 'plugins', 'WorldGuard'])).toBe(
      'servers/world/plugins/WorldGuard'
    )
    expect(formatSaveFolderLabel('exportRegions', ['root', 'servers', 'world', 'plugins', 'WorldGuard'])).toBe(
      '…/servers/world/plugins/WorldGuard'
    )
  })
})

describe('save folder access', () => {
  const store: MemoryStore = new Map()

  beforeEach(() => {
    store.clear()
    resetSaveFolderMemoryForTests()
    installMemoryIndexedDB(store)
  })

  afterEach(() => {
    resetSaveFolderMemoryForTests()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('writes files into the chosen folder', async () => {
    const files = new Map<string, string>()
    const folder = createDirectoryHandle('WorldGuard', files)
    const parent = createDirectoryHandle('plugins', new Map(), new Map([[folder, ['WorldGuard']]]))

    await expect(pickFolderWithParent('exportRegions', parent, folder)).resolves.toBe('plugins/WorldGuard')
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ exportRegions: 'plugins/WorldGuard' })

    const result = await saveFilesToConfiguredFolder('exportRegions', [
      { filename: 'regions.yml', content: 'regions: {}' },
    ])

    expect(result).toEqual({
      status: 'saved',
      folderName: 'plugins/WorldGuard',
      filenames: ['regions.yml'],
    })
    expect(files.get('regions.yml')).toBe('regions: {}')
  })

  it('keeps the short name for folders stored without a parent', async () => {
    const folder = createDirectoryHandle('WorldGuard')
    store.set('exportRegions', folder)

    await expect(loadSaveFolderNames()).resolves.toMatchObject({ exportRegions: 'WorldGuard' })
  })

  it('falls back to the folder name when the parent does not contain it', async () => {
    const folder = createDirectoryHandle('WorldGuard')
    const parent = createDirectoryHandle('elsewhere')

    await expect(pickFolderWithParent('exportRegions', parent, folder)).resolves.toBe('WorldGuard')
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ exportRegions: 'WorldGuard' })
  })

  it('returns unset when no folder is chosen', async () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn())
    await expect(saveFilesToConfiguredFolder('saveProject', [
      { filename: 'world-project.json', content: '{}' },
    ])).resolves.toEqual({ status: 'unset' })
  })

  it('clears a chosen folder', async () => {
    const folder = createDirectoryHandle('Projects')
    const parent = createDirectoryHandle('world', new Map(), new Map([[folder, ['Projects']]]))
    await pickFolderWithParent('saveProject', parent, folder)
    await clearSaveFolder('saveProject')
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ saveProject: null })
  })

  it('clears every chosen folder', async () => {
    const projectFolder = createDirectoryHandle('Projects')
    const projectParent = createDirectoryHandle('world', new Map(), new Map([[projectFolder, ['Projects']]]))
    const regionsFolder = createDirectoryHandle('Regions')
    const regionsParent = createDirectoryHandle('plugins', new Map(), new Map([[regionsFolder, ['Regions']]]))
    const metaFolder = createDirectoryHandle('Meta')
    const metaParent = createDirectoryHandle('plugin', new Map(), new Map([[metaFolder, ['Meta']]]))

    await pickFolderWithParent('saveProject', projectParent, projectFolder)
    await pickFolderWithParent('exportRegions', regionsParent, regionsFolder)
    await pickFolderWithParent('exportMeta', metaParent, metaFolder)
    await expect(loadSaveFolderNames()).resolves.toEqual({
      saveProject: 'world/Projects',
      exportRegions: 'plugins/Regions',
      exportMeta: 'plugin/Meta',
    })

    await clearAllSaveFolders()
    await expect(loadSaveFolderNames()).resolves.toEqual({
      saveProject: null,
      exportRegions: null,
      exportMeta: null,
    })
  })
})
