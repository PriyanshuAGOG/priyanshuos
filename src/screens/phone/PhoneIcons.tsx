/**
 * Phone app icons: one consistent, original set. A white line glyph on a soft
 * gradient tile, like a modern Android launcher. No vendor logos: WhatsApp,
 * YouTube and LinkedIn get generic glyphs (chat, play, briefcase) in their
 * familiar colours.
 */
import type { ReactNode } from 'react';

export type PhoneGlyph =
  | 'mail'
  | 'whatsapp'
  | 'youtube'
  | 'linkedin'
  | 'projects'
  | 'takes'
  | 'gallery'
  | 'remote'
  | 'clock'
  | 'calc'
  | 'mines'
  | 'settings';

const TILES: Record<PhoneGlyph, [string, string]> = {
  mail: ['#5b8cff', '#2f5fe0'],
  whatsapp: ['#3ee07a', '#17a957'],
  youtube: ['#ff4d4d', '#d81f1f'],
  linkedin: ['#2f8cff', '#0a5cc2'],
  projects: ['#ffc861', '#f29b1d'],
  takes: ['#3a3a44', '#1d1d24'],
  gallery: ['#ff7ac3', '#b44dff'],
  remote: ['#8a5cff', '#ff3dc8'],
  clock: ['#2b3446', '#141a26'],
  calc: ['#ff9f43', '#f26b1d'],
  mines: ['#5fd0c4', '#1f8f9e'],
  settings: ['#9aa3b5', '#5d6577'],
};

const GLYPHS: Record<PhoneGlyph, ReactNode> = {
  mail: (
    <>
      <rect x="4" y="6.5" width="16" height="11" rx="2.2" />
      <path d="m4.8 7.5 7.2 5.4 7.2-5.4" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M12 4.5a7.5 7.5 0 0 0-6.5 11.2L4.6 19.4l3.8-1a7.5 7.5 0 1 0 3.6-13.9z" />
      <path d="M9.4 9.2c.3 2.4 2.4 4.6 5 5.1l1-1.1-1.5-.8-.7.6c-.9-.4-1.7-1.2-2.1-2.1l.6-.7-.8-1.5z" fill="#fff" stroke="none" />
    </>
  ),
  youtube: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="3.5" />
      <path d="M10.4 9.4v5.2l4.4-2.6z" fill="#fff" stroke="none" />
    </>
  ),
  linkedin: (
    <>
      <rect x="4" y="8" width="16" height="11" rx="2" />
      <path d="M9.5 8V6.4c0-.8.6-1.4 1.4-1.4h2.2c.8 0 1.4.6 1.4 1.4V8M4 12.5h16" />
    </>
  ),
  projects: (
    <>
      <rect x="4.5" y="4.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="13" y="4.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="4.5" y="13" width="6.5" height="6.5" rx="1.6" />
      <rect x="13" y="13" width="6.5" height="6.5" rx="1.6" />
    </>
  ),
  takes: (
    <>
      <path d="M5 19.5h14" />
      <path d="M14.8 5.2a1.9 1.9 0 0 1 2.7 2.7L9 16.4l-3.6.9.9-3.6z" />
    </>
  ),
  gallery: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2.4" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4.6 17 4.6-4.2 3.2 2.8 3.4-3.4 3.6 3.6" />
    </>
  ),
  remote: (
    <>
      <path d="M6 5v14M12 5v14M18 5v14" />
      <circle cx="6" cy="9" r="1.9" fill="#fff" />
      <circle cx="12" cy="15" r="1.9" fill="#fff" />
      <circle cx="18" cy="8" r="1.9" fill="#fff" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 7.8V12l2.8 1.8" />
    </>
  ),
  calc: (
    <>
      <path d="M6 8h4M8 6v4M14 8h4M6.5 14.5l3 3M9.5 14.5l-3 3M14 15h4M14 17.5h4" />
    </>
  ),
  mines: (
    <>
      <circle cx="11" cy="13.5" r="5" />
      <path d="M14.5 10l2-2M17.5 5.5v1.4M19.5 7.5h-1.4" />
      <circle cx="9.4" cy="12" r="1" fill="#fff" stroke="none" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.8v2.4M12 17.8v2.4M3.8 12h2.4M17.8 12h2.4M6.2 6.2l1.7 1.7M16.1 16.1l1.7 1.7M6.2 17.8l1.7-1.7M16.1 7.9l1.7-1.7" />
    </>
  ),
};

export function PhoneIcon({ name }: { name: PhoneGlyph }) {
  const [a, b] = TILES[name];
  return (
    <svg className="ph-glyph" viewBox="0 0 24 24" aria-hidden focusable="false" style={{ background: `linear-gradient(145deg, ${a}, ${b})` }}>
      <g fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[name]}
      </g>
    </svg>
  );
}
