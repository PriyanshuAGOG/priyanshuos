import { useEffect, useRef, useState } from 'react';
import { webGameById } from '../../../content/webgames';
import { Icon } from './icons';
import { useOS, type Win } from './osStore';

/** Hand the keyboard back to the desk: a focused iframe keeps every key press to itself. */
const reclaimKeyboard = () => {
  const a = document.activeElement as HTMLElement | null;
  if (a && a.tagName === 'IFRAME') a.blur();
  window.focus();
};

/**
 * Full-display player for a browser game: no address bar, no tabs, no window
 * frame. The page runs in a sandbox without `allow-popups` or
 * `allow-top-navigation`, so it cannot open pop-up ads or redirect the desk.
 *
 * A game frame swallows every click, scroll and key, so the way out lives in
 * thin strips along the top and bottom edges that belong to the desk, like a
 * real full-screen game:
 *  - bottom edge: the taskbar slides up over the game (Start, other apps);
 *  - swipe up (two fingers, mouse wheel or touch) on either edge: Task View;
 *  - top edge: a bar with Task View, Desktop and Close;
 *  - Esc (once the pointer has touched an edge): minimise the game.
 */
export function WebGame({ win }: { win: Win }) {
  const game = webGameById(win.arg);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [bar, setBar] = useState(false);
  const [hint, setHint] = useState(true);
  const { close, minimize } = useOS.getState();
  const wheel = useRef({ sum: 0, t: 0 });
  const touch = useRef<number | null>(null);
  const barT = useRef(0);

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    setHint(true);
    const t = setTimeout(() => setSlow(true), 7000);
    const h = setTimeout(() => setHint(false), 6500);
    return () => {
      clearTimeout(t);
      clearTimeout(h);
    };
  }, [game.url, win.argRev]);

  const taskView = () => {
    minimize(win.id);
    useOS.getState().setPeek(null);
    useOS.getState().openPanel('taskview', win.display);
  };
  const toDesktop = () => {
    minimize(win.id);
    useOS.getState().setPeek(null);
  };
  const showBar = () => {
    clearTimeout(barT.current);
    setBar(true);
  };
  const hideBarSoon = () => {
    clearTimeout(barT.current);
    barT.current = window.setTimeout(() => setBar(false), 900);
  };

  /** Two-finger swipe / wheel on an edge strip. Up = Task View; down on the top edge = controls. */
  const onWheel = (edge: 'top' | 'bottom') => (e: React.WheelEvent) => {
    const now = performance.now();
    if (now - wheel.current.t > 700) wheel.current.sum = 0;
    wheel.current.t = now;
    wheel.current.sum += e.deltaY;
    if (wheel.current.sum < -60) {
      wheel.current.sum = 0;
      taskView();
    } else if (edge === 'top' && wheel.current.sum > 60) {
      wheel.current.sum = 0;
      showBar();
    }
  };
  const onDown = (e: React.PointerEvent) => {
    touch.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onUp = (edge: 'top' | 'bottom') => (e: React.PointerEvent) => {
    const y0 = touch.current;
    touch.current = null;
    if (y0 === null) return;
    const dy = e.clientY - y0;
    if (dy < -30) taskView();
    else if (edge === 'top' && dy > 20) showBar();
    else if (edge === 'bottom' && Math.abs(dy) < 6) useOS.getState().setPeek(win.display);
  };

  return (
    <div className="webgame">
      <iframe
        key={`${game.id}-${win.argRev}`}
        src={game.url}
        title={game.title}
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
        allow="autoplay; fullscreen; gamepad"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onPointerEnter={() => {
          const os = useOS.getState();
          os.focusWin(win.id);
          if (!os.panel) os.setPeek(null);
        }}
      />
      {!loaded && (
        <div className="wg-splash">
          <Icon name={game.icon} size="5em" />
          <strong>{game.title}</strong>
          <div className="winos-spinner" aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </div>
          {slow && (
            <p>
              Still loading. Some sites refuse to run inside another page.{' '}
              <a href={game.url} target="_blank" rel="noopener noreferrer">
                Open it in a new tab
              </a>
            </p>
          )}
        </div>
      )}

      {/* edge strips owned by the desk, over the game */}
      <div
        className="wg-edge top"
        onPointerEnter={() => {
          reclaimKeyboard();
          showBar();
        }}
        onPointerLeave={hideBarSoon}
        onWheel={onWheel('top')}
        onPointerDown={onDown}
        onPointerUp={onUp('top')}
      >
        <i aria-hidden />
      </div>
      <div
        className="wg-edge bottom"
        onPointerEnter={() => {
          reclaimKeyboard();
          useOS.getState().setPeek(win.display);
        }}
        onWheel={onWheel('bottom')}
        onPointerDown={onDown}
        onPointerUp={onUp('bottom')}
      >
        <i aria-hidden />
      </div>

      <div className={`wg-bar${bar ? ' on' : ''}`} onPointerEnter={showBar} onPointerLeave={hideBarSoon}>
        <span>
          <Icon name={game.icon} size="1.1em" /> {game.title}
        </span>
        <button onClick={taskView}>
          <Icon name="taskview" size="1em" /> Task View
        </button>
        <button onClick={toDesktop}>Desktop</button>
        <button className="close" onClick={() => close(win.id)}>
          Close
        </button>
      </div>

      {hint && (
        <p className="wg-hint" aria-live="polite">
          Bottom edge: taskbar · Swipe up on an edge: Task View · Top edge: controls · Esc: minimise
        </p>
      )}
    </div>
  );
}
