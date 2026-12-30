import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider, useAppContext } from '../context/AppContext'
import {
  DEFAULT_EXPORT_SETTINGS,
  SPAWN_STORAGE_KEY,
  YAML_RELEASES_STORAGE_KEY,
} from '../utils/persistenceUtils'
import {
  loadSaveFolderNames,
  pickSaveFolder,
  pickSaveFolderParent,
  resetSaveFolderMemoryForTests,
} from '../utils/saveFolderAccess'
import { useProjectImport } from './useProjectImport'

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

function createDirectoryHandle(name: string, relativePaths: Map<object, string[] | null> = new Map()) {
  const handle = {
    kind: 'directory' as const,
    name,
    queryPermission: vi.fn(async () => 'granted' as PermissionState),
    requestPermission: vi.fn(async () => 'granted' as PermissionState),
    isSameEntry: async (other: { name?: string }) => other.name === name,
    resolve: async (other: { name?: string }) => {
      if (other.name === name) return []
      return relativePaths.get(other) ?? null
    },
  }
  return handle
}

function projectFile(worldName: string, extra: Record<string, unknown> = {}): File {
  const data = {
    version: '1.0',
    worldName,
    regions: [],
    mapState: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      isDragging: false,
      lastMousePos: { x: 0, y: 0 },
      originSelected: false,
    },
    exportDate: '2026-12-30',
    ...extra,
  }
  return new File([JSON.stringify(data)], `${worldName}-project.json`, { type: 'application/json' })
}

function useImportHarness() {
  const context = useAppContext()
  const importer = useProjectImport({
    markAsSaved: () => undefined,
    replaceReleaseState: context.regionForgeYaml.replaceReleaseState,
  })
  return { context, importer }
}

describe('useProjectImport project cleanout', () => {
  const store: MemoryStore = new Map()

  beforeEach(() => {
    localStorage.clear()
    store.clear()
    resetSaveFolderMemoryForTests()
    installMemoryIndexedDB(store)
  })

  afterEach(() => {
    localStorage.clear()
    resetSaveFolderMemoryForTests()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('clears folder settings from the previous project', async () => {
    const handle = createDirectoryHandle('OldProjectFolder')
    const parent = createDirectoryHandle('OldParent', new Map([[handle, ['OldProjectFolder']]]))
    vi.stubGlobal('showDirectoryPicker', vi.fn()
      .mockResolvedValueOnce(parent)
      .mockResolvedValueOnce(handle))
    await pickSaveFolderParent('saveProject')
    await pickSaveFolder('saveProject', parent as unknown as FileSystemDirectoryHandle)
    await expect(loadSaveFolderNames()).resolves.toMatchObject({ saveProject: 'OldParent/OldProjectFolder' })

    const { result } = renderHook(() => useImportHarness(), { wrapper: AppProvider })

    const file = projectFile('fresh-world')
    await act(async () => {
      await result.current.importer.handleFileImport({
        target: { files: [file], value: 'fresh-world-project.json' },
      } as unknown as React.ChangeEvent<HTMLInputElement>)
    })

    await waitFor(async () => {
      await expect(loadSaveFolderNames()).resolves.toEqual({
        saveProject: null,
        exportRegions: null,
        exportMeta: null,
      })
    })
  })

  it('flushes leftover project data before applying a new project file', async () => {
    localStorage.setItem(SPAWN_STORAGE_KEY, JSON.stringify({ x: 90, z: 80, y: 70, radius: 40 }))
    localStorage.setItem('mc-region-maker-world-name', 'Old World')
    localStorage.setItem('mc-region-maker-world-seed', JSON.stringify({ seed: 'old-seed', dimension: 'nether' }))
    localStorage.setItem('mc-region-maker-export-settings', JSON.stringify({
      ...DEFAULT_EXPORT_SETTINGS,
      includeVillages: true,
      includeHeartRegions: true,
    }))
    localStorage.setItem('mc-region-maker-image-details', JSON.stringify({
      seed: 'old-seed',
      dimension: 'nether',
      worldSize: 12,
    }))
    localStorage.setItem('mc-region-maker-regions', JSON.stringify([{
      id: 'old-region',
      name: 'Old Region',
      points: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }],
      centerPoint: null,
      challengeLevel: 'easy',
      hasSpawn: false,
    }]))
    localStorage.setItem(YAML_RELEASES_STORAGE_KEY, JSON.stringify({
      projectId: 'old-project',
      releases: [],
    }))
    localStorage.setItem('mc-region-maker-active-tab', 'advanced')

    const { result } = renderHook(() => useImportHarness(), { wrapper: AppProvider })

    await waitFor(() => {
      expect(result.current.context.spawn.spawnState.coordinates).toEqual({ x: 90, z: 80, y: 70 })
      expect(result.current.context.worldName.worldName).toBe('Old World')
    })

    const file = projectFile('fresh-world', {
      projectId: 'new-project',
      spawnCoordinates: null,
    })
    await act(async () => {
      await result.current.importer.handleFileImport({
        target: { files: [file], value: 'fresh-world-project.json' },
      } as unknown as React.ChangeEvent<HTMLInputElement>)
    })

    await waitFor(() => {
      expect(result.current.context.worldName.worldName).toBe('fresh-world')
      expect(result.current.context.spawn.spawnState.coordinates).toBeNull()
      expect(result.current.context.regions.regions).toEqual([])
      expect(result.current.context.seedInfo.seedInfo.seed).toBeUndefined()
      expect(result.current.context.seedInfo.seedInfo.dimension).toBe('overworld')
    })

    expect(localStorage.getItem(SPAWN_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem('mc-region-maker-world-seed')).toBe(JSON.stringify({ dimension: 'overworld' }))
    expect(JSON.parse(localStorage.getItem('mc-region-maker-export-settings') || '{}')).toMatchObject({
      includeVillages: false,
      includeHeartRegions: false,
    })
    expect(JSON.parse(localStorage.getItem('mc-region-maker-image-details') || '{}')).toEqual({
      dimension: 'overworld',
    })
    expect(JSON.parse(localStorage.getItem(YAML_RELEASES_STORAGE_KEY) || '{}')).toMatchObject({
      projectId: 'new-project',
    })
    expect(localStorage.getItem('mc-region-maker-active-tab')).toBe('advanced')
  })
})
