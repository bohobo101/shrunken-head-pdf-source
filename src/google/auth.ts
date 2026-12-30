// Two separate things happen when someone uses Google here:
//  1. Firebase Auth signs them in ("who are you?"). We use it to know the account.
//  2. Google Identity Services gives a short-lived access token for Drive
//     ("may this app touch the files you pick?"). It is kept only in memory.
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { DRIVE_SCOPE, GOOGLE } from '../config'
import { loadScript } from './loadScript'
import { firebaseAuth } from './firebase'

export interface Account {
  uid: string
  email: string | null
  name: string | null
}

const toAccount = (u: User): Account => ({ uid: u.uid, email: u.email, name: u.displayName })

export function watchAccount(callback: (account: Account | null | undefined) => void): () => void {
  // undefined = still checking, null = signed out
  return onAuthStateChanged(firebaseAuth(), (u) => callback(u ? toAccount(u) : null))
}

export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(firebaseAuth(), new GoogleAuthProvider())
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(firebaseAuth(), email, password)
}

export async function createAccount(email: string, password: string): Promise<void> {
  await createUserWithEmailAndPassword(firebaseAuth(), email, password)
}

export async function sendResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(firebaseAuth(), email)
}

// Email link sign-in. The address is remembered in this browser so the link
// can finish sign-in when it is opened here.
const LINK_EMAIL_KEY = 'shrunken-sign-in-email'

export async function sendSignInLink(email: string): Promise<void> {
  const url = window.location.origin + window.location.pathname
  await sendSignInLinkToEmail(firebaseAuth(), email, { url, handleCodeInApp: true })
  window.localStorage.setItem(LINK_EMAIL_KEY, email)
}

/** If this page was opened from a sign-in link, finish signing in. Returns true if it did. */
export async function finishSignInLinkIfNeeded(): Promise<boolean> {
  const auth = firebaseAuth()
  if (!isSignInWithEmailLink(auth, window.location.href)) return false
  const email = window.localStorage.getItem(LINK_EMAIL_KEY)
  if (!email) throw Object.assign(new Error('No saved email'), { code: 'auth/missing-saved-email' })
  await signInWithEmailLink(auth, email, window.location.href)
  window.localStorage.removeItem(LINK_EMAIL_KEY)
  window.history.replaceState(null, '', window.location.pathname)
  return true
}

export async function signOut(): Promise<void> {
  token = null
  await fbSignOut(firebaseAuth())
}

// --- Drive access token ---

interface TokenResponse {
  access_token?: string
  expires_in?: string | number
  error?: string
  scope?: string
}
interface TokenClient {
  requestAccessToken: (overrides?: { prompt?: string; login_hint?: string }) => void
}
interface GoogleIdentity {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string
        scope: string
        callback: (r: TokenResponse) => void
        error_callback: (e: { type: string }) => void
      }) => TokenClient
    }
  }
}

let token: { value: string; expires: number } | null = null

export function forgetToken() {
  token = null
}

const GSI = 'https://accounts.google.com/gsi/client'

/** Load Google's code before it is needed, so the pop-up opens straight from the
 *  click. If this fails, getDriveToken tries again and reports the problem. */
export function preloadDriveAccess(): void {
  loadScript(GSI).catch(() => {})
}

/** Returns a valid Drive token, opening Google's permission pop-up if needed.
 *  Must be called straight from a click, or the browser blocks the pop-up.
 *  loginHint is an email address or a Google account id. With it, Google skips
 *  the account chooser. */
export async function getDriveToken(loginHint?: string | null): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value
  await loadScript(GSI)
  const google = (window as unknown as { google: GoogleIdentity }).google
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE.clientId as string,
      scope: DRIVE_SCOPE,
      callback: (r) => {
        if (!r.access_token || r.error) return reject(new Error('Google Drive™ access wasn’t given.'))
        if (r.scope && !r.scope.includes(DRIVE_SCOPE)) return reject(new Error('Google Drive™ access wasn’t given.'))
        token = { value: r.access_token, expires: Date.now() + Number(r.expires_in ?? 3600) * 1000 }
        resolve(r.access_token)
      },
      error_callback: (e) =>
        reject(new Error(e.type === 'popup_closed' ? 'The Google window was closed before access was given.' : 'Google couldn’t give Drive access.')),
    })
    // An empty prompt means Google asks for permission the first time only.
    client.requestAccessToken({ prompt: '', ...(loginHint ? { login_hint: loginHint } : {}) })
  })
}
