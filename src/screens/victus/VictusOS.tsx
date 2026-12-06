import { useEffect, useMemo, useRef, useState } from 'react';
import { now as nowBoard, profile } from '../../content/profile';
import { projects } from '../../content/projects';
import { setVolume } from '../../lib/sound';
import { RGB_MODES, useRgb } from '../../rgb/rgb';
import { ALL_DISCOVERIES, useDesk, type Discovery } from '../../state/store';
import { APPS, DESKTOP, PINNED_START, PINNED_TASKBAR, openApp } from './os/apps';
import { documents } from './os/fs';
import { Icon, type IconName } from './os/icons';
import { DISPLAYS, useOS, type AppId, type Display, type Panel, type Rect } from './os/osStore';
import { Wallpaper } from './os/Wallpaper';
import { Window } from './os/Window';

const TZ = profile.timeZone;
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });
const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const longDate = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const bigTime = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: false });

function useNow(ms = 10000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const HINTS: Record<Discovery, string> = {
  typed: 'Type on your own keyboard while you look at the desk.',
  domtu: 'Spell the companion’s name on your keyboard.',
  shipped: 'Ship a build in Ship It.',
  lights: 'Find the light switch behind the monitors.',
};
const FOUND: Record<Discovery, string> = {
  typed: 'The desk keyboard follows your own keystrokes.',
  domtu: 'Domtu noticed you. It still isn’t connected to any AI, though.',
  shipped: 'Your build reached production.',
  lights: 'Night Shift is now on the desktop.',
};

/**
 * The HP Victus runs a small, original Windows-style shell: lock screen,
 * desktop, windows, taskbar, Start, quick settings and a notification centre.
 * Everything inside is built for this site; no Microsoft code, logos or art.
 */
export const DISPLAY_NAME: Record<Display, string> = { work: 'Left monitor', victus: 'Laptop', takes: 'Right monitor' };

export function VictusOS({ display = 'victus' }: { display?: Display }) {
  const power = useOS((s) => s.power);
  const locked = useOS((s) => s.locked[display]);
  const brightness = useOS((s) => s.brightness);
  const nightLight = useOS((s) => s.nightLight);
  const deskFocus = useDesk((s) => s.focus);

  useOsEffects(display === 'victus');
  // Leaning into a screen makes it the display new windows open on.
  useEffect(() => {
    if (deskFocus === display) useOS.getState().setActive(display);
  }, [deskFocus, display]);

  return (
    <div className={`app winos display-${display}`} onPointerDownCapture={() => useOS.getState().setActive(display)}>
      {power === 'off' ? <PowerOff /> : power === 'restarting' ? <Booting /> : locked ? <LockScreen display={display} /> : <Desktop display={display} />}
      <div className="winos-dim" style={{ opacity: 1 - brightness }} aria-hidden />
      {nightLight && <div className="winos-night" aria-hidden />}
    </div>
  );
}

/** Side effects tying the OS to the rest of the desk. */
function useOsEffects(primary: boolean) {
  const volume = useOS((s) => s.volume);
  useEffect(() => {
    if (primary) setVolume(volume);
  }, [volume, primary]);
  const found = useDesk((s) => s.discoveries);
  const seen = useRef(found);
  useEffect(() => {
    if (!primary) return;
    const fresh = found.filter((d) => !seen.current.includes(d));
    seen.current = found;
    fresh.forEach((d) => useOS.getState().notify('Discovery found', FOUND[d]));
  }, [found, primary]);
}

function PowerOff() {
  return (
    <div className="winos-off">
      <button className="winos-power" onClick={() => useOS.getState().powerOn()} data-autofocus="" aria-label="Power on">
        <Icon name="power" size="2.2em" />
      </button>
      <span>Press to power on</span>
    </div>
  );
}

function Booting() {
  return (
    <div className="winos-boot" role="status">
      <Icon name="start" size="4em" />
      <div className="winos-spinner" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>
      <span className="sr-only">Starting</span>
    </div>
  );
}

function LockScreen({ display }: { display: Display }) {
  const now = useNow();
  const wallpaper = useOS((s) => s.wallpaper);
  const [out, setOut] = useState(false);
  const unlock = () => {
    if (out) return;
    setOut(true);
    setTimeout(() => useOS.getState().unlock(display), 380);
  };
  return (
    <div
      className={`winos-lock${out ? ' out' : ''}`}
      onClick={unlock}
      onKeyDown={(e) => {
        if (e.key === 'Escape') return;
        e.preventDefault();
        unlock();
      }}
    >
      <Wallpaper index={wallpaper} display={display} />
      <div className="lock-clock">
        <span className="lock-time">{bigTime.format(now)}</span>
        <span className="lock-date">{longDate.format(now)}</span>
        <span className="lock-where">{profile.city}</span>
      </div>
      <button className="lock-hint" data-autofocus="" onClick={unlock}>
        <span className="lock-avatar">P</span>
        <strong>{profile.name}</strong>
        <span>Click or press any key to sign in</span>
      </button>
    </div>
  );
}

function Desktop({ display }: { display: Display }) {
  const allWins = useOS((s) => s.wins);
  const wins = useMemo(() => allWins.filter((w) => w.display === display), [allWins, display]);
  const panel = useOS((s) => (s.panelDisplay === display ? s.panel : null));
  const wallpaper = useOS((s) => s.wallpaper);
  const launch = useOS((s) => s.launch);
  const mobile = useDesk((s) => s.mobile);
  const lightsOn = useDesk((s) => s.lightsOn);
  const found = useDesk((s) => s.discoveries);
  const ref = useRef<HTMLDivElement>(null);
  const [snap, setSnap] = useState<Rect | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const [refresh, setRefresh] = useState(0);

  const icons = useMemo(() => (lightsOn && !found.includes('lights') ? DESKTOP : [...DESKTOP, { app: 'nightshift' as AppId }]), [lightsOn, found]);

  // Welcome note, once per session.
  useEffect(() => {
    if (display === 'victus' && useOS.getState().notes.length === 0)
      useOS.getState().notify('Welcome', 'Double-click an icon to open it. Drag windows by their title bar, snap them to an edge, or send them to another screen from the maximise button.');
  }, [display]);

  // Esc closes an open menu or flyout first; only then does it take you back to the desk.
  // Capture phase on window, so it runs before the desk's global key handler wherever focus is.
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  useEffect(() => {
    // Only the screen you are leaning into listens to the keyboard.
    const mine = () => {
      const d = useDesk.getState();
      return d.phase === 'focused' && d.focus === display;
    };
    let winTap = false;
    const onKey = (e: KeyboardEvent) => {
      const os = useOS.getState();
      const myPanel = os.panel && os.panelDisplay === display;
      if (e.key === 'Meta' || e.key === 'OS') {
        winTap = true;
        return;
      }
      winTap = false;
      if (e.key !== 'Escape') return;
      if (ctxRef.current || myPanel) {
        e.preventDefault();
        setCtx(null);
        if (myPanel) os.setPanel(null);
        os.setPeek(null);
        return;
      }
      // Esc over a full-screen game minimises the game first (like leaving full screen).
      const game = os.wins.find((w) => w.display === display && APPS[w.app].kiosk && !w.min);
      if (game && mine()) {
        e.preventDefault();
        os.minimize(game.id);
        os.setPeek(null);
      }
    };
    // Tapping the Windows / Command key on its own opens Start, as on a real PC.
    // (On Windows the system may also catch that key; the taskbar's Start button always works.)
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.key === 'Meta' || e.key === 'OS') && winTap && mine()) {
        useOS.getState().togglePanel('start', display);
        useOS.getState().setPeek(display);
      }
      winTap = false;
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [display]);

  // Touchpad gestures on the wallpaper. Browsers never see three-finger swipes (the
  // operating system keeps them), so the two-finger version does the same job:
  // swipe up = Task View, swipe down = show the desktop.
  const swipe = useRef({ sum: 0, t: 0, fired: 0 });
  const onDesktopWheel = (e: React.WheelEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('.win, .winos-flyout, .winos-taskview, .winos-ctx, .webgame')) return;
    const now = performance.now();
    const g = swipe.current;
    if (now - g.t > 700) g.sum = 0;
    g.t = now;
    if (now - g.fired < 900) return;
    g.sum += e.deltaY;
    if (g.sum < -140) {
      g.fired = now;
      g.sum = 0;
      const os = useOS.getState();
      // Over a full-screen game, Task View also minimises the game, like leaving full screen.
      os.wins.filter((w) => w.display === display && APPS[w.app].kiosk && !w.min).forEach((w) => os.minimize(w.id));
      os.setPeek(null);
      os.openPanel('taskview', display);
    } else if (g.sum > 140) {
      g.fired = now;
      g.sum = 0;
      useOS.getState().showDesktop(display);
    }
  };
  const peek = useOS((s) => s.peek === display);

  const openIcon = (app: AppId, arg?: string) => {
    setSel(null);
    launch(app, arg, APPS[app].size, display);
  };
  const kiosk = wins.filter((w) => APPS[w.app].kiosk && !w.min).sort((a, b) => b.z - a.z)[0];

  const menuAt = (e: React.MouseEvent) => {
    e.preventDefault();
    const box = ref.current!.getBoundingClientRect();
    // Client coordinates → layout coordinates (the screen may be a projected 3D plane).
    const sx = ref.current!.offsetWidth / box.width;
    const sy = ref.current!.offsetHeight / box.height;
    setCtx({ x: (e.clientX - box.left) * sx, y: (e.clientY - box.top) * sy });
    useOS.getState().setPanel(null);
  };

  return (
    <div className={`winos-root${kiosk ? ' kiosk-on' : ''}${kiosk && (peek || panel) ? ' kiosk-peek' : ''}`} onWheel={onDesktopWheel}>
      <div
        className="winos-desktop"
        ref={ref}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            setSel(null);
            setCtx(null);
            useOS.getState().setPanel(null);
          }
        }}
        onContextMenu={(e) => e.target === e.currentTarget && menuAt(e)}
      >
        <Wallpaper index={wallpaper} display={display} />
        <ul className="winos-icons" key={refresh} onContextMenu={menuAt}>
          {icons.map(({ app, label, arg, icon }) => (
            <li key={app + (arg ?? '')}>
              <button
                className={sel === app + (arg ?? '') ? 'sel' : ''}
                onClick={() => (mobile ? openIcon(app, arg) : setSel(app + (arg ?? '')))}
                onDoubleClick={() => openIcon(app, arg)}
                onKeyDown={(e) => e.key === 'Enter' && openIcon(app, arg)}
                onContextMenu={(e) => e.stopPropagation()}
              >
                <Icon name={icon ?? APPS[app].icon} size="2.6em" />
                <span>{label ?? APPS[app].title}</span>
              </button>
            </li>
          ))}
        </ul>

        {wins.map((w) => {
          const def = APPS[w.app];
          const C = def.Component;
          if (def.kiosk) return null;
          return (
            <Window key={w.id} win={w} title={w.app === 'notepad' && w.arg ? `${w.arg} — Notepad` : def.title} icon={def.icon} desktop={ref} onSnapPreview={setSnap} contain={def.contain}>
              {def.doc ? (
                <div className="win-doc">
                  <C win={w} />
                </div>
              ) : (
                <C win={w} />
              )}
            </Window>
          );
        })}

        {snap && <div className="winos-snap" style={{ left: `${snap.x * 100}%`, top: `${snap.y * 100}%`, width: `${snap.w * 100}%`, height: `${snap.h * 100}%` }} />}

        {ctx && <ContextMenu at={ctx} close={() => setCtx(null)} refresh={() => setRefresh((r) => r + 1)} />}
        {panel === 'start' && <StartMenu />}
        {panel === 'quick' && <QuickSettings />}
        {(panel === 'calendar' || panel === 'notifications') && <NotificationCentre />}
        {panel === 'taskview' && <TaskView display={display} />}
        {panel === 'widgets' && <Widgets />}
      </div>
      <Taskbar display={display} />
      {wins
        .filter((w) => APPS[w.app].kiosk)
        .map((w) => {
          const C = APPS[w.app].Component;
          return (
            <div key={w.id} className="winos-kiosk" hidden={w.min || w !== kiosk} style={{ zIndex: 9700 }}>
              <C win={w} />
            </div>
          );
        })}
    </div>
  );
}

