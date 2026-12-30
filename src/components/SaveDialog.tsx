import { useEffect, useRef, useState } from 'react'
import { newFileName } from '../format'
import { canChooseFolder, type SaveWhere } from '../save'
import { ORIGINAL_PREFIX } from '../state'
import type { FileEntry } from '../state'

interface Props {
  entries: FileEntry[] | null
  markOriginals: boolean
  onCancel: () => void
  onSave: (where: SaveWhere, folderName: string) => void
}

// Asked every time someone clicks Download: save next to the original, or into a new folder.
// Uses the browser's built-in <dialog> (focus is kept inside, Escape closes it).
export function SaveDialog({ entries, markOriginals, onCancel, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [where, setWhere] = useState<SaveWhere>('beside')
  const [folder, setFolder] = useState('Compressed PDFs')
  const open = !!entries && entries.length > 0

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const count = entries?.length ?? 0
  const one = count === 1 ? entries![0] : null
  const anyDrive = !!entries?.some((e) => e.drive)
  const folderOk = folder.trim().length > 0 && !/[\\/:*?"<>|]/.test(folder)

  return (
    <dialog
      ref={dialog}
      className="confirm save-dialog"
      aria-labelledby="save-title"
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
    >
      <h2 id="save-title">{one ? 'Save your compressed PDF' : `Save ${count} compressed files`}</h2>

      {canChooseFolder || anyDrive ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (where === 'new-folder' && !folderOk) return
            onSave(where, folder.trim())
          }}
        >
          <fieldset className="save-options">
            <legend>Where should {count === 1 ? 'it' : 'they'} go?</legend>
            <label className="check">
              <input type="radio" name="where" checked={where === 'beside'} onChange={() => setWhere('beside')} />
              <span>
                <strong>Next to the original</strong>
                <span className="option-help">
                  Same folder, with <strong>_minified</strong> added to the name
                  {one ? ` (${newFileName(one.file.name)})` : ''}.
                </span>
              </span>
            </label>
            <label className="check">
              <input
                type="radio"
                name="where"
                checked={where === 'new-folder'}
                onChange={() => setWhere('new-folder')}
              />
              <span>
                <strong>In a new folder</strong>
                <span className="option-help">The files keep their own names.</span>
              </span>
            </label>
          </fieldset>

          {where === 'new-folder' && (
            <div className="field">
              <label htmlFor="folder-name">New folder name</label>
              <input
                id="folder-name"
                type="text"
                value={folder}
                aria-describedby="folder-help"
                aria-invalid={!folderOk}
                onChange={(e) => setFolder(e.target.value)}
              />
              <p id="folder-help" className="meta">
                {folderOk
                  ? 'Next you choose where to make this folder.'
                  : 'Please type a name without these characters: \\ / : * ? " < > |'}
              </p>
            </div>
          )}

          <p className="meta">
            We don&apos;t delete your files or save over them.
            {markOriginals && (
              <>
                {' '}
                Your original {count === 1 ? 'file' : 'files'} will be renamed to start with{' '}
                <strong>{ORIGINAL_PREFIX}</strong> so you can easily find {count === 1 ? 'it' : 'them'} and delete{' '}
                {count === 1 ? 'it' : 'them'}.
              </>
            )}
          </p>

          <p className="meta">
            {anyDrive
              ? `Files from Google Drive™ are saved back to Google Drive™. ${where === 'beside' ? 'If this app can’t reach the original folder, Google asks you to pick it.' : 'Google asks you to pick where to make the new folder.'} `
              : `Next, your browser will ask you to pick ${where === 'beside' ? 'the folder the original is in' : 'a folder'} and to say yes to saving there. `}
            If a file name is already taken, we add <strong>_minified</strong> to the end of it.
          </p>

          <div className="confirm-actions">
            <button type="submit" className="primary big">
              Choose folder and save
            </button>
            <button type="button" className="link" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p>
            This browser can only save to your Downloads folder. {count === 1 ? 'It' : 'Each file'} will have{' '}
            <strong>_minified</strong> added to the name. To choose a folder, use Chrome or Edge.
            {markOriginals && ' This browser can\u2019t rename your original files, so they will keep their names.'}
          </p>
          <div className="confirm-actions">
            <button type="button" className="primary big" autoFocus onClick={() => onSave('beside', '')}>
              Download
            </button>
            <button type="button" className="link" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
