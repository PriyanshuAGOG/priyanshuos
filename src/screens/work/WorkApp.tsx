import { useMemo, useRef, useState } from 'react';
import { collections, projects, type Collection, type Project } from '../../content/projects';

type View = 'cards' | 'index';

/**
 * Left monitor — the project explorer. Collections on the left, projects as
 * cards or an index, and a case study per project whose art direction comes
 * from the project's theme tokens.
 */
export function WorkApp() {
  const [col, setCol] = useState<Collection | 'all'>('all');
  const [view, setView] = useState<View>('cards');
  const [openId, setOpenId] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const list = useMemo(() => (col === 'all' ? projects : projects.filter((p) => p.collections.includes(col))), [col]);
  const open = openId ? projects.find((p) => p.id === openId) ?? null : null;

  const go = (id: string | null) => {
    setOpenId(id);
    scroller.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="app work">
      <header className="work-bar">
        <div className="work-title">
          <span className="eyebrow">Work</span>
          <strong>{open ? open.name : collections.find((c) => c.id === col)?.label}</strong>
        </div>
        {!open && (
          <div className="seg" role="group" aria-label="View">
            {(['cards', 'index'] as View[]).map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)} data-autofocus={v === 'cards' ? '' : undefined}>
                {v === 'cards' ? 'Cards' : 'Index'}
              </button>
            ))}
          </div>
        )}
        {open && (
          <button className="ghost" onClick={() => go(null)} data-autofocus="">
            ← All projects
          </button>
        )}
      </header>

      <div className="work-body">
        <nav className="work-rail" aria-label="Collections">
          {collections.map((c) => {
            const n = c.id === 'all' ? projects.length : projects.filter((p) => p.collections.includes(c.id as Collection)).length;
            return (
              <button key={c.id} className={col === c.id && !open ? 'on' : ''} onClick={() => (setCol(c.id), go(null))}>
                <span>{c.label}</span>
                <em>{n}</em>
              </button>
            );
          })}
          <p className="rail-note">Roles, years and contributions marked “to confirm” are waiting on Priyanshu. Nothing here is estimated.</p>
        </nav>

        <div className="work-main" ref={scroller}>
          {open ? (
            <CaseStudy p={open} onNext={() => go(projects[(projects.indexOf(open) + 1) % projects.length].id)} />
          ) : list.length === 0 ? (
            <div className="empty">Nothing filed here yet.</div>
          ) : view === 'cards' ? (
            <ul className="cards">
              {list.map((p, i) => (
                <li key={p.id}>
                  <button className="card" onClick={() => go(p.id)}>
                    <div className="card-media">
                      {p.media.hero ? <img src={p.media.hero} alt="" loading="lazy" decoding="async" /> : <div className="no-media">Screenshot pending</div>}
                    </div>
                    <div className="card-meta">
                      <span className="num">{String(i + 1).padStart(2, '0')}</span>
                      <strong>{p.name}</strong>
                      <span className="kind">{p.kind}</span>
                    </div>
                    <span className="chip">{p.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <table className="index">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Project</th>
                  <th>What it is</th>
                  <th>Status</th>
                  <th>Year</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p, i) => (
                  <tr key={p.id} onClick={() => go(p.id)}>
                    <td className="num">{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <button className="link" onClick={() => go(p.id)}>
                        {p.name}
                      </button>
                    </td>
                    <td>{p.kind}</td>
                    <td>{p.status}</td>
                    <td>{p.year ?? <span className="tbc">to confirm</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function host(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function Media({ p, src, alt }: { p: Project; src: string | null; alt: string }) {
  if (!src)
    return (
      <div className={`frame frame-${p.theme.frame} frame-empty`}>
        <p>No screenshot yet. The live site blocks automated browsers, so this image is waiting for Priyanshu.</p>
      </div>
    );
  return (
    <figure className={`frame frame-${p.theme.frame}`}>
      {p.theme.frame === 'browser' && (
        <div className="frame-chrome" aria-hidden>
          <i />
          <i />
          <i />
          <span>{p.url ? host(p.url) : ''}</span>
        </div>
      )}
      <img src={src} alt={alt} loading="lazy" decoding="async" />
    </figure>
  );
}

function Tbc({ v }: { v: string | null }) {
  return v ? <>{v}</> : <span className="tbc">to confirm</span>;
}

export function CaseStudy({ p, onNext }: { p: Project; onNext: () => void }) {
  return (
    <article className={`case surface-${p.theme.surface} display-${p.theme.display}`}>
      <header className="case-head">
        <span className="eyebrow">{p.kind}</span>
        <h1>{p.name}</h1>
        <p className="tagline">{p.tagline}</p>
        <dl className="case-facts">
          <div>
            <dt>Role</dt>
            <dd>
              <Tbc v={p.role} />
            </dd>
          </div>
          <div>
            <dt>Year</dt>
            <dd>
              <Tbc v={p.year} />
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{p.status}</dd>
          </div>
          <div>
            <dt>Stack seen on the live site</dt>
            <dd>{p.stackDetected.length ? p.stackDetected.join(' · ') : <span className="tbc">not detectable</span>}</dd>
          </div>
        </dl>
        {p.url && (
          <a className="btn" href={p.url} target="_blank" rel="noreferrer">
            Visit {host(p.url)} ↗
          </a>
        )}
      </header>

      <Media p={p} src={p.media.hero} alt={`${p.name} — landing page`} />

      <section>
        <h2>What it is</h2>
        <p>{p.presents}</p>
      </section>
      <section>
        <h2>The problem</h2>
        <p>{p.problem}</p>
      </section>
      {p.features.length > 0 && (
        <section>
          <h2>What it does</h2>
          <ul>
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}
      {p.media.detail && <Media p={p} src={p.media.detail} alt={`${p.name} — a section of the site`} />}
      {p.decisions.length > 0 && (
        <section>
          <h2>Decisions you can see</h2>
          <ul>
            {p.decisions.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}
      {p.fromPriyanshu && (
        <section className="quote">
          <h2>In Priyanshu’s words</h2>
          <ul>
            {p.fromPriyanshu.points.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="source">Source: {p.fromPriyanshu.source}</p>
        </section>
      )}
      {p.postmortem && (
        <section className="postmortem">
          <h2>What broke, what got fixed</h2>
          <div className="pm-cols">
            <div>
              <h3>Broke</h3>
              <ul>
                {p.postmortem.broke.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Fixed</h3>
              <ul>
                {p.postmortem.fixed.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="lesson">{p.postmortem.lesson}</p>
        </section>
      )}
      <section>
        <h2>Contribution</h2>
        <p>
          <Tbc v={p.contribution} />
        </p>
      </section>
      <footer className="case-foot">
        <p className="source">{p.sourceNote}</p>
        <button className="btn" onClick={onNext}>
          Next project →
        </button>
      </footer>
    </article>
  );
}
