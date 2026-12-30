import type { SaveFolderKind } from './saveFolderAccess'

export type SaveDestinationChoice = 'stored' | 'custom' | 'cancel'

export interface SaveDestinationRequest {
  kind: SaveFolderKind
  folderName: string
  filenames: string[]
}

type PromptListener = (request: SaveDestinationRequest | null) => void

let listener: PromptListener | null = null
let pendingResolve: ((choice: SaveDestinationChoice) => void) | null = null

export function subscribeSaveDestinationPrompt(nextListener: PromptListener): () => void {
  listener = nextListener
  return () => {
    if (listener === nextListener) {
      listener = null
    }
  }
}

export function promptSaveDestination(request: SaveDestinationRequest): Promise<SaveDestinationChoice> {
  if (!listener) {
    return Promise.resolve('stored')
  }

  pendingResolve?.('cancel')
  return new Promise((resolve) => {
    pendingResolve = resolve
    listener?.(request)
  })
}

export function resolveSaveDestinationPrompt(choice: SaveDestinationChoice): void {
  const resolve = pendingResolve
  pendingResolve = null
  listener?.(null)
  resolve?.(choice)
}
