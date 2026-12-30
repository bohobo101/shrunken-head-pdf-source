// Talking to the Google Drive web API with plain fetch(). Every request carries
// the access token in an "Authorization" header.

export type DriveErrorKind = 'auth' | 'folder' | 'quota' | 'other'
export class DriveError extends Error {
  kind: DriveErrorKind
  constructor(kind: DriveErrorKind, message: string) {
    super(message)
    this.kind = kind
  }
}

const API = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

function fail(status: number, body: string, forUpload: boolean): never {
  if (status === 401) throw new DriveError('auth', 'Your Google session ran out. Please try again.')
  if (/storageQuotaExceeded|quota/i.test(body)) throw new DriveError('quota', 'Your Google Drive is full, so the file couldn’t be saved.')
  if (forUpload && status === 404) throw new DriveError('folder', 'This app can’t see that folder yet.')
  if (status === 403) throw new DriveError('other', 'Google Drive didn’t allow this. You may not have permission for that file or folder.')
  if (status === 404) throw new DriveError('other', 'Google Drive couldn’t find that file. It may have been moved or deleted.')
  throw new DriveError('other', `Google Drive returned an error (${status}). Please try again.`)
}

export interface DriveFile {
  file: File
  id: string
  parentId?: string
}

/** Fetch a picked file's name and folder, then download its bytes. */
export async function downloadPdf(token: string, id: string): Promise<DriveFile> {
  const headers = { Authorization: `Bearer ${token}` }
  const metaRes = await fetch(`${API}/${id}?fields=id,name,parents&supportsAllDrives=true`, { headers })
  if (!metaRes.ok) fail(metaRes.status, await metaRes.text(), false)
  const meta = (await metaRes.json()) as { id: string; name: string; parents?: string[] }
  const res = await fetch(`${API}/${id}?alt=media&supportsAllDrives=true`, { headers })
  if (!res.ok) fail(res.status, await res.text(), false)
  const blob = await res.blob()
  return { file: new File([blob], meta.name, { type: 'application/pdf' }), id, parentId: meta.parents?.[0] }
}

/** Upload with Drive's "resumable" method: first say what we are sending and
 *  get an upload address, then send the bytes there. Works for large files. */
export async function uploadPdf(token: string, blob: Blob, name: string, parentId?: string): Promise<string> {
  const start = await fetch(`${UPLOAD}?uploadType=resumable&supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'application/pdf',
      'X-Upload-Content-Length': String(blob.size),
    },
    body: JSON.stringify({ name, mimeType: 'application/pdf', ...(parentId ? { parents: [parentId] } : {}) }),
  })
  if (!start.ok) fail(start.status, await start.text(), true)
  const location = start.headers.get('Location')
  if (!location) throw new DriveError('other', 'Google Drive didn’t accept the upload. Please try again.')
  const put = await fetch(location, { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: blob })
  if (!put.ok) fail(put.status, await put.text(), true)
  return ((await put.json()) as { id: string }).id
}

const madeFolders = new Map<string, string>()

/** Make a folder inside another folder, or reuse one this app already made with
 *  the same name there. Returns the folder's id. Never makes a duplicate. */
export async function createFolder(token: string, name: string, parentId: string): Promise<string> {
  const key = `${parentId}/${name}`
  const known = madeFolders.get(key)
  if (known) return known
  // Look first. (With drive.file the search only sees folders this app made.)
  const q = `name = '${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  const found = await fetch(`${API}?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1&supportsAllDrives=true&includeItemsFromAllDrives=true`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (found.ok) {
    const id = ((await found.json()) as { files?: { id: string }[] }).files?.[0]?.id
    if (id) {
      madeFolders.set(key, id)
      return id
    }
  }
  const res = await fetch(`${API}?supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parentId] }),
  })
  if (!res.ok) fail(res.status, await res.text(), true)
  const id = ((await res.json()) as { id: string }).id
  madeFolders.set(key, id)
  return id
}

/** Change a file's name. With the drive.file permission this only works for
 *  files the person opened in this app through the Picker. */
export async function renameFile(token: string, id: string, name: string): Promise<void> {
  const res = await fetch(`${API}/${id}?supportsAllDrives=true&fields=id`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ name }),
  })
  if (!res.ok) fail(res.status, await res.text(), false)
}
