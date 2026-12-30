import { useLayoutEffect, useRef, useState } from 'react';
import './progress.css'
import { percent } from './progress';
import { Done } from './Done';

/**
 * Progress for anything running in the background (PLAYBOOK section 22).
 * Say what is happening in bold, then the calm line. Paw prints are decoration (aria-hidden).
 * With done and total: a winding path fills as the job runs and paw prints appear along it (real progress).
 * At 100 per cent the whole thing is replaced by the Done banner (doneLabel, e.g. doneDetail('uploaded', 14, 'file')) and cat silhouette.
 * Without them: paw prints appear one by one in a slow loop. A visually hidden native progress element carries the value for screen readers.
 */
type Props = { detail: string; doneLabel?: string; done?: number; total?: number; calm?: string; id?: string };
const PAWS = [0, 1, 2, 3, 4, 5, 6];
/** Centre of each paw sits this far from the path line: half the 8px line, half the 24px paw, plus a 2px gap. */
const PAW_GAP = 16;
const PATH = 'M12 64 C70 64 60 20 120 20 S170 64 228 64 S270 20 308 20';

function PawShape() {
  return (
    <>
      <path d="M12 11.5c-4.6 0-6.6 4.6-5.2 7.4 1.2 2.4 3.4 1.4 5.2 1.4s4 1 5.2-1.4c1.4-2.8-.6-7.4-5.2-7.4z" fill="currentColor" /><ellipse cx="4.2" cy="9.6" rx="2" ry="2.8" transform="rotate(-22 4.2 9.6)" fill="currentColor" /><ellipse cx="9" cy="4.6" rx="2" ry="2.8" transform="rotate(-6 9 4.6)" fill="currentColor" /><ellipse cx="15" cy="4.6" rx="2" ry="2.8" transform="rotate(6 15 4.6)" fill="currentColor" /><ellipse cx="19.8" cy="9.6" rx="2" ry="2.8" transform="rotate(22 19.8 9.6)" fill="currentColor" />
    </>
  );
}

type Spot = { x: number; y: number; deg: number };

function WindingPath({ pct }: { pct: number }) {
  const ref = useRef<SVGPathElement>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const len = el.getTotalLength();
    setSpots(PAWS.map((i) => {
      const at = ((i + 0.5) / PAWS.length) * len;
      const a = el.getPointAtLength(at), b = el.getPointAtLength(Math.min(len, at + 1));
      return { x: a.x, y: a.y, deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
    }));
  }, []);
  return (
    <svg className="kit-path" viewBox="0 -10 320 110" aria-hidden="true" focusable="false">
      <path ref={ref} className="kit-path-track" d={PATH} pathLength={100} />
      <path className="kit-path-fill" d={PATH} pathLength={100} strokeDasharray={`${pct} 100`} />
      {spots.map((s, i) => (
        <g key={i} className="kit-paw" data-on={String(pct >= ((i + 1) / PAWS.length) * 100)} transform={`translate(${s.x} ${s.y}) rotate(${s.deg + 90}) translate(${i % 2 ? PAW_GAP - 12 : -PAW_GAP - 12} -12)`}>
          <PawShape />
        </g>
      ))}
    </svg>
  );
}

export function Progress({ detail, doneLabel, done, total, calm = 'Breathe, hydrate, have a little wiggle.', id }: Props) {
  const pct = done !== undefined && total !== undefined ? percent(done, total) : undefined;
  if (pct === 100) return <Done label={doneLabel} />;
  return (
    <div className="kit-progress" role="status" aria-live="polite" id={id}>
      <p><strong>{detail}</strong></p>
      <p>{calm}</p>
      {pct !== undefined ? (
        <>
          <progress className="visually-hidden" max={100} value={pct} aria-label={detail} />
          <WindingPath pct={pct} />
          <span className="kit-progress-num">{pct}%</span>
        </>
      ) : (
        <span className="kit-paws" aria-hidden="true">
          {PAWS.map((i) => (
            <svg key={i} className="kit-paw" data-side={i % 2 ? 'low' : 'high'} viewBox="0 0 24 24" width="24" height="24" focusable="false">
              <PawShape />
            </svg>
          ))}
        </span>
      )}
    </div>
  );
}
