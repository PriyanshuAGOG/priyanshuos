import { useEffect, useMemo, useState } from 'react';
import { projects } from '../../../../content/projects';
import type { AppProps } from './types';

/** Photos: every project screenshot on the desk. `arg` = project id to open. */
export function Photos({ win }: AppProps) {
  const pics = useMemo(
    () =>
      projects.flatMap((p) => [
        ...(p.media.hero ? [{ src: p.media.hero, title: p.name, cap: 'Landing page', id: p.id }] : []),
        ...(p.media.detail ? [{ src: p.media.detail, title: p.name, cap: 'A section of the site', id: p.id }] : []),
      ]),
    [],
  );
  const [open, setOpen] = useState<number | null>(win.arg ? pics.findIndex((x) => x.id === win.arg) : null);
  useEffect(() => {
    if (win.argRev && win.arg) setOpen(pics.findIndex((x) => x.id === win.arg));
  }, [win.argRev, win.arg, pics]);

  if (open !== null && open >= 0) {
    const pic = pics[open];
    return (
      <div className="photos viewer" onKeyDown={(e) => {
        if (e.key === 'ArrowRight') setOpen((open + 1) % pics.length);
        if (e.key === 'ArrowLeft') setOpen((open - 1 + pics.length) % pics.length);
      }} tabIndex={0}>
        <div className="ph-bar">
          <button onClick={() => setOpen(null)}>← All photos</button>
          <span>
            {pic.title} · {pic.cap}
          </span>
          <span className="muted">
            {open + 1} / {pics.length}
          </span>
        </div>
        <div className="ph-stage">
          <button className="ph-nav" aria-label="Previous" onClick={() => setOpen((open - 1 + pics.length) % pics.length)}>
            ‹
          </button>
          <img src={pic.src} alt={`${pic.title} — ${pic.cap}`} />
          <button className="ph-nav" aria-label="Next" onClick={() => setOpen((open + 1) % pics.length)}>
            ›
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="photos">
      <h2>Screenshots</h2>
      <p className="muted">Captured from the live sites. Babies &amp; Mamas has none yet.</p>
      <ul className="ph-grid">
        {pics.map((p, i) => (
          <li key={p.src}>
            <button onClick={() => setOpen(i)}>
              <img src={p.src} alt={`${p.title} — ${p.cap}`} loading="lazy" />
              <span>{p.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
