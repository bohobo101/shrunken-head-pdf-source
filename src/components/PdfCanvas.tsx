import { useEffect, useRef, useState } from 'react'
import { openPdf, type OpenedPdf, type PDFDocumentProxy } from '../pdf/pdfjs'

interface Props {
  blob: Blob
  page: number
  zoom: number
  label: string
  onPageCount?: (n: number) => void
}

// Draws one page of a PDF onto a <canvas> with pdf.js.
export function PdfCanvas({ blob, page, zoom, label, onPageCount }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [failed, setFailed] = useState(false)

  // Open the document whenever the file changes. The cleanup function
  // runs when the file changes again or the component disappears.
  useEffect(() => {
    let cancelled = false
    let opened = null as OpenedPdf | null
    setDoc(null)
    setFailed(false)
    openPdf(blob)
      .then((o) => {
        opened = o
        if (cancelled) return o.close()
        setDoc(o.doc)
        onPageCount?.(o.doc.numPages)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      opened?.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blob])

  useEffect(() => {
    if (!doc || !canvas.current || page > doc.numPages) return
    let task: { cancel: () => void; promise: Promise<void> } | null = null
    let cancelled = false
    doc.getPage(page).then((p) => {
      if (cancelled || !canvas.current) return
      // Draw at the screen's pixel density so text stays sharp.
      const ratio = window.devicePixelRatio || 1
      const viewport = p.getViewport({ scale: zoom * ratio })
      const c = canvas.current
      c.width = viewport.width
      c.height = viewport.height
      c.style.width = `${viewport.width / ratio}px`
      c.style.height = `${viewport.height / ratio}px`
      task = p.render({ canvas: c, viewport })
      task.promise.catch(() => {})
    })
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, page, zoom])

  if (failed) return <p className="error">We couldn&apos;t show this version.</p>
  return (
    <div className="canvas-wrap">
      {!doc && <p className="meta">Loading…</p>}
      <canvas ref={canvas} role="img" aria-label={`${label}, page ${page}`} />
    </div>
  )
}
