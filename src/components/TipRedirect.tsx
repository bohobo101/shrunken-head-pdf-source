import { useEffect } from 'react'
import { kofiUrl, REDIRECT_DELAY_MS, type TipSpot } from '../config'

// The page behind /tip/<spot>. Forwards to Ko-fi after a short pause so Cloudflare counts the visit (kit PLAYBOOK 5.10).
// Wording is a SUGGESTION until B3x approves it.
export function TipRedirect({ spot }: { spot: TipSpot }) {
  const href = kofiUrl(spot)
  useEffect(() => {
    document.title = 'Ko-fi'
    const id = window.setTimeout(() => location.replace(href), REDIRECT_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [href])
  return (
    <main className="tip-redirect" id="main">
      <h1 tabIndex={-1}>Taking you to Ko-fi.</h1>
      <p><a className="support-link" href={href}>Open Ko-fi</a></p>
    </main>
  )
}
