import { useId, useMemo } from 'react';
import { laptop, monitor, monitors } from '../../../config/desk';
import { useRgb } from '../../../rgb/rgb';
import type { Display } from './osStore';

/** Original wallpapers. The first is one panorama spread across all three screens. */
export const WALLPAPERS = [{ name: 'Panorama (all screens)' }, { name: 'Ribbons' }, { name: 'Night desk' }, { name: 'Paper' }];

/**
 * Where each display sits in the panorama, in millimetres of real glass, laid
 * out flat left to right with the tops lined up (the laptop's lid top is level
 * with the monitors' tops on this desk).
 */
const MM = 1000;
const span = (cx: number, w: number) => [(cx - w / 2) * MM, w * MM] as const;
const AREAS: Record<Display, { x: number; w: number; h: number }> = (() => {
  const [wx, ww] = span(monitors.work.x, monitor.glassW);
  const [lx, lw] = span(0, laptop.glassW);
  const [tx, tw] = span(monitors.takes.x, monitor.glassW);
  return {
    work: { x: wx, w: ww, h: monitor.glassH * MM },
    victus: { x: lx, w: lw, h: laptop.glassH * MM },
    takes: { x: tx, w: tw, h: monitor.glassH * MM },
  };
})();
const PX0 = AREAS.work.x;
const PW = AREAS.takes.x + AREAS.takes.w - PX0;
const PH = monitor.glassH * MM;

const ridgeY = (x: number, base: number, amp: number, seed: number) =>
  base - amp * (0.55 * Math.sin(x * 0.006 + seed) + 0.3 * Math.sin(x * 0.017 + seed * 2.1) + 0.15 * Math.sin(x * 0.041 + seed * 3.7));

/** A smooth ridge line across the whole panorama. */
function ridge(base: number, amp: number, seed: number, step = 6) {
  let d = `M${PX0 - 10} ${PH + 10} L${PX0 - 10} ${base}`;
  for (let x = PX0 - 10; x <= PX0 + PW + 10; x += step) d += ` L${x.toFixed(1)} ${ridgeY(x, base, amp, seed).toFixed(1)}`;
  return `${d} L${PX0 + PW + 10} ${PH + 10} Z`;
}

