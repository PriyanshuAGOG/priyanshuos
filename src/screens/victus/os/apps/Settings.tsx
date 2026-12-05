import { useEffect, useState } from 'react';
import { profile } from '../../../../content/profile';
import { LightingControls } from '../../../../rgb/LightingControls';
import { useJaipurClock } from '../../../../lib/useClock';
import { ALL_DISCOVERIES, useDesk } from '../../../../state/store';
import { Icon, type IconName } from '../icons';
import { useOS } from '../osStore';
import { WALLPAPERS, Wallpaper } from '../Wallpaper';
import type { AppProps } from './types';

type Page = 'system' | 'lighting' | 'personalization' | 'accounts' | 'time' | 'update' | 'about';
const NAV: { id: Page; label: string; icon: IconName }[] = [
  { id: 'system', label: 'System', icon: 'settings' },
  { id: 'lighting', label: 'Lighting', icon: 'lighting' },
  { id: 'personalization', label: 'Personalisation', icon: 'photos' },
  { id: 'accounts', label: 'Accounts', icon: 'person' },
  { id: 'time', label: 'Time & language', icon: 'bell' },
  { id: 'update', label: 'Update', icon: 'restart' },
  { id: 'about', label: 'About this device', icon: 'domtu' },
];

export function Settings({ win }: AppProps) {
  const [page, setPage] = useState<Page>((win.arg as Page) || 'system');
  const os = useOS();
  const desk = useDesk();
  const { time, day } = useJaipurClock();
  const cur = NAV.find((n) => n.id === page) ?? NAV[0];
  useEffect(() => {
    if (win.argRev && win.arg && NAV.some((n) => n.id === win.arg)) setPage(win.arg as Page);
  }, [win.argRev, win.arg]);

  return (
    <div className="settings">
      <nav className="st-nav" aria-label="Settings">
        <div className="st-user">
          <span className="st-avatar">P</span>
          <div>
            <strong>{profile.name}</strong>
            <small>{profile.email}</small>
          </div>
        </div>
        {NAV.map((n) => (
          <button key={n.id} className={page === n.id ? 'on' : ''} onClick={() => setPage(n.id)}>
            <Icon name={n.icon} size="1.15em" /> {n.label}
          </button>
        ))}
      </nav>
      <main className="st-main">
        <h1>{cur.label}</h1>
        {page === 'system' && (
          <>
            <div className="st-card">
              <h2>Display</h2>
              <label className="st-row">
                <span>Brightness</span>
                <input type="range" min={0.35} max={1} step={0.01} value={os.brightness} onChange={(e) => os.set({ brightness: +e.target.value })} />
              </label>
              <label className="st-row">
                <span>Night light — warmer colours on this screen</span>
                <input type="checkbox" className="toggle" checked={os.nightLight} onChange={() => os.set({ nightLight: !os.nightLight })} />
              </label>
            </div>
            <div className="st-card">
              <h2>Sound</h2>
              <label className="st-row">
                <span>Sound effects (off by default)</span>
                <input type="checkbox" className="toggle" checked={desk.soundOn} onChange={desk.toggleSound} />
              </label>
              <label className="st-row">
                <span>Volume</span>
                <input type="range" min={0} max={1} step={0.01} value={os.volume} onChange={(e) => os.set({ volume: +e.target.value })} />
              </label>
            </div>
            <div className="st-card">
              <h2>Room</h2>
              <label className="st-row">
                <span>Room lights</span>
                <input type="checkbox" className="toggle" checked={desk.lightsOn} onChange={desk.toggleLights} />
              </label>
            </div>
          </>
        )}
        {page === 'lighting' && (
          <div className="st-card">
            <p className="muted">Controls every RGB device on the desk: keyboard, mouse, this laptop’s keyboard, the cooling stand, the monitor backlights and the desk strip.</p>
            <LightingControls />
          </div>
        )}
        {page === 'personalization' && (
          <div className="st-card">
            <h2>Background</h2>
            <div className="st-walls">
              {WALLPAPERS.map((w, i) => (
                <button key={w.name} className={os.wallpaper === i ? 'on' : ''} onClick={() => os.set({ wallpaper: i })} aria-pressed={os.wallpaper === i}>
                  <span className="wp-thumb">
                    <Wallpaper index={i} />
                  </span>
                  {w.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {page === 'accounts' && (
          <div className="st-card">
            <div className="st-user big">
              <span className="st-avatar">P</span>
              <div>
                <strong>{profile.name}</strong>
                <small>{profile.city}</small>
              </div>
            </div>
            <p>{profile.oneLiner}</p>
            <p>
              <a href={`mailto:${profile.email}`}>{profile.email}</a> ·{' '}
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn ↗
              </a>
            </p>
          </div>
        )}
        {page === 'time' && (
          <div className="st-card">
            <div className="st-row">
              <span>Current time</span>
              <strong>
                {day}, {time}
              </strong>
            </div>
            <div className="st-row">
              <span>Time zone</span>
              <strong>{profile.timeZone} ({profile.city})</strong>
            </div>
          </div>
        )}
        {page === 'update' && (
          <div className="st-card">
            <h2>You’re up to date</h2>
            <p className="muted">THE DESK · second build</p>
            <ul>
              <li>Detailed gaming mouse and keyboard, laptop cooling stand, desk props</li>
              <li>RGB lighting you can control: effects, colour, brightness and devices</li>
              <li>This laptop now runs a desktop OS with windows, apps and games</li>
            </ul>
          </div>
        )}
        {page === 'about' && (
          <div className="st-card">
            <div className="st-row">
              <span>Device</span>
              <strong>HP Victus 15.6″</strong>
            </div>
            <div className="st-row">
              <span>Processor, memory, graphics</span>
              <strong className="muted">Not supplied yet</strong>
            </div>
            <div className="st-row">
              <span>Edition</span>
              <strong>THE DESK (runs in your browser)</strong>
            </div>
            <div className="st-row">
              <span>Discoveries</span>
              <strong>
                {desk.discoveries.length} of {ALL_DISCOVERIES.length}
              </strong>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
