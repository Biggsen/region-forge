import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearAllSaveFolders,
  clearSaveFolder,
  formatSavedFilesToast,
  loadSaveFolderNames,
  pickSaveFolder,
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

function createDirectoryHandle(name: string, files: Map<string, string>) {
  return {
    kind: 'directory' as const,
    name,
    queryPermission: vi.fn(async () => 'granted' as PermissionState),
    requestPermission: vi.fn(async () => 'granted' as PermissionState),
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
    const handle = createDirectoryHandle('WorldGuard', files)
    vi.stubGlobal('showDirectoryPicker', vi.fn(async () => handle))

    await expect(pickSaveFolder('exportRegions')).resolves.toBe('WorldGuard')
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ exportRegions: 'WorldGuard' })

    const result = await saveFilesToConfiguredFolder('exportRegions', [
      { filename: 'regions.yml', content: 'regions: {}' },
    ])

    expect(result).toEqual({
      status: 'saved',
      folderName: 'WorldGuard',
      filenames: ['regions.yml'],
    })
    expect(files.get('regions.yml')).toBe('regions: {}')
  })

  it('returns unset when no folder is chosen', async () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn())
    await expect(saveFilesToConfiguredFolder('saveProject', [
      { filename: 'world-project.json', content: '{}' },
    ])).resolves.toEqual({ status: 'unset' })
  })

  it('clears a chosen folder', async () => {
    const handle = createDirectoryHandle('Projects', new Map())
    vi.stubGlobal('showDirectoryPicker', vi.fn(async () => handle))
    await pickSaveFolder('saveProject')
    await clearSaveFolder('saveProject')
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ saveProject: null })
  })

  it('clears every chosen folder', async () => {
    const projectHandle = createDirectoryHandle('Projects', new Map())
    const regionsHandle = createDirectoryHandle('Regions', new Map())
    const metaHandle = createDirectoryHandle('Meta', new Map())
    vi.stubGlobal('showDirectoryPicker', vi.fn()
      .mockResolvedValueOnce(projectHandle)
      .mockResolvedValueOnce(regionsHandle)
      .mockResolvedValueOnce(metaHandle))

    await pickSaveFolder('saveProject')
    await pickSaveFolder('exportRegions')
    await pickSaveFolder('exportMeta')
    await expect(loadSaveFolderNames()).resolves.toEqual({
      saveProject: 'Projects',
      exportRegions: 'Regions',
      exportMeta: 'Meta',
    })

    await clearAllSaveFolders()
    await expect(loadSaveFolderNames()).resolves.toEqual({
      saveProject: null,
      exportRegions: null,
      exportMeta: null,
    })
  })
})
