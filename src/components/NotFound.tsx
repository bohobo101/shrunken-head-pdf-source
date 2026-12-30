import { useEffect } from 'react'
import { APP_NAME } from '../config'
import { STANDARD, pageTitle } from '../kit/standard'

/** Standard 404 screen (kit PLAYBOOK section 5.15). Wording is a suggestion until B3x approves it. */
export function NotFound() {
  const t = STANDARD.notFound
  useEffect(() => { document.title = pageTitle(t.title, APP_NAME) }, [t.title])
  return (
    <main id="main" className="not-found">
      <h1 tabIndex={-1}>{t.title}</h1>
      <p>{t.body}</p>
      <p><a className="button" href="/">{t.action}</a></p>
    </main>
  )
}
