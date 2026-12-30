import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  children: ReactNode
}

// The preview opens in a pop-up window over the page (a "modal").
// The browser's <dialog> keeps keyboard focus inside it, Escape closes it,
// and focus goes back to the Preview button afterwards.
export function PreviewDialog({ open, onClose, children }: Props) {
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
      className="preview-dialog"
      aria-labelledby="preview-heading"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <button type="button" className="secondary close-preview" onClick={onClose}>
        Close preview
      </button>
      {open && children}
    </dialog>
  )
}
