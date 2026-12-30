import { useEffect } from 'react'
import { tipUrl } from '../config'
import { markAsked, markClicked, markDonated } from '../usage'

interface Props {
  onDone: () => void
}

// The Ko-fi card, shown on the success screen only (rules in usage.ts). Never a pop-up, never takes focus.
export function SupportCard({ onDone }: Props) {
  useEffect(() => {
    markAsked()
  }, [])
  return (
    <div className="support-ask" role="region" aria-labelledby="support-heading">
      <div className="support-head">
        <img className="support-photo" src="/images/bex-avatar.jpg" alt="Becks, who makes this app" width="48" height="48" />
        <div className="support-text">
          <h4 id="support-heading">I hope you’re finding this app useful</h4>
          <p>Hey there, I’m Becks. This app is free with no ads, so if you like it, a £3 tip helps Becks cover the running costs. <span aria-hidden="true">❤</span></p>
        </div>
      </div>
      <p className="support-actions">
        <a
          className="support-link support-cta"
          href={tipUrl('card')}
          target="_blank"
          rel="noopener"
          onClick={() => {
            markClicked()
            onDone()
          }}
        >
          <span aria-hidden="true">☕</span> Treat Becks to a cup of tea
          <span aria-hidden="true"> ↗</span>
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        <button type="button" className="link-button" onClick={onDone}>
          <span aria-hidden="true">😔</span> I can’t afford it right now
        </button>
        <button
          type="button"
          className="link-button"
          onClick={() => {
            markDonated()
            onDone()
          }}
        >
          <span aria-hidden="true">😇</span> I’ve already donated
        </button>
      </p>
    </div>
  )
}
