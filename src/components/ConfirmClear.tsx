import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  onCancel: () => void
  onConfirm: () => void
}

// A modal dialog. The browser's built-in <dialog> element handles the hard
// accessibility parts for us: focus moves into it, Tab stays inside it, the
// rest of the page is hidden from screen readers, and Escape closes it.
export function ConfirmClear({ open, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="confirm"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onCancel={(e) => {
        e.preventDefault() // let React state close it
        onCancel()
      }}
    >
      <h2 id="confirm-title">Clear all files?</h2>
      <p id="confirm-text">
        This removes all the files from the list. The originals on your device or in Google Drive™ won’t be deleted.
      </p>
      <div className="confirm-actions">
        {/* The safe choice gets focus first. */}
        <button type="button" className="primary big" autoFocus onClick={onCancel}>
          No, keep my files
        </button>
        <button type="button" className="link" onClick={onConfirm}>
          Yes, clear all files
        </button>
      </div>
    </dialog>
  )
}
