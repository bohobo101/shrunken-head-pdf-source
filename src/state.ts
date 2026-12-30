// All the app's data lives in one place and changes only through "actions".
// This pattern (a reducer) makes it easy to follow how the screen changes.

import { LEVELS, isRealSaving, type LevelId } from './compress/levels'
import type { ErrorKind } from './compress/messages'

export type FileStatus = 'checking' | 'waiting' | 'compressing' | 'done' | 'error'

export interface FileEntry {
  id: string
  file: File
  // Set once the original on disk has been renamed (it no longer has this handle or name)
  renamed?: boolean
  // Chrome/Edge only: a link back to the file on disk, so saving can start in its folder
  handle?: FileSystemFileHandle
  status: FileStatus
  pageCount: number
  // 0 to 1 across all three levels
  progress: number
  progressText: string
  results: Partial<Record<LevelId, Blob>>
  // "Convert to greyscale": the same three levels, made again with colours turned to grey.
  // They are only made the first time the box is ticked, then kept.
  grayscale: boolean
  greyStatus: 'idle' | 'compressing' | 'done'
  greyProgress: number
  greyProgressText: string
  greyResults: Partial<Record<LevelId, Blob>>
  chosen: LevelId | null
  hadWarnings: boolean
  error?: { kind: ErrorKind; message: string }
  greyError?: string
  // Set when the file came from Google Drive: its Drive id and folder.
  drive?: { id: string; parentId?: string }
}

// "all": one level for every file, set from the Apply to all files bar.
// "each": the person picks a level on each file.
export type CompressionMode = 'all' | 'each'

export interface State {
  files: FileEntry[]
  previewId: string | null
  previewLevel: LevelId
  mode: CompressionMode
  // The level chosen in the bar while mode is "all"
  barLevel: LevelId
  // Rename each original to ToBeDeleted_<name> when the new file is saved.
  // On the computer this works in Chrome and Edge (see save.ts); Drive files are renamed by the Drive code.
  markOriginals: boolean
  // New files start with greyscale on. The "Convert to greyscale" heading and Reset defaults change this.
  greyDefault: boolean
}

export type Action =
  | { type: 'add'; entries: FileEntry[] }
  | { type: 'remove'; id: string }
  | { type: 'checked'; id: string; pageCount: number }
  | { type: 'progress'; id: string; grayscale: boolean; progress: number; text: string }
  | { type: 'result'; id: string; grayscale: boolean; level: LevelId; blob: Blob }
  | { type: 'done'; id: string; grayscale: boolean; hadWarnings: boolean }
  | { type: 'error'; id: string; grayscale: boolean; kind: ErrorKind; message: string }
  | { type: 'setGrayscale'; id: string; on: boolean }
  | { type: 'setGrayscaleAll'; on: boolean }
  | { type: 'setMode'; mode: CompressionMode }
  | { type: 'resetDefaults' }
  | { type: 'clear' }
  | { type: 'choose'; id: string; level: LevelId }
  | { type: 'chooseAll'; level: LevelId }
  | { type: 'preview'; id: string; level?: LevelId }
  | { type: 'setMarkOriginals'; on: boolean }
  | { type: 'renamed'; ids: string[] }

export const initialState: State = {
  files: [],
  previewId: null,
  previewLevel: 'maximum',
  mode: 'each',
  barLevel: 'maximum',
  markOriginals: true,
  greyDefault: true,
}

// Preferred default: Maximum, then Medium, then Least, skipping any with no real saving.
const DEFAULT_ORDER: LevelId[] = ['medium', 'maximum', 'least']

// The results the screen should show: greyscale ones when the box is ticked.
export function activeResults(entry: FileEntry): Partial<Record<LevelId, Blob>> {
  return entry.grayscale ? entry.greyResults : entry.results
}

// True while greyscale versions are still being made for a ticked box.
export function greyBusy(entry: FileEntry): boolean {
  return entry.grayscale && entry.greyStatus === 'compressing'
}

export const ORIGINAL_PREFIX = 'ToBeDeleted_'

// True when no level makes the file at least 5% smaller (with greyscale as ticked).
export function cantCompress(entry: FileEntry): boolean {
  return entry.status === 'done' && !greyBusy(entry) && !LEVELS.some((l) => levelSavesSpace(entry, l.id))
}

export function levelSavesSpace(entry: FileEntry, level: LevelId): boolean {
  const blob = activeResults(entry)[level]
  return !!blob && isRealSaving(entry.file.size, blob.size)
}

function defaultChoice(entry: FileEntry): LevelId | null {
  return DEFAULT_ORDER.find((l) => levelSavesSpace(entry, l)) ?? null
}

// After switching colour/greyscale, keep the chosen level if it still saves space.
function reconcile(entry: FileEntry): FileEntry {
  const keep = entry.chosen && levelSavesSpace(entry, entry.chosen)
  return { ...entry, chosen: keep ? entry.chosen : defaultChoice(entry) }
}

// Ticking the box for a file that has no greyscale versions yet starts making them.
function tick(entry: FileEntry, on: boolean): FileEntry {
  if (entry.status !== 'done') return entry
  if (!on) return reconcile({ ...entry, grayscale: false })
  if (entry.greyStatus === 'idle') {
    return {
      ...entry,
      grayscale: true,
      greyStatus: 'compressing',
      greyProgress: 0,
      greyProgressText: 'Starting…',
      greyResults: {},
    }
  }
  return reconcile({ ...entry, grayscale: true })
}

