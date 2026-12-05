import { screenLabels, type ScreenId } from '../config/desk';
import { profile } from '../content/profile';
import { useEffect, useState } from 'react';
import { useDesk } from '../state/store';
import { LightingControls } from '../rgb/LightingControls';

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
  const toastMsg = useDesk((s) => s.toastMsg);
  const [lighting, setLighting] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  useEffect(() => {
    if (!toastMsg) return;
    setToastVisible(true);
    const t = setTimeout(() => setToastVisible(false), 1800);
    return () => clearTimeout(t);
  }, [toastMsg]);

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
            <button onClick={() => setLighting((v) => !v)} aria-expanded={lighting} aria-controls="lighting-panel">
              Lighting
            </button>
            <button onClick={toggleSound} aria-pressed={soundOn}>
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
            <button onClick={onPlain}>Plain page</button>
          </div>
        </div>
      )}

      {lighting && !inScreen && (
        <section className="hud-panel" id="lighting-panel" aria-label="Lighting">
          <header>
            <strong>Lighting</strong>
            <button onClick={() => setLighting(false)} aria-label="Close lighting">
              ×
            </button>
          </header>
          <LightingControls compact />
          <p className="hud-panel-note">Tip: click the keyboard’s knob to change the effect, or the mouse to change the colour.</p>
        </section>
      )}
      {toastMsg && (
        <p className={`hud-toast${toastVisible ? ' on' : ''}`} role="status">
          {toastMsg.text}
        </p>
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
