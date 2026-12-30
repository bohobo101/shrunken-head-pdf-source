import { useEffect, useRef } from 'react'
import type { FileEntry } from '../state'

interface Props {
  entries: FileEntry[] | null
  savedKeys: Record<string, string>
  keyOf: (f: FileEntry) => string
  onCancel: () => void
  onConfirm: () => void
}

// Shown when someone tries to save a file again with the same compression level
// and greyscale choice, so they never make extra copies by accident.
export function AskAgain({ entries, savedKeys, keyOf, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const open = !!entries && entries.length > 0

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const twice = (entries ?? []).filter((f) => savedKeys[f.id] === keyOf(f))
  const all = twice.length === (entries?.length ?? 0)

  return (
    <dialog
      ref={dialog}
      className="confirm"
      aria-labelledby="again-title"
      aria-describedby="again-text"
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
    >
      <h2 id="again-title">
        {twice.length === 1
          ? 'You’ve already saved this file'
          : all
            ? 'You’ve already saved these files'
            : 'You’ve already saved some of these files'}
      </h2>
      <p id="again-text">
        {all
          ? `You’ve already saved ${twice.length === 1 ? 'this file' : 'these files'} with the same settings.`
          : twice.length === 1
            ? `You’ve already saved ${twice[0].file.name} with the same settings.`
            : `You’ve already saved ${twice.length} of these files with the same settings.`}{' '}
        Do you want to save another copy?
      </p>
      <div className="confirm-actions">
        {/* The safe choice gets focus first. */}
        <button type="button" className="primary" autoFocus onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="secondary" onClick={onConfirm}>
          Save another copy
        </button>
      </div>
    </dialog>
  )
}
