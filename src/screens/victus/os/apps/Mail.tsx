import { useState } from 'react';
import { profile } from '../../../../content/profile';

/** Compose a message to Priyanshu. Sending hands off to the visitor's own mail app (mailto) — nothing is sent from here. */
export function Mail() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <div className="mail">
      <aside className="mail-side">
        <strong>Reach Priyanshu</strong>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          LinkedIn ↗
        </a>
        <span className="muted">Team Lyfix — links coming soon</span>
      </aside>
      <form className="mail-compose" onSubmit={(e) => e.preventDefault()}>
        <label>
          <span>To</span>
          <input value={profile.email} readOnly />
        </label>
        <label>
          <span>Subject</span>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What’s it about?" data-autofocus="" />
        </label>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" aria-label="Message" />
        <div className="mail-actions">
          <a className="btn" href={href}>
            Send with your mail app
          </a>
          <span className="muted">Opens your own email app. Nothing is sent from this page.</span>
        </div>
      </form>
    </div>
  );
}
