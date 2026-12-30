// pdf.js reads PDFs in the browser. We use it to check files before
// compressing them and to draw pages in the preview pane.

import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { PDFDocumentProxy } from 'pdfjs-dist'

// pdf.js does its parsing in its own Web Worker; tell it where that file is.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type { PDFDocumentProxy }

export interface OpenedPdf {
  doc: PDFDocumentProxy
  // Frees the memory pdf.js used for this document.
  close: () => void
}

export async function openPdf(blob: Blob): Promise<OpenedPdf> {
  const data = new Uint8Array(await blob.arrayBuffer())
  const task = pdfjs.getDocument({ data })
  try {
    const doc = await task.promise
    return { doc, close: () => void task.destroy() }
  } catch (err) {
    void task.destroy()
    throw err
  }
}

export type Inspection = { ok: true; pageCount: number } | { ok: false; kind: 'password' | 'corrupt'; message: string }

// Check a file opens before we spend time compressing it.
export async function inspectPdf(file: File): Promise<Inspection> {
  let opened = null as OpenedPdf | null
  try {
    opened = await openPdf(file)
    return { ok: true, pageCount: opened.doc.numPages }
  } catch (err) {
    if (err instanceof pdfjs.PasswordException) {
      return { ok: false, kind: 'password', message: 'This PDF is password-protected.' }
    }
    return { ok: false, kind: 'corrupt', message: 'This file is damaged or isn’t a valid PDF.' }
  } finally {
    opened?.close()
  }
}
