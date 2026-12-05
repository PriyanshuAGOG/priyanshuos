import { useRgb } from '../../../rgb/rgb';

/** Original wallpapers for the laptop. The accent glow follows the desk's lighting colour. */
export const WALLPAPERS = [{ name: 'Ribbons' }, { name: 'Night desk' }, { name: 'Paper' }];

export function Wallpaper({ index }: { index: number }) {
  const color = useRgb((s) => s.color);
  const mode = useRgb((s) => s.mode);
  const accent = mode === 'spectrum' || mode === 'wave' ? '#7a8cff' : mode === 'off' ? '#555' : color;
  if (index === 2)
    return (
      <svg className="wallpaper-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="1600" height="900" fill="#e9e8e4" />
        {Array.from({ length: 40 }, (_, i) => (
          <path key={i} d={`M${-100 + i * 50} 900 C ${300 + i * 20} ${600 - i * 8}, ${700 + i * 10} ${500 + i * 4}, 1700 ${120 + i * 14}`} fill="none" stroke="#111" strokeOpacity={0.05 + (i % 5) * 0.012} strokeWidth="1.2" />
        ))}
        <circle cx="1180" cy="300" r="180" fill={accent} opacity="0.18" />
      </svg>
    );
  if (index === 1)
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
