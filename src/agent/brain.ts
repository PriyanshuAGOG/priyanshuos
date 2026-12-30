import { now, principles, profile, route, skills } from '../content/profile';
import { projects, type Project } from '../content/projects';
import { takes } from '../content/takes';
import { APP_NAMES, findProject, type Section } from './actions';
import type { Gesture } from './avatar/AvatarStage';
import { useViewing } from './store';

/**
 * The built-in brain: no AI model and no network. It recognises what a visitor
 * is asking for, answers from the site's own content files and drives the desk
 * with the same actions as the voice agent. It keeps him useful when no voice
 * session is available, and says so when a question is beyond it.
 */
export interface Step {
  say?: string;
  tool?: [name: string, args?: Record<string, string>];
  gesture?: Gesture;
}
export interface Reply {
  steps: Step[];
  next?: string[];
}

const has = (t: string, re: RegExp) => re.test(t);
const list = (a: readonly string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^(Appwrite|Next|India|Himalaya|Stack)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const clean = (s: string) => s.replace(/\s*[—–]\s*/g, ', ').replace(/[“”]/g, '"');

const LIVE_LINE = 'I’m the AI version of Priyanshu.';

// ---------------------------------------------------------------- projects
function explain(p: Project): Reply {
  const steps: Step[] = [{ tool: ['open_project', { project: p.id }], say: `This is ${p.name}. ${clean(p.presents)}` }];
  if (!p.problem.startsWith('To be written')) steps.push({ tool: ['open_project', { project: p.id, section: 'problem' }], say: `Why it exists: ${lower(clean(p.problem))}` });
  if (p.decisions.length) steps.push({ tool: ['open_project', { project: p.id, section: 'decisions' }], gesture: 'open', say: `The decision I’d point you to: ${clean(p.decisions[0])}` });
  else if (p.fromPriyanshu) steps.push({ tool: ['open_project', { project: p.id, section: 'words' }], say: `In short: ${list(p.fromPriyanshu.points.map(lower))}.`.replace('..', '.') });
  if (p.postmortem) steps.push({ tool: ['open_project', { project: p.id, section: 'postmortem' }], gesture: 'think', say: `And the honest part: ${p.postmortem.lesson}` });
  return { steps, next: [p.postmortem ? 'What broke?' : 'What does it do?', 'How was it built?', ...(p.url ? ['Open the live site'] : []), 'Next project'] };
}

function section(p: Project, s: Section): Reply {
  const next = ['How was it built?', 'Next project', 'Your socials'];
  const at = (say: string, gesture?: Gesture): Reply => ({ steps: [{ tool: ['open_project', { project: p.id, section: s }], say, gesture }], next });
  if (s === 'features') return p.features.length ? at(`Here is what ${p.name} does. ${p.features.slice(0, 3).map(clean).join('. ')}. The rest is on screen.`) : at(`I haven’t written up ${p.name}’s features yet, so I won’t guess. Here is what the case study has.`);
  if (s === 'problem') return at(clean(p.problem));
  if (s === 'postmortem')
    return p.postmortem
      ? at(`What broke: ${p.postmortem.broke.map(lower).join('; ')}. What fixed it: ${p.postmortem.fixed.map(lower).join('; ')}. The lesson: ${p.postmortem.lesson}`, 'think')
      : at(`There’s no write-up of what broke on ${p.name} yet. Student.social and Nirog Bhumi have one, and I don’t hide them.`, 'shrug');
  return at(clean(p.presents));
}

function howBuilt(p: Project): Reply {
  const own = p.fromPriyanshu?.points.filter((x) => /stack|backend|wordpress|woocommerce|frontend/i.test(x)) ?? [];
  const facts = [
    p.stackDetected.length ? `On the live site you can see ${list(p.stackDetected.map((s) => s.replace(/ \(.*\)/, '')))}.` : '',
    own.length ? `From my own notes: ${own.map(lower).join('; ')}.` : '',
  ].filter(Boolean);
  return {
    steps: [
      { tool: ['open_project', { project: p.id, section: p.decisions.length ? 'decisions' : 'top' }], say: facts.length ? facts.join(' ') : `The stack for ${p.name} isn’t written down here, so I won’t make one up.`, gesture: 'open' },
      { say: `If you wanted to build something like it, I’d start from the one thing that makes it work: ${lower(clean(p.decisions[0] ?? p.tagline))} Get that working for one real user, then run my loop: prompt, build, test, break, fix, document, ship.`, gesture: 'think' },
    ],
    next: ['What broke?', 'Next project', 'I want to build something'],
  };
}

// ---------------------------------------------------------------- the tour
export function tour(): Reply {
  const pick = (id: string) => projects.find((p) => p.id === id)!;
  return {
    steps: [
      { gesture: 'open', say: `Alright, come with me. ${profile.oneLiner} This desk is my portfolio: every screen on it is live.` },
      { tool: ['show_projects', {}], gesture: 'point', say: `Left monitor first: ${projects.length} projects, from restaurant software to a typing trainer that plays the harmonium.` },
      { tool: ['open_project', { project: 'studentssocial' }], say: `Student.social. ${clean(pick('studentssocial').presents)}` },
      { tool: ['open_project', { project: 'studentssocial', section: 'postmortem' }], gesture: 'think', say: `It broke, a lot. ${pick('studentssocial').postmortem?.lesson}` },
      { tool: ['open_project', { project: 'restozio' }], say: `Restozio: ${lower(clean(pick('restozio').presents))}` },
      { tool: ['open_project', { project: 'nirogbhumi', section: 'words' }], say: `And Nirog Bhumi, where the product is the business itself. ${pick('nirogbhumi').postmortem?.lesson}` },
      { tool: ['open_app', { app: 'about' }], gesture: 'open', say: `That’s the work. This is me: ${lower(route[0].title)}, then websites, community, AI workflows, and the founder’s office. My one rule: turn chaos into systems, and back what I say with proof.` },
      { tool: ['back_to_desk'], gesture: 'wave', say: 'That’s the tour. Ask me about anything you saw, or tell me what you’re building.' },
    ],
    next: ['Explain Restozio', 'What broke?', 'I want to build something', 'Your socials'],
  };
}

// ---------------------------------------------------------------- opinions, from what he has actually written
const VIEWS: { re: RegExp; i: number; more?: string }[] = [
  { re: /\b(ai|a\.i\.|llm|gpt|claude|agents?|automation|vibe ?cod\w*|artificial)\b/i, i: 2 },
  { re: /design|templates?|generic|aesthetic|\bui\b|\bux\b|brand|premium/i, i: 3 },
  { re: /ship|perfect|ready|start|launch|learn|college|degree|fail|permission/i, i: 0 },
  { re: /chaos|founder|startups?|operat|manage|team|system|process|business|productivity/i, i: 1 },
];

function opinion(t: string): Reply {
  const v = VIEWS.find((x) => x.re.test(t));
  const next = ['Walk me through your work', 'How do you work?', 'Message you directly'];
  if (v) return { steps: [{ gesture: 'open', say: `Here’s what I’ve written on that. ${principles[v.i].title} ${principles[v.i].text}` }, ...(takes.every((x) => x.placeholder) ? [{ say: 'My longer takes aren’t published yet, so I’ll stop there rather than invent one.' }] : [])], next };
  return { steps: [{ gesture: 'shrug', say: 'I haven’t written about that anywhere I can point to, and I won’t make up an opinion for the real Priyanshu. I can put your question to him, though.' }], next: ['Message you directly', 'What do you believe in?'] };
}

const COLOURS: Record<string, string> = { red: '#ff2d2d', orange: '#ff7a1a', yellow: '#ffd21a', green: '#2dff6a', cyan: '#1ae0ff', teal: '#1ae0ff', blue: '#2d6bff', purple: '#8a3dff', violet: '#8a3dff', pink: '#ff3dc8', white: '#ffffff', gold: '#ffb238' };

const APP_WORDS: [RegExp, keyof typeof APP_NAMES, string][] = [
  [/ship ?it/, 'shipit', 'Ship It is up on the laptop. One button: build, test, break, fix, ship.'],
  [/chair ?climb|climb/, 'climb', 'Chair Climb. Good luck, it’s less relaxing than it looks.'],
  [/lights ?out/, 'lightsout', 'Lights Out is on the laptop.'],
  [/\bmines?\b|minesweeper/, 'mines', 'Mines. Careful where you click.'],
  [/games?|play|bored|fun/, 'shipit', 'Let’s play. This is Ship It, a one-button game about how I work. There are three more on the laptop.'],
  [/terminal|command line/, 'terminal', 'Terminal’s open. Type help to see what it knows.'],
  [/paint|draw/, 'paint', 'Paint’s open. Make something.'],
  [/calculator/, 'calculator', 'Calculator’s open.'],
  [/photos?|screenshots?/, 'photos', 'Here are the screenshots.'],
  [/experiments?|side projects?/, 'experiments', 'These are the smaller experiments. Each one points at something that really exists.'],
  [/settings/, 'settings', 'Settings are open.'],
  [/browser/, 'browser', 'The browser’s open.'],
  [/files?|explorer/, 'explorer', 'Here are my files.'],
];

/** Work out what a visitor wants. `q` is what they typed or said. */
export function think(q: string): Reply {
  const t = ` ${q.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}'.#/ ]/gu, ' ').replace(/\s+/g, ' ')} `;
  const viewing = projects.find((p) => p.id === useViewing.getState().project) ?? null;
  const named = findProject(t);
  // "What broke?" or "explain this" mean the project on screen; "what do you think?" is about him.
  const aboutIt = has(t, /\b(this|it|that)\b|\bthe (project|app|site|website|product)\b/) || !has(t, /\b(you|your|yourself)\b/);
  const p = named ?? (aboutIt ? viewing : null);
  const next = ['Walk me through your work', 'Explain a project', 'Your socials', 'How do you work?'];

  if (has(t, /walk me|walk through|\btour\b|show me (around|everything)|portfolio|guide me|take me through/) && !named) return tour();
  if (has(t, /next (project|one)|another (project|one)/)) return explain(projects[(viewing ? projects.indexOf(viewing) + 1 : 0) % projects.length]);

  // Project questions
  if (p) {
    if (has(t, /broke|broken|bugs?|fail|went wrong|mistake|post ?mortem|hard|challenge|struggle|learn(ed|t)/)) return section(p, 'postmortem');
    if (has(t, /how (was|is|did|do|can|could|would|should)|build|built|made|stack|tech|code|architecture/)) return howBuilt(p);
    if (has(t, /live (site|link)|open the|visit|link|url|see it/) && !has(t, /case stud/) && p.url) return { steps: [...(viewing?.id === p.id ? [] : [{ tool: ['open_project', { project: p.id }] } as Step]), { tool: ['show_links', { which: 'project' }], gesture: 'point', say: `Tap the card and ${p.name} opens in a new tab.` }], next: ['Next project', 'How was it built?'] };
    if (has(t, /what (does|can) it do|what does|features?|does it do/)) return section(p, 'features');
    if (has(t, /problem|why/)) return section(p, 'problem');
    if (named || has(t, /explain|tell me|about|show|open|what is|what's/)) return explain(p);
  }
  if (has(t, /broke|broken|bugs?|fail|went wrong|mistake/)) return { ...section(projects.find((x) => x.id === 'studentssocial')!, 'postmortem') };
  if (has(t, /explain (a|this|the|one|some) project|this project|a project|live (site|link)/))
    return { steps: [{ tool: ['show_projects', {}], gesture: 'point', say: 'Which one? Pick a card, or just say the name.' }], next: ['Explain Restozio', 'Explain Student.social', 'Explain KeyTune', 'Explain Air Pocket'] };

  // Contact
  if (has(t, /social|linkedin|linked in|instagram|twitter|youtube|github|e-?mail|whats ?app|phone number|contact|reach you|connect with|hire|work with|message|call you|dm\b/)) {
    if (has(t, /instagram|twitter|youtube|github/)) return { steps: [{ tool: ['show_links', { which: 'all' }], gesture: 'shrug', say: 'That one isn’t on the site yet. These are the places you can reach me today.' }], next };
    const which = has(t, /linked ?in/) ? 'linkedin' : has(t, /whats ?app|phone number/) ? 'whatsapp' : has(t, /e-?mail/) ? 'email' : 'all';
    const hire = has(t, /hire|work with/);
    return { steps: [{ tool: ['show_links', { which }], gesture: which === 'all' ? 'open' : 'point', say: hire ? 'If you’ve got chaos, context and something worth owning, I’m interested. Tap a card and it reaches the real me.' : which === 'all' ? 'Here’s where to find me. Tap a card. These go to the real Priyanshu, not to me.' : 'Here you go. That one reaches the real Priyanshu.' }], next };
  }
  if (has(t, /want to build|build something|have an idea|help me build|how (could|can|would|do) (we|i|you) build/))
    return { steps: [{ gesture: 'think', say: 'Good. Here’s how I’d start: one real person with the problem, one screen that solves it, and one week. Then the loop: prompt, build, test, break, fix, document, ship.' }, { tool: ['show_links', { which: 'all' }], gesture: 'open', say: 'Tell the real Priyanshu what it is. Two lines is enough: who it’s for, and what’s broken today.' }], next: ['How do you work?', 'What’s your stack?', 'Show me your projects'] };

  // The desk itself
  const colour = Object.keys(COLOURS).find((c) => t.includes(` ${c} `));
  if (has(t, /\b(lights?|lighting|rgb|glow|colou?r)\b/) || (colour && has(t, /make|turn|set|change/))) {
    if (has(t, /\boff\b|dark/)) return { steps: [{ tool: ['set_lighting', has(t, /rgb/) ? { effect: 'off' } : { room: 'off' }], say: has(t, /rgb/) ? 'RGB off. Very grown up.' : 'Room lights off. Better, honestly.' }], next: ['Turn the lights on', 'Rainbow lights'] };
    if (has(t, /rainbow|wave/)) return { steps: [{ tool: ['set_lighting', { effect: 'wave' }], gesture: 'thumbsup', say: 'Rainbow wave, all the way across.' }], next: ['Make the lights blue', 'Lights off'] };
    if (colour) return { steps: [{ tool: ['back_to_desk'] }, { tool: ['set_lighting', { effect: 'static', color: COLOURS[colour] }], gesture: 'thumbsup', say: `There. The whole desk in ${colour}.` }], next: ['Make it breathe', 'Rainbow lights', 'Lights off'] };
    if (has(t, /\bon\b/)) return { steps: [{ tool: ['set_lighting', { room: 'on' }], say: 'Lights on.' }], next: ['Rainbow lights', 'Make the lights purple'] };
    return { steps: [{ gesture: 'open', say: 'Every light on this desk is one system. Give me a colour, or say rainbow, breathing or off.' }], next: ['Make the lights purple', 'Rainbow lights', 'Lights off'] };
  }
  if (has(t, /breath/)) return { steps: [{ tool: ['set_lighting', { effect: 'breathing' }], say: 'Breathing.' }], next: ['Rainbow lights'] };
  if (has(t, /go back|back to (the )?desk|zoom out|close (it|this)|\bhome\b/)) return { steps: [{ tool: ['back_to_desk'], say: 'Back at the desk.' }], next };

  // About him
  if (has(t, /are you (real|human|an? ai|a bot|really)|\bai\b.*\byou\b|who made you|how (are|were) you (made|built)|how does this work/) && !has(t, /opinion|take|think/))
    return { steps: [{ gesture: 'nod', say: `${LIVE_LINE} He built me into this desk so you don’t have to click around alone. I answer from what he has written here, and I can drive the screens. For a promise, a price or a yes, ask the real one.` }], next: ['Message you directly', 'Walk me through your work'] };
  if (has(t, /how do you work|your process|work ?flow|believe|principles?|values?/))
    return { steps: [{ tool: ['open_app', { app: 'about' }], gesture: 'open', say: `Four rules. ${principles.map((x) => x.title).join(' ')}` }, { say: `And ${lower(principles[2].text)}` }], next: ['Your take on AI', 'What are you building now?', 'Walk me through your work'] };
  if (has(t, /your take|opinion|what do you think|thoughts on|\btakes?\b/)) return has(t, /\btakes\b/) && !has(t, /\bon\b/) ? { steps: [{ tool: ['open_screen', { screen: 'takes' }], gesture: 'shrug', say: 'This is where my takes will live. What you see are sample layouts, not real posts yet. Ask me for my take on something instead.' }], next: ['Your take on AI', 'Your take on design', 'Your take on shipping'] } : opinion(t);
  if (has(t, /stack|skills?|technolog|tools|languages?|good at|what can you do/))
    return { steps: [{ tool: ['open_app', { app: 'about' }], gesture: 'open', say: skills.map((s) => `${s.group}: ${list(s.items)}.`).join(' ') }], next: ['Show me your projects', 'How do you work?'] };
  if (has(t, /right now|currently|these days|working on|building now|learning|\bnow\b/))
    return { steps: [{ tool: ['open_app', { app: 'about' }], say: `Building: ${list(now.building)}. Learning: ${list(now.learning.map(lower))}. Avoiding: ${list(now.avoiding.map(lower))}.`, gesture: 'nod' }], next: ['Explain Student.social', 'Explain Nirog Bhumi', 'Your socials'] };
  if (has(t, /who are you|about you|yourself|your (story|background|journey|route)|introduce|who is|priyanshu agarwal|where are you from/))
    return { steps: [{ gesture: 'open', say: `I’m ${profile.name}. Well, the AI version of him. ${profile.oneLiner} ${profile.intro}` }, { tool: ['open_app', { app: 'about' }], gesture: 'point', say: `The route wasn’t a straight line. It started with a question: ${lower(route[0].text)} Then websites, community, hackathons, AI, a product, and the founder’s office.` }], next: ['How do you work?', 'What are you building now?', 'Show me your projects', 'Your socials'] };

  if (has(t, /projects?|\bwork\b|what (have|did) you (build|built|make|made)|show me what/)) return { steps: [{ tool: ['show_projects', {}], gesture: 'point', say: `${projects.length} projects. Say a name and I’ll open it: ${list(projects.map((x) => x.name))}.` }], next: ['Explain Restozio', 'Explain KeyTune', 'Explain Student.social', 'Explain ArtDIY'] };
  if (has(t, /\bphone\b/)) return { steps: [{ tool: ['open_screen', { screen: 'phone' }], say: 'There’s my phone. Swipe up to unlock it.' }], next };
  for (const [re, app, say] of APP_WORDS) if (has(t, re)) return { steps: [{ tool: ['open_app', { app }], say }], next };

  if (has(t, /\b(hi|hey|hello|hii+|yo|namaste|hola|sup|good (morning|evening|afternoon))\b|priyanshu/))
    return { steps: [{ gesture: 'wave', say: `Hey! ${LIVE_LINE} I can walk you through the work, open any project, or just talk. Where do we start?` }], next };
  if (has(t, /thank|thanks|awesome|great|nice|cool|love/)) return { steps: [{ gesture: 'thumbsup', say: 'Appreciate it. What else do you want to see?' }], next };
  if (has(t, /\b(bye|goodbye|see you|later)\b/)) return { steps: [{ gesture: 'wave', say: 'See you. The desk’s always on.' }], next };
  if (has(t, /joke|funny/)) return { steps: [{ gesture: 'laugh', say: 'I once had a folder structure so good that nobody could find anything in it. That one’s true, it’s in the Nirog Bhumi case study.' }], next: ['Explain Nirog Bhumi', ...next.slice(0, 2)] };

  return { steps: [{ gesture: 'shrug', say: 'I don’t have a good answer for that one, and I’d rather say so than make something up. I’m solid on my projects, how I work, and how to reach me.' }], next: ['Message you directly', ...next.slice(0, 3)] };
}
