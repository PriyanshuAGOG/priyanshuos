import { DomtuAvatar } from '../../../domtu/DomtuAvatar';
import { useDomtu } from '../../../domtu/useDomtu';
import { profile } from '../../../content/profile';
import { useDesk } from '../../../state/store';
import { useOS } from '../os/osStore';

/**
 * Domtu, idle. It is not connected to any AI model, so it does not pretend to
 * listen or answer: the input is disabled and says why.
 */
export function DomtuApp() {
  const { provider, status } = useDomtu();
  const wink = useDesk((s) => s.domtuWink);
  const launch = useOS((s) => s.launch);

  return (
    <div className="domtu">
      <div className="domtu-stage">
        <DomtuAvatar status={status} wink={wink} size={180} />
        <p className="domtu-status">
          <i className={`dot dot-${status}`} aria-hidden /> {provider.label}
        </p>
      </div>
      <div className="domtu-copy">
        <h2>Domtu</h2>
        <p>
          Domtu is {profile.shortName}’s AI companion. Right now it is resting: no AI model is connected, so it can’t answer questions here yet, and it won’t pretend to.
        </p>
        <p className="muted">When Domtu wakes up it will speak as Domtu — never as {profile.shortName}.</p>
        <form className="domtu-input" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="domtu-q" className="sr-only">
            Message Domtu
          </label>
          <input id="domtu-q" disabled placeholder="Domtu isn’t connected yet" />
          <button disabled>Send</button>
        </form>
        <p className="muted">
          Want an answer now? {profile.shortName}’s own AI version is sitting in the corner of this page. Say hi to it, or{' '}
          <button className="link" onClick={() => launch('mail', undefined, [0.52, 0.66])}>
            write to the real {profile.shortName}
          </button>
          .
        </p>
      </div>
    </div>
  );
}
