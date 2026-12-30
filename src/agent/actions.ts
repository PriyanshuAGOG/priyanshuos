import type { ScreenId } from '../config/desk';
import { profile } from '../content/profile';
import { collections, projects, type Project } from '../content/projects';
import { RGB_MODES, useRgb, type RgbMode } from '../rgb/rgb';
import { APPS } from '../screens/victus/os/apps';
import { useOS, type AppId, type Display } from '../screens/victus/os/osStore';
import { useDesk } from '../state/store';
import type { Gesture } from './avatar/AvatarStage';
import { usePal, useViewing, type Card } from './store';
import defs from './tools.json';

/**
 * Everything he can do on the desk. The voice agent and the built-in text brain
 * both go through `runTool`, so they have exactly the same abilities, and each
 * action answers with a sentence saying what really happened.
 */

type Phase = ReturnType<typeof useDesk.getState>['phase'];

function until(ok: (p: Phase) => boolean, ms = 6000) {
  return new Promise<boolean>((done) => {
    if (ok(useDesk.getState().phase)) return done(true);
    const stop = useDesk.subscribe((s) => {
      if (!ok(s.phase)) return;
      clearTimeout(t);
      stop();
      done(true);
    });
    const t = setTimeout(() => (stop(), done(false)), ms);
  });
}

async function toDesk() {
  const s = useDesk.getState();
  if (s.phase === 'loading') await until((p) => p !== 'loading', 15000);
  if (useDesk.getState().phase === 'intro') useDesk.getState().setPhase('overview');
  useDesk.getState().back();
  return until((p) => p === 'overview');
}

/** Lean in to a screen from wherever the visitor is. */
async function goTo(id: ScreenId) {
  const s = useDesk.getState();
  if (s.focus === id && s.phase === 'focused') return true;
  if (!(s.focus === id && s.phase === 'focusing')) {
    if (!(await toDesk())) return false;
    useDesk.getState().focusScreen(id);
  }
  return until((p) => p === 'focused');
}

/** The three big screens are one computer: it may be off, or this display locked. */
async function wakeDisplay(d: Display) {
  if (useOS.getState().power === 'off') useOS.getState().powerOn();
  for (let i = 0; i < 30 && useOS.getState().power !== 'on'; i++) await new Promise((r) => setTimeout(r, 100));
  if (useOS.getState().locked[d]) useOS.getState().unlock(d);
}

const ALIASES: Record<string, string[]> = {
  restozio: ['restozio', 'resto zio', 'restaurant'],
  studentssocial: ['student social', 'students social', 'student.social', 'studentssocial', 'peerspark', 'peer spark'],
  airpocket: ['air pocket', 'airpocket'],
  keytune: ['keytune', 'key tune', 'harmonium', 'typing trainer'],
  artdiy: ['artdiy', 'art diy', 'do it yar', 'papercraft', 'paper craft'],
  expedition: ['expedition', 'himalaya', 'trek'],
  nirogbhumi: ['nirog bhumi', 'nirogbhumi', 'nirog'],
  hackorizon: ['hackorizon', 'hack horizon', 'hackathon'],
  babiesmamas: ['babies', 'mamas', 'babiesmamas'],
};

/** The project a sentence talks about, if any. */
export function findProject(text: string): Project | null {
  const t = text.toLowerCase();
  const id = Object.keys(ALIASES).find((k) => t === k || ALIASES[k].some((a) => t.includes(a)));
  return projects.find((p) => p.id === id) ?? null;
}

export const SECTIONS = ['top', 'what', 'problem', 'features', 'decisions', 'words', 'postmortem', 'contribution'] as const;
export type Section = (typeof SECTIONS)[number];

const hasSection = (p: Project, s: Section) =>
  ({ top: true, what: true, problem: true, contribution: true, features: p.features.length > 0, decisions: p.decisions.length > 0, words: !!p.fromPriyanshu, postmortem: !!p.postmortem })[s];

