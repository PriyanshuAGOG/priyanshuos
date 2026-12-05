import { useEffect, useRef, useState, type ReactNode } from 'react';
import { profile } from '../../../../content/profile';
import { projects } from '../../../../content/projects';
import { RGB_MODES, useRgb, type RgbMode } from '../../../../rgb/rgb';
import { useDesk } from '../../../../state/store';
import { documents, nodeAt } from '../fs';
import { useOS, type AppId } from '../osStore';
import type { AppProps } from './types';

const START = performance.now();
const APP_NAMES: Record<string, AppId> = {
  explorer: 'explorer', files: 'explorer', browser: 'browser', notepad: 'notepad', settings: 'settings', photos: 'photos',
  calculator: 'calculator', calc: 'calculator', mail: 'mail', domtu: 'domtu', about: 'about', experiments: 'experiments',
  shipit: 'shipit', 'ship-it': 'shipit', climb: 'climb', 'chair-climb': 'climb', lightsout: 'lightsout', 'lights-out': 'lightsout', mines: 'mines',
};

const HELP = `Commands
  help                 this list
  whoami / about       who sits at this desk
  ls [dir]  cd <dir>   browse the laptop's files
  cat <file>           print a document (try: cat README.txt)
  projects             list the projects
  open <name>          open a project or an app (open restozio · open mines)
  contact              how to reach Priyanshu
  rgb <effect|#hex>    lighting: static breathing spectrum wave reactive off, or a colour
  lights on|off        the room lights
  deskfetch            this machine
  date  echo  history  clear  exit`;

