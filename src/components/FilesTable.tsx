import { useRef, useState, type MouseEvent } from 'react'
import { LEVELS, isRealSaving, savingFraction, type LevelId } from '../compress/levels'
import type { ErrorKind } from '../compress/messages'
import { newFileName, formatKB as formatBytes } from '../format'
import { activeResults, cantCompress, greyBusy, levelSavesSpace, totals, type FileEntry } from '../state'
import { DownloadIcon, EyeIcon, GreyscaleIcon, NoDifferenceIcon, TrashIcon } from './Icons'
import { Squash } from './Squash'
import { ErrorMessage } from '../kit/Message'

// Short tags shown above each size in the table.
const LEVEL_TAGS: Record<LevelId, string> = { maximum: 'Smallest file', medium: 'Balanced', least: 'Best quality' }

interface Props {
  files: FileEntry[]
  previewId: string | null
  onLevelAll: (level: LevelId) => void
  onGrayscaleAll: (on: boolean) => void
  onChoose: (id: string, level: LevelId) => void
  onGrayscale: (id: string, on: boolean) => void
  onPreview: (id: string) => void
  onRemove: (id: string) => void
  onDownload: (entries: FileEntry[]) => void
  // How each file was last saved ("level|greyscale"), and whether a save is running now
  savedKeys: Record<string, string>
  saveBusy: boolean
}

const ERROR_HELP: Record<ErrorKind, string> = {
  password: 'Remove the password first (open it in a PDF app and save a copy without a password), then add it again.',
  corrupt: 'Try opening it in a PDF app and saving a new copy, then add that copy.',
  'too-large': 'Try splitting it into smaller PDFs first.',
  unknown: "Please try again. If it still doesn't work, this file may use something we can't handle yet.",
}

