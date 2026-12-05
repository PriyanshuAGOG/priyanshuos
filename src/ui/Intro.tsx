import { profile } from '../content/profile';
import { useDesk } from '../state/store';

/** Title card over the opening camera move. Skippable by button, Esc, Space or Enter. */
export function Intro() {
  const phase = useDesk((s) => s.phase);
  const setPhase = useDesk((s) => s.setPhase);
  const show = phase === 'loading' || phase === 'intro';
  return (
    <div className={`intro${show ? '' : ' gone'}`} aria-hidden={!show}>
      <div className="intro-card">
        <p className="intro-eyebrow">Portfolio · {profile.city}</p>
        <h1>THE DESK</h1>
        <p className="intro-name">{profile.name}</p>
      </div>
      {phase === 'loading' && <p className="intro-loading">Setting up the desk…</p>}
      {phase === 'intro' && (
        <button className="intro-skip" onClick={() => setPhase('overview')}>
          Skip intro
        </button>
      )}
    </div>
  );
}
