import { useRef, useState } from 'react'
import { LEVELS, isRealSaving, savingFraction, type LevelId } from '../compress/levels'
import { formatBytes } from '../format'
import { activeResults, greyBusy, type FileEntry } from '../state'
import { PdfCanvas } from './PdfCanvas'
import { ChevronLeft, ChevronRight } from './Icons'

interface Props {
  entry: FileEntry
  level: LevelId
  onLevel: (level: LevelId) => void
  onChoose: (level: LevelId) => void
  onGrayscale: (on: boolean) => void
  // False when one level is applied to every file from the bar at the top
  canChoose: boolean
}

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]

// Original on the left, the chosen compression level on the right,
// sharing one page number and one zoom so they line up.
// (App gives this a key per file, so page and zoom reset for each new file.)
export function PreviewPane({ entry, level, onLevel, onChoose, onGrayscale, canChoose }: Props) {
  const [page, setPage] = useState(1)
  const [zoomIndex, setZoomIndex] = useState(2)
  const pageCount = entry.pageCount || 1
  const zoom = ZOOMS[zoomIndex]
  const left = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)

  // Scrolling one side scrolls the other, so you compare the same spot.
  const syncScroll = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to) return
    to.scrollTop = from.scrollTop
    to.scrollLeft = from.scrollLeft
  }

  if (entry.status === 'error') return null

  const results = activeResults(entry)
  const compressed = results[level]
  const levelInfo = LEVELS.find((l) => l.id === level)!
  const goTo = (n: number) => setPage(Math.min(pageCount, Math.max(1, n)))

  return (
    <section className="preview" aria-labelledby="preview-heading">
      <h2 id="preview-heading">Preview: {entry.file.name}</h2>

      <div className="preview-controls">
        <div className="control-group segmented" role="group" aria-label="Compression level to preview">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`secondary${l.id === level ? ' selected' : ''}`}
              aria-pressed={l.id === level}
              disabled={!results[l.id]}
              onClick={() => onLevel(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>

        {entry.status === 'done' && (
          <div className="control-group">
            <label className="check">
              <input
                type="checkbox"
                checked={entry.grayscale}
                aria-describedby="grey-help"
                onChange={(e) => onGrayscale(e.target.checked)}
              />
              Convert to greyscale
            </label>
          </div>
        )}

        <div className="control-group" role="group" aria-label="Page">
          <button type="button" className="secondary chevron-btn" aria-label="Previous page" title="Previous page" onClick={() => goTo(page - 1)} disabled={page <= 1}>
            <ChevronLeft />
          </button>
          <label className="page-input">
            Page{' '}
            <input
              type="number"
              min={1}
              max={pageCount}
              value={page}
              onChange={(e) => goTo(Number(e.target.value) || 1)}
            />{' '}
            of {pageCount}
          </label>
          <button type="button" className="secondary chevron-btn" aria-label="Next page" title="Next page" onClick={() => goTo(page + 1)} disabled={page >= pageCount}>
            <ChevronRight />
          </button>
        </div>

        <div className="control-group" role="group" aria-label="Zoom">
          <button
            type="button"
            className="secondary"
            onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
            disabled={zoomIndex === 0}
          >
            Zoom out
          </button>
          <span className="zoom-value" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="secondary"
            onClick={() => setZoomIndex((z) => Math.min(ZOOMS.length - 1, z + 1))}
            disabled={zoomIndex === ZOOMS.length - 1}
          >
            Zoom in
          </button>
        </div>
      </div>

      <div className="preview-panes">
        <figure>
          <figcaption>Original · {formatBytes(entry.file.size)}</figcaption>
          <div
            ref={left}
            className="scroll"
            tabIndex={0}
            role="region"
            aria-label="Original PDF"
            onScroll={() => syncScroll(left.current, right.current)}
          >
            <PdfCanvas blob={entry.file} page={page} zoom={zoom} label="Original" />
          </div>
        </figure>
        <figure>
          <figcaption>
            {levelInfo.label}
            {entry.grayscale && ' · Greyscale'}
            {compressed && (
              <>
                {' '}
                · {formatBytes(compressed.size)}
                {isRealSaving(entry.file.size, compressed.size)
                  ? ` · ${Math.round(savingFraction(entry.file.size, compressed.size) * 100)}% smaller`
                  : ' · Saves less than 5%'}
              </>
            )}
          </figcaption>
          <div
            ref={right}
            className="scroll"
            tabIndex={0}
            role="region"
            aria-label={`${levelInfo.label}${entry.grayscale ? ', greyscale' : ''} PDF`}
            onScroll={() => syncScroll(right.current, left.current)}
          >
            {compressed ? (
              <PdfCanvas
                key={`${level}-${entry.grayscale}`}
                blob={compressed}
                page={page}
                zoom={zoom}
                label={`${levelInfo.label}${entry.grayscale ? ', greyscale' : ''}`}
              />
            ) : (
              <p className="meta">
                {greyBusy(entry)
                  ? `Making the greyscale version… ${Math.round(entry.greyProgress * 100)}%`
                  : 'This version is still being created…'}
              </p>
            )}
          </div>
        </figure>
      </div>

      <div className="preview-choose">
        {compressed &&
          entry.status === 'done' &&
          entry.chosen !== level &&
          isRealSaving(entry.file.size, compressed.size) && (
            <>
              <button type="button" className="primary" onClick={() => onChoose(level)}>
                Use {levelInfo.label} for this file
              </button>
              {!canChoose && (
                <p className="meta">
                  This also switches to picking a compression level for each file, so your other files stay as they are.
                </p>
              )}
            </>
          )}
        {entry.chosen === level && (
          <p className="meta">
            <strong>{levelInfo.label}</strong> is the compression level for this file.
          </p>
        )}
        <p className="meta">Changing greyscale in the preview also changes it for this file.</p>
      </div>
    </section>
  )
}
