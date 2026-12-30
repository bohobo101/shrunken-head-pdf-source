import { useId } from 'react'

// The mascot: a floppy rag doll sitting down, seen from the waist up.
// It wears aubergine-striped pyjamas and has a small shrunken head with
// stitched cross eyes. Inline SVG so we can size it from code. It is
// decorative (aria-hidden) because the app name sits right beside it.

const INK = '#2a0a1f'
const PLUM = '#970c64'
const CLOTH = '#ecdcc0'
const SKIN = '#b9cba6'

function Stripes({ x, y, w, h, gap = 8 }: { x: number; y: number; w: number; h: number; gap?: number }) {
  const rows = []
  for (let sy = y + gap / 2; sy < y + h; sy += gap) {
    rows.push(<rect key={sy} x={x} y={sy} width={w} height={gap / 2} fill={PLUM} />)
  }
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#fff" />
      {rows}
    </>
  )
}

export function Logo({ height = 104 }: { height?: number }) {
  // Each copy of the SVG needs unique ids for its clip paths.
  const id = useId().replace(/:/g, '')
  const body = 'M30 120 L34 66 Q36 52 52 50 H88 Q104 52 106 66 L110 120 Z'
  const armL = 'M36 60 Q22 66 20 92 Q19 104 26 106 Q33 106 34 94 L40 72 Z'
  const armR = 'M104 60 Q118 66 120 92 Q121 104 114 106 Q107 106 106 94 L100 72 Z'
  return (
    <svg
      height={height}
      width={(height * 140) / 126}
      viewBox="0 -2 140 126"
      aria-hidden="true"
      focusable="false"
      className="logo"
    >
      <defs>
        <clipPath id={`body-${id}`}>
          <path d={body} />
        </clipPath>
        <clipPath id={`armL-${id}`}>
          <path d={armL} />
        </clipPath>
        <clipPath id={`armR-${id}`}>
          <path d={armR} />
        </clipPath>
        <clipPath id={`crop-${id}`}>
          <rect x="0" y="0" width="140" height="124" rx="0" />
        </clipPath>
      </defs>

      <g clipPath={`url(#crop-${id})`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        {/* Pyjama top, cropped at the waist */}
        <g stroke="none" clipPath={`url(#body-${id})`}>
          <Stripes x={20} y={48} w={100} h={76} />
        </g>
        <path d={body} fill="none" />
        {/* Collar and buttons */}
        <path d="M54 50 L70 64 L86 50" fill="#fff" />
        <g fill={CLOTH} strokeWidth="1.4">
          <circle cx="70" cy="78" r="3.4" />
          <circle cx="70" cy="94" r="3.4" />
          <circle cx="70" cy="110" r="3.4" />
        </g>
        {/* Floppy arms resting by its sides, with stitched cloth hands */}
        <g stroke="none" clipPath={`url(#armL-${id})`}>
          <Stripes x={14} y={56} w={30} h={52} gap={7} />
        </g>
        <path d={armL} fill="none" />
        <g stroke="none" clipPath={`url(#armR-${id})`}>
          <Stripes x={96} y={56} w={30} h={52} gap={7} />
        </g>
        <path d={armR} fill="none" />
        <circle cx="25" cy="108" r="7.5" fill={CLOTH} />
        <circle cx="115" cy="108" r="7.5" fill={CLOTH} />
        <path d="M22 106l6 5M28 106l-6 5M112 106l6 5M118 106l-6 5" strokeWidth="1.3" />
        {/* Patch on the chest */}
        <rect x="80" y="84" width="14" height="12" rx="2" fill={CLOTH} transform="rotate(-8 87 90)" strokeWidth="1.3" strokeDasharray="2 1.6" />
        {/* Stitched neck */}
        <path d="M64 42h12v10H64z" fill={SKIN} />
        <path d="M64 47h12" strokeWidth="1.1" strokeDasharray="2 1.5" />

        {/* Small shrunken head, tilted to one side */}
        <g transform="rotate(-9 70 28)">
          <path
            d="M56 18c-4-3-6-9-4-14 3 2 5 3 7 2 0-4 3-7 6-8 1 3 3 4 5 4 2-3 5-4 8-3-1 3 1 5 3 6 3-1 6 0 7 2-2 2-2 4 0 6-4 2-8 3-12 1z"
            fill={INK}
            stroke="none"
          />
          <path
            d="M58 22c0-7 5-11 12-11s12 4 12 11c0 5-2 8-3 11-1 5-4 9-9 9s-8-4-9-9c-1-3-3-6-3-11z"
            fill={SKIN}
            strokeWidth="2"
          />
          {/* Wrinkles */}
          <path d="M63 16q3-1.5 6 0M71 15.5q3-1.5 6 0" strokeWidth="1" fill="none" />
          {/* Cross-stitch eyes */}
          <path d="M62.5 21.5l5 5M67.5 21.5l-5 5M72.5 21.5l5 5M77.5 21.5l-5 5" strokeWidth="1.9" fill="none" />
          {/* Sewn-shut mouth */}
          <path d="M64.5 34.5q5.5 2.5 11 0" strokeWidth="1.5" fill="none" />
          <path d="M66.5 32.8v3.6M70 33.6v3.6M73.5 32.8v3.6" strokeWidth="1.1" />
          {/* Tiny ears */}
          <path d="M58 24q-3 1-2 5 1 2 3 1M82 24q3 1 2 5-1 2-3 1" fill={SKIN} strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  )
}
