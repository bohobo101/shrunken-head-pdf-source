export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`
}

// report.pdf -> report_minified.pdf
export function newFileName(name: string): string {
  const base = name.replace(/\.pdf$/i, '')
  return `${base}_minified.pdf`
}

// Sizes in the files table are always in KB, so they are easy to compare (e.g. "4,300 KB").
export function formatKB(bytes: number): string {
  const kb = bytes / 1024
  const shown = kb < 10 ? kb.toFixed(1) : Math.round(kb).toLocaleString('en-GB')
  return `${shown} KB`
}