// The file list as a table. The column headings are the three compression levels
// and the greyscale option; clicking a heading applies it to every file.
// Each file has a full-width name row, a row of choices under it, and a details
// row that joins them underneath.
export function FilesTable(props: Props) {
  const { files, onLevelAll, onGrayscaleAll } = props
  const finished = files.filter((f) => f.status === 'done')
  const allGrey = finished.length > 0 && finished.every((f) => f.grayscale)
  const someGrey = finished.some((f) => f.grayscale)
  const sum = totals(files)
  // The big level buttons only appear with two or more files. With one file, the row choices are enough.
  const multi = files.length >= 2

  // Row selection. Tick a row's box to select it; Shift-click selects every row
  // between it and the last one clicked; Cmd-click (Ctrl-click on Windows) on a
  // row adds or removes just that row. A change made on one selected row is
  // copied to every selected row.
  // Every file that can be made smaller starts out picked. We remember the ones the person unticked.
  const [unpicked, setUnpicked] = useState<Set<string>>(new Set())
  // Until the person changes the picks themselves, a change on one row only changes that row.
  const [touched, setTouched] = useState(false)
  const anchor = useRef<string | null>(null)
  const canShrink = files.filter((f) => f.status === 'done' && !cantCompress(f))
  const stuck = files.filter((f) => f.status === 'done' && cantCompress(f))
  const rest = files.filter((f) => !canShrink.includes(f) && !stuck.includes(f))
  const ids = canShrink.map((f) => f.id)
  const selected = new Set(ids.filter((id) => !unpicked.has(id)))
  // Selected files that have a compressed version ready (not still making greyscale)
  const downloadable = finished.filter((f) => selected.has(f.id) && f.chosen && !greyBusy(f))
  const allSelected = ids.length > 0 && selected.size === ids.length

  const select = (id: string, shift: boolean) => {
    const next = new Set(selected)
    const from = anchor.current ? ids.indexOf(anchor.current) : -1
    if (shift && from >= 0) {
      const to = ids.indexOf(id)
      for (const x of ids.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(x)
    } else if (next.has(id)) next.delete(id)
    else next.add(id)
    anchor.current = id
    setTouched(true)
    setUnpicked(new Set(ids.filter((x) => !next.has(x))))
  }
  const selectAll = (on: boolean) => {
    setTouched(true)
    setUnpicked(new Set(on ? [] : ids))
  }

  // A change on a selected row goes to every selected row (only where that level saves space).
  const targets = (id: string) => (touched && selected.has(id) && selected.size > 1 ? [...selected] : [id])
  const choose = (id: string, level: LevelId) => {
    const byId = new Map(files.map((f) => [f.id, f]))
    for (const t of targets(id)) {
      const f = byId.get(t)
      if (f && levelSavesSpace(f, level)) props.onChoose(t, level)
    }
    props.onChoose(id, level)
  }
  const grey = (id: string, on: boolean) => targets(id).forEach((t) => props.onGrayscale(t, on))
  const rowProps = { ...props, onChoose: choose, onGrayscale: grey }

  return (
    <>
    <div className="selection-bar">
      <p className="selection-note" role="status">
        {ids.length === 0
          ? 'None of your files can be made smaller.'
          : selected.size === 0
            ? 'No files are selected. Tick a file to select it.'
            : !touched
              ? `${selected.size === 1 ? 'Your file is selected.' : selected.size === 2 ? 'Both files are selected.' : `All ${selected.size} files are selected.`}${
                  ids.length > 1
                    ? ' Untick any you want to leave out.'
                    : ''
                }`
              : selected.size === 1
                ? '1 file selected.'
                : `${selected.size} files selected. If you change the compression level or greyscale on one, it changes on all ${selected.size}.`}
      </p>
      <div className="selection-actions">
        {downloadable.length > 0 && !props.saveBusy && (
          <button type="button" className="primary big" onClick={() => props.onDownload(downloadable)}>
            <DownloadIcon />
            Compress {downloadable.length} {downloadable.length === 1 ? 'file' : 'files'}
          </button>
        )}
        {selected.size > 0 && (
          <button type="button" className="link" onClick={() => selectAll(false)}>
            Untick all files
          </button>
        )}
      </div>
    </div>
    <h2 id="levels-heading" className="table-heading">
      Compression level{' '}
      <span className="group-hint">(pick one for all files, or change each row)</span>
    </h2>
    <div className="table-scroll" role="region" aria-label="Your files" tabIndex={0}>
      <table className={`files-table${files.length === 1 ? ' one-file' : ''}`}>
        <colgroup>
          <col style={{ width: '14%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '18%' }} />
        </colgroup>
        <caption className="visually-hidden">
          Your files. Each row has a tickbox to pick the file, its size at every compression level, a greyscale tickbox, and a details toggle.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="col-file">
              {files.length > 1 ? (
                <label className="check select-check">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    aria-disabled={ids.length === 0 || undefined}
                    ref={(el) => {
                      if (el) el.indeterminate = selected.size > 0 && !allSelected
                    }}
                    onChange={(e) => { if (ids.length > 0) selectAll(e.target.checked) }}
                  />
                  <span>
                    File <span className="visually-hidden">(select all files)</span>
                  </span>
                </label>
              ) : (
                <span className="select-check-text">File</span>
              )}
            </th>
            {LEVELS.map((l, i) => {
              const pressed =
                finished.some((f) => f.chosen === l.id) &&
                finished.every((f) => f.chosen === l.id || !levelSavesSpace(f, l.id))
              return (
                <th scope="col" key={l.id} className={`col-level seg-${i === 0 ? 'first' : i === LEVELS.length - 1 ? 'last' : 'mid'}`}>
                  {multi ? (
                    <button
                      type="button"
                      className={`head-pick${pressed ? ' selected' : ''}`}
                      aria-pressed={pressed}
                      aria-disabled={finished.length === 0 || undefined}
                      onClick={() => { if (finished.length > 0) onLevelAll(l.id) }}
                    >
                      <span className="level-name">
                        {l.label}
                        <Squash level={l.id} />
                      </span>
                      <span className="visually-hidden"> Apply to all files</span>
                    </button>
                  ) : (
                    <span className="level-name">
                      {l.label}
                      <Squash level={l.id} />
                    </span>
                  )}
                </th>
              )
            })}
            <th scope="col" className="col-grey col-grey-wide" colSpan={2}>
              <label className="head-check">
                <GreyscaleIcon />
                <span className="head-grey-text">
                  <span className="level-name">
                    Convert to greyscale {files.length > 1 && <span className="visually-hidden">for all files</span>}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={allGrey}
                  aria-disabled={finished.length === 0 || undefined}
                  aria-describedby="grey-help"
                  ref={(el) => {
                    if (el) el.indeterminate = someGrey && !allGrey
                  }}
                  onChange={(e) => { if (finished.length > 0) onGrayscaleAll(e.target.checked) }}
                />
              </label>
            </th>
          </tr>
        </thead>

        {[...rest, ...canShrink].map((entry, i) => (
          <FileGroup
            key={entry.id}
            entry={entry}
            {...rowProps}
            stripe={i % 2 === 1}
            selectable={entry.status === 'done' && !cantCompress(entry)}
            onlyFile={files.length === 1}
            isSelected={selected.has(entry.id)}
            onSelect={(e) => select(entry.id, e.shiftKey)}
          />
        ))}

        {stuck.length > 0 && (
          <>
            <tbody className="stuck-head">
              <tr>
                <th scope="colgroup" colSpan={6}>
                  Can&apos;t be made any smaller ({stuck.length} {stuck.length === 1 ? 'file' : 'files'})
                </th>
              </tr>
            </tbody>
            {stuck.map((entry, i) => (
              <FileGroup
                key={entry.id}
                entry={entry}
                {...rowProps}
                stripe={i % 2 === 1}
                selectable={false}
                onlyFile={files.length === 1}
                isSelected={false}
                onSelect={() => {}}
              />
            ))}
          </>
        )}

        <tfoot>
          <tr>
            <th scope="row">
              Total for {sum.count} file{sum.count === 1 ? '' : 's'}
            </th>
            <td colSpan={5}>
              <div className="totals-row">
              <div className="totals" role="status" aria-live="polite">
                <dl>
                  <div>
                    <dt>Size before</dt>
                    <dd>{formatBytes(sum.original)}</dd>
                  </div>
                  <div>
                    <dt>Size after</dt>
                    <dd>{sum.working ? 'Working…' : formatBytes(sum.after)}</dd>
                  </div>
                  <div className="total-saved">
                    <dt>Space saved</dt>
                    <dd>
                      {sum.working ? 'Working…' : `${formatBytes(sum.saved)} (${Math.round(sum.fraction * 100)}%)`}
                    </dd>
                  </div>
                </dl>
                <p className="meta">Worked out from each file&apos;s compression level and greyscale setting.</p>
              </div>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
    </>
  )
}

// One file: its name row, its row of choices, and the details row underneath. Several <tbody>s in one
// table are allowed, and let us group a file's two rows together.
function FileGroup({
  entry,
  previewId,
  onChoose,
  onGrayscale,
  onPreview,
  onRemove,
  savedKeys,
  isSelected,
  onSelect,
  stripe,
  selectable,
  onlyFile,
}: Props & { entry: FileEntry; stripe: boolean; selectable: boolean; onlyFile: boolean; isSelected: boolean; onSelect: (e: { shiftKey: boolean }) => void }) {
  const [open, setOpen] = useState(false)
  const results = activeResults(entry)
  const makingGrey = greyBusy(entry)
    const original = entry.file.size
  const detailsId = `details-${entry.id}`
  const previewing = previewId === entry.id
  const chosenBlob = entry.chosen ? results[entry.chosen] : undefined
  const chosenLevel = LEVELS.find((l) => l.id === entry.chosen)
  const finalSize = chosenBlob ? chosenBlob.size : original
  const cant = cantCompress(entry)
  const busy = entry.status === 'checking' || entry.status === 'waiting' || entry.status === 'compressing'

  const nameCell = (
    <th scope="rowgroup" colSpan={6} className="col-file">
      {selectable && (
        <input
          type="checkbox"
          className="select-box"
          checked={isSelected}
          aria-label={`Select ${entry.file.name}`}
          onClick={(e) => onSelect(e)}
          onChange={() => {}}
        />
      )}
      {entry.status === 'done' ? (
        <button
          type="button"
          className="link file-name file-name-button"
          title={entry.file.name}
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen(!open)}
        >
          {entry.file.name}
          <span className="visually-hidden">{open ? ': hide details' : ': show details'}</span>
        </button>
      ) : (
        <span className="file-name" title={entry.file.name}>
          {entry.file.name}
        </span>
      )}
    </th>
  )

  const infoCell = (
    <td className="col-info">
      <span className="meta">
        <span>{formatBytes(original)}</span>
        {entry.pageCount > 0 && <span>{`${entry.pageCount} page${entry.pageCount > 1 ? 's' : ''}`}</span>}
      </span>
      {makingGrey && (
        <span className="progress">
          <span
            className="bar"
            role="progressbar"
            aria-label={`Greyscale progress for ${entry.file.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(entry.greyProgress * 100)}
            aria-valuetext={progressLabel(entry)}
          >
            <span style={{ width: `${Math.round(entry.greyProgress * 100)}%` }} />
          </span>
          <span>Making greyscale: {Math.round(entry.greyProgress * 100)}%</span>
        </span>
      )}
    </td>
  )

  const removeButton = (
    <button type="button" className="link" onClick={() => onRemove(entry.id)}>
      <TrashIcon />
      Remove from list<span className="visually-hidden"> {entry.file.name}</span>
    </button>
  )

  // Still working, or failed: one wide cell instead of the level columns
  if (busy || entry.status === 'error') {
    const pct = Math.round(entry.progress * 100)
    return (
      <tbody className={`file-group${previewing ? ' previewing' : ''}`}>
        <tr className="name-row">{nameCell}</tr>
        <tr>
          {infoCell}
          <td colSpan={4}>
            {entry.status === 'error' && entry.error ? (
              <ErrorMessage className="in-table">
                {entry.error.message} {ERROR_HELP[entry.error.kind]}
              </ErrorMessage>
            ) : (
              <div className="progress">
                <div
                  className="bar"
                  role="progressbar"
                  aria-label={`Progress for ${entry.file.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  aria-valuetext={progressLabel(entry)}
                >
                  <div style={{ width: `${pct}%` }} />
                </div>
                <span>{progressLabel(entry)}</span>
              </div>
            )}
          </td>
          <td className="col-actions">
            <div className="row-actions">{removeButton}</div>
          </td>
        </tr>
      </tbody>
    )
  }

  return (
    <tbody
      className={`file-group${previewing ? ' previewing' : ''}${open ? ' open' : ''}${stripe ? ' stripe' : ''}${isSelected ? ' is-selected' : ''}`}
    >
      <tr className="name-row" onClick={(e) => rowClick(e, onSelect)}>
        {nameCell}
      </tr>
      <tr onClick={(e) => rowClick(e, onSelect)}>
        {infoCell}
        {cant ? (
          <td colSpan={3}>
            <div className="cant">
              None of the compression levels make this file at least 5% smaller, so we’ve left it as it is.
            </div>
          </td>
        ) : LEVELS.map((l) => {
          const blob = results[l.id]
          const real = blob ? isRealSaving(original, blob.size) : false
          const selected = entry.chosen === l.id
          // Not worth picking: hide the button and say why.
          if (blob && !real) {
            return (
              <td key={l.id} className="col-level">
                <p className="no-saving not-worth">
                  <NoDifferenceIcon />
                  <span>
                    <span className="visually-hidden">{l.label}: </span>
                    Saves less than 5%
                  </span>
                </p>
              </td>
            )
          }
          return (
            <td key={l.id} className={`col-level${selected ? ' selected' : ''}`}>
              <label className="level-cell">
                <input
                  type="radio"
                  name={`level-${entry.id}`}
                  checked={selected}
                  disabled={!real}
                 
                  onChange={() => onChoose(entry.id, l.id)}
                />
                <span className="level-text">
                  <span className="visually-hidden">{l.label}: </span>
                  {blob ? (
                    <>
                      <span className="level-tag">{LEVEL_TAGS[l.id]}</span>
                      <strong>{formatBytes(blob.size)}</strong>
                      <span className="saving">{Math.round(savingFraction(original, blob.size) * 100)}% smaller</span>
                    </>
                  ) : (
                    <span className="pending">{makingGrey ? 'Working…' : '…'}</span>
                  )}
                </span>
              </label>
            </td>
          )
        })}
        <td className="col-grey">
          {/* With one file the heading's tickbox is the only greyscale control. */}
          {!onlyFile && (
            <label className="check grey-cell">
              <input
                type="checkbox"
                checked={entry.grayscale}
                aria-describedby="grey-help"
                onChange={(e) => onGrayscale(entry.id, e.target.checked)}
              />
              <span className="grey-words">Greyscale</span>
              <span className="visually-hidden"> ({entry.file.name})</span>
            </label>
          )}
        </td>
        <td className="col-actions">
          <div className="row-actions">
            <button type="button" className="link" onClick={() => onPreview(entry.id)}>
              <EyeIcon />
              Preview
              <span className="visually-hidden"> {entry.file.name}</span>
            </button>
            {savedKeys[entry.id] === `${entry.chosen}|${entry.grayscale}` && (
              <span className="saved-tick">
                <span aria-hidden="true">✓</span> Saved
              </span>
            )}
            {removeButton}
          </div>
        </td>
      </tr>

      {open && (
        <tr id={detailsId} className="details-row">
          <td colSpan={6}>
            {makingGrey && (
              <p className="meta" role="status">
                {progressLabel(entry)}
              </p>
            )}
            <dl className="details">
              <div>
                <dt>Original size</dt>
                <dd>{formatBytes(original)}</dd>
              </div>
              <div>
                <dt>Compression level</dt>
                <dd>{chosenLevel ? `${chosenLevel.label}${entry.grayscale ? ', greyscale' : ''}` : 'None'}</dd>
              </div>
              <div>
                <dt>{entry.grayscale ? 'New size (greyscale)' : 'New size'}</dt>
                <dd>{makingGrey ? 'Working…' : formatBytes(finalSize)}</dd>
              </div>
              <div className="total-saved">
                <dt>Space saved</dt>
                <dd>
                  {makingGrey
                    ? 'Working…'
                    : `${formatBytes(original - finalSize)} (${Math.round(((original - finalSize) / original) * 100)}%)`}
                </dd>
              </div>
              <div>
                <dt>Saves as</dt>
                <dd>{newFileName(entry.file.name)}</dd>
              </div>
            </dl>
            {entry.hadWarnings && (
              <p className="warning">
                This PDF had some small problems, which we fixed. Look at the preview to check it looks right.
              </p>
            )}
            {entry.greyError && (
              <ErrorMessage className="in-table">
                We couldn&apos;t make a greyscale copy of this file. {entry.greyError} You can still use the colour copies.
              </ErrorMessage>
            )}
          </td>
        </tr>
      )}
    </tbody>
  )
}

// Shift-click or Cmd/Ctrl-click on a row (not on one of its controls) selects it.
function rowClick(e: MouseEvent, onSelect: (e: { shiftKey: boolean }) => void) {
  if (!(e.shiftKey || e.metaKey || e.ctrlKey)) return
  if ((e.target as HTMLElement).closest('input, button, a, label')) return
  e.preventDefault()
  window.getSelection()?.removeAllRanges()
  onSelect({ shiftKey: e.shiftKey })
}

function progressLabel(entry: FileEntry): string {
  if (greyBusy(entry))
    return `Making greyscale versions: ${Math.round(entry.greyProgress * 100)}% · ${entry.greyProgressText}`
  if (entry.status === 'checking') return 'Checking the file…'
  if (entry.status === 'waiting') return 'Waiting its turn…'
  return `${Math.round(entry.progress * 100)}% · ${entry.progressText}`
}
