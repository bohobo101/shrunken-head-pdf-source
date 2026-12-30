import { formatBytes } from '../format'
import { canChooseFolder } from '../save'
import { ORIGINAL_PREFIX, greyBusy, totals, type FileEntry } from '../state'
import { DownloadIcon, GreyscaleIcon } from './Icons'
import { Progress } from '../kit/Progress'
import { doneDetail, progressDetail } from '../kit/progress'

interface Props {
  files: FileEntry[]
  greyDefault: boolean
  markOriginals: boolean
  onMarkOriginals: (on: boolean) => void
  onSave: (ready: FileEntry[]) => void
}

// The quick route: add files, leave everything as it is, press one button.
// The chosen compression level is already picked for every file, so nothing else is needed.
export function QuickSave({ files, greyDefault, markOriginals, onMarkOriginals, onSave }: Props) {
  const working = files.filter((f) => f.status === 'checking' || f.status === 'waiting' || f.status === 'compressing')
  const failed = files.filter((f) => f.status === 'error')
  const done = files.filter((f) => f.status === 'done')
  const ready = done.filter((f) => f.chosen && !greyBusy(f))
  const stuck = done.filter((f) => !f.chosen && !greyBusy(f))
  const sum = totals(ready)

  const allMax = ready.length > 0 && ready.every((f) => f.chosen === 'medium')
  const allGrey = ready.length > 0 && ready.every((f) => f.grayscale)
  const counted = working.length + done.length
  // With greyscale on by default, each file has two stages: colour versions, then greyscale ones.
  const share = (f: FileEntry) =>
    f.status === 'done' && !f.grayscale
      ? 1
      : greyDefault
        ? (f.progress + (f.grayscale ? f.greyProgress : 0)) / 2
        : f.progress
  const pct = counted
    ? Math.round((files.filter((f) => f.status !== 'error').reduce((n, f) => n + share(f), 0) / counted) * 100)
    : 0
  const busy = working.length > 0 || done.some(greyBusy)
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)
  return (
    <section className="quick-save" aria-labelledby="quick-heading">
      <div className="quick-text">
        <h3 id="quick-heading">Quick compress</h3>
        {busy ? (
          <Progress
            detail={progressDetail('Shrinking', counted, 'file')}
            doneLabel={doneDetail('shrunk', counted, 'file')}
            done={pct}
            total={100}
          />
        ) : ready.length > 0 ? (
          <ul className="quick-bullets">
            <li>
              {ready.length === 1 ? 'Your 1 file goes' : `Your ${ready.length} files go`} from{' '}
              <strong>{formatBytes(sum.original)}</strong> to <strong>{formatBytes(sum.after)}</strong>.{' '}
              <span className="highlight">{Math.round(sum.fraction * 100)}% smaller</span>
            </li>
            <li>
              {allMax
                ? `Balanced ${allGrey ? 'and greyscale are' : 'is'} picked for every file.`
                : 'The table shows the compression level for each file.'}
            </li>
            {allGrey && (
              <li className="grey-line">
                <GreyscaleIcon />
                <span>
                  <strong className="highlight">Greyscale</strong> turns colour pages into black, white and grey.
                </span>
              </li>
            )}
            {!busy && stuck.length > 0 && (
              <li>
                {stuck.length} {plural(stuck.length, 'file can’t', 'files can’t')} be made any smaller, so{' '}
                {plural(stuck.length, 'it’s', 'they are')} left out.
              </li>
            )}
          </ul>
        ) : (
          <p>None of these files can be made any smaller.</p>
        )}
        {canChooseFolder && (
          <div className="rename-block">
            <label className="check rename-option">
              <input
                type="checkbox"
                checked={markOriginals}
                aria-describedby="rename-help"
                onChange={(e) => onMarkOriginals(e.target.checked)}
              />
              <span>
                Rename my original files to start with <strong>{ORIGINAL_PREFIX}</strong>
              </span>
            </label>
            <ul id="rename-help" className="quick-bullets rename-help">
              <li>Your new file ends with <strong>_minified</strong>. So report.pdf is saved as report_minified.pdf.</li>
              <li>
                Your original file becomes {ORIGINAL_PREFIX}report.pdf, so it is easy to find and delete later.
              </li>
            </ul>
          </div>
        )}
        {!busy && failed.length > 0 && (
          <p className="meta">
            {failed.length} {plural(failed.length, 'file', 'files')} didn’t work. The table says why.
          </p>
        )}
      </div>
      {/* No greyed-out button (GOV.UK advises against them): it appears when there is something to save. */}
      {!busy && ready.length > 0 && (
        <button type="button" className="primary big" onClick={() => onSave(ready)}>
          <DownloadIcon />
          Compress {ready.length} {plural(ready.length, 'file', 'files')}
        </button>
      )}
    </section>
  )
}
