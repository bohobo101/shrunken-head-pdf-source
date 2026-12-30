import { FACES, type FaceName } from './faces'

/** Decorative face (Microsoft Fluent Emoji, MIT, PLAYBOOK section 5.4). Always an empty alt: the words carry the meaning. */
export function Face({ name, size = 48, className = '' }: { name: FaceName; size?: number; className?: string }) {
  return <img className={`kit-face ${className}`.trim()} src={FACES[name]} width={size} height={size} alt="" />
}
