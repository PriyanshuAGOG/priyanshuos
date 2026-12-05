import { experiments } from '../../../content/experiments';
import { useDesk } from '../../../state/store';

export function ExperimentsApp() {
  const openApp = useDesk((s) => s.openApp);
  const back = useDesk((s) => s.back);
  const run = (a: 'playground' | 'domtu' | 'keyboard') => (a === 'keyboard' ? back() : openApp(a));

  return (
    <div className="experiments">
      <h2>Experiments</h2>
      <p className="muted">Things that exist, in this repository or on this desk.</p>
      <ul>
        {experiments.map((x) => (
          <li key={x.id}>
            <div>
              <span className="when">{x.when}</span>
              <strong>{x.title}</strong>
              <p>{x.what}</p>
              <p className="muted">{x.evidence}</p>
            </div>
            {x.open && (
              <button className="ghost" onClick={() => run(x.open!.action)}>
                {x.open.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
