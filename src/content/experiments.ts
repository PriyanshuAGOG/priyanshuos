/**
 * Victus → Experiments. Only things that verifiably exist: each entry points to
 * code in this repository's history or to something running on this desk.
 */
export interface Experiment {
  id: string;
  title: string;
  when: string;
  what: string;
  evidence: string;
  open?: { label: string; action: 'playground' | 'domtu' | 'keyboard' };
}

export const experiments: Experiment[] = [
  {
    id: 'the-desk',
    title: 'THE DESK',
    when: 'Dec 2026',
    what: 'This site: a 3D model of the workstation where live HTML is mapped onto the screen glass, and the camera leans in until a screen becomes the page.',
    evidence: 'You are inside it.',
  },
  {
    id: 'keyboard',
    title: 'A keyboard that listens',
    when: 'Dec 2026',
    what: 'Type on your own keyboard while looking at the desk: the matching key on the 3D keyboard presses and lights up.',
    evidence: 'Try it from the desk view.',
    open: { label: 'Back to the desk and type', action: 'keyboard' },
  },
  {
    id: 'ship-it',
    title: 'Ship It',
    when: 'Dec 2026',
    what: 'A one-button game about the loop Priyanshu works in: build, test, break, fix, ship.',
    evidence: 'Playable in the Playground.',
    open: { label: 'Play', action: 'playground' },
  },
  {
    id: 'ai-priyanshu',
    title: 'AI Priyanshu',
    when: 'Dec 2026',
    what: 'A 3D character of Priyanshu that talks with visitors and moves the desk for them: it opens projects, scrolls to the part it is explaining, changes the lights and shows links.',
    evidence: 'Sitting in the corner of this page. Ask it something.',
  },
  {
    id: 'voice-agent',
    title: 'A voice agent on a portfolio',
    when: '2026',
    what: 'The previous version of this portfolio had a voice agent visitors could talk to, connected through a server-side token so no key reached the browser.',
    evidence: 'The idea grew into the AI Priyanshu on this desk. The original stays in this repository (legacy-site/).',
  },
  {
    id: 'avatar',
    title: 'A realtime 3D avatar',
    when: '2026',
    what: 'A three.js avatar of Priyanshu driven by a pose atlas, built for the previous portfolio.',
    evidence: 'In this repository’s history (legacy-site/).',
  },
  {
    id: 'ai-qa',
    title: 'The AI QA loop',
    when: 'Ongoing',
    what: 'A repeatable loop where AI drafts, tests and finds bugs while Priyanshu makes the calls: prompt → build → test → break → fix → document → ship.',
    evidence: 'His working method; described on his previous portfolio.',
  },
];
