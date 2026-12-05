import { useEffect, useState } from 'react';
import { projects } from '../../../../content/projects';
import { CaseStudy } from '../../../work/WorkApp';
import { Icon } from '../icons';
import type { AppProps } from './types';

interface Tab {
  id: number;
  hist: string[];
  pos: number;
}
let tabId = 1;
const HOME = 'desk://start';

const titleOf = (url: string) => {
  if (url === HOME) return 'New tab';
  if (url === 'desk://projects') return 'Projects';
  const m = url.match(/^desk:\/\/projects\/(.+)$/);
  if (m) return projects.find((p) => p.id === m[1])?.name ?? 'Not found';
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

/**
 * A small web browser. Pages under desk:// are rendered by the portfolio itself.
 * External sites are not framed (many refuse to be embedded, and the desk should
 * not pretend otherwise): they get a preview and an "open in a new tab" button.
 */
export function Browser({ win }: AppProps) {
  const [tabs, setTabs] = useState<Tab[]>([{ id: tabId++, hist: [win.arg ?? HOME], pos: 0 }]);
  const [active, setActive] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const url = tab.hist[tab.pos];
  const [addr, setAddr] = useState(url);
  useEffect(() => {
    setAddr(url);
  }, [url]);

  // Launched again with a URL → open it in a new tab.
  useEffect(() => {
    if (win.argRev === 0 || !win.arg) return;
    const t = { id: tabId++, hist: [win.arg], pos: 0 };
    setTabs((ts) => [...ts, t]);
    setActive(t.id);
  }, [win.argRev, win.arg]);

  const nav = (u: string) =>
    setTabs((ts) => ts.map((t) => (t.id === tab.id ? { ...t, hist: [...t.hist.slice(0, t.pos + 1), u], pos: t.pos + 1 } : t)));
  const step = (d: number) => setTabs((ts) => ts.map((t) => (t.id === tab.id ? { ...t, pos: Math.max(0, Math.min(t.hist.length - 1, t.pos + d)) } : t)));
  const submit = () => {
    let u = addr.trim();
    if (!u) return;
    if (!/^[a-z]+:\/\//i.test(u)) {
      const hit = projects.find((p) => p.name.toLowerCase().includes(u.toLowerCase()) || p.id === u.toLowerCase());
      u = hit ? `desk://projects/${hit.id}` : u.includes('.') ? `https://${u}` : `desk://search/${encodeURIComponent(u)}`;
    }
    nav(u);
  };
  const closeTab = (id: number) => {
    const rest = tabs.filter((t) => t.id !== id);
    if (!rest.length) {
      const t = { id: tabId++, hist: [HOME], pos: 0 };
      setTabs([t]);
      setActive(t.id);
      return;
    }
    setTabs(rest);
    if (id === active) setActive(rest[rest.length - 1].id);
  };

  return (
    <div className="browser">
      <div className="br-tabs" role="tablist">
        {tabs.map((t) => (
          <div key={t.id} className={`br-tab${t.id === active ? ' on' : ''}`} role="tab" aria-selected={t.id === active}>
            <button onClick={() => setActive(t.id)}>{titleOf(t.hist[t.pos])}</button>
            <button className="x" aria-label="Close tab" onClick={() => closeTab(t.id)}>
              ×
            </button>
          </div>
        ))}
        <button
          className="br-new"
          aria-label="New tab"
          onClick={() => {
            const t = { id: tabId++, hist: [HOME], pos: 0 };
            setTabs([...tabs, t]);
            setActive(t.id);
          }}
        >
          +
        </button>
      </div>
      <div className="br-bar">
        <button aria-label="Back" disabled={tab.pos === 0} onClick={() => step(-1)}>
          ←
        </button>
        <button aria-label="Forward" disabled={tab.pos >= tab.hist.length - 1} onClick={() => step(1)}>
          →
        </button>
        <button aria-label="Home" onClick={() => nav(HOME)}>
          ⌂
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input value={addr} onChange={(e) => setAddr(e.target.value)} aria-label="Address" spellCheck={false} />
        </form>
      </div>
      <div className="br-page">
        <Page url={url} nav={nav} />
      </div>
    </div>
  );
}

function Page({ url, nav }: { url: string; nav: (u: string) => void }) {
  if (url === HOME || url === 'desk://projects' || url.startsWith('desk://search/')) {
    const q = url.startsWith('desk://search/') ? decodeURIComponent(url.slice(14)) : '';
    const list = q ? projects.filter((p) => `${p.name} ${p.kind} ${p.presents}`.toLowerCase().includes(q.toLowerCase())) : projects;
    return (
      <div className="br-home">
        <h1>{q ? `Results for “${q}”` : 'Where to?'}</h1>
        <p className="muted">{q ? `${list.length} project${list.length === 1 ? '' : 's'} on this desk` : 'Every project Priyanshu has shipped that is on this desk.'}</p>
        <ul className="br-tiles">
          {list.map((p) => (
            <li key={p.id}>
              <button onClick={() => nav(`desk://projects/${p.id}`)}>
                {p.media.hero ? <img src={p.media.hero} alt="" loading="lazy" /> : <span className="br-tile-ph">{p.name[0]}</span>}
                <strong>{p.name}</strong>
                <small>{p.kind}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const m = url.match(/^desk:\/\/projects\/(.+)$/);
  if (m) {
    const p = projects.find((x) => x.id === m[1]);
    if (p) {
      const i = projects.indexOf(p);
      return (
        <div className="br-case">
          <CaseStudy p={p} onNext={() => nav(`desk://projects/${projects[(i + 1) % projects.length].id}`)} />
        </div>
      );
    }
  }
  if (/^https?:\/\//.test(url)) {
    let host = url;
    try {
      host = new URL(url).host;
    } catch {
      /* keep raw */
    }
    const p = projects.find((x) => x.url && url.startsWith(x.url.replace(/\/$/, '')));
    return (
      <div className="br-external">
        {p?.media.hero && <img src={p.media.hero} alt={`${p.name} — screenshot`} />}
        <h2>{host}</h2>
        <p className="muted">Live websites open in a real browser tab, outside the desk.</p>
        <a className="btn" href={url} target="_blank" rel="noreferrer">
          Open {host} in a new tab ↗
        </a>
        {p && (
          <button className="ghost" onClick={() => nav(`desk://projects/${p.id}`)}>
            Read the case study instead
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="br-external">
      <Icon name="browser" size="4em" />
      <h2>Hmm… this page doesn’t exist on the desk.</h2>
      <button className="ghost" onClick={() => nav(HOME)}>
        Go to start page
      </button>
    </div>
  );
}
