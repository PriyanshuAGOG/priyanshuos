import { loop, now, principles, profile, route, skills } from '../../../content/profile';

export function AboutApp() {
  return (
    <div className="about">
      <header>
        <h2>{profile.name}</h2>
        <p className="lead">{profile.oneLiner}</p>
        <p>{profile.intro}</p>
      </header>

      <section>
        <h3>The route so far</h3>
        <ol className="route">
          {route.map((r) => (
            <li key={r.title}>
              <span className="when">{r.when}</span>
              <strong>{r.title}</strong>
              <span>{r.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3>The loop</h3>
        <p className="loop">
          {loop.map((l, i) => (
            <span key={l}>
              {l}
              {i < loop.length - 1 && <i aria-hidden> → </i>}
            </span>
          ))}
        </p>
      </section>

      <section>
        <h3>How he works</h3>
        <ul className="principles">
          {principles.map((p) => (
            <li key={p.title}>
              <strong>{p.title}</strong> {p.text}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Tools</h3>
        <div className="skills">
          {skills.map((s) => (
            <div key={s.group}>
              <h4>{s.group}</h4>
              <p>{s.items.join(' · ')}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3>Now</h3>
        <dl className="now">
          <div>
            <dt>Building</dt>
            <dd>{now.building.join(', ')}</dd>
          </div>
          <div>
            <dt>Learning</dt>
            <dd>{now.learning.join(', ')}</dd>
          </div>
          <div>
            <dt>Avoiding</dt>
            <dd>{now.avoiding.join(', ')}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
