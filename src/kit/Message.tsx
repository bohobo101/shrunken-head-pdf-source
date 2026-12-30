import type { ReactNode } from 'react'
import { Face } from './Face'
import './message.css'

/**
 * Failure message (PLAYBOOK section 21). Never colour alone: a friendly face, a bold "Oops!" and plain words
 * that say what happened and what to do. The face is decoration (empty alt). role="alert" is read out at once.
 */
export function ErrorMessage({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <div className={`kit-message kit-message-error ${className}`.trim()} role="alert" id={id}>
      <Face name="sad" className="kit-message-icon" />
      <p>
        <strong>Oops!</strong> {children}
      </p>
    </div>
  )
}
