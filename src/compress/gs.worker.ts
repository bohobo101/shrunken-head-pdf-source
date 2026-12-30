/// <reference lib="webworker" />
// This file runs inside a Web Worker, so heavy Ghostscript work never
// freezes the page. It receives a PDF, compresses it at each level and
// posts each result back.

import createGhostscript from '@okathira/ghostpdl-wasm'
// "?url" asks Vite for the URL of the .wasm file instead of its contents.
import wasmUrl from '@okathira/ghostpdl-wasm/gs.wasm?url'
import type { CompressRequest, ErrorKind, WorkerMessage } from './messages'

declare const self: DedicatedWorkerGlobalScope

const post = (msg: WorkerMessage, transfer: Transferable[] = []) => self.postMessage(msg, transfer)

// Compile the 15 MB WebAssembly binary once and reuse it for every file.
let compiled: Promise<WebAssembly.Module> | null = null
function getCompiledWasm() {
  compiled ??= WebAssembly.compileStreaming(fetch(wasmUrl))
  return compiled
}

self.onmessage = async (event: MessageEvent<CompressRequest>) => {
  const { jobId, pdf, levels, grayscale } = event.data
  const stderr: string[] = []
  let levelIndex = 0
  let pageCount = 0
  // Set when Ghostscript repaired something while reading the file.
  let hadWarnings = false

  try {
    const wasmModule = await getCompiledWasm()
    // A fresh Ghostscript instance per file, so its memory is freed afterwards.
    const gs = await createGhostscript({
      instantiateWasm(
        imports: WebAssembly.Imports,
        done: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void,
      ) {
        WebAssembly.instantiate(wasmModule, imports).then((instance) => done(instance, wasmModule))
        return {}
      },
      // Ghostscript prints "Processing pages 1 through N." then "Page 1", "Page 2"...
      // We read those lines to show progress.
      print(line: string) {
        if (line.includes('**** Error')) hadWarnings = true
        const total = /Processing pages \d+ through (\d+)/.exec(line)
        if (total) pageCount = Number(total[1])
        const page = /^Page (\d+)/.exec(line)
        if (page) {
          const level = levels[levelIndex]
          post({ type: 'progress', jobId, grayscale, level: level.id, levelIndex, page: Number(page[1]), pageCount })
        }
      },
      printErr(line: string) {
        stderr.push(line)
        if (/errors were encountered/i.test(line)) hadWarnings = true
      },
    })

    gs.FS.writeFile('/input.pdf', new Uint8Array(pdf))

    for (levelIndex = 0; levelIndex < levels.length; levelIndex++) {
      const level = levels[levelIndex]
      const outPath = `/output-${level.id}.pdf`
      stderr.length = 0
      post({ type: 'progress', jobId, grayscale, level: level.id, levelIndex, page: 0, pageCount })
      gs.callMain([
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        `-dPDFSETTINGS=${level.gsPreset}`,
        // Greyscale option: recolour everything (images, text, graphics) in shades of grey.
        ...(grayscale ? ['-sColorConversionStrategy=Gray', '-dProcessColorModel=/DeviceGray'] : []),
        '-dNOPAUSE',
        '-dBATCH',
        '-dSAFER',
        `-sOutputFile=${outPath}`,
        '/input.pdf',
      ])
      const problem = classify(stderr.join('\n'))
      if (problem) throw problem
      let output: Uint8Array
      try {
        output = gs.FS.readFile(outPath)
      } catch {
        throw new GsError('corrupt', 'We couldn’t compress this file.')
      }
      if (output.byteLength === 0) throw new GsError('corrupt', 'We couldn’t compress this file.')
      gs.FS.unlink(outPath)
      // Copy into a standalone buffer we can hand to the page without copying again.
      const buffer = output.slice().buffer
      post({ type: 'result', jobId, grayscale, level: level.id, pdf: buffer }, [buffer])
    }
    post({ type: 'done', jobId, grayscale, hadWarnings })
  } catch (err) {
    if (err instanceof GsError) {
      post({ type: 'error', jobId, grayscale, kind: err.kind, message: err.message })
    } else {
      const text = String((err as Error)?.message ?? err)
      const oom = /out of memory|OOM|Cannot enlarge memory|RangeError/i.test(text)
      post({
        type: 'error',
        jobId,
        grayscale,
        kind: oom ? 'too-large' : 'unknown',
        message: oom ? 'This file is too large to compress in your browser.' : `We couldn’t compress this file. (${text})`,
      })
    }
  }
}

class GsError extends Error {
  kind: ErrorKind
  constructor(kind: ErrorKind, message: string) {
    super(message)
    this.kind = kind
  }
}

// Ghostscript reports problems as text on stderr; turn the ones we know into clear errors.
function classify(stderr: string): GsError | null {
  if (/requires a password/i.test(stderr)) {
    return new GsError('password', 'This PDF is password-protected.')
  }
  if (/Unrecoverable error|\*\*\*\* Error:.*(not a PDF|Couldn't find trailer|no pages)/i.test(stderr)) {
    return new GsError('corrupt', 'This PDF looks damaged and couldn’t be read.')
  }
  return null
}
