import { experiments } from '../content/experiments';
import { loop, now, principles, profile, route, skills } from '../content/profile';
import { projects } from '../content/projects';
import { takes } from '../content/takes';

/**
 * The whole portfolio as one plain, accessible page. Shown when WebGL is not
 * available, and on request ("Plain page") for anyone who prefers it.
 */
export function IndexFallback({ onClose, reason }: { onClose?: () => void; reason?: string }) {
  return (
    <div className="plain" role="document">
      <header className="plain-head">
        <div>
          <p className="eyebrow">THE DESK · plain page</p>
          <h1>{profile.name}</h1>
          <p className="lead">{profile.oneLiner}</p>
          <p>{profile.intro}</p>
          {reason && <p className="muted">{reason}</p>}
        </div>
        {onClose && (
          <button className="btn" onClick={onClose} autoFocus>
            Back to the 3D desk
          </button>
        )}
      </header>

      <nav className="plain-nav" aria-label="Sections">
        <a href="#p-work">Work</a>
        <a href="#p-about">About</a>
        <a href="#p-takes">Takes</a>
        <a href="#p-experiments">Experiments</a>
        <a href="#p-contact">Contact</a>
      </nav>

      <section id="p-work">
        <h2>Work</h2>
        <p className="muted">Roles, years and contributions marked “to confirm” are waiting on Priyanshu.</p>
        <ol className="plain-projects">
          {projects.map((p) => (
            <li key={p.id}>
              {p.media.hero && <img src={p.media.hero} alt={`${p.name} — landing page`} loading="lazy" />}
              <div>
                <h3>
                  {p.name} <small>{p.kind}</small>
                </h3>
                <p>{p.presents}</p>
                <p className="muted">
                  Role: {p.role ?? 'to confirm'} · Year: {p.year ?? 'to confirm'} · {p.status}
                </p>
                {p.url && (
                  <a href={p.url} target="_blank" rel="noreferrer">
                    {p.url.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="p-about">
        <h2>About</h2>
        <ol className="plain-route">
          {route.map((r) => (
            <li key={r.title}>
              <strong>{r.title}</strong> — {r.text}
            </li>
          ))}
        </ol>
        <p>
          <strong>The loop:</strong> {loop.join(' → ')}
        </p>
        <ul>
          {principles.map((p) => (
            <li key={p.title}>
              <strong>{p.title}</strong> {p.text}
            </li>
          ))}
        </ul>
        {skills.map((s) => (
          <p key={s.group}>
            <strong>{s.group}:</strong> {s.items.join(', ')}
          </p>
        ))}
        <p>
          <strong>Now building:</strong> {now.building.join(', ')}
        </p>
      </section>

      <section id="p-takes">
        <h2>Takes</h2>
        <p className="muted">
          Priyanshu hasn’t published Takes here yet. {takes.filter((t) => t.placeholder).length} sample layouts exist on the 3D desk and are labelled as samples.
        </p>
      </section>

      <section id="p-experiments">
        <h2>Experiments</h2>
        <ul>
          {experiments.map((x) => (
            <li key={x.id}>
              <strong>{x.title}</strong> — {x.what}
            </li>
          ))}
        </ul>
      </section>

      <section id="p-contact">
        <h2>Contact</h2>
        <p>
          Email: <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </p>
        <p>
          LinkedIn:{' '}
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            linkedin.com/in/priyanshuagog
          </a>
        </p>
        <p>Team Lyfix: links coming soon.</p>
      </section>
    </div>
  );
}
