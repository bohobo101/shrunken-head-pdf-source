import { useRef, useState } from 'react'
import { canOpenWithHandles, pickPdfs } from '../save'

export interface Added {
  file: File
  handle?: FileSystemFileHandle
}

interface Props {
  onFiles: (files: Added[]) => void
  compact: boolean
}

// The "Add files to compress" button plus a drag-and-drop area.
export function AddFiles({ onFiles, compact }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  return (
    <div
      className={`dropzone${dragging ? ' dragging' : ''}${compact ? ' compact' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        // Chrome/Edge can give a handle for each dropped file (see save.ts).
        const items = Array.from(e.dataTransfer.items).filter((i) => i.kind === 'file')
        const files = Array.from(e.dataTransfer.files)
        type WithHandle = DataTransferItem & { getAsFileSystemHandle?: () => Promise<FileSystemHandle | null> }
        if (items.length && typeof (items[0] as WithHandle).getAsFileSystemHandle === 'function') {
          Promise.all(items.map((i) => (i as WithHandle).getAsFileSystemHandle!()))
            .then((hs) =>
              onFiles(files.map((file, n) => ({ file, handle: hs[n]?.kind === 'file' ? (hs[n] as FileSystemFileHandle) : undefined }))),
            )
            .catch(() => onFiles(files.map((file) => ({ file }))))
        } else onFiles(files.map((file) => ({ file })))
      }}
    >
      <button type="button" className="primary" onClick={() => {
          if (!canOpenWithHandles) return input.current?.click()
          pickPdfs()
            .then(onFiles)
            .catch((err) => {
              // AbortError means the person closed the picker: nothing to do.
              if ((err as Error).name !== 'AbortError') input.current?.click()
            })
        }}>
        Add files to compress
      </button>
      <p>or drag and drop PDFs</p>
      {/* A hidden file input: the button above opens it. */}
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        hidden
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []).map((file) => ({ file })))
          e.target.value = ''
        }}
      />
    </div>
  )
}
