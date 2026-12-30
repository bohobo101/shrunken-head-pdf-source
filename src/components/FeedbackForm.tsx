import { useEffect, useId, useRef, useState } from 'react'
import type { Account } from '../google/auth'
import { shrinkImage, submitFeedback } from '../google/feedback'
import { explainGoogleError } from '../google/explainError'
import { STANDARD } from '../kit/standard'

const MAX_CHARS = 2000
const MAX_IMAGES = 3

interface Props {
  account: Account | null | undefined
}

// A collapsible panel. Uses the browser's built-in <details>, so the keyboard and screen readers work without extra code.
// Only signed-in people can send, to stop spam. Signed-out visitors are sent up to the sign-in section.
export function FeedbackForm({ account }: Props) {
  const id = useId()
  const panel = useRef<HTMLDetailsElement>(null)
  // The Menu and footer link to #feedback: open the panel when that is the address.
  useEffect(() => {
    const open = () => { if (location.hash === '#feedback' && panel.current) { panel.current.open = true; panel.current.scrollIntoView() } }
    open(); window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])
  const [kind, setKind] = useState<'fix' | 'nice'>('fix')
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const summary = useRef<HTMLDivElement>(null)
  const [sent, setSent] = useState(false)
  // Feedback needs the network: show the offline notice rather than a form that cannot send (PLAYBOOK 5.15).
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false)
    window.addEventListener('online', up); window.addEventListener('offline', down)
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down) }
  }, [])
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)

  if (account === undefined) return null // still checking whether someone is signed in

  function onPick(list: FileList | null) {
    if (!list) return
    const picked = Array.from(list).filter((f) => f.type.startsWith('image/'))
    const room = MAX_IMAGES - images.length
    const kept = picked.slice(0, Math.max(room, 0))
    setImages([...images, ...kept])
    setSent(false)
    setNote(
      picked.length !== Array.from(list).length
        ? 'Only pictures can be added. Screen recordings aren’t supported yet.'
        : picked.length > room
          ? `You can add up to ${MAX_IMAGES} screenshots. Some weren’t added.`
          : '',
    )
  }

  function removeImage(index: number) {
    setImages(images.filter((_, i) => i !== index))
    setNote('')
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!account || busyRef.current) return
    if (message.trim().length === 0) {
      setSent(false)
      setError('Enter your feedback')
      setTimeout(() => summary.current?.focus(), 0)
      return
    }
    setError('')
    busyRef.current = true
    setBusy(true)
    setNote('')
    setSent(false)
    try {
      const pictures = await Promise.all(images.map(shrinkImage))
      await submitFeedback({ kind, message: message.trim(), images: pictures, uid: account.uid, email: account.email })
      setMessage('')
      setImages([])
      setSent(true)
    } catch (err) {
      setError(`Your message couldn’t be sent. Check your connection and try again. (${explainGoogleError(err)})`)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const left = MAX_CHARS - message.length

  return (
    <details className="feedback" id="feedback" ref={panel}>
      <summary><span>Feedback</span></summary>
      {!online ? (
        <div className="feedback-body" role="status">
          <h3>{STANDARD.offline.title}</h3>
          <p>{STANDARD.offline.body}</p>
          <p>
            <button type="button" className="primary big" onClick={() => window.location.reload()}>{STANDARD.offline.action}</button>
          </p>
        </div>
      ) : account === null ? (
        <div className="feedback-body">
          <p>This app is built and maintained by one little human bean. If you spot a bug, tell us all about it and we will try to squish it.</p>
          <p>And if you have something nice to say, we love a compliment too.</p>
          <p>Please sign in to send a message, so we know who to thank or reply to.</p>
          <a className="button" href="#sign-in">Sign in</a>
        </div>
      ) : (
        <form onSubmit={send} className="feedback-body">
          <p>This app is built and maintained by one little human bean. If you spot a bug, tell us all about it and we will try to squish it.</p>
          <p>And if you have something nice to say, we love a compliment too.</p>

          <fieldset className="feedback-kind">
            <legend>What would you like to tell us?</legend>
            <label>
              <input type="radio" name={`${id}-kind`} value="fix" checked={kind === 'fix'} onChange={() => setKind('fix')} />
              <span>Something to fix</span>
            </label>
            <label>
              <input type="radio" name={`${id}-kind`} value="nice" checked={kind === 'nice'} onChange={() => setKind('nice')} />
              <span>Something nice</span>
            </label>
          </fieldset>

          {error && (
            <div className="error-summary" ref={summary} tabIndex={-1} role="alert">
              <h3>There’s a problem</h3>
              <ul>
                <li><a href={`#${id}-msg`}>{error}</a></li>
              </ul>
            </div>
          )}
          <label htmlFor={`${id}-msg`} className="feedback-label">Your message</label>
          <p id={`${id}-hint`} className="feedback-hint">
            {kind === 'fix' ? 'What happened, and what did you expect?' : 'What did you enjoy?'}
          </p>
          <textarea
            id={`${id}-msg`}
            rows={6}
            maxLength={MAX_CHARS}
            value={message}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint ${id}-count`}
            onChange={(e) => setMessage(e.target.value)}
          />
          <p id={`${id}-count`} className="feedback-count">
            {message.length} of {MAX_CHARS} characters
          </p>

          <fieldset className="feedback-images">
            <legend>Screenshots (optional)</legend>
            <p>Up to {MAX_IMAGES}. We can’t take screen recordings yet, so a screenshot and a few words work best.</p>
            <input
              ref={fileInput}
              id={`${id}-file`}
              type="file"
              accept="image/*"
              multiple
              className="visually-hidden"
              onChange={(e) => {
                onPick(e.target.files)
                e.target.value = ''
              }}
            />
            <label htmlFor={`${id}-file`} className="button-like secondary-look">
              Add a screenshot
            </label>
            {images.length > 0 && (
              <ul className="feedback-list">
                {images.map((f, i) => (
                  <li key={`${f.name}-${i}`}>
                    <span>{f.name}</span>{' '}
                    <button type="button" className="link" onClick={() => removeImage(i)}>
                      Remove {f.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          {note && <p role="alert" className="feedback-note">{note}</p>}
          {left < 0 && <p role="alert">Please shorten your message.</p>}
          {busy && <p role="status" className="feedback-note">Sending, please wait</p>}
          {sent && <p role="status" className="feedback-note"><span aria-hidden="true">👍</span> Thank you. Your message has been sent.</p>}

          <button type="submit" className="primary big" aria-disabled={busy || undefined}>Send</button>
        </form>
      )}
    </details>
  )
}
