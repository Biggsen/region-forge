import { afterEach, describe, expect, it } from 'vitest'
import {
  promptSaveDestination,
  resolveSaveDestinationPrompt,
  subscribeSaveDestinationPrompt,
} from './saveDestinationPrompt'

describe('save destination prompt', () => {
  afterEach(() => {
    resolveSaveDestinationPrompt('cancel')
  })

  it('defaults to the stored folder when no dialog is mounted', async () => {
    await expect(promptSaveDestination({
      kind: 'saveProject',
      folderName: 'ProjectSaves',
      filenames: ['world-project.json'],
    })).resolves.toBe('stored')
  })

  it('waits for the dialog choice', async () => {
    const requests: Array<string | null> = []
    const unsubscribe = subscribeSaveDestinationPrompt((request) => {
      requests.push(request?.folderName ?? null)
    })

    const choice = promptSaveDestination({
      kind: 'exportRegions',
      folderName: 'WorldGuard',
      filenames: ['regions.yml'],
    })
    resolveSaveDestinationPrompt('custom')

    await expect(choice).resolves.toBe('custom')
    expect(requests).toEqual(['WorldGuard', null])
    unsubscribe()
  })
})
