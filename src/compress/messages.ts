// The messages passed between the page and the compression Web Worker.
// A Web Worker runs in a separate thread and can only talk to the page by
// sending messages, so we describe every message shape here.

import type { LevelId } from './levels'

export interface CompressRequest {
  type: 'compress'
  jobId: string
  // Convert colours to shades of grey. Greyscale images use about a third of the data of colour ones.
  grayscale: boolean
  pdf: ArrayBuffer
  levels: { id: LevelId; gsPreset: string }[]
}

export type WorkerMessage =
  | {
      type: 'progress'
      jobId: string
      grayscale: boolean
      level: LevelId
      levelIndex: number
      page: number
      pageCount: number
    }
  | { type: 'result'; jobId: string; grayscale: boolean; level: LevelId; pdf: ArrayBuffer }
  | { type: 'done'; jobId: string; grayscale: boolean; hadWarnings: boolean }
  | { type: 'error'; jobId: string; grayscale: boolean; kind: ErrorKind; message: string }

export type ErrorKind = 'password' | 'corrupt' | 'too-large' | 'unknown'
