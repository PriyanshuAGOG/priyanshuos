import { useOS } from '../screens/victus/os/osStore';
import { useDesk } from '../state/store';
import { describeView, isActing, runTool } from './actions';
import type { AvatarStage } from './avatar/AvatarStage';
import { think, tour, type Reply } from './brain';
import { canHear, hearOnce, listenForWake } from './ears';
import { SUGGESTIONS, usePal, useViewing } from './store';
import { NotConnected, openSession, type Session, type SessionEvents } from './voice';

/**
 * Runs the conversation: decides which brain answers, keeps the body, the
 * captions and the desk in step, and lets the visitor interrupt at any moment.
 */
let stage: AvatarStage | null = null;
let session: Session | null = null;
/** Bumped whenever the visitor takes over; anything older stops at its next step. */
let turn = 0;
/** Whether the ElevenLabs agent answers here: unknown until tried once. */
let agentReachable: boolean | null = null;
let stopWake: (() => void) | null = null;
let stopEars: (() => void) | null = null;

const pal = () => usePal.getState();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const attachStage = (s: AvatarStage | null) => void (stage = s);

/** Say a line without sound: caption, lips and a little time to read it. */
async function sayQuietly(text: string, mine: number) {
  pal().set({ caption: text, mood: 'speaking' });
  const ms = stage?.lips.mime(text, performance.now()) ?? text.length * 46;
  const end = performance.now() + Math.max(900, ms);
  while (performance.now() < end) {
    if (mine !== turn) return false;
    await wait(60);
  }
  return mine === turn;
}

async function perform(r: Reply, mine: number) {
  pal().set({ cards: [], suggestions: [] });
  for (const s of r.steps) {
    if (mine !== turn) return;
    if (s.gesture) pal().play(s.gesture);
    const moving = s.tool ? runTool(...s.tool) : null;
    if (s.say && !(await sayQuietly(s.say, mine))) return;
    await moving;
    if (mine !== turn) return;
    await wait(s.say ? 350 : 0);
  }
  if (mine === turn) pal().set({ mood: 'idle', suggestions: r.next ?? SUGGESTIONS, touring: false });
}

/** Stop talking and touring, leaving any live session open. */
export function hush() {
  turn++;
  stage?.lips.clear();
  stopEars?.();
  stopEars = null;
  pal().set({ mood: session?.kind === 'voice' ? 'listening' : 'idle', touring: false, ears: false, suggestions: SUGGESTIONS });
}

// ---------------------------------------------------------------- live session
const events: SessionEvents = {
  onSay: (text) => {
    if (session?.kind === 'voice') return pal().set({ caption: text });
    const mine = ++turn;
    void sayQuietly(text, mine).then((done) => done && pal().set({ mood: 'idle', suggestions: SUGGESTIONS }));
  },
  onHeard: (heard) => pal().set({ heard, met: true, suggestions: [] }),
  onMode: (m) => pal().set({ mood: m }),
  onTiming: (c, s, d) => stage?.lips.pushAlignment(c, s, d, performance.now()),
  onInterrupted: () => stage?.lips.clear(),
  onTool: (name) => name !== 'gesture' && name !== 'look_at_screen' && pal().set({ cards: [] }),
  onEnd: (reason) => {
    session = null;
    if (stage) stage.audio = null;
    stage?.lips.clear();
    pal().set({ mode: 'local', mood: 'idle', connecting: false, micMuted: false, suggestions: SUGGESTIONS, ...(reason ? { caption: `${reason} Tap Talk to call me back, or just type.` } : {}) });
    rearmWake();
  },
};

async function endSession() {
  const s = session;
  session = null;
  if (!s) return;
  await s.end();
  if (stage) stage.audio = null;
}

/** Start (or end) a live conversation. `first` is passed on as the visitor's opening words. */
export async function talk(first?: string) {
  if (pal().connecting) return;
  if (session?.kind === 'voice') return hangUp();
  hush();
  disarmWake();
  if (agentReachable !== false) {
    pal().set({ connecting: true, mood: 'thinking', caption: 'One second…', met: true, suggestions: [], cards: [] });
    await endSession();
    try {
      const s = await openSession('voice', events);
      agentReachable = true;
      session = s;
      if (stage) stage.audio = s.audio;
      pal().set({ connecting: false, mode: 'voice', mood: 'listening', caption: '', heard: first ?? '' });
      if (first) s.send(first);
      return;
    } catch (e) {
      pal().set({ connecting: false, mode: 'local', mood: 'idle' });
      if (e instanceof NotConnected) agentReachable = false;
      else {
        const denied = e instanceof DOMException && e.name === 'NotAllowedError';
        const busy = e instanceof Error && e.message === 'busy';
        console.warn('[pal] voice', e);
        pal().set({ caption: denied ? 'I can’t hear you: this page isn’t allowed to use the microphone. You can still type to me.' : busy ? 'I’m on a few calls at once. Give me a minute, or type to me.' : 'I couldn’t get my voice through. Type to me instead, I’m still here.', suggestions: SUGGESTIONS });
        rearmWake();
        return;
      }
    }
  }
  if (first) return ask(first);
  await listenLocally();
}

