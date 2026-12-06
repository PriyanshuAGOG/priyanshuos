import { useEffect, useState } from 'react';
import { profile } from '../content/profile';
import { useDesk } from '../state/store';

const STEPS = ['Page', '3D engine', 'Building the desk'];
const SCRIPT_FONT = '400 120px "Sacramento"';

/**
 * The opening: Priyanshu's name strikes up like the neon tube above his desk,
 * while a three-step bar tracks what is really loading (the page, the 3D
 * engine, the desk itself). When the desk is ready the curtain lifts onto the
 * opening camera move. Skippable by button, Esc, Space or Enter.
 */
export function Intro() {
  const phase = useDesk((s) => s.phase);
  const step = useDesk((s) => s.loadStep);
  const setPhase = useDesk((s) => s.setPhase);
  const [font, setFont] = useState(false);
  const show = phase === 'loading' || phase === 'intro';

  useEffect(() => {
    let live = true;
    document.fonts
      .load(SCRIPT_FONT, profile.shortName)
      .catch(() => null)
      .then(() => live && setFont(true));
    // Never wait on the font for long.
    const t = setTimeout(() => live && setFont(true), 1200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);

  const pct = phase === 'loading' ? [12, 40, 78, 100][step] : 100;

  return (
    <div className={`intro${show ? '' : ' gone'}${phase === 'intro' ? ' lifting' : ''}`} aria-hidden={!show}>
      <div className="intro-stage">
        <svg className={`intro-neon${font ? ' on' : ''}`} viewBox="0 0 620 230" role="img" aria-label={profile.shortName}>
          <defs>
            <filter id="intro-glow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="7" result="b1" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b2" />
              <feMerge>
                <feMergeNode in="b1" />
                <feMergeNode in="b2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <text className="neon-tube" x="310" y="150" textAnchor="middle" filter="url(#intro-glow)">
            {profile.shortName}
          </text>
          <text className="neon-core" x="310" y="150" textAnchor="middle">
            {profile.shortName}
          </text>
        </svg>
        <p className="intro-title">
          <span>THE DESK</span>
          <i aria-hidden>·</i>
          <span>
            {profile.name}, {profile.city}
          </span>
        </p>
        <div className={`intro-progress${phase === 'loading' ? '' : ' done'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Loading the desk">
          <div className="intro-bar">
            <i style={{ width: `${pct}%` }} />
          </div>
          <ol>
            {STEPS.map((label, i) => (
              <li key={label} className={step > i ? 'ok' : step === i ? 'now' : ''}>
                <b aria-hidden>{step > i ? '✓' : step === i ? '' : '·'}</b>
                {label}
              </li>
            ))}
          </ol>
        </div>
      </div>
      {phase === 'intro' && (
        <button className="intro-skip" onClick={() => setPhase('overview')}>
          Skip intro
        </button>
      )}
    </div>
  );
}
