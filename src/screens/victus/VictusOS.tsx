import { useState } from 'react';
import { profile } from '../../content/profile';
import { useJaipurClock } from '../../lib/useClock';
import { ALL_DISCOVERIES, useDesk, type VictusApp } from '../../state/store';
import { AboutApp } from './apps/AboutApp';
import { ContactApp } from './apps/ContactApp';
import { DomtuApp } from './apps/DomtuApp';
import { ExperimentsApp } from './apps/ExperimentsApp';
import { NightShiftApp } from './apps/NightShiftApp';
import { PlaygroundApp } from './apps/PlaygroundApp';

const APPS: { id: VictusApp; label: string; glyph: string }[] = [
  { id: 'domtu', label: 'Domtu', glyph: '◉' },
  { id: 'playground', label: 'Playground', glyph: '▶' },
  { id: 'about', label: 'About', glyph: 'A' },
  { id: 'experiments', label: 'Experiments', glyph: '⌘' },
  { id: 'contact', label: 'Contact', glyph: '@' },
];

const HINTS: Record<(typeof ALL_DISCOVERIES)[number], string> = {
  typed: 'Type on your own keyboard while you look at the desk.',
  domtu: 'Spell the companion’s name on your keyboard.',
  shipped: 'Ship a build in the Playground.',
  lights: 'Find the light switch behind the monitors.',
};

/** The HP Victus runs a small OS: status bar, desktop, one window at a time, dock. */
export function VictusOS() {
  const app = useDesk((s) => s.victusApp);
  const openApp = useDesk((s) => s.openApp);
  const lightsOn = useDesk((s) => s.lightsOn);
  const found = useDesk((s) => s.discoveries);
  const soundOn = useDesk((s) => s.soundOn);
  const toggleSound = useDesk((s) => s.toggleSound);
  const { time, day } = useJaipurClock();
  const [hints, setHints] = useState(false);

  const apps = lightsOn && !found.includes('lights') ? APPS : [...APPS, { id: 'nightshift' as VictusApp, label: 'Night Shift', glyph: '☾' }];
  const current = apps.find((a) => a.id === app);

  return (
    <div className="app victus">
      <header className="os-bar">
        <span className="os-brand">victus</span>
        <span className="os-app">{current?.label ?? 'Desktop'}</span>
        <span className="os-right">
          <button className="os-pill" onClick={() => setHints((h) => !h)} aria-expanded={hints} title="Discoveries">
            ✦ {found.length}/{ALL_DISCOVERIES.length}
          </button>
          <button className="os-pill" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? 'Sound on' : 'Sound off'}
          </button>
          <span className="os-clock" title={`${profile.city} time`}>
            {day} · {time} <small>{profile.city}</small>
          </span>
        </span>
      </header>

      {hints && (
        <div className="os-pop" role="dialog" aria-label="Discoveries">
          <strong>Discoveries</strong>
          <ul>
            {ALL_DISCOVERIES.map((d) => (
              <li key={d} className={found.includes(d) ? 'got' : ''}>
                <span>{found.includes(d) ? '✦' : '·'}</span> {HINTS[d]}
              </li>
            ))}
          </ul>
          <button className="ghost" onClick={() => setHints(false)}>
            Close
          </button>
        </div>
      )}

      <main className="os-desktop">
        <div className={`wallpaper${app ? ' behind' : ''}`} aria-hidden>
          <span>{profile.name}</span>
          <small>{profile.oneLiner}</small>
        </div>
        {app && current && (
          <section className="os-window" aria-label={current.label}>
            <header className="win-bar">
              <span>{current.label}</span>
              <button className="win-close" onClick={() => openApp(null)} aria-label={`Close ${current.label}`}>
                ×
              </button>
            </header>
            <div className="win-body">
              {app === 'domtu' && <DomtuApp />}
              {app === 'playground' && <PlaygroundApp />}
              {app === 'about' && <AboutApp />}
              {app === 'contact' && <ContactApp />}
              {app === 'experiments' && <ExperimentsApp />}
              {app === 'nightshift' && <NightShiftApp />}
            </div>
          </section>
        )}
      </main>

      <nav className="os-dock" aria-label="Apps">
        {apps.map((a, i) => (
          <button key={a.id} className={app === a.id ? 'on' : ''} onClick={() => openApp(a.id)} data-autofocus={i === 0 ? '' : undefined}>
            <span className="glyph" aria-hidden>
              {a.glyph}
            </span>
            <span>{a.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
