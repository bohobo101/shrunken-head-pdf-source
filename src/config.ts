export const APP_NAME = 'Shrunken Head PDF'
// Shown in the footer. AGPL-3.0 requires offering the source code to users.
export const SOURCE_URL = 'https://github.com/bohobo101/shrunken-head-pdf-source'

// Google settings. Vite copies any variable starting with VITE_ from the
// .env.local file into the code when it builds. They are identifiers, not
// passwords (every visitor's browser can see them), but we still keep the file
// out of git. See SETUP-GOOGLE.md.
const env = import.meta.env
export const GOOGLE = {
  firebase: {
    apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
    projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
    appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  },
  clientId: env.VITE_GOOGLE_CLIENT_ID as string | undefined,
  pickerKey: env.VITE_GOOGLE_PICKER_KEY as string | undefined,
  projectNumber: env.VITE_GOOGLE_PROJECT_NUMBER as string | undefined,
}
// If the Drive values are missing, only the Drive buttons stay hidden.
// Sign-in and feedback need only the Firebase values.
export const firebaseConfigured = Object.values(GOOGLE.firebase).every(Boolean)
// Google Drive also needs its own values (see SETUP-GOOGLE.md).
export const googleConfigured = firebaseConfigured && [GOOGLE.clientId, GOOGLE.pickerKey, GOOGLE.projectNumber].every(Boolean)
// The only permission we ask Drive for: files the person picks, and files we create.
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'

// The optional tip link. Opens in a new tab. The app is free to use.
// Each spot adds its own ?ref= tag, so Ko-fi can show which spot brought the tip.
export const KOFI_URL = 'https://ko-fi.com/afterdarkdesigns'
export const TIP_SPOTS = ['card', 'footer', 'pill', 'support', 'menu'] as const
export type TipSpot = (typeof TIP_SPOTS)[number]
export const kofiUrl = (spot: TipSpot) => `${KOFI_URL}?ref=${spot}`
// Every Ko-fi link goes through a tiny page in this app, /tip/<spot>, so Cloudflare counts each spot's clicks (kit PLAYBOOK 5.10).
export const tipUrl = (spot: TipSpot) => `/tip/${spot}`
export const tipSpotFromPath = (p: string): TipSpot | null => {
  const m = /^\/tip\/([a-z]+)\/?$/.exec(p)
  return m && (TIP_SPOTS as readonly string[]).includes(m[1]) ? (m[1] as TipSpot) : null
}
export const REDIRECT_DELAY_MS = 600
export const TIP_URL = tipUrl('footer')
