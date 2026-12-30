// The Google Picker is Google's own "choose files" window. With the drive.file
// permission it is how a person shows us a file: only files picked here become
// visible to this app.
import { GOOGLE } from '../config'
import { loadScript } from './loadScript'

export interface PickedItem {
  id: string
  name: string
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function loadPicker(): Promise<any> {
  await loadScript('https://apis.google.com/js/api.js')
  const w = window as any
  await new Promise<void>((resolve) => w.gapi.load('picker', () => resolve()))
  return w.google.picker
}

function open(token: string, build: (p: any) => { views: any[]; multi: boolean; title: string }): Promise<PickedItem[]> {
  return loadPicker().then(
    (p) =>
      new Promise<PickedItem[]>((resolve) => {
        const { views, multi, title } = build(p)
        const b = new p.PickerBuilder()
          .setOAuthToken(token)
          .setDeveloperKey(GOOGLE.pickerKey)
          .setAppId(GOOGLE.projectNumber)
          .setTitle(title)
          .setCallback((data: any) => {
            if (data.action === p.Action.PICKED) {
              resolve(data.docs.map((d: any) => ({ id: d.id as string, name: d.name as string })))
            } else if (data.action === p.Action.CANCEL) resolve([])
          })
        for (const v of views) b.addView(v)
        if (multi) b.enableFeature(p.Feature.MULTISELECT_ENABLED)
        b.build().setVisible(true)
      }),
  )
}

export function pickPdfs(token: string) {
  return open(token, (p) => ({
    title: 'Choose PDFs to compress',
    multi: true,
    views: [
      // Tab 1: every PDF in Drive, in one list (no folders to dig through).
      new p.DocsView(p.ViewId.PDFS).setMimeTypes('application/pdf').setIncludeFolders(false),
      // Tab 2: browse folders to find PDFs, and open PDFs inside them.
      new p.DocsView(p.ViewId.DOCS).setMimeTypes('application/pdf').setIncludeFolders(true).setSelectFolderEnabled(false),
    ],
  }))
}

export async function pickFolder(token: string): Promise<PickedItem | null> {
  const picked = await open(token, (p) => ({
    title: 'Choose where to save',
    multi: false,
    views: [
      new p.DocsView(p.ViewId.FOLDERS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setMimeTypes('application/vnd.google-apps.folder'),
    ],
  }))
  return picked[0] ?? null
}