async function openProject(a: Args) {
  const p = findProject(a.project ?? '');
  if (!p) return `There is no project called "${a.project}". The projects are: ${projects.map((x) => x.name).join(', ')}.`;
  const want = SECTIONS.includes(a.section as Section) ? (a.section as Section) : 'top';
  const section = hasSection(p, want) ? want : 'top';
  await wakeDisplay('work');
  useOS.getState().launch('projects', `${p.id}#${section}`, APPS.projects.size, 'work');
  const top = useOS.getState().wins.find((w) => w.app === 'projects' && w.display === 'work');
  if (top && !top.max) useOS.getState().toggleMax(top.id);
  const ok = await goTo('work');
  const missing = section === want ? '' : ` Its case study has no "${want}" section, so the top is showing.`;
  return `${ok ? 'The visitor now sees' : 'Opened'} the ${p.name} case study${section === 'top' ? '' : `, at its "${section}" section`}.${missing}`;
}

async function showProjects(a: Args) {
  const c = collections.find((x) => x.id === a.collection) ?? collections[0];
  await wakeDisplay('work');
  useOS.getState().launch('projects', `collection:${c.id}`, APPS.projects.size, 'work');
  await goTo('work');
  const list = c.id === 'all' ? projects : projects.filter((p) => (p.collections as string[]).includes(c.id));
  return `The visitor now sees ${c.label}: ${list.map((p) => p.name).join(', ') || 'nothing is filed there yet'}.`;
}

export const APP_NAMES: Record<string, AppId> = {
  about: 'about',
  experiments: 'experiments',
  contact: 'mail',
  terminal: 'terminal',
  browser: 'browser',
  explorer: 'explorer',
  photos: 'photos',
  settings: 'settings',
  paint: 'paint',
  notepad: 'notepad',
  calculator: 'calculator',
  shipit: 'shipit',
  climb: 'climb',
  lightsout: 'lightsout',
  mines: 'mines',
};

async function openApp(a: Args) {
  const app = APP_NAMES[a.app ?? ''];
  if (!app) return `There is no app called "${a.app}".`;
  await wakeDisplay('victus');
  useOS.getState().launch(app, undefined, APPS[app].size, 'victus');
  await goTo('victus');
  return `${APPS[app].title} is open on the laptop.`;
}

async function openScreen(a: Args) {
  const id = ({ work: 'work', takes: 'takes', laptop: 'victus', victus: 'victus', phone: 'phone' } as Record<string, ScreenId>)[a.screen ?? ''];
  if (!id) return `There is no screen called "${a.screen}".`;
  if (id !== 'phone') await wakeDisplay(id);
  await goTo(id);
  return id === 'takes'
    ? 'The Takes monitor is showing. Every entry on it is a sample layout: no real posts are published yet.'
    : `The ${a.screen} screen is showing.`;
}

const digits = profile.whatsapp;
const LINKS: Record<string, Card | null> = {
  email: { label: 'Email', detail: profile.email, href: `mailto:${profile.email}` },
  linkedin: { label: 'LinkedIn', detail: profile.linkedin.replace(/^https?:\/\/(www\.)?/, ''), href: profile.linkedin },
  whatsapp: digits ? { label: 'WhatsApp', detail: `+${digits.slice(0, 2)} ${digits.slice(2, 7)} ${digits.slice(7)}`, href: `https://wa.me/${digits}` } : null,
  youtube: profile.youtube ? { label: 'YouTube', detail: 'Channel', href: profile.youtube } : null,
};

function showLinks(a: Args) {
  const which = a.which ?? 'all';
  let cards: Card[];
  if (which === 'project') {
    const p = projects.find((x) => x.id === useViewing.getState().project);
    if (!p?.url) return p ? `${p.name} has no public link.` : 'No project is open, so there is no link to show. Ask which project they mean.';
    cards = [{ label: `Open ${p.name}`, detail: new URL(p.url).host, href: p.url }];
  } else cards = (which === 'all' ? Object.values(LINKS) : [LINKS[which]]).filter((c): c is Card => !!c);
  if (!cards.length) return `He has not shared a ${which} link yet.`;
  usePal.getState().set({ cards });
  return `Showing tappable cards: ${cards.map((c) => c.label).join(', ')}. The visitor has to tap one to open it.`;
}

