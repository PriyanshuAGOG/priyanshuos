import { screenLabels, type ScreenId } from '../config/desk';
import { profile } from '../content/profile';
import { useDesk } from '../state/store';

const IDS: ScreenId[] = ['work', 'takes', 'victus'];

/** Always-available controls layered above the scene. */
export function Hud({ onPlain }: { onPlain: () => void }) {
  const phase = useDesk((s) => s.phase);
  const focus = useDesk((s) => s.focus);
  const hovered = useDesk((s) => s.hovered);
  const soundOn = useDesk((s) => s.soundOn);
  const toggleSound = useDesk((s) => s.toggleSound);
  const focusScreen = useDesk((s) => s.focusScreen);
  const back = useDesk((s) => s.back);
  const mobile = useDesk((s) => s.mobile);

  const atDesk = phase === 'overview';
  const inScreen = phase === 'focusing' || phase === 'focused';
  if (phase === 'loading' || phase === 'intro') return null;

  return (
    <div className={`hud${inScreen ? ' in-screen' : ''}`}>
      {inScreen ? (
        <div className="hud-top focused">
          <button className="hud-back" onClick={back}>
            <span aria-hidden>←</span> Back to the desk {!mobile && <kbd>Esc</kbd>}
          </button>
          {focus && <span className="hud-where">{screenLabels[focus].app}</span>}
        </div>
      ) : (
        <div className="hud-top">
          <div className="hud-brand">
            <strong>THE DESK</strong>
            <span>
              {profile.name} · {profile.city}
            </span>
          </div>
          <div className="hud-actions">
            <button onClick={toggleSound} aria-pressed={soundOn}>
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
            <button onClick={onPlain}>Plain page</button>
          </div>
        </div>
      )}

      {atDesk && (
        <nav className="hud-switch" aria-label="Screens">
          {IDS.map((id) => (
            <button key={id} onClick={() => focusScreen(id)} className={hovered === id ? 'hot' : ''}>
              {!mobile && <kbd>{screenLabels[id].key}</kbd>}
              <span>{screenLabels[id].app}</span>
              <small>{screenLabels[id].device}</small>
            </button>
          ))}
        </nav>
      )}
      {atDesk && <p className="hud-hint">{mobile ? 'Tap a screen to lean in.' : 'Click a screen to lean in — or press 1, 2 or 3.'}</p>}
    </div>
  );
}
