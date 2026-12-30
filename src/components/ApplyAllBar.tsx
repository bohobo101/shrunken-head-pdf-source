import { ResetIcon, TrashIcon } from './Icons'

interface Props {
  // With one file the table headings aren't buttons, so the help is different.
  oneFile: boolean
  onReset: () => void
  onClear: () => void
}

// The settings that apply to the whole list (it sits inside the "Reduce file size" box): one level for everyone or one each,
// plus Reset defaults and Clear all files. The column headings of the table
// below set the level and greyscale for every file.
export function ApplyAllBar({ oneFile, onReset, onClear }: Props) {
  return (
    <div className="apply-bar">
      <p id="grey-help" className="meta">
        {oneFile
          ? 'Choose a compression level for your file.'
          : 'Choose a compression level for all your files. You can then change it for any single file.'}{' '}
        Greyscale replaces colour with shades of grey. This can reduce the file size further, especially in PDFs with lots of images.
      </p>

      <div className="apply-actions">
        <button type="button" className="link" onClick={onReset}>
          <ResetIcon />
          Reset defaults
        </button>
        <button type="button" className="link" onClick={onClear}>
          <TrashIcon />
          Clear all files
        </button>
      </div>
    </div>
  )
}
