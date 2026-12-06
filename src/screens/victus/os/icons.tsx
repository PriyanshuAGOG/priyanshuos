/**
 * Original icon set for the laptop OS. Drawn for THE DESK in a modern
 * desktop-OS style; no Microsoft (or other vendor) artwork is used.
 */
import type { ReactNode } from 'react';

export type IconName =
  | 'start'
  | 'search'
  | 'folder'
  | 'browser'
  | 'terminal'
  | 'notepad'
  | 'settings'
  | 'photos'
  | 'calculator'
  | 'mail'
  | 'recycle'
  | 'domtu'
  | 'person'
  | 'flask'
  | 'moon'
  | 'shipit'
  | 'climb'
  | 'lightsout'
  | 'mines'
  | 'wifi'
  | 'volume'
  | 'mute'
  | 'plug'
  | 'bell'
  | 'power'
  | 'lock'
  | 'restart'
  | 'file'
  | 'image'
  | 'link'
  | 'lighting'
  | 'chevron'
  | 'sun'
  | 'chat'
  | 'play'
  | 'clock'
  | 'pen'
  | 'briefcase'
  | 'grid'
  | 'back'
  | 'home'
  | 'recents'
  | 'fingerprint'
  | 'phone'
  | 'monitor'
  | 'paint'
  | 'gauge'
  | 'widgets'
  | 'taskview'
  | 'gamepad'
  | 'sunsetvi';

const G = ({ id, a, b }: { id: string; a: string; b: string }) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor={a} />
    <stop offset="1" stopColor={b} />
  </linearGradient>
);

