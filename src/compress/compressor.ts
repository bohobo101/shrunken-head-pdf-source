// Runs compression jobs one at a time in a single Web Worker.
// One at a time keeps memory use predictable with big files.

import { LEVELS } from './levels'
import type { CompressRequest, WorkerMessage } from './messages'

type Listener = (msg: WorkerMessage) => void

interface Job {
  jobId: string
  grayscale: boolean
  file: File
}

export class Compressor {
  private worker: Worker | null = null
  private queue: Job[] = []
  private active: Job | null = null
  private listener: Listener

  constructor(listener: Listener) {
    this.listener = listener
  }

  add(jobId: string, file: File, grayscale = false) {
    this.queue.push({ jobId, grayscale, file })
    void this.next()
  }

  // Remove a job. If it is running, stop the worker and start a fresh one.
  cancel(jobId: string) {
    this.queue = this.queue.filter((j) => j.jobId !== jobId)
    if (this.active?.jobId === jobId) {
      this.worker?.terminate()
      this.worker = null
      this.active = null
      void this.next()
    }
  }

  private getWorker(): Worker {
    if (!this.worker) {
      // Vite spots "new Worker(new URL(...))" and bundles the worker file for us.
      this.worker = new Worker(new URL('./gs.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e: MessageEvent<WorkerMessage>) => this.handle(e.data)
      this.worker.onerror = (e) => {
        if (!this.active) return
        const { jobId, grayscale } = this.active
        // A crash inside WebAssembly usually means it ran out of memory.
        this.worker?.terminate()
        this.worker = null
        this.handle({
          type: 'error',
          jobId,
          grayscale,
          kind: /memory/i.test(e.message ?? '') ? 'too-large' : 'unknown',
          message: e.message ? `We couldn’t compress this file. (${e.message})` : 'We couldn’t compress this file.',
        })
      }
    }
    return this.worker
  }

  private handle(msg: WorkerMessage) {
    this.listener(msg)
    if (
      (msg.type === 'done' || msg.type === 'error') &&
      msg.jobId === this.active?.jobId &&
      msg.grayscale === this.active.grayscale
    ) {
      this.active = null
      void this.next()
    }
  }

  private async next() {
    if (this.active || this.queue.length === 0) return
    const job = this.queue.shift()!
    this.active = job
    const pdf = await job.file.arrayBuffer()
    if (this.active !== job) return // cancelled while reading
    const request: CompressRequest = {
      type: 'compress',
      jobId: job.jobId,
      grayscale: job.grayscale,
      pdf,
      levels: LEVELS.map((l) => ({ id: l.id, gsPreset: l.gsPreset })),
    }
    // "Transferring" the buffer hands it to the worker without copying it.
    this.getWorker().postMessage(request, [pdf])
  }
}