function draftMessage(a: Args) {
  const msg = (a.message ?? '').trim().slice(0, 1500);
  if (!msg) return 'The message is empty. Ask what they would like to say.';
  const body = a.name && !msg.includes(a.name) ? `${msg}\n\n— ${a.name}` : msg;
  const wa = a.channel === 'whatsapp' && digits;
  const subject = `Hello from ${a.name || 'your portfolio'}`;
  usePal.getState().set({
    cards: [
      {
        label: wa ? 'Open in WhatsApp' : 'Open in your mail app',
        detail: body,
        href: wa ? `https://wa.me/${digits}?text=${encodeURIComponent(body)}` : `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      },
    ],
  });
  return 'The draft is on screen. It has NOT been sent: the visitor needs to press the button, then send it themselves.';
}

function setLighting(a: Args) {
  const did: string[] = [];
  const mode = RGB_MODES.find((m) => m.id === a.effect)?.id as RgbMode | undefined;
  const color = a.color && CSS.supports('color', a.color) ? toHex(a.color) : undefined;
  if (mode || color) {
    const cur = useRgb.getState().mode;
    // A colour is only visible in the effects that use one.
    const next = mode ?? (cur === 'breathing' || cur === 'reactive' ? cur : 'static');
    useRgb.getState().set({ mode: next, ...(color ? { color } : {}) });
    did.push(`RGB is now ${next}${color ? ` in ${color}` : ''}`);
  }
  if (a.room === 'on' || a.room === 'off') {
    if (useDesk.getState().lightsOn !== (a.room === 'on')) useDesk.getState().toggleLights();
    did.push(`room lights are ${a.room}`);
  }
  return did.length ? `${did.join(' and ')}.` : 'Nothing changed: say an effect, a colour, or room lights on or off.';
}

function toHex(c: string) {
  const x = document.createElement('canvas').getContext('2d');
  if (!x) return c;
  x.fillStyle = c;
  return x.fillStyle;
}

/** One sentence on what the visitor is looking at, for the agent's context. */
export function describeView(): string {
  const { phase, focus } = useDesk.getState();
  if (phase === 'loading' || phase === 'intro') return 'The desk is still loading.';
  if (phase === 'overview' || phase === 'returning' || !focus) return 'The visitor is looking at the whole desk from above: two monitors, the laptop, the phone.';
  if (focus === 'phone') return 'The visitor is looking at the phone.';
  const os = useOS.getState();
  const win = os.wins.filter((w) => w.display === focus && !w.min).sort((a, b) => b.z - a.z)[0];
  const where = { work: 'left monitor', takes: 'right monitor', victus: 'laptop' }[focus];
  if (win?.app === 'projects') {
    const { project, section } = useViewing.getState();
    const p = projects.find((x) => x.id === project);
    if (p) return `The visitor is reading the ${p.name} case study (project id: ${p.id}${section ? `, section: ${section}` : ''}) on the ${where}.`;
    return `The visitor is looking at the list of projects on the ${where}.`;
  }
  return win ? `The visitor is looking at ${APPS[win.app].title} on the ${where}.` : `The visitor is looking at the desktop of the ${where}.`;
}

type Args = Record<string, string | undefined>;

const RUN: Record<string, (a: Args) => string | Promise<string>> = {
  open_project: openProject,
  show_projects: showProjects,
  open_app: openApp,
  open_screen: openScreen,
  back_to_desk: async () => ((await toDesk()) ? 'The whole desk is visible.' : 'Still moving back to the desk.'),
  show_links: showLinks,
  draft_message: draftMessage,
  set_lighting: setLighting,
  gesture: (a) => {
    usePal.getState().play((a.name ?? 'nod') as Gesture);
    return 'Done.';
  },
  look_at_screen: describeView,
};

let acting = 0;
let actedAt = -1e9;
/** Is a change on the desk his own doing? Scrolling and window moves trail an action by a moment. */
export const isActing = () => acting > 0 || performance.now() - actedAt < 2500;

export async function runTool(name: string, args: Args = {}): Promise<string> {
  const fn = RUN[name];
  if (!fn) return `Unknown action "${name}".`;
  acting++;
  try {
    return await fn(args);
  } catch (e) {
    console.error('[pal]', name, e);
    return `That did not work: ${e instanceof Error ? e.message : 'unknown error'}.`;
  } finally {
    acting--;
    actedAt = performance.now();
  }
}

export const toolNames = defs.map((d) => d.name);
if (import.meta.env.DEV) for (const n of toolNames) if (!RUN[n]) console.error(`[pal] tools.json lists "${n}" but actions.ts has no handler`);
