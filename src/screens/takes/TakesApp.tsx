import { useRef, useState } from 'react';
import { takeSections, takes, type Take, type TakeSection } from '../../content/takes';

/**
 * Right monitor — TAKES. An editorial reader. Every entry that is not real is
 * visibly stamped as a placeholder; nothing here is attributed to Priyanshu
 * until he supplies it.
 */
export function TakesApp() {
  const [section, setSection] = useState<TakeSection | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const list = section === 'all' ? takes : takes.filter((t) => t.section === section);
  const open = openId ? takes.find((t) => t.id === openId) ?? null : null;
  const empty = takeSections.find((s) => s.id === section)?.empty;

  const go = (id: string | null) => {
    setOpenId(id);
    setProgress(0);
    scroller.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="app takes">
      <header className="mast">
        <div className="mast-top">
          <span>Priyanshu Agarwal</span>
          <span>Jaipur</span>
        </div>
        <h1>
          Takes<span>, Vol. 01</span>
        </h1>
        <nav className="mast-tabs" aria-label="Sections">
          <button aria-pressed={section === 'all' && !open} onClick={() => (setSection('all'), go(null))} data-autofocus="">
            Everything
          </button>
          {takeSections.map((s) => (
            <button key={s.id} aria-pressed={section === s.id && !open} onClick={() => (setSection(s.id), go(null))}>
              {s.label}
            </button>
          ))}
        </nav>
        {open && <div className="progress" style={{ transform: `scaleX(${progress})` }} aria-hidden />}
      </header>

      <div
        className="takes-body"
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (open) setProgress(Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
        }}
      >
        {open ? (
          <Reader t={open} onBack={() => go(null)} />
        ) : (
          <>
            <p className="notice">
              <strong>Placeholder edition.</strong> Priyanshu has not published Takes here yet. The entries below are samples that show the layout. They are not his
              words.
            </p>
            {list.length === 0 ? (
              <p className="empty">{empty}</p>
            ) : (
              <ol className="take-list">
                {list.map((t, i) => (
                  <li key={t.id}>
                    <button onClick={() => go(t.id)}>
                      <span className="n">{String(i + 1).padStart(2, '0')}</span>
                      <span className="t">
                        {t.placeholder && <span className="stamp">Sample · not a real post</span>}
                        <strong>{t.title}</strong>
                        <em>{t.dek}</em>
                      </span>
                      <span className="meta">
                        {takeSections.find((s) => s.id === t.section)?.label}
                        {t.readMinutes ? ` · ${t.readMinutes} min` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {section !== 'all' && list.length > 0 && <p className="empty small">{empty}</p>}
          </>
        )}
      </div>
    </div>
  );
}

function Reader({ t, onBack }: { t: Take; onBack: () => void }) {
  return (
    <article className="reader">
      <button className="ghost" onClick={onBack} data-autofocus="">
        ← All takes
      </button>
      {t.placeholder && <p className="stamp big">Sample layout — this is not a real post by Priyanshu</p>}
      <h2>{t.title}</h2>
      <p className="dek">{t.dek}</p>
      <p className="byline">
        {takeSections.find((s) => s.id === t.section)?.label}
        {t.date ? ` · ${t.date}` : ' · undated sample'}
      </p>
      {t.body.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {t.sourceUrl && (
        <a className="btn" href={t.sourceUrl} target="_blank" rel="noreferrer">
          Read the original ↗
        </a>
      )}
    </article>
  );
}
