import { useEffect, useRef, useState } from 'react';
import { documents } from '../fs';
import type { AppProps } from './types';

const KEY = (n: string) => `notepad.${n}`;
const load = (n: string) => {
  try {
    return localStorage.getItem(KEY(n)) ?? documents[n] ?? '';
  } catch {
    return documents[n] ?? '';
  }
};

/** Notepad with tabs. Opens the documents generated from content; edits stay in this browser. */
export function Notepad({ win }: AppProps) {
  const [docs, setDocs] = useState<string[]>([win.arg ?? 'README.txt']);
  const [active, setActive] = useState(docs[0]);
  const [text, setText] = useState(() => load(docs[0]));
  const [wrap, setWrap] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });
  const [menu, setMenu] = useState<null | 'file' | 'view'>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (win.argRev === 0 || !win.arg) return;
    openDoc(win.arg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.argRev]);

  function openDoc(n: string) {
    setDocs((d) => (d.includes(n) ? d : [...d, n]));
    setActive(n);
    setText(load(n));
    setMenu(null);
  }
  const save = (v: string) => {
    setText(v);
    try {
      localStorage.setItem(KEY(active), v);
    } catch {
      /* ignore */
    }
  };
  const updateCursor = () => {
    const el = ta.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const lines = before.split('\n');
    setCursor({ ln: lines.length, col: lines[lines.length - 1].length + 1 });
  };
  const original = documents[active];

  return (
    <div className="notepad">
      <div className="np-tabs">
        {docs.map((d) => (
          <button key={d} className={d === active ? 'on' : ''} onClick={() => openDoc(d)}>
            {d}
            {load(d) !== (documents[d] ?? '') && <i aria-label="edited">•</i>}
          </button>
        ))}
        <button
          className="np-new"
          aria-label="New document"
          onClick={() => {
            let i = 1;
            while (docs.includes(`Untitled ${i}.txt`)) i++;
            openDoc(`Untitled ${i}.txt`);
          }}
        >
          +
        </button>
      </div>
      <div className="np-menu">
        <div className="np-m">
          <button onClick={() => setMenu(menu === 'file' ? null : 'file')}>File</button>
          {menu === 'file' && (
            <div className="np-drop">
              {Object.keys(documents).map((d) => (
                <button key={d} onClick={() => openDoc(d)}>
                  Open {d}
                </button>
              ))}
              {original !== undefined && (
                <button
                  onClick={() => {
                    save(original);
                    setMenu(null);
                  }}
                >
                  Revert to original
                </button>
              )}
            </div>
          )}
        </div>
        <div className="np-m">
          <button onClick={() => setMenu(menu === 'view' ? null : 'view')}>View</button>
          {menu === 'view' && (
            <div className="np-drop">
              <button onClick={() => setWrap(!wrap)}>{wrap ? '✓ ' : ''}Word wrap</button>
              <button onClick={() => setZoom(Math.min(2, zoom + 0.1))}>Zoom in</button>
              <button onClick={() => setZoom(Math.max(0.6, zoom - 0.1))}>Zoom out</button>
              <button onClick={() => setZoom(1)}>Restore default zoom</button>
            </div>
          )}
        </div>
      </div>
      <textarea
        ref={ta}
        value={text}
        onChange={(e) => save(e.target.value)}
        onKeyUp={updateCursor}
        onClick={updateCursor}
        spellCheck={false}
        wrap={wrap ? 'soft' : 'off'}
        style={{ fontSize: `${zoom}em` }}
        aria-label={active}
      />
      <footer className="np-status">
        <span>
          Ln {cursor.ln}, Col {cursor.col}
        </span>
        <span>{text.length} characters</span>
        <span>{Math.round(zoom * 100)}%</span>
        <span>Edits stay in this browser</span>
        <span>UTF-8</span>
      </footer>
    </div>
  );
}
