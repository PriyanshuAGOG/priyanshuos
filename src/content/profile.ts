/**
 * Who Priyanshu is. Every field here is either supplied by Priyanshu or quoted
 * from copy he wrote for his previous portfolio (see legacy-site/src/legacy/main.js).
 * `null` means "not supplied yet" — the UI must render that honestly, never guess.
 */
export const profile = {
  name: 'Priyanshu Agarwal',
  shortName: 'Priyanshu',
  city: 'Jaipur',
  timeZone: 'Asia/Kolkata',
  /** From his previous portfolio copy. */
  oneLiner: 'A builder-operator from Jaipur who turns chaos into systems.',
  intro:
    'I work across apps, websites, AI workflows, founder-office systems and community. ' +
    'My one rule: turn chaos into systems, and back what I say with proof.',
  email: 'chat.priyanshuag@gmail.com',
  linkedin: 'https://linkedin.com/in/priyanshuagog',
  /** Not supplied yet — do not invent. */
  teamLyfix: null as string | null,
  /**
   * WhatsApp number in international format, digits only (e.g. "91XXXXXXXXXX").
   * Not supplied yet — the phone's WhatsApp app says so and offers Mail instead.
   */
  whatsapp: null as string | null,
  /** YouTube channel URL. Not supplied yet. */
  youtube: null as string | null,
} as const;

/** The non-linear route — Priyanshu's own words from his previous site. */
export const route = [
  { when: 'where it started', title: 'Curiosity', text: 'Less “what should I study”, more “what can I build right now?”' },
  { when: 'first builds', title: 'Websites', text: 'Learned the web by shipping it — HTML, WordPress, real pages for real people.' },
  { when: 'people', title: 'Community', text: 'Roundtables, labs and student communities — building with others, not just alone.' },
  { when: 'events', title: 'Hackathons', text: 'Ran the unglamorous ops that make events actually happen.' },
  { when: 'leverage', title: 'AI workflows', text: 'Folded AI into how I build — as a multiplier, kept under my judgment.' },
  { when: 'the product', title: 'Student Social', text: 'Built a full app: circles, chat, feeds. Broke it, fixed it, kept going.' },
  { when: 'operating', title: 'Founder’s office', text: 'Learned that running a business is building a system you can’t see.' },
  { when: 'live work', title: 'Nirog Bhumi', text: 'Turned a real wellness business into something that runs as a system.' },
  { when: 'right now', title: 'This desk', text: 'Open loops, real projects — and the desk you are sitting at.' },
] as const;

/** His build loop, from the previous site's “AI workflow” section. */
export const loop = ['Prompt', 'Build', 'Test', 'Break', 'Fix', 'Document', 'Ship'] as const;

export const principles = [
  { title: 'I build before I fully feel ready.', text: 'Shipping is how I learn. Permission comes after proof.' },
  { title: 'I make chaos manageable.', text: 'Give me context and ownership; I’ll return a system.' },
  { title: 'I use AI as leverage.', text: 'It drafts and tests. I decide what’s true and what ships.' },
  { title: 'I care when something feels generic.', text: 'Premium isn’t a template. Signature is a decision.' },
] as const;

/** Grouped by what he does — stacks taken from his own case files. */
export const skills = [
  { group: 'Build products', items: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Appwrite', 'three.js'] },
  { group: 'Commerce & CMS', items: ['WordPress', 'WooCommerce', 'Shopify API', 'HTML / PHP'] },
  { group: 'Operate', items: ['Founder-office systems', 'Content operations', 'Google Workspace architecture'] },
  { group: 'AI workflows', items: ['Agent-assisted QA loops', 'Prompted prototyping', 'Voice agents'] },
] as const;

export const now = {
  /** From his previous site's “Now” board (Priyanshu OS → THE DESK). To be refreshed by Priyanshu. */
  building: ['Nirog Bhumi systems', 'Student Social', 'THE DESK'],
  learning: ['Product architecture', 'Scalable web systems', 'AI workflows'],
  avoiding: ['Template portfolios', 'Fake productivity', 'Random over-engineering'],
} as const;