/** A terminal for the desk. Real commands over the portfolio's content, the lights and the apps. */
export function Terminal({ win }: AppProps) {
  const [lines, setLines] = useState<ReactNode[]>([
    'THE DESK terminal. Type “help” to see what it can do.',
    '',
  ]);
  const [input, setInput] = useState('');
  const [cwd, setCwd] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const { launch, close } = useOS.getState();

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [lines]);

  const prompt = `priyanshu@victus:~${cwd ? '/' + cwd : ''}$`;

  const run = (raw: string): ReactNode[] => {
    const [cmd, ...args] = raw.trim().split(/\s+/);
    const arg = args.join(' ');
    switch ((cmd ?? '').toLowerCase()) {
      case '':
        return [];
      case 'help':
        return [HELP];
      case 'whoami':
      case 'about':
        return [`${profile.name} — ${profile.oneLiner}`, profile.intro];
      case 'pwd':
        return [`/${cwd}`];
      case 'ls': {
        const p = arg ? (cwd ? `${cwd}/${arg}` : arg) : cwd;
        const n = nodeAt(p);
        if (!n || n.kind !== 'folder') return [`ls: ${arg}: no such folder`];
        return [(n.children ?? []).map((c) => (c.kind === 'folder' ? `${c.name}/` : c.name)).join('    ') || '(empty)'];
      }
      case 'cd': {
        if (!arg || arg === '~' || arg === '/') return setCwd(''), [];
        if (arg === '..') return setCwd(cwd.split('/').slice(0, -1).join('/')), [];
        const p = cwd ? `${cwd}/${arg}` : arg;
        const n = nodeAt(p) ?? nodeAt(arg);
        if (!n || n.kind !== 'folder') return [`cd: ${arg}: no such folder`];
        setCwd(nodeAt(p) ? p : arg);
        return [];
      }
      case 'cat': {
        const name = Object.keys(documents).find((d) => d.toLowerCase() === arg.toLowerCase());
        return name ? [documents[name]] : [`cat: ${arg || '(missing file)'}: not found. Files: ${Object.keys(documents).join(', ')}`];
      }
      case 'projects':
        return projects.map((p) => `${p.id.padEnd(16)}${p.name} — ${p.kind}`);
      case 'open': {
        const a = arg.toLowerCase();
        const p = projects.find((x) => x.id === a || x.name.toLowerCase() === a || x.name.toLowerCase().startsWith(a));
        if (a && p) return launch('browser', `desk://projects/${p.id}`), [`Opening ${p.name}…`];
        if (APP_NAMES[a]) return launch(APP_NAMES[a]), [`Opening ${a}…`];
        return [`open: “${arg}” is not a project or an app. Try: projects`];
      }
      case 'contact':
        return [`Email     ${profile.email}`, `LinkedIn  ${profile.linkedin}`, `Team Lyfix links coming soon`];
      case 'rgb': {
        const s = useRgb.getState();
        if (!arg) return [`effect: ${s.mode}   colour: ${s.color}   brightness: ${Math.round(s.brightness * 100)}%`, `usage: rgb <${RGB_MODES.map((m) => m.id).join('|')}|#rrggbb>`];
        if (/^#?[0-9a-f]{6}$/i.test(arg)) {
          const c = arg.startsWith('#') ? arg : `#${arg}`;
          s.set({ color: c.toLowerCase(), mode: s.mode === 'spectrum' || s.mode === 'wave' || s.mode === 'off' ? 'static' : s.mode });
          return [`Lighting colour → ${c}`];
        }
        if (RGB_MODES.some((m) => m.id === arg)) return s.set({ mode: arg as RgbMode }), [`Lighting effect → ${arg}`];
        return [`rgb: unknown effect “${arg}”`];
      }
      case 'lights': {
        const d = useDesk.getState();
        if (arg === 'off' && d.lightsOn) d.toggleLights();
        else if (arg === 'on' && !d.lightsOn) d.toggleLights();
        else if (arg !== 'on' && arg !== 'off') return ['usage: lights on|off'];
        return [`Room lights ${arg}.`];
      }
      case 'deskfetch': {
        const up = Math.round((performance.now() - START) / 60000);
        const r = useRgb.getState();
        return [
          <pre key="f" className="t-fetch">{`   ┌──────────┐    priyanshu@victus
   │ ▄▄    ▄▄ │    ────────────────
   │          │    OS        THE DESK (web)
   │  ╰────╯  │    Host      HP Victus 15.6"
   └────┬┬────┘    Displays  2 × LG 24" + laptop panel
     ───┴┴───      Location  ${profile.city}
                   Lighting  ${r.mode}${r.mode === 'static' || r.mode === 'breathing' ? ' ' + r.color : ''}
                   Uptime    ${up} min
                   CPU / GPU not supplied yet`}</pre>,
        ];
      }
      case 'date':
        return [new Date().toLocaleString('en-IN', { timeZone: profile.timeZone, dateStyle: 'full', timeStyle: 'short' }) + ` (${profile.city})`];
      case 'echo':
        return [arg];
      case 'history':
        return hist.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`);
      case 'domtu':
        return ['Domtu is resting. No AI model is connected yet, so it can’t answer here.'];
      case 'sudo':
        return ['Nice try. This desk runs on trust, not root.'];
      case 'clear':
        setLines([]);
        return [];
      case 'exit':
        close(win.id);
        return [];
      default:
        return [`${cmd}: command not found. Type “help”.`];
    }
  };

  return (
    <div className="terminal" onClick={() => field.current?.focus()}>
      <div className="t-tabs">
        <span className="on">priyanshu@victus</span>
      </div>
      <div className="t-out" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className="t-line">
            {l}
          </div>
        ))}
        <form
          className="t-in"
          onSubmit={(e) => {
            e.preventDefault();
            const out = run(input);
            if (input.trim().toLowerCase() !== 'clear') setLines((ls) => [...ls, <span key={ls.length}><b>{prompt}</b> {input}</span>, ...out]);
            if (input.trim()) setHist((h) => [...h, input]);
            setHi(-1);
            setInput('');
          }}
        >
          <b>{prompt}</b>
          <input
            ref={field}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && hist.length) {
                e.preventDefault();
                const n = hi < 0 ? hist.length - 1 : Math.max(0, hi - 1);
                setHi(n);
                setInput(hist[n]);
              } else if (e.key === 'ArrowDown' && hi >= 0) {
                e.preventDefault();
                const n = hi + 1;
                setHi(n >= hist.length ? -1 : n);
                setInput(n >= hist.length ? '' : hist[n]);
              }
            }}
            spellCheck={false}
            autoComplete="off"
            aria-label="Command"
            data-autofocus=""
            autoFocus
          />
        </form>
        <div ref={end} />
      </div>
    </div>
  );
}
