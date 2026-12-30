// Small inline SVG icons. They are decorative (aria-hidden) because every
// button next to them already has a text label that screen readers read out.
// "currentColor" makes an icon take the colour of the text beside it.

import type { SVGProps } from 'react'

function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="icon"
      {...props}
    />
  )
}

export const ChevronLeft = () => (
  <Icon>
    <path d="M15 18l-6-6 6-6" />
  </Icon>
)
export const ChevronRight = () => (
  <Icon>
    <path d="M9 18l6-6-6-6" />
  </Icon>
)
export const DownloadIcon = () => (
  <Icon>
    <path d="M12 3v12m0 0l-5-5m5 5l5-5M4 20h16" />
  </Icon>
)
export const EyeIcon = () => (
  <Icon>
    <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
)

export const ResetIcon = () => (
  <Icon>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
)
export const TrashIcon = () => (
  <Icon>
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5" />
  </Icon>
)

// Greyscale: a coloured circle, an arrow, then the same circle in grey.
// Decorative: the bullet beside it says what it means.
export function GreyscaleIcon() {
  return (
    <svg className="grey-icon" width="64" height="32" viewBox="0 0 64 32" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="grey-colour"><circle cx="13" cy="16" r="12" /></clipPath>
        <clipPath id="grey-mono"><circle cx="51" cy="16" r="12" /></clipPath>
      </defs>
      <g clipPath="url(#grey-colour)">
        <rect x="0" y="0" width="26" height="10" fill="#970c64" />
        <rect x="0" y="10" width="26" height="12" fill="#1f7a8c" />
        <rect x="0" y="22" width="26" height="10" fill="#f2b705" />
      </g>
      <circle cx="13" cy="16" r="12" fill="none" stroke="#000" strokeWidth="1.5" />
      <path d="M27 16 H35 M31 12 L35 16 L31 20" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g clipPath="url(#grey-mono)">
        <rect x="39" y="0" width="26" height="10" fill="#4d4d4d" />
        <rect x="39" y="10" width="26" height="12" fill="#9a9a9a" />
        <rect x="39" y="22" width="26" height="10" fill="#d0d0d0" />
      </g>
      <circle cx="51" cy="16" r="12" fill="none" stroke="#000" strokeWidth="1.5" />
    </svg>
  )
}

export const NoDifferenceIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12h8" />
  </Icon>
)
