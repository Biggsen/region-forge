import { useLayoutEffect, useState } from 'react'
import { Button } from './Button'
import { BaseModal } from './BaseModal'
import {
  resolveSaveDestinationPrompt,
  subscribeSaveDestinationPrompt,
  type SaveDestinationRequest,
} from '../utils/saveDestinationPrompt'

function fileListLabel(filenames: string[]): string {
  if (filenames.length === 1) return filenames[0]
  if (filenames.length === 2) return `${filenames[0]} and ${filenames[1]}`
  return filenames.join(', ')
}

export function SaveDestinationModal() {
  const [request, setRequest] = useState<SaveDestinationRequest | null>(null)

  useLayoutEffect(() => subscribeSaveDestinationPrompt(setRequest), [])

  const closeAsCancel = () => {
    resolveSaveDestinationPrompt('cancel')
  }

  return (
    <BaseModal
      isOpen={request !== null}
      onClose={closeAsCancel}
      title="Where should this save?"
      size="md"
    >
      {request && (
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            {fileListLabel(request.filenames)} can go in the stored folder <span className="text-white">{request.folderName}</span>, or you can use a custom folder with the usual download.
          </p>
          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={() => resolveSaveDestinationPrompt('stored')}
              className="w-full"
            >
              Save to {request.folderName}
            </Button>
            <Button
              variant="secondary-outline"
              onClick={() => resolveSaveDestinationPrompt('custom')}
              className="w-full"
            >
              Custom folder
            </Button>
            <Button
              variant="ghost"
              onClick={closeAsCancel}
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </BaseModal>
  )
}
