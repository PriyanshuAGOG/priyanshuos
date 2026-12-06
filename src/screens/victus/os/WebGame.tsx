import { useEffect, useState } from 'react';
import { webGameById } from '../../../content/webgames';
import { Icon } from './icons';
import { useOS, type Win } from './osStore';

/**
 * Full-display player for a browser game: no address bar, no tabs, no window
 * frame. The page runs in a sandbox without `allow-popups` or
 * `allow-top-navigation`, so it cannot open pop-up ads or redirect the desk.
 * A slim bar appears when the pointer reaches the top edge.
 */
export function WebGame({ win }: { win: Win }) {
  const game = webGameById(win.arg);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const { close, minimize } = useOS.getState();

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 7000);
    return () => clearTimeout(t);
  }, [game.url, win.argRev]);

  return (
    <div className="webgame" onPointerDown={() => useOS.getState().focusWin(win.id)}>
      <iframe
        key={`${game.id}-${win.argRev}`}
        src={game.url}
        title={game.title}
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
        allow="autoplay; fullscreen; gamepad"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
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
      <div className="wg-hot" aria-hidden />
      <div className="wg-bar">
        <span>
          <Icon name={game.icon} size="1.1em" /> {game.title}
        </span>
        <button onClick={() => minimize(win.id)}>Minimise</button>
        <button className="close" onClick={() => close(win.id)}>
          Close
        </button>
      </div>
    </div>
  );
}
