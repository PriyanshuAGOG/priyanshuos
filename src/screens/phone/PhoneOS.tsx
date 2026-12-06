import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { profile } from '../../content/profile';
import { projects } from '../../content/projects';
import { takes } from '../../content/takes';
import { useJaipurClock } from '../../lib/useClock';
import { blip } from '../../lib/sound';
import { LightingControls } from '../../rgb/LightingControls';
import { RGB_SWATCHES, useRgb } from '../../rgb/rgb';
import { useProps } from '../../state/props';
import { useDesk } from '../../state/store';
import { Icon, type IconName } from '../victus/os/icons';
import { Calculator } from '../victus/os/apps/Calculator';
import { Mines } from '../victus/games/Mines';

/**
 * The phone on the desk: an original Android-style shell (no Google or vendor
 * artwork). Apps here reach Priyanshu for real (Mail, WhatsApp once a number is
 * supplied) and remote-control the desk (lights, RGB, name sign, sound, lamp).
 */
type PhoneApp =
  | 'mail'
  | 'whatsapp'
  | 'youtube'
  | 'linkedin'
  | 'projects'
  | 'takes'
  | 'gallery'
  | 'remote'
  | 'clock'
  | 'calc'
  | 'mines'
  | 'settings';

const APPS: Record<PhoneApp, { name: string; icon: IconName; tint: string }> = {
  mail: { name: 'Mail', icon: 'mail', tint: '#e8eefc' },
  whatsapp: { name: 'WhatsApp', icon: 'chat', tint: '#25d366' },
  youtube: { name: 'YouTube', icon: 'play', tint: '#ff2a2a' },
  linkedin: { name: 'LinkedIn', icon: 'briefcase', tint: '#0a66c2' },
  projects: { name: 'Projects', icon: 'folder', tint: '#ffd97a' },
  takes: { name: 'Takes', icon: 'pen', tint: '#f4efe6' },
  gallery: { name: 'Gallery', icon: 'photos', tint: '#ffe0f0' },
  remote: { name: 'Desk remote', icon: 'gauge', tint: '#1b1b22' },
  clock: { name: 'Clock', icon: 'clock', tint: '#1d2433' },
  calc: { name: 'Calculator', icon: 'calculator', tint: '#2a2f3a' },
  mines: { name: 'Mines', icon: 'mines', tint: '#d8e6ff' },
  settings: { name: 'Settings', icon: 'settings', tint: '#dfe3ea' },
};
const GRID: PhoneApp[] = ['projects', 'takes', 'gallery', 'linkedin', 'youtube', 'remote', 'clock', 'calc', 'mines', 'settings'];
const DOCK: PhoneApp[] = ['mail', 'whatsapp', 'remote', 'projects'];