function update(state: State, id: string, change: (f: FileEntry) => FileEntry): State {
  return { ...state, files: state.files.map((f) => (f.id === id ? change(f) : f)) }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'add': {
      const files = [...state.files, ...action.entries]
      return { ...state, files, previewId: state.previewId ?? action.entries[0]?.id ?? null }
    }
    case 'remove': {
      const files = state.files.filter((f) => f.id !== action.id)
      const previewId = state.previewId === action.id ? (files[0]?.id ?? null) : state.previewId
      return { ...state, files, previewId }
    }
    case 'checked':
      return update(state, action.id, (f) => ({ ...f, status: 'waiting', pageCount: action.pageCount }))
    case 'progress':
      return update(state, action.id, (f) =>
        action.grayscale
          ? { ...f, greyProgress: action.progress, greyProgressText: action.text }
          : { ...f, status: 'compressing', progress: action.progress, progressText: action.text },
      )
    case 'result':
      return update(state, action.id, (f) =>
        action.grayscale
          ? { ...f, greyResults: { ...f.greyResults, [action.level]: action.blob } }
          : { ...f, results: { ...f.results, [action.level]: action.blob } },
      )
    case 'done': {
      let next = update(state, action.id, (f) => {
        if (action.grayscale) return reconcile({ ...f, greyStatus: 'done', greyProgress: 1 })
        const done = { ...f, status: 'done' as const, progress: 1, hadWarnings: action.hadWarnings }
        // In "all" mode a new file joins the level already picked for everyone.
        const level =
          state.mode === 'all' && levelSavesSpace(done, state.barLevel) ? state.barLevel : defaultChoice(done)
        const picked = { ...done, chosen: level }
        // Greyscale is the default, so start making the greyscale versions straight away.
        return state.greyDefault ? tick(picked, true) : picked
      })
      const entry = next.files.find((f) => f.id === action.id)
      if (next.previewId === action.id && entry?.chosen) next = { ...next, previewLevel: entry.chosen }
      return next
    }
    case 'error':
      // A greyscale failure only switches greyscale off again; the colour results stay usable.
      return update(state, action.id, (f) =>
        action.grayscale
          ? reconcile({ ...f, grayscale: false, greyStatus: 'idle', greyError: action.message })
          : { ...f, status: 'error', error: { kind: action.kind, message: action.message } },
      )
    case 'setGrayscale':
      return update(state, action.id, (f) => ({ ...tick(f, action.on), greyError: undefined }))
    case 'setGrayscaleAll':
      return {
        ...state,
        greyDefault: action.on,
        files: state.files.map((f) => ({ ...tick(f, action.on), greyError: undefined })),
      }
    case 'choose': {
      const next = update(state, action.id, (f) => ({ ...f, chosen: action.level }))
      return { ...next, previewId: action.id, previewLevel: action.level }
    }
    case 'chooseAll': {
      // Apply to every finished file where that level actually saves space.
      const files = state.files.map((f) =>
        f.status === 'done' && levelSavesSpace(f, action.level) ? { ...f, chosen: action.level } : f,
      )
      return { ...state, files, previewLevel: action.level, barLevel: action.level }
    }
    case 'setMode': {
      if (action.mode === 'each') return { ...state, mode: 'each' }
      // Going back to "all": give every file the bar's level again.
      const files = state.files.map((f) =>
        f.status === 'done' && levelSavesSpace(f, state.barLevel) ? { ...f, chosen: state.barLevel } : f,
      )
      return { ...state, mode: 'all', files }
    }
    case 'resetDefaults': {
      // Back to how things were when the files finished: all files, Maximum, greyscale on.
      const files = state.files.map((f) => {
        const colour = { ...f, grayscale: false, greyError: undefined }
        return f.status === 'done' ? tick({ ...colour, chosen: defaultChoice(colour) }, true) : colour
      })
      const shown = files.find((f) => f.id === state.previewId)
      return {
        ...state,
        files,
        mode: 'each',
        barLevel: 'medium',
        greyDefault: true,
        markOriginals: true,
        previewLevel: shown?.chosen ?? 'medium',
      }
    }
    case 'renamed':
      return {
        ...state,
        files: state.files.map((f) => (action.ids.includes(f.id) ? { ...f, handle: undefined, renamed: true } : f)),
      }
    case 'setMarkOriginals':
      return { ...state, markOriginals: action.on }
    case 'clear':
      return { ...state, files: [], previewId: null }
    case 'preview': {
      const entry = state.files.find((f) => f.id === action.id)
      const level = action.level ?? entry?.chosen ?? state.previewLevel
      return { ...state, previewId: action.id, previewLevel: level }
    }
  }
}

export function newEntry(file: File, opts: { handle?: FileSystemFileHandle; drive?: FileEntry['drive'] } = {}): FileEntry {
  const { handle, drive } = opts
  return {
    drive,
    id: crypto.randomUUID(),
    file,
    handle,
    status: 'checking',
    pageCount: 0,
    progress: 0,
    progressText: 'Checking file…',
    results: {},
    grayscale: false,
    greyStatus: 'idle',
    greyProgress: 0,
    greyProgressText: '',
    greyResults: {},
    chosen: null,
    hadWarnings: false,
  }
}

export { LEVELS }

export interface Totals {
  count: number
  original: number
  after: number
  saved: number
  fraction: number
  // Some greyscale versions are still being made, so the totals will change.
  working: boolean
}

// Add up all finished files, using the level and colour/greyscale choice each one has now.
// A file with no chosen level stays at its original size.
export function totals(files: FileEntry[]): Totals {
  const done = files.filter((f) => f.status === 'done')
  let original = 0
  let after = 0
  for (const f of done) {
    original += f.file.size
    const blob = f.chosen ? activeResults(f)[f.chosen] : undefined
    after += blob ? blob.size : f.file.size
  }
  return {
    count: done.length,
    original,
    after,
    saved: original - after,
    fraction: original ? (original - after) / original : 0,
    working: done.some(greyBusy),
  }
}