/** No voice session here: hear a question through the browser and answer in captions. */
async function listenLocally() {
  if (!canHear()) {
    pal().set({ caption: 'My voice isn’t connected here yet, and this browser can’t listen. Type to me and I’ll show you around.', suggestions: SUGGESTIONS });
    return;
  }
  const mine = ++turn;
  pal().set({ ears: true, mood: 'listening', caption: 'I’m listening. My voice isn’t connected here yet, so I’ll answer in captions.', heard: '', suggestions: [] });
  try {
    const ear = hearOnce((heard) => pal().set({ heard }));
    stopEars = ear.stop;
    const said = await ear.done;
    if (mine !== turn) return;
    stopEars = null;
    pal().set({ ears: false, mood: 'idle' });
    if (said) return void ask(said);
    pal().set({ caption: 'I didn’t catch that. Try again, or type it.', suggestions: SUGGESTIONS });
  } catch {
    if (mine === turn) pal().set({ ears: false, mood: 'idle', caption: 'I can’t use the microphone on this page. Type to me instead.', suggestions: SUGGESTIONS });
  }
  rearmWake();
}

export function toggleMute() {
  const micMuted = !pal().micMuted;
  session?.mute(micMuted);
  pal().set({ micMuted });
}

export async function hangUp() {
  hush();
  await endSession();
  events.onEnd(null);
  pal().set({ caption: '', heard: '' });
}

/** The visitor typed, tapped a suggestion, or said something to the built-in brain. */
export async function ask(q: string) {
  const text = q.trim().slice(0, 600);
  if (!text) return;
  pal().set({ heard: text, met: true, cards: [] });
  if (session?.kind === 'voice') {
    session.send(text);
    pal().set({ mood: 'thinking', suggestions: [] });
    return;
  }
  hush();
  disarmWake();
  const mine = turn;
  pal().set({ mood: 'thinking', suggestions: [], caption: '' });
  if (agentReachable !== false && !session) {
    pal().set({ connecting: true });
    try {
      const s = await openSession('text', events);
      agentReachable = true;
      session = s;
      pal().set({ mode: 'text' });
    } catch (e) {
      // The built-in brain answers instead; try the agent again next time unless this site has none.
      if (e instanceof NotConnected) agentReachable = false;
      else console.warn('[pal] text', e);
    }
    pal().set({ connecting: false });
    if (mine !== turn) return;
  }
  if (session) return session.send(text);
  await wait(260);
  if (mine !== turn) return;
  const reply = think(text);
  pal().set({ touring: reply.steps.length > 5 });
  await perform(reply, mine);
  if (mine === turn) rearmWake();
}

export function startTour() {
  if (session) return ask('Walk me through your portfolio');
  hush();
  const mine = turn;
  pal().set({ met: true, touring: true, heard: 'Walk me through your work' });
  return perform(tour(), mine);
}

/** First hello, shown once the desk has settled. */
export async function greet() {
  if (pal().met || pal().caption) return;
  const mine = ++turn;
  pal().play('wave');
  await sayQuietly('Hey! I’m Priyanshu, the AI version. Want me to walk you through my work? Tap a question, or say hi.', mine);
  if (mine === turn) pal().set({ mood: 'idle' });
}

// ---------------------------------------------------------------- "Hi Priyanshu"
const WAKE_KEY = 'desk.pal.wake';
let wantWake = false;

function disarmWake() {
  stopWake?.();
  stopWake = null;
}

function rearmWake() {
  if (!wantWake || stopWake || session?.kind === 'voice') return;
  stopWake = listenForWake(
    (rest) => {
      stopWake = null;
      pal().set({ folded: false });
      pal().play('wave');
      void talk(rest || undefined).catch(() => undefined);
    },
    (why) => {
      stopWake = null;
      wantWake = false;
      pal().set({ wake: why === 'unsupported' ? 'unsupported' : 'off', caption: why === 'denied' ? 'This page isn’t allowed to use the microphone, so I won’t hear you say hi. You can tap or type instead.' : pal().caption });
    },
  );
}

export function setWake(on: boolean) {
  wantWake = on;
  try {
    localStorage.setItem(WAKE_KEY, on ? '1' : '0');
  } catch {
    /* private mode */
  }
  pal().set({ wake: on ? 'on' : 'off' });
  if (on) rearmWake();
  else disarmWake();
}

/** Returning visitors who switched it on, and still allow the microphone, don't need to do it again. */
export async function restoreWake() {
  if (!canHear()) return pal().set({ wake: 'unsupported' });
  try {
    if (localStorage.getItem(WAKE_KEY) !== '1') return;
    const p = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    if (p.state === 'granted') setWake(true);
  } catch {
    /* not supported: they can switch it on again */
  }
}

// ---------------------------------------------------------------- keep the agent aware of the page
/** Tell the live agent when the visitor moves around by themselves. */
export function watchPage() {
  let last = '';
  let t = 0;
  let own = false;
  const changed = () => {
    own = isActing();
    clearTimeout(t);
    t = window.setTimeout(() => {
      const { phase } = useDesk.getState();
      if (!session || phase === 'focusing' || phase === 'returning') return;
      // Which part of a page they have scrolled to changes too often to report.
      const view = describeView().replace(/, section: \w+/, '');
      if (view === last) return;
      last = view;
      if (!own) session.context(`[screen] ${view} They moved there themselves. Do not comment on it unless it is useful.`);
    }, 900);
  };
  const subs = [useDesk.subscribe(changed), useOS.subscribe((s, p) => s.wins !== p.wins && changed()), useViewing.subscribe(changed)];
  // A call left running in a hidden tab would cost money and hold the microphone.
  let hidden = 0;
  const vis = () => {
    clearTimeout(hidden);
    if (document.hidden && session) hidden = window.setTimeout(() => void hangUp(), 45000);
  };
  const bye = () => void endSession();
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('pagehide', bye);
  return () => {
    clearTimeout(t);
    clearTimeout(hidden);
    subs.forEach((f) => f());
    document.removeEventListener('visibilitychange', vis);
    window.removeEventListener('pagehide', bye);
  };
}
