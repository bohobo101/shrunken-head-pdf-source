import { useEffect, useId, useRef, useState } from 'react'
import {
  createAccount,
  sendResetEmail,
  sendSignInLink,
  signInWithGoogle,
  signInWithPassword,
} from '../google/auth'

const MIN_PASSWORD = 10
const WRONG_PASSWORD = new Set(['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'])

type Errors = { email?: string; password?: string }

function codeOf(e: unknown): string {
  return typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
}

function GoogleIcon() {
  return (
    <svg className="google-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M21.35 11.1H12v3.2h5.35c-.5 2.4-2.5 3.7-5.35 3.7a6 6 0 1 1 0-12c1.5 0 2.8.5 3.8 1.4l2.3-2.3A9.2 9.2 0 0 0 12 2.8a9.2 9.2 0 1 0 9.35 8.3z" />
    </svg>
  )
}

// Sign-in for the account. Google, email and password, and an optional email link.
// Buttons are never greyed out. Problems are shown after pressing the button.
export function SignInForm({ onError }: { onError: (e: unknown) => void }) {
  const id = useId()
  const [mode, setMode] = useState<'signin' | 'create'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(true)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [linkEmail, setLinkEmail] = useState('')
  const busyRef = useRef(false)
  const summaryRef = useRef<HTMLDivElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (Object.keys(errors).length) summaryRef.current?.focus()
  }, [errors])

  async function run(task: () => Promise<void>, done?: string) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setStatus('')
    try {
      await task()
      if (done) setStatus(done)
    } catch (e) {
      onError(e)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const next: Errors = {}
    if (!email.trim()) next.email = 'Enter your email address.'
    if (mode === 'create' && password.length < MIN_PASSWORD) next.password = `Your password must be at least ${MIN_PASSWORD} characters.`
    else if (!password) next.password = 'Enter your password.'
    setShowPassword(false)
    if (Object.keys(next).length) {
      setErrors(next)
      return
    }
    setErrors({})
    void run(async () => {
      try {
        if (mode === 'create') await createAccount(email.trim(), password)
        else await signInWithPassword(email.trim(), password)
      } catch (err) {
        if (WRONG_PASSWORD.has(codeOf(err))) {
          setErrors({ password: 'That email address or password isn’t right. Please check them and try again.' })
          passwordRef.current?.focus()
          return
        }
        throw err
      }
    })
  }

  function forgotten() {
    if (!email.trim()) {
      setErrors({ email: 'Enter your email address first, then press the link again.' })
      emailRef.current?.focus()
      return
    }
    setErrors({})
    void run(() => sendResetEmail(email.trim()), 'If an account exists for that address, a reset link is on its way.')
  }

  function sendLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!linkEmail.trim()) {
      onError(Object.assign(new Error('No email'), { code: 'auth/missing-email' }))
      return
    }
    void run(() => sendSignInLink(linkEmail.trim()), 'Check your email. Open the sign-in link in this same browser.')
  }

  const summary = Object.entries(errors) as [keyof Errors, string][]

  return (
    <div className="sign-in">
      <button type="button" className="google-button" onClick={() => { if (!busy) void run(signInWithGoogle) }} aria-disabled={busy || undefined}>
        <GoogleIcon />
        <span>Continue with Google</span>
      </button>

      <p className="sign-in-or">or use an email address</p>

      {summary.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="error-summary">
          <h3>There’s a problem</h3>
          <ul>
            {summary.map(([field, msg]) => (
              <li key={field}>
                <a href={`#${id}-${field}`}>{msg}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={submit} className="sign-in-form" noValidate>
        <input type="email" className="visually-hidden" tabIndex={-1} aria-hidden="true" readOnly autoComplete="username" value={email} />

        <div className={`field${errors.email ? ' has-error' : ''}`}>
          <label htmlFor={`${id}-email`}>Email address</label>
          <input
            ref={emailRef}
            id={`${id}-email`}
            type="email"
            autoComplete="username"
            inputMode="email"
            value={email}
            aria-invalid={errors.email ? 'true' : undefined}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errors.email && <p id={`${id}-email-error`} className="field-error">{errors.email}</p>}
        </div>

        <div className={`field${errors.password ? ' has-error' : ''}`}>
          <label htmlFor={`${id}-password`}>Password</label>
          {mode === 'create' && <p id={`${id}-password-hint`} className="field-hint">Must be at least {MIN_PASSWORD} characters to create an account.</p>}
          <div className="password-row">
            <input
              ref={passwordRef}
              id={`${id}-password`}
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={password}
              aria-invalid={errors.password ? 'true' : undefined}
              aria-describedby={[mode === 'create' ? `${id}-password-hint` : '', errors.password ? `${id}-password-error` : ''].filter(Boolean).join(' ') || undefined}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="eye-toggle" aria-pressed={!showPassword} onClick={() => setShowPassword(!showPassword)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                {showPassword ? (
                  <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                ) : (
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                )}
              </svg>
              <span>{showPassword ? 'Hide' : 'Show'}</span>
            </button>
          </div>
          {errors.password && <p id={`${id}-password-error`} className="field-error">{errors.password}</p>}
        </div>

        <div className="row-actions">
          <button type="submit" className="primary" aria-disabled={busy || undefined}>
            {mode === 'create' ? 'Create account' : 'Sign in'}
          </button>
          <button type="button" className="secondary" onClick={() => setMode(mode === 'create' ? 'signin' : 'create')}>
            {mode === 'create' ? 'I already have an account' : 'Create an account'}
          </button>
          {mode === 'signin' && (
            <button type="button" className="link" onClick={forgotten}>
              I’ve forgotten my password
            </button>
          )}
        </div>
      </form>

      <details className="sign-in-link">
        <summary>Sign in without a password</summary>
        <form onSubmit={sendLink} className="sign-in-form">
          <div className="field">
            <label htmlFor={`${id}-link-email`}>Email address</label>
            <input
              id={`${id}-link-email`}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="secondary">Email me a sign-in link</button>
        </form>
      </details>

      <p role="status" aria-live="polite" className="sign-in-status">
        {busy ? 'Please wait' : status}
      </p>
    </div>
  )
}
