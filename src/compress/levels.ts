// The three compression levels, in the order they appear on screen.
// Each maps to a Ghostscript "PDFSETTINGS" preset.

export type LevelId = 'maximum' | 'medium' | 'least'

export interface Level {
  id: LevelId
  label: string
  hint?: string
  gsPreset: '/screen' | '/ebook' | '/printer'
}

export const LEVELS: Level[] = [
  { id: 'maximum', label: 'Smallest file', gsPreset: '/screen' },
  { id: 'medium', label: 'Balanced', gsPreset: '/ebook' },
  { id: 'least', label: 'Best quality', gsPreset: '/printer' },
]

// A level that saves less than this fraction is labelled "No real saving".
export const MIN_SAVING = 0.05

// Files above this size get a "this may take a while" warning.
export const LARGE_FILE_BYTES = 50 * 1024 * 1024
// Files above this size are refused: the browser's WebAssembly memory
// (2 GB) can't hold the original plus three compressed copies.
export const MAX_FILE_BYTES = 400 * 1024 * 1024

export function savingFraction(original: number, compressed: number): number {
  return (original - compressed) / original
}

export function isRealSaving(original: number, compressed: number): boolean {
  return savingFraction(original, compressed) >= MIN_SAVING
}
