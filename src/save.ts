// Saving compressed files.
//
// Chrome and Edge have the "File System Access API": with the person's
// permission a page can write into a folder they choose. We use it to save
// next to the original, or into a new folder. Firefox and Safari don't have
// it, so there the browser's normal download (to the Downloads folder) is used.

import { newFileName } from './format'
import { ORIGINAL_PREFIX, activeResults, type FileEntry } from './state'

// The parts of the API we use. TypeScript's built-in types don't include the pickers yet.
interface DirHandle extends FileSystemDirectoryHandle {
  resolve(possibleChild: FileSystemHandle): Promise<string[] | null>
}
type PickerWindow = Window & {
  showOpenFilePicker?: (options: object) => Promise<FileSystemFileHandle[]>
  showDirectoryPicker?: (options: object) => Promise<DirHandle>
}
const w = window as PickerWindow

export const canChooseFolder = typeof w.showDirectoryPicker === 'function'
export const canOpenWithHandles = typeof w.showOpenFilePicker === 'function'

export type SaveWhere = 'beside' | 'new-folder'

export interface SaveResult {
  saved: number
  folder: string
  notBeside: string[]
  // ids of originals that were renamed, and names of those that could not be
  renamed: string[]
  notRenamed: string[]
}

// Open files with the system picker so we keep a "handle" to each one.
// A handle lets the folder picker open in the folder the file came from.
export async function pickPdfs(): Promise<{ file: File; handle: FileSystemFileHandle }[]> {
  const handles = await w.showOpenFilePicker!({
    multiple: true,
    types: [{ description: 'PDF files', accept: { 'application/pdf': ['.pdf'] } }],
  })
  return Promise.all(handles.map(async (handle) => ({ file: await handle.getFile(), handle })))
}

function blobFor(entry: FileEntry): Blob | undefined {
  return entry.chosen ? activeResults(entry)[entry.chosen] : undefined
}

// Never overwrite an existing file. If the name is taken, add to it (see below).
// If a name is taken we add to it instead of numbering it: _minified on the end of a new file,
// or ToBeDeleted_ on the front of a renamed original. (Repeated until the name is free.)
async function freeName(
  dir: FileSystemDirectoryHandle,
  name: string,
  onTaken: (name: string) => string,
): Promise<string> {
  let candidate = name
  for (let tries = 0; tries < 20; tries++) {
    try {
      await dir.getFileHandle(candidate)
    } catch {
      return candidate
    }
    candidate = onTaken(candidate)
  }
  throw new Error(`Couldn’t find a free name for ${name}.`)
}

const addSuffix = (name: string) => newFileName(name)
const addPrefix = (name: string) => ORIGINAL_PREFIX + name

async function write(
  dir: FileSystemDirectoryHandle,
  name: string,
  blob: Blob,
  onTaken: (name: string) => string = addSuffix,
) {
  const handle = await dir.getFileHandle(await freeName(dir, name, onTaken), { create: true })
  const out = await handle.createWritable()
  await out.write(blob)
  await out.close()
}

// Ask for a folder, then save every entry there.
// "beside": file name gets _minified, saved in the original's folder.
// "new-folder": a new folder is made inside the chosen one; names stay as they were.
// Afterwards, if asked, each original is renamed to ToBeDeleted_<name>.
export async function saveToFolder(
  entries: FileEntry[],
  where: SaveWhere,
  newFolderName: string,
  renameOriginals: boolean,
): Promise<SaveResult> {
  const first = entries.find((e) => e.handle)
  const picked = await w.showDirectoryPicker!({
    id: 'shrunken-head-save',
    mode: 'readwrite',
    ...(first?.handle ? { startIn: first.handle } : {}),
  })
  const dir = where === 'new-folder' ? await picked.getDirectoryHandle(newFolderName, { create: true }) : picked
  const notBeside: string[] = []
  const savedEntries: FileEntry[] = []
  for (const entry of entries) {
    const blob = blobFor(entry)
    if (!blob) continue
    if (where === 'beside' && entry.handle) {
      // resolve() gives the path from the picked folder down to the original.
      // One name means the original sits directly inside the folder we picked.
      const path = await picked.resolve(entry.handle)
      if (!path || path.length !== 1) notBeside.push(entry.file.name)
    }
    await write(dir, where === 'beside' ? newFileName(entry.file.name) : entry.file.name, blob)
    savedEntries.push(entry)
  }

  // Only rename originals after every new file has been written safely.
  const renamed: string[] = []
  const notRenamed: string[] = []
  if (renameOriginals) {
    for (const entry of savedEntries) {
      if (await renameOriginal(entry, picked)) renamed.push(entry.id)
      else notRenamed.push(entry.file.name)
    }
  }
  return {
    saved: savedEntries.length,
    folder: where === 'new-folder' ? `${picked.name}/${dir.name}` : picked.name,
    notBeside,
    renamed,
    notRenamed,
  }
}

interface MovableHandle extends FileSystemFileHandle {
  move?: (newName: string) => Promise<void>
  requestPermission?: (descriptor: { mode: 'readwrite' }) => Promise<PermissionState>
}

// ToBeDeleted_report.pdf: two ways to rename, whichever the browser allows.
async function renameOriginal(entry: FileEntry, picked: DirHandle): Promise<boolean> {
  const handle = entry.handle as MovableHandle | undefined
  if (!handle) return false
  const newName = ORIGINAL_PREFIX + entry.file.name
  try {
    const path = await picked.resolve(handle)
    if (path && path.length === 1) {
      // The original is in the folder we were allowed to write to: copy it under the new name, then remove the old one.
      await write(picked, newName, await handle.getFile(), addPrefix)
      await picked.removeEntry(path[0])
      return true
    }
    if (typeof handle.move === 'function' && (await handle.requestPermission?.({ mode: 'readwrite' })) === 'granted') {
      await handle.move(newName)
      return true
    }
  } catch {
    // Fall through: the caller tells the person it could not be renamed.
  }
  return false
}

// The browser's normal download, for browsers without folder access.
export function download(entry: FileEntry) {
  const blob = blobFor(entry)
  if (!blob) return
  // An object URL is a temporary link to data held in the page's memory.
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = newFileName(entry.file.name)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