const ICONS: Record<IconName, ReactNode> = {
  start: (
    <>
      <defs>
        <G id="g-start" a="#ffffff" b="#9a9a9a" />
      </defs>
      <rect x="3" y="3" width="26" height="26" rx="8" fill="url(#g-start)" />
      <path d="M12 23V9h6.2a4.6 4.6 0 0 1 0 9.2H12" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  search: (
    <>
      <circle cx="14" cy="14" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M19.5 19.5 26 26" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  folder: (
    <>
      <defs>
        <G id="g-fold" a="#ffd969" b="#f2a93b" />
        <G id="g-fold2" a="#ffe79a" b="#ffc24a" />
      </defs>
      <path d="M3 8a3 3 0 0 1 3-3h6.5l3 3H26a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="url(#g-fold)" />
      <path d="M3 12h26v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="url(#g-fold2)" />
    </>
  ),
  browser: (
    <>
      <defs>
        <G id="g-br" a="#5fe3ff" b="#2f62ff" />
      </defs>
      <circle cx="16" cy="16" r="13" fill="url(#g-br)" />
      <ellipse cx="16" cy="16" rx="5.5" ry="13" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".85" />
      <path d="M3.5 12h25M3.5 20h25" stroke="#fff" strokeWidth="1.6" opacity=".85" />
    </>
  ),
  terminal: (
    <>
      <rect x="3" y="5" width="26" height="22" rx="4" fill="#1c1c1c" stroke="#555" />
      <path d="m9 12 5 4-5 4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 21h7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  notepad: (
    <>
      <rect x="6" y="3" width="20" height="26" rx="3" fill="#f4f4f4" />
      <rect x="6" y="3" width="20" height="6" rx="3" fill="#4aa8ff" />
      <path d="M10 14h12M10 18h12M10 22h8" stroke="#9a9a9a" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  settings: (
    <>
      <defs>
        <G id="g-set" a="#d9d9d9" b="#8a8a8a" />
      </defs>
      <path
        d="M16 3.5l2.4 2.2 3.2-.6 1.1 3.1 3.1 1.1-.6 3.2 2.2 2.4-2.2 2.4.6 3.2-3.1 1.1-1.1 3.1-3.2-.6L16 28.5l-2.4-2.2-3.2.6-1.1-3.1-3.1-1.1.6-3.2L4.6 16l2.2-2.4-.6-3.2 3.1-1.1 1.1-3.1 3.2.6z"
        fill="url(#g-set)"
      />
      <circle cx="16" cy="16" r="4.5" fill="#2b2b2b" />
    </>
  ),
  photos: (
    <>
      <defs>
        <G id="g-ph" a="#7fd0ff" b="#2b7bff" />
      </defs>
      <rect x="3" y="5" width="26" height="22" rx="5" fill="url(#g-ph)" />
      <circle cx="22" cy="11" r="2.6" fill="#fff6c0" />
      <path d="M3 23l8-8 6 6 4-3 8 7v-1a5 5 0 0 1-5 3H8a5 5 0 0 1-5-4z" fill="#fff" opacity=".9" />
    </>
  ),
  calculator: (
    <>
      <rect x="6" y="3" width="20" height="26" rx="4" fill="#2a2a2a" stroke="#555" />
      <rect x="9" y="6" width="14" height="6" rx="1.5" fill="#7fd0ff" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={9 + c * 5} y={15 + r * 4.4} width="3.6" height="3" rx="1" fill={c === 2 ? '#ffb347' : '#bbb'} />))}
    </>
  ),
  mail: (
    <>
      <defs>
        <G id="g-mail" a="#6fb6ff" b="#2a5bd7" />
      </defs>
      <rect x="3" y="7" width="26" height="18" rx="3.5" fill="url(#g-mail)" />
      <path d="m4 9 12 9 12-9" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  recycle: (
    <>
      <path d="M8 9h16l-1.6 17.2A3 3 0 0 1 19.4 29h-6.8a3 3 0 0 1-3-2.8z" fill="rgba(200,220,255,.35)" stroke="#cfe0ff" strokeWidth="1.4" />
      <rect x="6" y="6" width="20" height="3.5" rx="1.5" fill="#cfe0ff" />
      <path d="M13 13v12M16 13v12M19 13v12" stroke="#cfe0ff" strokeWidth="1.2" opacity=".8" />
    </>
  ),
  domtu: (
    <>
      <rect x="3" y="5" width="26" height="23" rx="8" fill="#fff" />
      <rect x="11" y="12" width="3" height="7" rx="1.5" fill="#111" />
      <rect x="18" y="12" width="3" height="7" rx="1.5" fill="#111" />
      <path d="M13 23q3 1.6 6 0" stroke="#111" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="16" cy="2.6" r="1.6" fill="#fff" />
    </>
  ),
  person: (
    <>
      <defs>
        <G id="g-per" a="#f2f2f2" b="#9b9b9b" />
      </defs>
      <circle cx="16" cy="16" r="13" fill="url(#g-per)" />
      <circle cx="16" cy="13" r="5" fill="#333" />
      <path d="M7.5 25.5a9.5 9.5 0 0 1 17 0" fill="#333" />
    </>
  ),
  flask: (
    <>
      <path d="M12 3h8M13 3v8L6.5 24A3 3 0 0 0 9.2 28.5h13.6A3 3 0 0 0 25.5 24L19 11V3" fill="rgba(255,255,255,.12)" stroke="#e6e6e6" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 21h14l2.2 3.6A2.4 2.4 0 0 1 23 28H9a2.4 2.4 0 0 1-2.1-3.4z" fill="#7dffb2" />
    </>
  ),
  moon: <path d="M21 4a12 12 0 1 0 7 19A10 10 0 0 1 21 4z" fill="#f1e9d2" />,
  shipit: (
    <>
      <rect x="4" y="4" width="24" height="24" rx="6" fill="#111" stroke="#444" />
      <rect x="10" y="11" width="12" height="12" fill="#fff" />
      <path d="M16 11v12M10 16.5h12" stroke="#111" strokeWidth="2" />
      <path d="M6 26h20" stroke="#fff" strokeWidth="1.5" />
    </>
  ),
  climb: (
    <>
      <defs>
        <G id="g-cl" a="#ffb24a" b="#ff5a3c" />
      </defs>
      <rect x="4" y="4" width="24" height="24" rx="6" fill="url(#g-cl)" />
      <path d="M8 24l6-7 4 3 6-9" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 10h4v4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  lightsout: (
    <>
      <rect x="4" y="4" width="24" height="24" rx="6" fill="#0d1020" />
      <path d="M9 13l6 3-6 3z" fill="#ffe27a" />
      <path d="M15 16l12-7v14z" fill="#ffe27a" opacity=".35" />
      <circle cx="22" cy="10" r="1.2" fill="#fff" />
    </>
  ),
  mines: (
    <>
      <rect x="4" y="4" width="24" height="24" rx="6" fill="#d9d9d9" />
      <circle cx="16" cy="17" r="6" fill="#111" />
      <path d="M16 8v3M16 23v3M7 17h3M22 17h3M10 11l2 2M22 11l-2 2" stroke="#111" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="14" cy="15" r="1.4" fill="#fff" />
    </>
  ),
  wifi: (
    <>
      <path d="M4 13a17 17 0 0 1 24 0M8 17.5a11 11 0 0 1 16 0M12 22a5 5 0 0 1 8 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="25.5" r="1.8" fill="currentColor" />
    </>
  ),
  volume: (
    <>
      <path d="M5 13h5l7-6v18l-7-6H5z" fill="currentColor" />
      <path d="M21 11a7 7 0 0 1 0 10M24 8a11 11 0 0 1 0 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  mute: (
    <>
      <path d="M5 13h5l7-6v18l-7-6H5z" fill="currentColor" />
      <path d="m21 12 7 8M28 12l-7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  plug: (
    <>
      <path d="M11 4v6M21 4v6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M7 10h18v5a9 9 0 0 1-18 0z" fill="currentColor" />
      <path d="M16 24v5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  bell: (
    <>
      <path d="M8 21V14a8 8 0 0 1 16 0v7l2 3H6z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M13 27a3 3 0 0 0 6 0" fill="none" stroke="currentColor" strokeWidth="2" />
    </>
  ),
  power: (
    <>
      <path d="M10 8.5a10 10 0 1 0 12 0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 4v11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  lock: (
    <>
      <rect x="7" y="14" width="18" height="14" rx="3" fill="currentColor" />
      <path d="M11 14v-3a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </>
  ),
  restart: (
    <>
      <path d="M25 16a9 9 0 1 1-3-6.7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M23 4v6h-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  file: (
    <>
      <path d="M8 3h11l6 6v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#f2f2f2" />
      <path d="M19 3v6h6" fill="#cfcfcf" />
      <path d="M10 15h12M10 19h12M10 23h8" stroke="#a0a0a0" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  image: (
    <>
      <path d="M8 3h11l6 6v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#e8f3ff" />
      <path d="M8 25l5-6 4 4 3-2 5 4v1a2 2 0 0 1-2 2H9a2 2 0 0 1-1-.3z" fill="#2b7bff" />
      <circle cx="19" cy="14" r="2" fill="#ffb347" />
    </>
  ),
  link: (
    <>
      <defs>
        <G id="g-link" a="#5fe3ff" b="#2f62ff" />
      </defs>
      <path d="M8 3h11l6 6v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#f2f2f2" />
      <circle cx="16" cy="19" r="6" fill="url(#g-link)" />
    </>
  ),
  lighting: (
    <>
      <defs>
        <linearGradient id="g-rgb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff3b3b" />
          <stop offset=".33" stopColor="#ffd23b" />
          <stop offset=".66" stopColor="#3bff8a" />
          <stop offset="1" stopColor="#3b7bff" />
        </linearGradient>
      </defs>
      <rect x="3" y="11" width="26" height="10" rx="5" fill="url(#g-rgb)" />
    </>
  ),
  chevron: <path d="m11 13 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />,
  sun: (
    <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="16" cy="16" r="5.5" />
      <path d="M16 3v3.5M16 25.5V29M3 16h3.5M25.5 16H29M6.8 6.8l2.5 2.5M22.7 22.7l2.5 2.5M6.8 25.2l2.5-2.5M22.7 9.3l2.5-2.5" />
    </g>
  ),
  chat: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#1faa59" />
      <path d="M9 11.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v6c0 1.4-1.1 2.5-2.5 2.5H15l-4 3.5V20h0c-1.1-.3-2-1.3-2-2.5z" fill="#fff" />
      <circle cx="12.6" cy="14.5" r="1.1" fill="#1faa59" />
      <circle cx="16" cy="14.5" r="1.1" fill="#1faa59" />
      <circle cx="19.4" cy="14.5" r="1.1" fill="#1faa59" />
    </>
  ),
  play: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#1b1b1b" />
      <circle cx="16" cy="16" r="9" fill="#ff4d3a" />
      <path d="M13.6 11.8v8.4l6.6-4.2z" fill="#fff" />
    </>
  ),
  clock: (
    <>
      <circle cx="16" cy="16" r="13" fill="#e9e9e9" />
      <path d="M16 8v8.5l5.5 3" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  pen: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#f3f2ee" />
      <path d="m10 22 1.2-4.6 9-9a1.9 1.9 0 0 1 2.7 2.7l-9 9z" fill="#111" />
      <path d="M9 24h14" stroke="#111" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#1c5fb8" />
      <rect x="8" y="12" width="16" height="11" rx="2" fill="#fff" />
      <path d="M13 12v-2a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 19 10v2" fill="none" stroke="#fff" strokeWidth="1.8" />
    </>
  ),
  grid: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#111" />
      {[9, 17].flatMap((x) => [9, 17].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="6" height="6" rx="1.5" fill="#fff" />))}
    </>
  ),
  back: <path d="M20 7 11 16l9 9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />,
  home: <circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" strokeWidth="2.6" />,
  recents: <rect x="9" y="9" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.6" />,
  fingerprint: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M9 13a7 7 0 0 1 14 0v3" />
      <path d="M12.5 26c1.5-2.5 2-5 2-8v-4a1.5 1.5 0 0 1 3 0v4c0 3.5-.7 6.6-2.2 9.4" />
      <path d="M19.5 25.5c.9-2.4 1.5-5 1.5-7.5" />
      <path d="M10.5 22c.5-1.3.5-2.7.5-4.5V13" />
      <path d="M6.5 9.5A11 11 0 0 1 16 4.5a11 11 0 0 1 9.5 5" />
    </g>
  ),
  phone: (
    <>
      <rect x="9" y="3" width="14" height="26" rx="3" fill="#2b2b2b" stroke="#bbb" strokeWidth="1.2" />
      <rect x="11" y="6" width="10" height="19" rx="1" fill="#5aa0ff" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="6" width="26" height="16" rx="2" fill="#1d1d1d" stroke="#bbb" strokeWidth="1.2" />
      <rect x="5" y="8" width="22" height="12" fill="#3d7bff" />
      <path d="M12 27h8M16 22v5" stroke="#bbb" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  paint: (
    <>
      <rect x="3" y="4" width="26" height="24" rx="4" fill="#fafafa" />
      <circle cx="11" cy="12" r="2.6" fill="#ff4d4d" />
      <circle cx="17.5" cy="10" r="2.6" fill="#ffd23b" />
      <circle cx="22.5" cy="15" r="2.6" fill="#2d9bff" />
      <path d="M9 23c3-1 4-5 7-5s3 3 6 3" fill="none" stroke="#2fbf71" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  gauge: (
    <>
      <rect x="3" y="5" width="26" height="22" rx="4" fill="#1e2a3a" />
      <path d="M7 21 11 15l4 3 5-8 5 6" fill="none" stroke="#4dd0ff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
    </>
  ),
  widgets: (
    <>
      <rect x="4" y="4" width="11" height="11" rx="3" fill="#3d7bff" />
      <rect x="17" y="4" width="11" height="11" rx="3" fill="#ffffff" opacity=".85" />
      <rect x="4" y="17" width="24" height="11" rx="3" fill="#ffffff" opacity=".55" />
    </>
  ),
  taskview: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="8" width="11" height="16" rx="2" />
      <rect x="17" y="8" width="11" height="16" rx="2" />
    </g>
  ),
  // Original tile for the GTA VI fan page: sunset, palms and a plain "VI". Not Rockstar artwork.
  sunsetvi: (
    <>
      <defs>
        <linearGradient id="g-vi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b0b52" />
          <stop offset="0.55" stopColor="#ff3d7f" />
          <stop offset="1" stopColor="#ffb347" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="7" fill="url(#g-vi)" />
      <circle cx="16" cy="20" r="6.5" fill="#ffd36b" opacity=".9" />
      <path d="M2 23h28v2.5a4.5 4.5 0 0 1-4.5 4.5h-19A4.5 4.5 0 0 1 2 25.5z" fill="#1a0630" />
      <path d="M7 23c.4-4 .6-7 .3-10M7.3 13c-1.6-.6-3 .2-3.6 1.4M7.3 13c1.4-1 3-.8 3.8.2M7.3 13c-.4-1.4.4-2.6 1.6-3" fill="none" stroke="#1a0630" strokeWidth="1.1" strokeLinecap="round" />
      <text x="16" y="13.5" textAnchor="middle" fontFamily="Inter Variable, system-ui, sans-serif" fontWeight="800" fontSize="9.5" fill="#fff" letterSpacing="-.5">VI</text>
    </>
  ),
  gamepad: (
    <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#ff3d7f" />
      <path d="M9 12h14a4 4 0 0 1 4 4.5l-.6 4a2.5 2.5 0 0 1-4.3 1.3L20 19.5h-8l-2.1 2.3a2.5 2.5 0 0 1-4.3-1.3l-.6-4A4 4 0 0 1 9 12z" fill="#fff" />
      <path d="M11 14.5v4M9 16.5h4" stroke="#ff3d7f" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="21" cy="15.5" r="1.1" fill="#ff3d7f" />
      <circle cx="23" cy="17.8" r="1.1" fill="#ff3d7f" />
    </>
  ),
};

export function Icon({ name, size = '1.5em', className }: { name: IconName; size?: string; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      {ICONS[name]}
    </svg>
  );
}