/** Task View: every window on every display. Click one to bring it forward, or send it to another screen. */
function TaskView({ display }: { display: Display }) {
  const wins = useOS((s) => s.wins);
  const { focusWin, moveTo, setPanel } = useOS.getState();
  return (
    <div className="winos-taskview" role="dialog" aria-label="Task view" onPointerDown={(e) => e.target === e.currentTarget && setPanel(null)}>
      {DISPLAYS.map((d) => {
        const list = wins.filter((w) => w.display === d);
        return (
          <section key={d} className={d === display ? 'here' : ''}>
            <h3>
              <Icon name="monitor" size="1.1em" /> {DISPLAY_NAME[d]}
              {d === display && <small> · this screen</small>}
            </h3>
            {list.length === 0 ? (
              <p className="muted">Nothing open</p>
            ) : (
              <div className="tv-cards">
                {list.map((w) => (
                  <div key={w.id} className="tv-card">
                    <button
                      className="tv-main"
                      onClick={() => {
                        if (w.display === display) focusWin(w.id);
                        else moveTo(w.id, display);
                        setPanel(null);
                      }}
                    >
                      <Icon name={APPS[w.app].icon} size="2.4em" />
                      <span>{APPS[w.app].title}</span>
                      <small>{w.min ? 'Minimised' : w.display === display ? 'Open here' : 'Bring here'}</small>
                    </button>
                    <button className="tv-x" aria-label={`Close ${APPS[w.app].title}`} onClick={() => useOS.getState().close(w.id)}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Widgets: real things only — the time in Jaipur, what's being built, desk lighting and discoveries. */
function Widgets() {
  const now = useNow(15000);
  const found = useDesk((s) => s.discoveries);
  const rgb = useRgb();
  const lightsOn = useDesk((s) => s.lightsOn);
  return (
    <div className="winos-flyout winos-widgets" role="dialog" aria-label="Widgets" onPointerDown={(e) => e.stopPropagation()}>
      <section className="wd-card wd-time">
        <strong>{bigTime.format(now)}</strong>
        <span>{longDate.format(now)} · {profile.city}</span>
      </section>
      <section className="wd-card">
        <h4>Building now</h4>
        <ul>
          {nowBoard.building.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>
      <section className="wd-card">
        <h4>Learning</h4>
        <ul>
          {nowBoard.learning.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>
      <section className="wd-card">
        <h4>Desk</h4>
        <div className="wd-row">
          <button className={lightsOn ? 'on' : ''} onClick={() => useDesk.getState().toggleLights()}>
            Room lights
          </button>
          <button
            className={rgb.mode !== 'off' ? 'on' : ''}
            onClick={() => {
              const m = rgb.cycleMode();
              useDesk.getState().toast(`Lighting: ${RGB_MODES.find((x) => x.id === m)?.label ?? m}`);
            }}
          >
            RGB · {RGB_MODES.find((m) => m.id === rgb.mode)?.label}
          </button>
          <button className={rgb.zones.sign ? 'on' : ''} onClick={() => useDesk.getState().toast(rgb.cycleSign())}>
            Neon sign
          </button>
        </div>
      </section>
      <section className="wd-card">
        <h4>
          Discoveries {found.length}/{ALL_DISCOVERIES.length}
        </h4>
        <div className="wd-dots">
          {ALL_DISCOVERIES.map((d) => (
            <i key={d} className={found.includes(d) ? 'got' : ''} />
          ))}
        </div>
      </section>
    </div>
  );
}

let untitled = 0;

function ContextMenu({ at, close, refresh }: { at: { x: number; y: number }; close: () => void; refresh: () => void }) {
  const launch = useOS((s) => s.launch);
  const item = (icon: IconName, label: string, fn: () => void) => (
    <button
      role="menuitem"
      onClick={() => {
        fn();
        close();
      }}
    >
      <Icon name={icon} size="1.1em" /> {label}
    </button>
  );
  return (
    <div className="winos-ctx" role="menu" style={{ left: at.x, top: at.y }} onPointerDown={(e) => e.stopPropagation()}>
      {item('restart', 'Refresh', refresh)}
      <hr />
      {item('image', 'Personalise', () => launch('settings', 'personalization', APPS.settings.size))}
      {item('lighting', 'Lighting', () => launch('settings', 'lighting', APPS.settings.size))}
      {item('terminal', 'Open in Terminal', () => openApp(launch, 'terminal'))}
      {item('gauge', 'Task Manager', () => openApp(launch, 'taskmgr'))}
      <hr />
      {item('file', 'New text document', () => launch('notepad', `Untitled${untitled++ ? ` ${untitled}` : ''}.txt`, APPS.notepad.size))}
    </div>
  );
}

function Taskbar({ display }: { display: Display }) {
  const allWins = useOS((s) => s.wins);
  const wins = useMemo(() => allWins.filter((w) => w.display === display), [allWins, display]);
  const focus = useOS((s) => s.focus);
  const panel = useOS((s) => (s.panelDisplay === display ? s.panel : null));
  const unread = useOS((s) => s.unread);
  const volume = useOS((s) => s.volume);
  const soundOn = useDesk((s) => s.soundOn);
  const { taskbarClick, launch } = useOS.getState();
  const togglePanel = (p: Exclude<Panel, null>) => useOS.getState().togglePanel(p, display);
  const now = useNow();

  const running = wins.map((w) => w.app).filter((a) => !PINNED_TASKBAR.includes(a));
  const items = [...PINNED_TASKBAR, ...running.filter((a, i) => running.indexOf(a) === i)];

  const click = (app: AppId) => {
    if (!wins.some((w) => w.app === app)) return launch(app, undefined, APPS[app].size, display);
    taskbarClick(app, display);
  };

  return (
    <footer
      className="winos-taskbar"
      onPointerLeave={() => {
        // A taskbar that peeked over a full-screen game hides again when the pointer leaves it.
        if (!useOS.getState().panel) useOS.getState().setPeek(null);
      }}
    >
      <button className={`tb-btn tb-widgets${panel === 'widgets' ? ' on' : ''}`} onClick={() => togglePanel('widgets')} aria-label="Widgets">
        <Icon name="widgets" size="1.4em" />
        <span>{profile.city}</span>
      </button>
      <div className="tb-center">
        <button className={`tb-btn tb-start${panel === 'start' ? ' on' : ''}`} onClick={() => togglePanel('start')} aria-label="Start" aria-expanded={panel === 'start'}>
          <Icon name="start" size="1.6em" />
        </button>
        <button
          className="tb-search"
          onClick={() => {
            togglePanel('start');
            setTimeout(() => document.querySelector<HTMLInputElement>(`.display-${display} .sm-search input`)?.focus({ preventScroll: true }), 30);
          }}
        >
          <Icon name="search" size="1.1em" /> <span>Search</span>
        </button>
        <button className={`tb-btn tb-taskview${panel === 'taskview' ? ' on' : ''}`} onClick={() => togglePanel('taskview')} aria-label="Task view">
          <Icon name="taskview" size="1.4em" />
        </button>
        {items.map((app) => {
          const w = wins.find((x) => x.app === app);
          const active = w && focus === w.id && !w.min;
          return (
            <button key={app} className={`tb-btn${w ? ' running' : ''}${active ? ' active' : ''}`} onClick={() => click(app)} title={APPS[app].title} aria-label={APPS[app].title}>
              <Icon name={APPS[app].icon} size="1.6em" />
            </button>
          );
        })}
      </div>
      <div className="tb-tray">
        <button className={`tb-tray-btn tb-quick${panel === 'quick' ? ' on' : ''}`} onClick={() => togglePanel('quick')} aria-label="Quick settings">
          <Icon name="wifi" size="1.05em" />
          <Icon name={soundOn && volume > 0 ? 'volume' : 'mute'} size="1.05em" />
          <Icon name="plug" size="1.05em" />
        </button>
        <button className={`tb-tray-btn tb-clock${panel === 'calendar' ? ' on' : ''}`} onClick={() => togglePanel('calendar')} aria-label="Calendar and notifications">
          <span>
            {timeFmt.format(now)}
            <br />
            {dateFmt.format(now).replaceAll('/', '-')}
          </span>
          <span className="tb-bell">
            <Icon name="bell" size="1.05em" />
            {unread > 0 && <em>{unread}</em>}
          </span>
        </button>
      </div>
    </footer>
  );
}

type Hit = { key: string; icon: IconName; title: string; sub: string; go: () => void };

function StartMenu() {
  const launch = useOS((s) => s.launch);
  const [q, setQ] = useState('');
  const [powerMenu, setPowerMenu] = useState(false);
  const { lock, restart, shutdown } = useOS.getState();

  const hits = useMemo<Hit[]>(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const apps = (Object.keys(APPS) as AppId[])
      .filter((a) => a !== 'nightshift' && APPS[a].title.toLowerCase().includes(t))
      .map((a) => ({ key: a, icon: APPS[a].icon, title: APPS[a].title, sub: APPS[a].kind === 'game' ? 'Game' : 'App', go: () => openApp(launch, a) }));
    const projs = projects
      .filter((p) => `${p.name} ${p.kind}`.toLowerCase().includes(t))
      .map((p) => ({ key: p.id, icon: 'link' as IconName, title: p.name, sub: p.kind, go: () => launch('browser', `desk://projects/${p.id}`, APPS.browser.size) }));
    const docs = Object.keys(documents)
      .filter((n) => n.toLowerCase().includes(t) || documents[n].toLowerCase().includes(t))
      .map((n) => ({ key: n, icon: 'file' as IconName, title: n, sub: 'Document', go: () => launch('notepad', n, APPS.notepad.size) }));
    const web = { key: 'web', icon: 'search' as IconName, title: `Search this desk for “${q.trim()}”`, sub: 'Browser', go: () => launch('browser', `desk://search/${encodeURIComponent(q.trim())}`, APPS.browser.size) };
    return [...apps, ...projs, ...docs, web].slice(0, 9);
  }, [q, launch]);

  return (
    <div className="winos-flyout winos-start" role="dialog" aria-label="Start" onPointerDown={(e) => e.stopPropagation()}>
      <label className="sm-search">
        <Icon name="search" size="1.1em" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for apps, projects and documents"
          aria-label="Search"
          onKeyDown={(e) => e.key === 'Enter' && hits[0]?.go()}
        />
      </label>
      {q ? (
        <div className="sm-results">
          <h3>Best matches</h3>
          {hits.map((h) => (
            <button key={h.key} onClick={h.go}>
              <Icon name={h.icon} size="1.6em" />
              <span>
                <strong>{h.title}</strong>
                <small>{h.sub}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <h3>Pinned</h3>
          <div className="sm-grid">
            {PINNED_START.map((a) => (
              <button key={a} onClick={() => openApp(launch, a)}>
                <Icon name={APPS[a].icon} size="2em" />
                <span>{APPS[a].title}</span>
              </button>
            ))}
          </div>
          <h3>Recommended</h3>
          <div className="sm-rec">
            {projects.slice(0, 6).map((p) => (
              <button key={p.id} onClick={() => launch('browser', `desk://projects/${p.id}`, APPS.browser.size)}>
                <Icon name="link" size="1.6em" />
                <span>
                  <strong>{p.name}</strong>
                  <small>{p.kind}</small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <footer className="sm-foot">
        <button className="sm-user" onClick={() => openApp(launch, 'about')}>
          <span className="lock-avatar small">P</span> {profile.name}
        </button>
        <div className="sm-power-wrap">
          {powerMenu && (
            <div className="sm-power-menu" role="menu">
              <button role="menuitem" onClick={lock}>
                <Icon name="lock" size="1.1em" /> Lock
              </button>
              <button role="menuitem" onClick={restart}>
                <Icon name="restart" size="1.1em" /> Restart
              </button>
              <button role="menuitem" onClick={shutdown}>
                <Icon name="power" size="1.1em" /> Shut down
              </button>
            </div>
          )}
          <button className="sm-power" aria-label="Power" aria-expanded={powerMenu} onClick={() => setPowerMenu((p) => !p)}>
            <Icon name="power" size="1.2em" />
          </button>
        </div>
      </footer>
    </div>
  );
}

function QuickSettings() {
  const os = useOS();
  const desk = useDesk();
  const rgb = useRgb();
  const tile = (on: boolean, icon: IconName, label: string, fn: () => void, sub?: string) => (
    <button className={`qs-tile${on ? ' on' : ''}`} aria-pressed={on} onClick={fn}>
      <Icon name={icon} size="1.2em" />
      <span>{label}</span>
      {sub && <small>{sub}</small>}
    </button>
  );
  const modeLabel = RGB_MODES.find((m) => m.id === rgb.mode)?.label ?? rgb.mode;
  return (
    <div className="winos-flyout winos-quick" role="dialog" aria-label="Quick settings" onPointerDown={(e) => e.stopPropagation()}>
      <div className="qs-tiles">
        {tile(desk.lightsOn, 'lightsout', 'Room lights', desk.toggleLights)}
        {tile(os.nightLight, 'moon', 'Night light', () => os.set({ nightLight: !os.nightLight }))}
        {tile(desk.soundOn, desk.soundOn ? 'volume' : 'mute', 'Sound', desk.toggleSound, desk.soundOn ? 'On' : 'Off')}
        {tile(rgb.mode !== 'off', 'lighting', 'RGB', () => {
          const m = rgb.cycleMode();
          desk.toast(`Lighting: ${RGB_MODES.find((x) => x.id === m)?.label ?? m}`);
        }, modeLabel)}
      </div>
      <label className="qs-slider">
        <Icon name="sun" size="1.1em" />
        <input type="range" min={0.35} max={1} step={0.01} value={os.brightness} onChange={(e) => os.set({ brightness: +e.target.value })} aria-label="Brightness" />
      </label>
      <label className="qs-slider">
        <Icon name={os.volume > 0 ? 'volume' : 'mute'} size="1.1em" />
        <input type="range" min={0} max={1} step={0.01} value={os.volume} onChange={(e) => os.set({ volume: +e.target.value })} aria-label="Volume" />
      </label>
      <footer className="qs-foot">
        <span>
          <Icon name="plug" size="1em" /> Plugged in
        </span>
        <button aria-label="Lighting settings" onClick={() => os.launch('settings', 'lighting', APPS.settings.size)}>
          <Icon name="settings" size="1.1em" />
        </button>
      </footer>
    </div>
  );
}

function NotificationCentre() {
  const notes = useOS((s) => s.notes);
  const found = useDesk((s) => s.discoveries);
  const now = useNow(30000);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now).map((p) => [p.type, p.value]));
  const y = +parts.year;
  const m = +parts.month - 1;
  const today = +parts.day;
  const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)));

  return (
    <div className="winos-flyout winos-notes" role="dialog" aria-label="Notifications and calendar" onPointerDown={(e) => e.stopPropagation()}>
      <section className="nc-card">
        <header>
          <strong>Notifications</strong>
          {notes.length > 0 && (
            <button className="link" onClick={() => useOS.setState({ notes: [] })}>
              Clear all
            </button>
          )}
        </header>
        {notes.length === 0 ? (
          <p className="muted">No new notifications</p>
        ) : (
          notes.map((n) => (
            <article key={n.id} className="nc-note">
              <strong>{n.title}</strong>
              <p>{n.body}</p>
            </article>
          ))
        )}
        <h4>
          Discoveries {found.length}/{ALL_DISCOVERIES.length}
        </h4>
        <ul className="nc-disc">
          {ALL_DISCOVERIES.map((d) => (
            <li key={d} className={found.includes(d) ? 'got' : ''}>
              <span aria-hidden>{found.includes(d) ? '✦' : '·'}</span> {HINTS[d]}
            </li>
          ))}
        </ul>
      </section>
      <section className="nc-card nc-cal">
        <header>
          <strong>{longDate.format(now)}</strong>
        </header>
        <p className="nc-month">{monthName}</p>
        <div className="nc-grid">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
            <b key={d}>{d}</b>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`e${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={i + 1 === today ? 'today' : ''}>
              {i + 1}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
