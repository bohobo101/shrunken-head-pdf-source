// The compression icon: the mascot sits on a pile of pages.
// Least compression = a tall, fat bundle. Maximum = squashed nearly flat.
// The height of the pile is the whole message, so it works without colour.
// It is decorative (aria-hidden): the level's name is always written beside it.

import type { LevelId } from '../compress/levels'

const PAGES: Record<LevelId, number> = { maximum: 2, medium: 4, least: 7 }
const INK = '#2a0a1f'
const SKIN = '#b9cba6'
const PLUSH = '#ecdcc0'
const PRIMARY = '#970c64'

export function Squash({ level, size = 76 }: { level: LevelId; size?: number }) {
  const pages = PAGES[level]
  const pageH = 4
  const base = 62
  const top = base - pages * pageH // y of the top page
  const squashed = level === 'maximum'
  return (
    <svg
      className="squash"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {/* The pile: each page a little off-centre, like a real bundle */}
      {Array.from({ length: pages }, (_, i) => {
        const y = base - (i + 1) * pageH
        const nudge = [0, 1.2, -1, 0.8, -0.6, 1, -0.8][i % 7]
        return (
          <rect
            key={i}
            x={9 + nudge}
            y={y}
            width={46}
            height={pageH}
            rx="1.2"
            fill={i % 2 ? '#f1eff3' : '#ffffff'}
            stroke={INK}
            strokeWidth="1.4"
          />
        )
      })}

      {/* Least compression: the bundle is tied up with string */}
      {level === 'least' && (
        <g stroke={PRIMARY} strokeWidth="2.4">
          <path d={`M17 ${top}V${base}`} />
          <path d={`M47 ${top}V${base}`} />
        </g>
      )}

      {/* Maximum compression: arrows press down on it */}
      {level === 'maximum' && (
        <g stroke={PRIMARY} strokeWidth="3" fill="none">
          {[12, 32, 52].map((x) => (
            <path key={x} d={`M${x} 5V${x === 32 ? 21 : 27}m-4.500 -4.500l4.500 4.500 4.500 -4.500`} />
          ))}
        </g>
      )}

      {/* Legs stick out along the top of the pile */}
      <g stroke={INK} strokeWidth="1.6">
        <path d={`M28 ${top - 3}L15 ${top - 4.5}`} strokeWidth="6.4" />
        <path d={`M36 ${top - 3}L49 ${top - 4.5}`} strokeWidth="6.4" />
      </g>
      <g stroke={PRIMARY} strokeWidth="4">
        <path d={`M28 ${top - 3}L15 ${top - 4.5}`} />
        <path d={`M36 ${top - 3}L49 ${top - 4.5}`} />
      </g>
      <circle cx="13.5" cy={top - 4.6} r="3.4" fill={PLUSH} stroke={INK} strokeWidth="1.4" />
      <circle cx="50.5" cy={top - 4.6} r="3.4" fill={PLUSH} stroke={INK} strokeWidth="1.4" />

      {/* Body: striped pyjamas, a bit squashed (wider and shorter) at maximum */}
      <rect x="23" y={top - (squashed ? 10 : 13)} width="18" height={squashed ? 10 : 13} rx="4" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <g stroke={PRIMARY} strokeWidth="2.2">
        <path d={`M24.5 ${top - (squashed ? 7.5 : 10)}h15`} />
        <path d={`M24.5 ${top - (squashed ? 4 : 5.5)}h15`} />
      </g>

      {/* Arms push down on the pile */}
      <g stroke={INK} strokeWidth="1.6">
        <path d={`M24 ${top - (squashed ? 8 : 11)}L19 ${top - 1}`} strokeWidth="5.6" />
        <path d={`M40 ${top - (squashed ? 8 : 11)}L45 ${top - 1}`} strokeWidth="5.6" />
      </g>
      <g stroke={PRIMARY} strokeWidth="3.2">
        <path d={`M24 ${top - (squashed ? 8 : 11)}L19 ${top - 1}`} />
        <path d={`M40 ${top - (squashed ? 8 : 11)}L45 ${top - 1}`} />
      </g>

      {/* Head */}
      {(() => {
        const cy = top - (squashed ? 16.5 : 20)
        return (
          <g>
            <path
              d={`M24.5 ${cy - 4}c-1.5-3 -1.5-5 -.5-7 1.5 1 2.500 1.500 3.500 1.200.500-2 1.500-3.200 3-4 .500 1.500 1.500 2.500 2.500 2.500 1-1.500 2.200-2.200 3.500-2.500 0 1.500.800 2.500 2 3 1.200 0 1.800.500 2.200 1.200-1.500.500-2.200 1.500-2.200 3z`}
              fill={INK}
              stroke="none"
            />
            <ellipse cx="32" cy={cy} rx="7.500" ry="8" fill={SKIN} stroke={INK} strokeWidth="1.600" />
            <g stroke={INK} strokeWidth="1.400" fill="none">
              <path d={`M27.500 ${cy - 2.500}l2.500 2.500M30 ${cy - 2.500}l-2.500 2.500`} />
              <path d={`M34 ${cy - 2.500}l2.500 2.500M36.500 ${cy - 2.500}l-2.500 2.500`} />
              <path d={`M28.500 ${cy + 3.500}q3.500 2.500 7 0`} />
            </g>
          </g>
        )
      })()}
    </svg>
  )
}
