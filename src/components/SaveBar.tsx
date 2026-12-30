interface Props {
  folderName: string | null
  readyCount: number
  busy: boolean
  onChange: () => void
  onUseOriginal: () => void
  onSaveAll: () => void
}

// Where compressed copies go in Drive, and a button to save them all.
export function SaveBar({ folderName, readyCount, busy, onChange, onUseOriginal, onSaveAll }: Props) {
  return (
    <div className="save-bar">
      <p>
        <strong>Save to Google Drive™:</strong>{' '}
        {folderName ? `the folder "${folderName}"` : "the same folder as each original, when this app can reach it (otherwise it asks you to choose one)"}
        . Files are named with _compressed on the end.
      </p>
      <div className="row-actions">
        <button type="button" className="secondary" onClick={onChange}>
          Change location
        </button>
        {folderName && (
          <button type="button" className="link" onClick={onUseOriginal}>
            Use each original&apos;s folder
          </button>
        )}
        {readyCount > 1 && (
          <button type="button" className="primary" onClick={busy ? undefined : onSaveAll} aria-disabled={busy || undefined}>
            Save all {readyCount} to Drive
          </button>
        )}
      </div>
    </div>
  )
}