function Panorama({ accent }: { accent: string }) {
  const u = useId().replace(/:/g, '');
  const id = (n: string) => `${n}-${u}`;
  const art = useMemo(() => {
    const stars = Array.from({ length: 90 }, (_, i) => ({ x: PX0 + ((i * 337.7) % PW), y: (i * 97.3) % (PH * 0.5), r: 0.5 + (i % 3) * 0.35, o: 0.25 + (i % 5) * 0.12 }));
    // A hill fort's wall along the far ridge, on the left screen (an original drawing, not a specific building).
    // A small hill-fort wall that rides the far ridge, with two bastions.
    let wall = '';
    const fx = AREAS.work.x + 120;
    for (let i = 0; i < 30; i++) {
      const x = fx + i * 4.2;
      const y = ridgeY(x, 196, 26, 1.3) - 7;
      wall += `M${x.toFixed(1)} ${(y + 12).toFixed(1)}V${y.toFixed(1)}h1.8v-1.6h1.6v1.6h0.8V${(y + 12).toFixed(1)}Z`;
    }
    [fx + 2, fx + 120].forEach((x) => {
      const y = ridgeY(x, 196, 26, 1.3) - 13;
      wall += `M${x - 4} ${y + 18}V${y}h2v-2h2v2h2v-2h2v2h2V${y + 18}Z`;
    });
    return { stars, wall, far: ridge(196, 26, 1.3), mid: ridge(226, 22, 4.1, 5), near: ridge(262, 16, 7.7, 4) };
  }, []);
  const sun = { x: 0, y: 186, r: 78 };
  return (
    <>
      <defs>
        <linearGradient id={id("pn-sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0620" />
          <stop offset="0.38" stopColor="#2a0f4e" />
          <stop offset="0.62" stopColor="#8e1f6b" />
          <stop offset="0.8" stopColor="#ff5a5f" />
          <stop offset="1" stopColor="#ffb057" />
        </linearGradient>
        <linearGradient id={id("pn-sun")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#ff5f8a" />
        </linearGradient>
        <radialGradient id={id("pn-glow")}>
          <stop offset="0" stopColor={accent} stopOpacity="0.55" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <mask id={id("pn-bands")}>
          <rect x={sun.x - sun.r} y={sun.y - sun.r} width={sun.r * 2} height={sun.r * 2} fill="#fff" />
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x={sun.x - sun.r} y={sun.y + 4 + i * 11} width={sun.r * 2} height={1.6 + i * 0.9} fill="#000" />
          ))}
        </mask>
      </defs>
      <rect x={PX0} y={0} width={PW} height={PH} fill={`url(#${id("pn-sky")})`} />
      {art.stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      <path d="M560 46a22 22 0 1 0 14 38a18 18 0 1 1 -14 -38z" fill="#fff4d6" opacity="0.9" />
      <ellipse cx={sun.x} cy={sun.y} rx={sun.r * 3.2} ry={sun.r * 1.6} fill={`url(#${id("pn-glow")})`} />
      <circle cx={sun.x} cy={sun.y} r={sun.r} fill={`url(#${id("pn-sun")})`} mask={`url(#${id("pn-bands")})`} />
      <path d={art.far} fill="#3a1450" opacity="0.92" />
      <path d={art.wall} fill="#2b0d3d" />
      <path d={art.mid} fill="#220a33" />
      <path d={art.near} fill="#12061d" />
      <g stroke="#12061d" strokeWidth="1.4" fill="none" strokeLinecap="round">
        {[
          [-120, 92],
          [-104, 84],
          [-92, 96],
          [140, 70],
          [152, 64],
        ].map(([x, y], i) => (
          <path key={i} d={`M${x - 5} ${y - 2}q2.5 -3 5 0q2.5 -3 5 0`} />
        ))}
      </g>
    </>
  );
}

export function Wallpaper({ index, display = 'victus' }: { index: number; display?: Display }) {
  const color = useRgb((s) => s.color);
  const mode = useRgb((s) => s.mode);
  const accent = mode === 'spectrum' || mode === 'wave' ? '#7a8cff' : mode === 'off' ? '#555' : color;
  if (index === 0) {
    const a = AREAS[display];
    return (
      <svg className="wallpaper-svg" viewBox={`${a.x} 0 ${a.w} ${a.h}`} preserveAspectRatio="xMidYMin slice" aria-hidden>
        <Panorama accent={accent} />
      </svg>
    );
  }
  if (index === 3)
    return (
      <svg className="wallpaper-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="1600" height="900" fill="#e9e8e4" />
        {Array.from({ length: 40 }, (_, i) => (
          <path key={i} d={`M${-100 + i * 50} 900 C ${300 + i * 20} ${600 - i * 8}, ${700 + i * 10} ${500 + i * 4}, 1700 ${120 + i * 14}`} fill="none" stroke="#111" strokeOpacity={0.05 + (i % 5) * 0.012} strokeWidth="1.2" />
        ))}
        <circle cx="1180" cy="300" r="180" fill={accent} opacity="0.18" />
      </svg>
    );
  if (index === 2)
    return (
      <svg className="wallpaper-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <radialGradient id="wp1" cx="0.5" cy="1.1" r="0.9">
            <stop offset="0" stopColor={accent} stopOpacity="0.55" />
            <stop offset="0.6" stopColor={accent} stopOpacity="0.06" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="#050507" />
        <rect width="1600" height="900" fill="url(#wp1)" />
        {Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={(i * 397) % 1600} cy={(i * 211) % 560} r={(i % 3) * 0.6 + 0.6} fill="#fff" opacity={0.25 + (i % 4) * 0.12} />
        ))}
      </svg>
    );
  return (
    <svg className="wallpaper-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="wp0a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="wp0b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="0.9" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="wp0c" cx="0.62" cy="0.55" r="0.5">
          <stop offset="0" stopColor={accent} stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="#08080a" />
      <rect width="1600" height="900" fill="url(#wp0c)" />
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: 18 }, (_, i) => (
          <path
            key={i}
            d={`M ${380 + i * 14} 980 C ${560 + i * 12} ${700 - i * 18}, ${820 - i * 6} ${560 - i * 10}, ${1120 + i * 10} ${260 - i * 6} S ${1500 - i * 8} ${40 + i * 8}, ${1680} ${-40 + i * 12}`}
            stroke={i < 9 ? 'url(#wp0a)' : 'url(#wp0b)'}
            strokeOpacity={0.12 + (i % 6) * 0.05}
            strokeWidth={2 + (i % 4) * 3}
          />
        ))}
      </g>
    </svg>
  );
}
