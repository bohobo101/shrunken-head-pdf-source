// Turns Firebase and Google errors into short, plain sentences.
// The error code is always shown at the end so it can be looked up.
const SIGN_IN_DOWN = 'Sign-in isn’t working right now. Please try again later.'
const PLAIN: Record<string, string> = {
  'auth/operation-not-allowed': SIGN_IN_DOWN,
  'auth/unauthorized-domain': SIGN_IN_DOWN,
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this page and try again.',
  'auth/popup-closed-by-user': 'The Google window was closed before you finished signing in.',
  'auth/cancelled-popup-request': 'Another sign-in window was already open. Try again.',
  'auth/invalid-api-key': SIGN_IN_DOWN,
  'auth/api-key-not-valid': SIGN_IN_DOWN,
  'auth/configuration-not-found': SIGN_IN_DOWN,
  'auth/network-request-failed': 'The internet connection failed. Check it and try again.',
  'auth/internal-error': SIGN_IN_DOWN,
  'auth/invalid-app-credential': SIGN_IN_DOWN,
  'auth/email-already-in-use': 'An account already exists for that email address. Sign in instead.',
  'auth/invalid-email': 'Enter an email address in the right format, like name@example.com.',
  'auth/missing-email': 'Enter your email address.',
  'auth/weak-password': 'Your password must be at least 10 characters.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/invalid-action-code': 'That sign-in link has already been used or has run out. Ask for a new one.',
  'auth/expired-action-code': 'That sign-in link has run out. Ask for a new one.',
  'auth/missing-saved-email': 'Open the sign-in link in the same browser you asked for it from.',
  'permission-denied': 'Your feedback couldn’t be sent. Sign in again and try once more.',
  'unavailable': 'Your feedback couldn’t be sent. Check the internet connection and try again.',
}

export function explainGoogleError(e: unknown): string {
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
  if (code) return `${PLAIN[code] ?? 'Google sign-in didn’t work.'} (Error code: ${code})`
  return e instanceof Error ? e.message : 'Something went wrong with Google.'
}
