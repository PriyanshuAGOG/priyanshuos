import { useState } from 'react';
import { profile } from '../../../content/profile';
import { useJaipurClock } from '../../../lib/useClock';

export function ContactApp() {
  const [copied, setCopied] = useState(false);
  const { time } = useJaipurClock();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the mailto link still works */
    }
  };

  return (
    <div className="contact">
      <h2>Write to {profile.shortName}</h2>
      <p className="muted">
        It’s {time} in {profile.city}.
      </p>
      <div className="contact-rows">
        <div className="row">
          <span className="k">Email</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <button className="ghost" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="row">
          <span className="k">LinkedIn</span>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            linkedin.com/in/priyanshuagog ↗
          </a>
        </div>
        <div className="row">
          <span className="k">Team Lyfix</span>
          {profile.teamLyfix ? (
            <a href={profile.teamLyfix} target="_blank" rel="noreferrer">
              Team Lyfix ↗
            </a>
          ) : (
            <span className="muted">Links coming soon</span>
          )}
        </div>
      </div>
    </div>
  );
}