export function PhoneOS() {
  const { time, day } = useJaipurClock();
  const [locked, setLocked] = useState(true);
  const [stack, setStack] = useState<PhoneApp[]>([]);
  const [shade, setShade] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [recents, setRecents] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const focused = useDesk((s) => s.phase === 'focused' && s.focus === 'phone');
  const [app, setApp] = useState<PhoneApp | null>(null);

  // Lock again whenever the visitor puts the phone down.
  useEffect(() => {
    if (!focused) {
      const t = setTimeout(() => {
        setLocked(true);
        setShade(false);
        setRecents(false);
      }, 800);
      return () => clearTimeout(t);
    }
  }, [focused]);

  const open = (a: PhoneApp) => {
    blip(1200, 0.03, 0.03);
    setDrawer(false);
    setShade(false);
    setRecents(false);
    setStack((s) => [...s.filter((x) => x !== a), a]);
    setApp(a);
  };
  const back = () => {
    if (shade) return setShade(false);
    if (recents) return setRecents(false);
    if (drawer) return setDrawer(false);
    setApp(null);
  };
  const home = () => {
    setShade(false);
    setDrawer(false);
    setRecents(false);
    setApp(null);
  };
  const unlock = () => {
    setUnlocking(true);
    blip(980, 0.06, 0.035);
    setTimeout(() => {
      setLocked(false);
      setUnlocking(false);
    }, 260);
  };

  // Android-style hardware keys: Esc is handled by the desk (put phone down).
  useEffect(() => {
    if (!focused) return;
    const on = (e: KeyboardEvent) => {
      if (locked && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        unlock();
      } else if (e.key === 'Backspace' && !(e.target instanceof HTMLInputElement) && (app || shade || drawer || recents)) {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  return (
    <div className="app phoneos">
      <StatusBar time={time} onPull={() => !locked && setShade((v) => !v)} />
      {locked ? (
        <LockScreen time={time} day={day} unlocking={unlocking} onUnlock={unlock} />
      ) : (
        <>
          <div className="ph-main">
            <Home time={time} day={day} onOpen={open} onDrawer={() => setDrawer(true)} />
            {drawer && <Drawer onOpen={open} onClose={() => setDrawer(false)} />}
            {stack.map((a) => (
              <div key={a} className={`ph-app${a === app && !recents ? ' top' : ''}`} hidden={a !== app || recents}>
                <AppBar title={APPS[a].name} onBack={back} />
                <div className="ph-app-body">{renderApp(a, open)}</div>
              </div>
            ))}
            {recents && (
              <Recents
                stack={stack}
                onOpen={open}
                onClose={(a) => {
                  setStack((s) => s.filter((x) => x !== a));
                  if (a === app) setApp(null);
                }}
                onClear={() => {
                  setStack([]);
                  setApp(null);
                  setRecents(false);
                }}
              />
            )}
            {shade && <Shade onClose={() => setShade(false)} onOpen={open} />}
          </div>
          <nav className="ph-navbar" aria-label="Navigation">
            <button aria-label="Back" onClick={back} data-autofocus>
              <Icon name="back" />
            </button>
            <button aria-label="Home" onClick={home}>
              <Icon name="home" />
            </button>
            <button aria-label="Recent apps" aria-pressed={recents} onClick={() => setRecents((v) => !v)}>
              <Icon name="recents" />
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

function renderApp(a: PhoneApp, open: (a: PhoneApp) => void): ReactNode {
  switch (a) {
    case 'mail':
      return <MailApp />;
    case 'whatsapp':
      return <WhatsApp onMail={() => open('mail')} />;
    case 'youtube':
      return <YouTube />;
    case 'linkedin':
      return <LinkedIn />;
    case 'projects':
      return <ProjectsApp />;
    case 'takes':
      return <TakesPhone />;
    case 'gallery':
      return <Gallery />;
    case 'remote':
      return <Remote />;
    case 'clock':
      return <ClockApp />;
    case 'calc':
      return <Calculator />;
    case 'mines':
      return (
        <div className="ph-mines">
          <Mines />
        </div>
      );
    case 'settings':
      return <SettingsApp />;
  }
}

/* ---------- shell ---------- */

function StatusBar({ time, onPull }: { time: string; onPull: () => void }) {
  const soundOn = useDesk((s) => s.soundOn);
  const rgbOn = useRgb((s) => s.mode !== 'off');
  return (
    <button className="ph-status" onClick={onPull} aria-label="Quick settings">
      <span>{time}</span>
      <i className="ph-punch" aria-hidden />
      <span className="ph-status-r">
        {rgbOn && <i className="ph-rgbdot" title="Desk RGB on" />}
        <Icon name={soundOn ? 'volume' : 'mute'} size="1em" />
        <Icon name="wifi" size="1em" />
      </span>
    </button>
  );
}

function LockScreen({ time, day, unlocking, onUnlock }: { time: string; day: string; unlocking: boolean; onUnlock: () => void }) {
  return (
    <div className={`ph-lock${unlocking ? ' out' : ''}`} onClick={onUnlock}>
      <div className="ph-lock-clock">
        <strong>{time}</strong>
        <span>{day} · {profile.city}</span>
      </div>
      <div className="ph-lock-note">
        <b>{profile.shortName}’s phone</b>
        <span>Tap the sensor or anywhere to open. Esc puts it back on the desk.</span>
      </div>
      <button className="ph-finger" aria-label="Unlock" onClick={(e) => (e.stopPropagation(), onUnlock())}>
        <Icon name="fingerprint" size="2.2em" />
      </button>
    </div>
  );
}

function AppIcon({ a, onOpen, label = true }: { a: PhoneApp; onOpen: (a: PhoneApp) => void; label?: boolean }) {
  const m = APPS[a];
  return (
    <button className="ph-icon" onClick={() => onOpen(a)} aria-label={m.name}>
      <i style={{ background: m.tint }}>
        <Icon name={m.icon} size="58%" />
      </i>
      {label && <span>{m.name}</span>}
    </button>
  );
}

function Home({ time, day, onOpen, onDrawer }: { time: string; day: string; onOpen: (a: PhoneApp) => void; onDrawer: () => void }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return (Object.keys(APPS) as PhoneApp[]).filter((a) => APPS[a].name.toLowerCase().includes(s));
  }, [q]);
  return (
    <div className="ph-home">
      <div className="ph-glance">
        <strong>{time}</strong>
        <span>{day} · {profile.city}</span>
        <em>{profile.oneLiner}</em>
      </div>
      <label className="ph-search">
        <Icon name="search" size="1.1em" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps" aria-label="Search apps" />
      </label>
      {hits.length > 0 && (
        <div className="ph-hits">
          {hits.map((a) => (
            <AppIcon key={a} a={a} onOpen={(x) => (setQ(''), onOpen(x))} />
          ))}
        </div>
      )}
      <div className="ph-grid">
        {GRID.map((a) => (
          <AppIcon key={a} a={a} onOpen={onOpen} />
        ))}
      </div>
      <button className="ph-drawer-handle" onClick={onDrawer} aria-label="All apps">
        <Icon name="grid" size="1em" /> All apps
      </button>
      <div className="ph-dock">
        {DOCK.map((a) => (
          <AppIcon key={a} a={a} onOpen={onOpen} label={false} />
        ))}
      </div>
    </div>
  );
}

function Drawer({ onOpen, onClose }: { onOpen: (a: PhoneApp) => void; onClose: () => void }) {
  return (
    <div className="ph-drawer">
      <button className="ph-grabber" onClick={onClose} aria-label="Close all apps" />
      <h2>All apps</h2>
      <div className="ph-grid">
        {(Object.keys(APPS) as PhoneApp[])
          .sort((a, b) => APPS[a].name.localeCompare(APPS[b].name))
          .map((a) => (
            <AppIcon key={a} a={a} onOpen={onOpen} />
          ))}
      </div>
    </div>
  );
}

function Recents({ stack, onOpen, onClose, onClear }: { stack: PhoneApp[]; onOpen: (a: PhoneApp) => void; onClose: (a: PhoneApp) => void; onClear: () => void }) {
  return (
    <div className="ph-recents">
      {stack.length === 0 ? (
        <p className="ph-empty">No recent apps</p>
      ) : (
        <>
          <div className="ph-cards">
            {[...stack].reverse().map((a) => (
              <div key={a} className="ph-card">
                <button className="ph-card-main" onClick={() => onOpen(a)}>
                  <i style={{ background: APPS[a].tint }}>
                    <Icon name={APPS[a].icon} size="60%" />
                  </i>
                  {APPS[a].name}
                </button>
                <button className="ph-card-x" aria-label={`Close ${APPS[a].name}`} onClick={() => onClose(a)}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <button className="ph-pill" onClick={onClear}>
            Clear all
          </button>
        </>
      )}
    </div>
  );
}

function AppBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="ph-appbar">
      <button aria-label="Back" onClick={onBack}>
        ←
      </button>
      <h1>{title}</h1>
    </header>
  );
}

/* ---------- quick settings: the desk's remote ---------- */

function Tile({ on, icon, label, sub, onClick }: { on: boolean; icon: IconName; label: string; sub?: string; onClick: () => void }) {
  return (
    <button className={`ph-tile${on ? ' on' : ''}`} aria-pressed={on} onClick={onClick}>
      <Icon name={icon} size="1.2em" />
      <span>
        <b>{label}</b>
        {sub && <small>{sub}</small>}
      </span>
    </button>
  );
}

function DeskTiles() {
  const lightsOn = useDesk((s) => s.lightsOn);
  const soundOn = useDesk((s) => s.soundOn);
  const { mode, zones, brightness, sign, set, cycleMode, toggleZone, cycleSign } = useRgb();
  const lampOn = useProps((s) => s.lampOn);
  const label = mode[0].toUpperCase() + mode.slice(1);
  return (
    <>
      <div className="ph-tiles">
        <Tile on={lightsOn} icon="sun" label="Room lights" sub={lightsOn ? 'On' : 'Off'} onClick={() => useDesk.getState().toggleLights()} />
        <Tile on={mode !== 'off'} icon="paint" label="Desk RGB" sub={label} onClick={() => useDesk.getState().toast(`Lighting: ${cycleMode()}`)} />
        <Tile on={zones.sign} icon="pen" label="Neon sign" sub={!zones.sign ? 'Off' : sign.follow ? 'Desk effect' : 'Own colour'} onClick={() => useDesk.getState().toast(cycleSign())} />
        <Tile on={soundOn} icon={soundOn ? 'volume' : 'mute'} label="Sound" sub={soundOn ? 'On' : 'Off'} onClick={() => useDesk.getState().toggleSound()} />
        <Tile on={lampOn} icon="moon" label="Moon lamp" sub={lampOn ? 'On' : 'Off'} onClick={() => useProps.getState().set({ lampOn: !lampOn })} />
        <Tile on={zones.keyboard} icon="widgets" label="Keyboard" sub={zones.keyboard ? 'RGB on' : 'RGB off'} onClick={() => toggleZone('keyboard')} />
      </div>
      <label className="ph-slider">
        <Icon name="sun" size="1.1em" />
        <input type="range" min={0} max={1} step={0.01} value={brightness} onChange={(e) => set({ brightness: +e.target.value })} aria-label="RGB brightness" />
      </label>
      <div className="ph-swatches">
        {RGB_SWATCHES.map((c) => (
          <button key={c} style={{ background: c }} aria-label={`All RGB ${c}`} onClick={() => set({ color: c, mode: mode === 'wave' || mode === 'spectrum' || mode === 'off' ? 'static' : mode })} />
        ))}
      </div>
    </>
  );
}

function Shade({ onClose, onOpen }: { onClose: () => void; onOpen: (a: PhoneApp) => void }) {
  return (
    <div className="ph-shade-wrap" onClick={onClose}>
      <div className="ph-shade" onClick={(e) => e.stopPropagation()}>
        <DeskTiles />
        <button className="ph-pill" onClick={() => onOpen('remote')}>
          More desk controls
        </button>
        <button className="ph-grabber" onClick={onClose} aria-label="Close quick settings" />
      </div>
    </div>
  );
}

/* ---------- apps ---------- */

function MailApp() {
  const [subject, setSubject] = useState('Hello from THE DESK');
  const [body, setBody] = useState('');
  const href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <div className="ph-form">
      <label>
        <span>To</span>
        <input value={profile.email} readOnly />
      </label>
      <label>
        <span>Subject</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} />
      </label>
      <label className="grow">
        <span>Message</span>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write to Priyanshu…" />
      </label>
      <a className="ph-cta" href={href}>
        Send with your mail app
      </a>
      <p className="ph-fine">Opens your own email app with this draft. Nothing is sent from this page.</p>
    </div>
  );
}

function WhatsApp({ onMail }: { onMail: () => void }) {
  const [text, setText] = useState('Hi Priyanshu, I found your desk.');
  if (!profile.whatsapp)
    return (
      <div className="ph-wa">
        <div className="ph-wa-head">
          <i>P</i>
          <div>
            <b>{profile.name}</b>
            <small>Number not supplied yet</small>
          </div>
        </div>
        <div className="ph-wa-chat">
          <p className="ph-bubble sys">Priyanshu hasn’t added a WhatsApp number to this site yet. Email reaches him today.</p>
        </div>
        <button className="ph-cta" onClick={onMail}>
          Write an email instead
        </button>
      </div>
    );
  const href = `https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(text)}`;
  return (
    <div className="ph-wa">
      <div className="ph-wa-head">
        <i>P</i>
        <div>
          <b>{profile.name}</b>
          <small>Opens in WhatsApp</small>
        </div>
      </div>
      <div className="ph-wa-chat">
        <p className="ph-bubble me">{text || '…'}</p>
      </div>
      <form
        className="ph-wa-compose"
        onSubmit={(e) => {
          e.preventDefault();
          window.open(href, '_blank', 'noopener');
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
        <button aria-label="Send on WhatsApp">➤</button>
      </form>
    </div>
  );
}

function YouTube() {
  return (
    <div className="ph-yt">
      <div className="ph-yt-hero">
        <Icon name="play" size="3em" />
      </div>
      <h2>{profile.shortName}</h2>
      {profile.youtube ? (
        <a className="ph-cta" href={profile.youtube} target="_blank" rel="noopener noreferrer">
          Open the channel
        </a>
      ) : (
        <p className="ph-empty">No channel linked yet. Videos will show up here once Priyanshu adds one.</p>
      )}
    </div>
  );
}

function LinkedIn() {
  return (
    <div className="ph-li">
      <div className="ph-li-cover" />
      <div className="ph-li-avatar">P</div>
      <h2>{profile.name}</h2>
      <p>{profile.oneLiner}</p>
      <small>{profile.city}, India</small>
      <a className="ph-cta" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
        View profile on LinkedIn
      </a>
      <p className="ph-fine">Opens linkedin.com in a new tab. Posts are not copied here.</p>
    </div>
  );
}

function ProjectsApp() {
  const [sel, setSel] = useState<string | null>(null);
  const p = sel ? projects.find((x) => x.id === sel) : null;
  if (p)
    return (
      <article className="ph-case">
        <button className="ph-link" onClick={() => setSel(null)}>
          ← All projects
        </button>
        {p.media.hero && <img src={p.media.hero} alt={`${p.name} landing page`} />}
        <small>{p.kind} · {p.status}</small>
        <h2>{p.name}</h2>
        <p className="ph-lede">{p.tagline}</p>
        <p>{p.presents}</p>
        {p.features.length > 0 && (
          <>
            <h3>On the live site</h3>
            <ul>
              {p.features.slice(0, 5).map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </>
        )}
        {p.url && (
          <a className="ph-cta" href={p.url} target="_blank" rel="noopener noreferrer">
            Visit site
          </a>
        )}
        <p className="ph-fine">{p.sourceNote}</p>
      </article>
    );
  return (
    <ul className="ph-list">
      {projects.map((x) => (
        <li key={x.id}>
          <button onClick={() => setSel(x.id)}>
            {x.media.hero ? <img src={x.media.hero} alt="" /> : <i />}
            <span>
              <b>{x.name}</b>
              <small>{x.kind}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function TakesPhone() {
  const [sel, setSel] = useState<string | null>(null);
  const t = sel ? takes.find((x) => x.id === sel) : null;
  if (t)
    return (
      <article className="ph-case">
        <button className="ph-link" onClick={() => setSel(null)}>
          ← All takes
        </button>
        {t.placeholder && <small className="ph-tag">Sample layout</small>}
        <h2>{t.title}</h2>
        <p className="ph-lede">{t.dek}</p>
        {t.body.map((b) => (
          <p key={b}>{b}</p>
        ))}
      </article>
    );
  return (
    <ul className="ph-list text">
      {takes.map((x) => (
        <li key={x.id}>
          <button onClick={() => setSel(x.id)}>
            <span>
              <b>{x.title}</b>
              <small>{x.placeholder ? 'Sample · ' : ''}{x.dek}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Gallery() {
  const pics = useMemo(() => projects.flatMap((p) => [p.media.hero, p.media.detail].filter((s): s is string => !!s).map((src) => ({ src, name: p.name }))), []);
  const [open, setOpen] = useState<number | null>(null);
  if (open !== null)
    return (
      <div className="ph-viewer" onClick={() => setOpen(null)}>
        <img src={pics[open].src} alt={pics[open].name} />
        <span>{pics[open].name} · tap to close</span>
      </div>
    );
  return (
    <div className="ph-gallery">
      {pics.map((p, i) => (
        <button key={p.src} onClick={() => setOpen(i)} aria-label={p.name}>
          <img src={p.src} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}

function Remote() {
  const back = useDesk((s) => s.back);
  const goTo = (id: 'work' | 'takes' | 'victus') => {
    back();
    // Wait for the camera to settle back to the overview, then lean into the next screen.
    const t0 = performance.now();
    const tick = () => {
      if (useDesk.getState().phase === 'overview') useDesk.getState().focusScreen(id);
      else if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  return (
    <div className="ph-remote">
      <h3>Desk</h3>
      <DeskTiles />
      <h3>Jump to a screen</h3>
      <div className="ph-jump">
        <button onClick={() => goTo('work')}>
          <Icon name="monitor" size="1.2em" />
          Left monitor
        </button>
        <button onClick={() => goTo('victus')}>
          <Icon name="monitor" size="1.2em" />
          Laptop
        </button>
        <button onClick={() => goTo('takes')}>
          <Icon name="monitor" size="1.2em" />
          Right monitor
        </button>
      </div>
      <h3>Lighting</h3>
      <LightingControls compact />
    </div>
  );
}

function ClockApp() {
  const [tab, setTab] = useState<'clock' | 'stopwatch'>('clock');
  const [now, setNow] = useState(() => new Date());
  const [run, setRun] = useState(false);
  const [acc, setAcc] = useState(0);
  const start = useRef(0);
  const [laps, setLaps] = useState<number[]>([]);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), run ? 47 : 1000);
    return () => clearInterval(id);
  }, [run]);
  const elapsed = acc + (run ? now.getTime() - start.current : 0);
  const fmt = (ms: number) => {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const c = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
  };
  const zones: [string, string][] = [
    [profile.city, profile.timeZone],
    ['London', 'Europe/London'],
    ['New York', 'America/New_York'],
    ['Singapore', 'Asia/Singapore'],
  ];
  return (
    <div className="ph-clock">
      <div className="ph-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'clock'} onClick={() => setTab('clock')}>
          Clock
        </button>
        <button role="tab" aria-selected={tab === 'stopwatch'} onClick={() => setTab('stopwatch')}>
          Stopwatch
        </button>
      </div>
      {tab === 'clock' ? (
        <ul className="ph-zones">
          {zones.map(([n, tz]) => (
            <li key={tz}>
              <span>{n}</span>
              <b>{new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(now)}</b>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ph-sw">
          <strong>{fmt(elapsed)}</strong>
          <div>
            <button
              className="ph-pill"
              onClick={() => {
                if (run) {
                  setAcc(elapsed);
                  setRun(false);
                } else {
                  start.current = Date.now();
                  setNow(new Date());
                  setRun(true);
                }
              }}
            >
              {run ? 'Pause' : elapsed ? 'Resume' : 'Start'}
            </button>
            <button
              className="ph-pill ghost"
              onClick={() => {
                if (run) setLaps((l) => [elapsed, ...l]);
                else {
                  setAcc(0);
                  setLaps([]);
                }
              }}
            >
              {run ? 'Lap' : 'Reset'}
            </button>
          </div>
          <ol>
            {laps.map((l, i) => (
              <li key={i}>
                <span>Lap {laps.length - i}</span>
                <b>{fmt(l)}</b>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function SettingsApp() {
  const soundOn = useDesk((s) => s.soundOn);
  return (
    <ul className="ph-settings">
      <li>
        <span>
          <b>Sound</b>
          <small>Site sound effects (off by default)</small>
        </span>
        <button className={`ph-switch${soundOn ? ' on' : ''}`} role="switch" aria-checked={soundOn} aria-label="Sound" onClick={() => useDesk.getState().toggleSound()} />
      </li>
      <li>
        <span>
          <b>Lighting</b>
          <small>Open Desk remote for every RGB setting</small>
        </span>
      </li>
      <li>
        <span>
          <b>About phone</b>
          <small>Owner: {profile.name}. Model: not supplied yet. Software: THE DESK phone shell (original design).</small>
        </span>
      </li>
      <li>
        <span>
          <b>Privacy</b>
          <small>This phone keeps nothing. Mail and WhatsApp hand off to your own apps.</small>
        </span>
      </li>
    </ul>
  );
}
