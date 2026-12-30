import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './readmore.css'

/**
 * Long text that fades out at the bottom to show there is more, with "Show more" and "Show less" controls (PLAYBOOK section 19).
 * All the text stays in the page, so screen readers read it whatever the state. If the text is short enough, no fade and no button.
 * `lines` is how many lines show while collapsed.
 */
export function ReadMore({ children, lines = 4 }: { children: ReactNode; lines?: number }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > el.clientHeight + 1 || open);
  }, [children, lines, open]);
  const clamped = long && !open;
  return (
    <div className="kit-readmore">
      <div
        id={id}
        ref={ref}
        className={`kit-readmore-body${clamped ? ' kit-readmore-clamped' : ''}`}
        style={clamped || !long ? { maxHeight: `${lines * 1.5}em` } : undefined}
      >
        {children}
      </div>
      {long && (
        <button type="button" className="link-button kit-readmore-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Show more'}
          <svg className={`kit-readmore-chevron${open ? ' up' : ''}`} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
    </div>
  );
}
