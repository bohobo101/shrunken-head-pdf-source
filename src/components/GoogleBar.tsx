import type { Account } from '../google/auth'
import { SignInForm } from './SignInForm'

interface Props {
  driveEnabled: boolean
  account: Account | null | undefined
  busy: boolean
  openWithCount: number
  /** The page was opened from Drive's "Open with" menu, so no app sign-in is needed. */
  fromDriveMenu: boolean
  /** The person asked for the sign-in form, to send feedback. */
  showSignIn: boolean
  onError: (e: unknown) => void
  onSignOut: () => void
  onAddFromDrive: () => void
  onOpenWith: () => void
}

// Sign in, and add PDFs from Google Drive. Local files still work without signing in.
export function GoogleBar({ driveEnabled, account, busy, openWithCount, fromDriveMenu, showSignIn, onError, onSignOut, onAddFromDrive, onOpenWith }: Props) {
  if (account === undefined && !fromDriveMenu) return null // still checking whether someone is signed in
  return (
    <section className="google-bar account-bar" id="sign-in" aria-label="Sign in and Google Drive™">
      {account || fromDriveMenu ? (
        <>
          {account && (
            <p>
              Signed in as <strong>{account.email ?? account.name ?? 'your Google account'}</strong>
            </p>
          )}
          <div className="row-actions">
            {driveEnabled && openWithCount > 0 && (
              <button type="button" className="primary" onClick={busy ? undefined : onOpenWith} aria-disabled={busy || undefined}>
                Open the {openWithCount} PDF{openWithCount === 1 ? '' : 's'} you chose in Drive
              </button>
            )}
            {driveEnabled && (
              <button type="button" className={openWithCount > 0 ? 'secondary' : 'primary'} onClick={busy ? undefined : onAddFromDrive} aria-disabled={busy || undefined}>
                Add files from Google Drive™
              </button>
            )}
            {(account || openWithCount === 0) && (
              <button type="button" className="link" onClick={onSignOut}>
                Sign out
              </button>
            )}
          </div>
          {!account && showSignIn && <SignInForm onError={onError} />}
        </>
      ) : (
        <>
          <p>You can compress PDFs without signing in. {driveEnabled ? 'Sign in to your Google Drive™ to compress files stored in there. ' : ''}Sign in to send feedback.</p>
          <SignInForm onError={onError} />
        </>
      )}
    </section>
  )
}
