import './progress.css'
/**
 * Done message with a small black-and-white cat (PLAYBOOK section 22). Reuses the success message pattern (section 21),
 * so it fits the existing UI. Original drawing, so no licence applies.
 * The words (for example "Done! 14 files uploaded", no closing full stop) carry the meaning; the cat is decoration (aria-hidden).
 * The cat blinks now and then, and the global reduced-motion rule stops that.
 */
export function Done({ label = 'Done!' }: { label?: string }) {
  return (
    <div className="kit-done" role="status">
      <svg className="kit-cat" viewBox="0 0 96 96" width="48" height="48" aria-hidden="true" focusable="false">
        <g fill="#333" stroke="#333" strokeWidth="4" strokeLinejoin="round">
          <path d="M14 36 L16 10 L40 20 Z" />
          <path d="M82 36 L80 10 L56 20 Z" />
        </g>
        <rect x="8" y="16" width="80" height="74" rx="24" fill="#333" />
        <g fill="#fff">
          <ellipse className="kit-cat-eye" cx="33" cy="52" rx="4.5" ry="5.5" />
          <ellipse className="kit-cat-eye" cx="63" cy="52" rx="4.5" ry="5.5" />
          <path d="M43 61 H53 L48 67 Z" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        </g>
        <g fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
          <path d="M48 68 Q45 74 39 72" />
          <path d="M48 68 Q51 74 57 72" />
          <path d="M12 60 L28 63" /><path d="M12 70 L28 67" />
          <path d="M84 60 L68 63" /><path d="M84 70 L68 67" />
        </g>
      </svg>
      <p><strong>{label}</strong></p>
    </div>
  );
}
