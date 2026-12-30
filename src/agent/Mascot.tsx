import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useDesk } from '../state/store';
import { AvatarStage } from './avatar/AvatarStage';
import { canHear } from './ears';
import { ask, attachStage, greet, hangUp, hush, restoreWake, setWake, startTour, talk, toggleMute, watchPage } from './driver';
import { usePal } from './store';
import './agent.css';

const AVATAR = '/avatar/priyanshu.glb';

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const MIC = 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3';
const MIC_OFF = 'M3 3l18 18M9 6a3 3 0 0 1 6 0v5M9 9v2a3 3 0 0 0 4.5 2.6M5 11a7 7 0 0 0 11 5.7M12 18v3';
const STOP = 'M6 6l12 12M18 6L6 18';
const SEND = 'M5 12h14M13 6l6 6-6 6';
const FOLD = 'M6 10l6 6 6-6';
const KEYS = 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8';

/**
 * Priyanshu, sitting on the edge of his own dock. At the desk he sits full
 * figure with his legs over the edge; when a screen is open he leans in from
 * the corner so he never covers what he is explaining.
 */
export default function Mascot() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<AvatarStage | null>(null);
  const [body, setBody] = useState<'loading' | 'ready' | 'none'>('loading');
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const phase = useDesk((s) => s.phase);
  const mobile = useDesk((s) => s.mobile);
  const reduced = useDesk((s) => s.reducedMotion);
  const p = usePal();
  const inScreen = phase === 'focusing' || phase === 'focused';
  const live = p.mode === 'voice';

  // The body: a second small canvas above the desk.
  useEffect(() => {
    let s: AvatarStage;
    try {
      s = new AvatarStage(canvas.current!, { lowPower: mobile || (navigator.hardwareConcurrency ?? 8) <= 4 });
    } catch {
      setBody('none');
      return;
    }
    stage.current = s;
    attachStage(s);
    s.start();
    s.load(AVATAR).then(
      () => setBody('ready'),
      (e) => {
        console.warn('[pal] avatar', e);
        setBody('none');
      },
    );
    return () => {
      attachStage(null);
      s.dispose();
      stage.current = null;
    };
    // `mobile` is only read once: rebuilding the renderer on resize would flash.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stop = watchPage();
    void restoreWake();
    const hi = () => (usePal.getState().set({ folded: false }), void ask('Hi Priyanshu'));
    window.addEventListener('pal:hi', hi);
    return () => {
      stop();
      window.removeEventListener('pal:hi', hi);
    };
  }, []);

  // Say hello once he is there and the camera has settled.
  useEffect(() => {
    if (body === 'loading' || phase !== 'overview') return;
    const t = setTimeout(() => void greet(), 700);
    return () => clearTimeout(t);
  }, [body, phase]);

  useEffect(() => {
    if (stage.current) stage.current.mood = p.mood;
  }, [p.mood, body]);
  useEffect(() => {
    if (p.gesture) stage.current?.gesture(p.gesture.name);
  }, [p.gesture]);
  useEffect(() => stage.current?.setFraming(inScreen ? 'bust' : 'seated', true), [inScreen, body]);
  useEffect(() => stage.current?.setVisible(!p.folded), [p.folded, body]);
  useEffect(() => {
    if (stage.current) stage.current.reducedMotion = reduced;
  }, [reduced, body]);

  // His eyes follow the pointer.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = stage.current;
      const r = canvas.current?.getBoundingClientRect();
      if (!s || !r?.width) return;
      s.look.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.5)));
      s.look.y = Math.max(-1, Math.min(1, -(e.clientY - (r.top + r.height * 0.3)) / (window.innerHeight * 0.5)));
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  // The bottom navigation makes room for him.
  const docked = !p.folded && !inScreen;
  useEffect(() => {
    document.documentElement.classList.toggle('pal-docked', docked);
    return () => document.documentElement.classList.remove('pal-docked');
  }, [docked]);

  useEffect(() => {
    if (typing) input.current?.focus();
  }, [typing]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    void ask(draft);
    setDraft('');
  };
  const busy = p.touring || p.ears || (p.mood === 'speaking' && !live && p.suggestions.length === 0);
  const status = p.connecting ? 'Connecting' : live ? (p.micMuted ? 'Muted' : p.mood === 'speaking' ? 'Speaking' : 'Listening') : p.ears ? 'Listening' : p.mood === 'thinking' ? 'Thinking' : 'Ready';
  const bubble = p.caption || p.cards.length > 0 || (p.heard && p.met);

  const mic = (
    <button type="button" className={`pal-talk${live ? ' live' : ''}`} onClick={() => void talk()} disabled={p.connecting} aria-label={live ? 'End the conversation' : 'Talk to Priyanshu'}>
      <Icon d={live ? STOP : MIC} />
      <span>{p.connecting ? 'Connecting' : live ? 'End' : 'Talk'}</span>
    </button>
  );

  return (
    <>
      {p.folded && (
        <button type="button" className="pal-tab" onClick={() => p.set({ folded: false })}>
          <i className={live ? 'live' : ''} aria-hidden /> Ask Priyanshu
        </button>
      )}
      {/* Hidden, not unmounted, when folded: the canvas holds the loaded character. */}
      <aside className={`pal ${inScreen ? 'corner' : 'seated'} mood-${p.mood}`} aria-label="Priyanshu’s AI guide" hidden={p.folded}>
        <div className="pal-dock">
          {bubble && (
            <div className="pal-bubble">
              {p.heard && p.met && <p className="pal-heard">{p.heard}</p>}
              <p className="pal-say" aria-live="polite">
                {p.caption ||
                  (p.mood === 'thinking' ? (
                    <span className="pal-dots" aria-label="Thinking">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : null)}
              </p>
              {p.cards.length > 0 && (
                <ul className="pal-cards">
                  {p.cards.map((c) => (
                    <li key={c.href}>
                      <a href={c.href} target={/^https/.test(c.href) ? '_blank' : undefined} rel="noreferrer">
                        <strong>{c.label}</strong>
                        <span>{c.detail}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {inScreen && !busy && p.suggestions.length > 0 && (
                <div className="pal-chips">
                  {p.suggestions.slice(0, 3).map((s) => (
                    <button key={s} type="button" onClick={() => void ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <header>
            <strong>
              Priyanshu <em>AI</em>
            </strong>
            <span className={`pal-status s-${status.toLowerCase()}`}>{status}</span>
            <button type="button" className="pal-icon" onClick={() => (void (live ? hangUp() : hush()), p.set({ folded: true, caption: '', cards: [], heard: '' }))} aria-label="Hide Priyanshu">
              <Icon d={FOLD} />
            </button>
          </header>

          {!inScreen && (
            <div className="pal-chips">
              {busy ? (
                <button type="button" className="stop" onClick={hush}>
                  {p.touring ? 'Stop the tour' : 'Stop'}
                </button>
              ) : live ? (
                <p className="pal-note">Just talk. You can interrupt me.</p>
              ) : (
                p.suggestions.map((s, i) => (
                  <button key={s} type="button" onClick={() => void (i === 0 && s.startsWith('Walk me') ? startTour() : ask(s))}>
                    {s}
                  </button>
                ))
              )}
            </div>
          )}

          <div className="pal-row">
            {mic}
            {live && (
              <button type="button" className="pal-icon" aria-pressed={p.micMuted} onClick={toggleMute} aria-label={p.micMuted ? 'Unmute your microphone' : 'Mute your microphone'}>
                <Icon d={p.micMuted ? MIC_OFF : MIC} />
              </button>
            )}
            {inScreen && busy && (
              <button type="button" className="pal-icon" onClick={hush} aria-label="Stop talking">
                <Icon d={STOP} />
              </button>
            )}
            {inScreen && !typing ? (
              <button type="button" className="pal-icon" onClick={() => setTyping(true)} aria-label="Type a question">
                <Icon d={KEYS} />
              </button>
            ) : (
              <form onSubmit={submit}>
                <input
                  ref={input}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Escape') (setTyping(false), e.currentTarget.blur());
                  }}
                  placeholder="Ask me anything"
                  aria-label="Ask Priyanshu’s AI anything"
                  maxLength={600}
                  enterKeyHint="send"
                  autoComplete="off"
                />
                <button type="submit" className="pal-icon" disabled={!draft.trim()} aria-label="Send">
                  <Icon d={SEND} />
                </button>
              </form>
            )}
          </div>

          {!inScreen && p.wake !== 'unsupported' && canHear() && !live && (
            <label className="pal-wake" title="Uses your browser’s speech recognition, which may send audio to the browser’s maker.">
              <input type="checkbox" checked={p.wake === 'on'} onChange={(e) => setWake(e.target.checked)} />
              <span>
                Wake me with “Hi Priyanshu” <small>uses your browser’s speech service</small>
              </span>
            </label>
          )}

          <div className={`pal-figure ${body}`}>
            <canvas ref={canvas} aria-hidden />
            <button type="button" className="pal-poke" onClick={() => void (live ? hush() : ask('Hi Priyanshu'))} aria-label="Say hi to Priyanshu" />
          </div>
        </div>
      </aside>
    </>
  );
}
