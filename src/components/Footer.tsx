import { ReadMore } from '../kit/ReadMore'
import { APP_NAME, SOURCE_URL, TIP_URL } from '../config'
import { markClicked } from '../usage'
import { STANDARD } from '../kit/standard'

/** Wavy edge for the tip box (PLAYBOOK 5.10). */
const WAVE = 'M0 7Q24 0 49 7T98 7T147 7T196 7T245 7T294 7T343 7T390 7V14H0Z'

// Small grey print, with the licence lines grouped in one place.
export function Footer({ feedback = false }: { feedback?: boolean }) {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && (navigator as unknown as { standalone?: boolean }).standalone !== true
  return (
    <>
      <div className="footer-kofi">
        <div className="footer-tip">
          <svg className="footer-wave top" viewBox="0 0 390 14" preserveAspectRatio="none" aria-hidden="true"><path d={WAVE} /></svg>
          <p className="footer-hearts" aria-hidden="true">♥ ♥ ♥</p>
          <div className="footer-tip-body">
            <img src="/images/bex-avatar.jpg" alt="Becks" width={64} height={64} className="footer-avatar" />
            <div>
              <h2 className="footer-tip-h">Boost your good karma by leaving a tip</h2>
              <p>Please help Becks keep this app free for everyone by leaving a tip.</p>
            </div>
          </div>
          <a className="footer-tip-btn" href={TIP_URL} target="_blank" rel="noopener" onClick={markClicked}>
            <span aria-hidden="true">☕</span> Leave a tip<span aria-hidden="true"> ↗</span><span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <svg className="footer-wave bottom" viewBox="0 0 390 14" preserveAspectRatio="none" aria-hidden="true"><path d={WAVE} /></svg>
        </div>
      </div>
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
      </ReadMore>
      {ios && <p>{STANDARD.iosHint}</p>}
      <p className="footer-row"><a href="/privacy/">{STANDARD.links.privacy}</a> <span aria-hidden="true">·</span> <a href="/terms/">{STANDARD.links.terms}</a></p>
      <p className="footer-licence footer-row"><svg className="footer-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {APP_NAME} is free software under the{' '}
        <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">GNU AGPL-3.0</a> licence.{' '}
        <a href={SOURCE_URL} target="_blank" rel="noreferrer">Read the source code</a>.
      </p>
    </footer>
    </>
  )
}
