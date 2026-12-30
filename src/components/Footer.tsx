import { ReadMore } from '../kit/ReadMore'
import TipBox from '../kit-shared/components/TipBox'
import { APP_NAME, SOURCE_URL } from '../config'
import { STANDARD } from '../kit/standard'

// Small grey print, with the licence lines grouped in one place.
export function Footer({ feedback = false }: { feedback?: boolean }) {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && (navigator as unknown as { standalone?: boolean }).standalone !== true
  return (
    <>
      <TipBox photoSrc="/images/bex-avatar.jpg" />
      <footer className="footer footer-card">
      {feedback && <p className="footer-row"><svg className="footer-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><a href="#feedback">{STANDARD.links.feedback}</a></p>}
      <ReadMore lines={2}>
        <p className="footer-heading">Footer</p>
        <p>
          Faces in messages: Fluent Emoji by Microsoft, MIT licence.
        </p>
        <p>
          Compression by Ghostscript, Copyright © 2025 Artifex Software, Inc. PDF preview by pdf.js (Apache-2.0).
        </p>
        {ios && <p>{STANDARD.iosHint}</p>}
        <p className="footer-row"><a href="/privacy/">{STANDARD.links.privacy}</a> <span aria-hidden="true">·</span> <a href="/terms/">{STANDARD.links.terms}</a></p>
        <p className="footer-licence footer-row"><svg className="footer-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {APP_NAME} is free software under the{' '}
          <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">GNU AGPL-3.0</a> licence.{' '}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">Read the source code</a>.
        </p>
      </ReadMore>
    </footer>
    </>
  )
}
