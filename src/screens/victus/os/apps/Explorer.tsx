import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../icons';
import { nodeAt, recycled, root, type FsNode } from '../fs';
import { useOS } from '../osStore';
import type { AppProps } from './types';

const SIDEBAR = [
  { label: 'Home', path: '' },
  { label: 'Projects', path: 'Projects' },
  { label: 'Pictures', path: 'Pictures' },
  { label: 'Documents', path: 'Documents' },
  { label: 'Experiments', path: 'Experiments' },
  { label: 'Games', path: 'Games' },
];

/** File Explorer over the virtual file system. `arg` is a path; "recycle" shows the Recycle Bin. */
export function Explorer({ win }: AppProps) {
  const recycle = win.app === 'recycle';
  const [hist, setHist] = useState<string[]>([win.arg ?? '']);
  const [pos, setPos] = useState(0);
  const [view, setView] = useState<'grid' | 'details'>('grid');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const launch = useOS((s) => s.launch);

  useEffect(() => {
    if (win.argRev === 0 || recycle) return;
    go(win.arg ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.argRev]);

  const path = hist[pos];
  const node: FsNode | null = recycle ? { name: 'Recycle Bin', kind: 'folder', icon: 'recycle', children: recycled } : nodeAt(path);
  const items = useMemo(
    () => (node?.children ?? []).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase())),
    [node, q],
  );

  function go(p: string) {
    const h = [...hist.slice(0, pos + 1), p];
    setHist(h);
    setPos(h.length - 1);
    setSel(null);
    setQ('');
  }
  const open = (n: FsNode) => {
    if (recycle) return setNotice(`“${n.name}” was deleted on purpose. Priyanshu avoids it.`);
    if (n.kind === 'folder') return go(path ? `${path}/${n.name}` : n.name);
    if (n.open) launch(n.open.app, n.open.arg);
  };
  const crumbs = recycle ? ['Recycle Bin'] : ['This PC', ...(path ? path.split('/') : [])];

  return (
    <div className="explorer">
      <div className="ex-toolbar">
        <button aria-label="Back" disabled={pos === 0 || recycle} onClick={() => setPos(pos - 1)}>
          ←
        </button>
        <button aria-label="Forward" disabled={pos >= hist.length - 1 || recycle} onClick={() => setPos(pos + 1)}>
          →
        </button>
        <button aria-label="Up" disabled={!path || recycle} onClick={() => go(path.split('/').slice(0, -1).join('/'))}>
          ↑
        </button>
        <div className="ex-crumbs">
          {crumbs.map((c, i) => (
            <button key={i} onClick={() => !recycle && go(crumbs.slice(1, i + 1).join('/'))}>
              {c}
              {i < crumbs.length - 1 && <span aria-hidden> › </span>}
            </button>
          ))}
        </div>
        <input className="ex-search" placeholder={`Search ${crumbs[crumbs.length - 1]}`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search this folder" />
      </div>
      <div className="ex-cmd">
        <div className="seg-mini">
          <button aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
            Large icons
          </button>
          <button aria-pressed={view === 'details'} onClick={() => setView('details')}>
            Details
          </button>
        </div>
        {recycle && <button onClick={() => setNotice('These stay in the bin. They are the things Priyanshu says he avoids.')}>Empty Recycle Bin</button>}
      </div>
      <div className="ex-body">
        {!recycle && (
          <nav className="ex-side" aria-label="Places">
            {SIDEBAR.map((s) => (
              <button key={s.label} className={path === s.path ? 'on' : ''} onClick={() => go(s.path)}>
                <Icon name={s.path ? 'folder' : 'person'} size="1.1em" /> {s.label}
              </button>
            ))}
            <button onClick={() => launch('recycle')}>
              <Icon name="recycle" size="1.1em" /> Recycle Bin
            </button>
          </nav>
        )}
        <div className="ex-main" onClick={() => setSel(null)}>
          {notice && (
            <p className="ex-notice" role="status">
              {notice} <button onClick={() => setNotice(null)}>OK</button>
            </p>
          )}
          {!node ? (
            <p className="ex-empty">This folder doesn’t exist.</p>
          ) : items.length === 0 ? (
            <p className="ex-empty">{q ? 'No items match your search.' : 'This folder is empty.'}</p>
          ) : view === 'grid' ? (
            <ul className="ex-grid">
              {items.map((n) => (
                <li key={n.name}>
                  <button
                    className={sel === n.name ? 'sel' : ''}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSel(n.name);
                    }}
                    onDoubleClick={() => open(n)}
                    onKeyDown={(e) => e.key === 'Enter' && open(n)}
                  >
                    <Icon name={n.icon} size="3em" />
                    <span>{n.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <table className="ex-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {items.map((n) => (
                  <tr key={n.name} className={sel === n.name ? 'sel' : ''} onClick={(e) => (e.stopPropagation(), setSel(n.name))} onDoubleClick={() => open(n)}>
                    <td>
                      <button onKeyDown={(e) => e.key === 'Enter' && open(n)} onClick={() => setSel(n.name)}>
                        <Icon name={n.icon} size="1.2em" /> {n.name}
                      </button>
                    </td>
                    <td>{n.kind === 'folder' ? 'File folder' : n.meta ?? 'File'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <footer className="ex-status">
        {items.length} item{items.length === 1 ? '' : 's'}
        {sel ? ' · 1 item selected — double-click to open' : ''}
      </footer>
    </div>
  );
}

export { root };
