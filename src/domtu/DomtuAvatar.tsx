import { useEffect, useState } from 'react';
import type { DomtuStatus } from './types';

/**
 * Domtu's face: a monochrome rounded screen-creature with two eyes. In the idle
 * state it breathes slowly and blinks now and then. `wink` triggers a one-eyed
 * wink (the "domtu" easter egg). Purely visual — it never implies listening.
 */
export function DomtuAvatar({ status, wink, size = 160 }: { status: DomtuStatus; wink: number; size?: number }) {
  const [blink, setBlink] = useState(false);
  const [winking, setWinking] = useState(false);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 140);
        loop();
      }, 2600 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!wink) return;
    setWinking(true);
    const t = window.setTimeout(() => setWinking(false), 900);
    return () => clearTimeout(t);
  }, [wink]);

  const eye = (x: number, closed: boolean) =>
    closed ? <rect x={x - 9} y={58} width={18} height={3.5} rx={1.75} fill="currentColor" /> : <rect x={x - 6} y={46} width={12} height={26} rx={6} fill="currentColor" />;

  return (
    <svg className={`domtu-avatar status-${status}`} width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Domtu, ${status}`}>
      <g className="domtu-body">
        <rect x={10} y={14} width={100} height={88} rx={30} fill="none" stroke="currentColor" strokeWidth={3} />
        <line x1={60} y1={14} x2={60} y2={5} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        <circle cx={60} cy={4} r={3.5} fill="currentColor" className="domtu-antenna" />
        {eye(44, blink || winking)}
        {eye(76, blink)}
        <path d="M50 84 Q60 89 70 84" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      </g>
    </svg>
  );
}
