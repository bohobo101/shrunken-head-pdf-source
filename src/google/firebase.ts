// One Firebase app for sign-in, Drive and feedback.
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { GOOGLE } from '../config'

let app: FirebaseApp | null = null

export function firebaseApp(): FirebaseApp {
  if (!app) app = getApps().length ? getApp() : initializeApp(GOOGLE.firebase as Record<string, string>)
  return app
}

export function firebaseAuth(): Auth {
  return getAuth(firebaseApp())
}

export function firestore(): Firestore {
  return getFirestore(firebaseApp())
}
