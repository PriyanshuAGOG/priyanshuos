/**
 * The project collection shown on the left monitor.
 *
 * Authenticity rules (from the brief):
 *  - `presents` / `features` describe what the LIVE SITE shows, observed on 5 Dec 2026.
 *  - `fromPriyanshu` holds statements Priyanshu himself made (his brief or previous portfolio).
 *  - `role`, `year` and `contribution` stay null until Priyanshu supplies them; the UI shows
 *    "to confirm" rather than inventing a role, metric or result.
 */

export type Collection = 'websites' | 'applications' | 'ai' | 'businesses' | 'experiments' | 'archive';

export const collections: { id: Collection | 'all'; label: string }[] = [
  { id: 'all', label: 'All projects' },
  { id: 'websites', label: 'Websites' },
  { id: 'applications', label: 'Applications' },
  { id: 'ai', label: 'AI & Automation' },
  { id: 'businesses', label: 'Businesses' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'archive', label: 'Archive' },
];

/** Per-project art direction. Variation lives in tokens, not bespoke layouts. */
export interface CaseTheme {
  /** Reading surface of the case study. */
  surface: 'paper' | 'ink' | 'forest' | 'signal';
  /** Media frame treatment. */
  frame: 'browser' | 'phone' | 'poster';
  /** Typeface for the case title. */
  display: 'serif' | 'grotesk' | 'mono';
}

export interface Project {
  id: string;
  name: string;
  kind: string;
  collections: Collection[];
  url: string | null;
  github: string | null;
  status: 'Live' | 'Beta' | 'Event site' | 'Live store';
  /** One line, the product's own promise. */
  tagline: string;
  /** What the live site presents (observed). */
  presents: string;
  /** Problem the product addresses, as stated by the product itself. */
  problem: string;
  /** Features visible on the live site. */
  features: string[];
  /** Product/design decisions visible on the live site. */
  decisions: string[];
  /** Stack signals detected in the live site's markup. Empty = not detectable. */
  stackDetected: string[];
  /** Things Priyanshu has said about this project himself. */
  fromPriyanshu: { source: string; points: string[] } | null;
  /** What broke / what was fixed — only where Priyanshu wrote it. */
  postmortem: { broke: string[]; fixed: string[]; lesson: string } | null;
  role: string | null;
  year: string | null;
  contribution: string | null;
  media: { hero: string | null; detail: string | null };
  theme: CaseTheme;
  /** Honest note on how this case was researched. */
  sourceNote: string;
}

const OBSERVED = 'Described from the live site, reviewed 5 Dec 2026. Role and contribution to be confirmed by Priyanshu.';

export const projects: Project[] = [
  {
    id: 'restozio',
    name: 'Restozio',
    kind: 'Restaurant operating system · SaaS',
    collections: ['applications', 'businesses'],
    url: 'https://restozio.vercel.app',
    github: null,
    status: 'Live',
    tagline: 'Every table, in perfect time.',
    presents:
      'A restaurant operating system that connects QR ordering, kitchen and floor service, billing, payouts, loyalty rewards and guest marketing for restaurants and cafés.',
    problem:
      'Restaurant floors argue about who did what — who took Table 4’s order, who served it. Restozio gives every step one clear owner, so a busy night runs without confusion.',
    features: [
      'QR ordering — guests scan and order, no app to install',
      'Kitchen screens and floor service with role-based steps',
      'Billing at the table, split bills and tips',
      'Rewards points on verified visits; consent-based campaigns',
      'Menu import from photos, PDF or a spreadsheet; role training in English and Hindi',
      'Attendance, breaks and shifts for every team member',
    ],
    decisions: [
      '“Play one table”: the landing page lets you run a whole service — guest, kitchen, waiter, owner — before signing up.',
      'Only the kitchen can mark food ready; only the table’s waiter can mark it delivered.',
      'Pricing in income-tax-style slabs: free under ₹1 lakh of monthly sales, then a shrinking share.',
      'Uses the phones a restaurant already has — no hardware to buy.',
    ],
    stackDetected: [],
    fromPriyanshu: {
      source: 'Priyanshu’s brief',
      points: ['Hospitality technology covering QR ordering, digital menus, restaurant management, payments, marketing automation, customer engagement and AI-powered workflows.'],
    },
    postmortem: null,
    role: null,
    year: null,
    contribution: null,
    media: { hero: '/projects/restozio/hero.webp', detail: '/projects/restozio/detail.webp' },
    theme: { surface: 'paper', frame: 'browser', display: 'serif' },
    sourceNote: OBSERVED,
  },
  {
    id: 'studentssocial',
    name: 'Student.social',
    kind: 'Collaborative learning app',
    collections: ['applications', 'ai'],
    url: 'https://studentssocial.vercel.app',
    github: null,
    status: 'Beta',
    tagline: 'Learning is better with people.',
    presents:
      'A student-led learning platform built around study circles, a shared study rhythm and an AI tutor designed to reveal the next step rather than do the work.',
    problem: 'Studying alone is lonely and easy to abandon; students need small groups and support that is easy to reach.',
    features: [
      'Study circles organised by subject and goal',
      'An AI tutor that explains, checks and nudges — hints, analogies, practice sets',
      'Goal tracking: weekly promises instead of master plans',
      'Shared resource vault — notes, links, flashcards',
      'Real-time chat and focus rooms',
      'Gentle gamification with streaks',
    ],
    decisions: [
      '“AI that teaches back” — the tutor is positioned to keep the student’s agency.',
      'The landing page is openly labelled a beta preview (“Honest preview”).',
    ],
    stackDetected: ['Next.js', 'Generated with v0.dev (meta generator tag)'],
    fromPriyanshu: {
      source: 'Priyanshu’s previous portfolio (as “Student Social / PeerSpark”)',
      points: [
        'Solo product build — pods/circles, real-time chat and feeds',
        'Appwrite backend and authentication; frontend built from scratch',
        'Stack: Next.js, Appwrite, React, Tailwind',
      ],
    },
    postmortem: {
      broke: ['Appwrite permissions locked users out', 'Chat actions silently went missing', 'A one-file frontend got laggy at scale'],
      fixed: ['Rebuilt the permission model around roles', 'Traced the missing actions to a state bug and added tests', 'Split the monolith into lazy-loaded modules'],
      lesson: 'Backend permissions are a product surface, not config. Model them on day one.',
    },
    role: 'Builder · solo product (from his previous portfolio)',
    year: '2024 → now (from his previous portfolio)',
    contribution: null,
    media: { hero: '/projects/studentssocial/hero.webp', detail: '/projects/studentssocial/detail.webp' },
    theme: { surface: 'ink', frame: 'browser', display: 'serif' },
    sourceNote: 'Live site reviewed 5 Dec 2026; build notes and postmortem are Priyanshu’s own words from his previous portfolio.',
  },
  {
    id: 'airpocket',
    name: 'Air Pocket',
    kind: 'Private cross-device transfer',
    collections: ['applications'],
    url: 'https://air-pocket.vercel.app',
    github: null,
    status: 'Live',
    tagline: 'One private pocket. Every screen closer.',
    presents:
      'An end-to-end encrypted way to move files, folders and copied text between your own trusted devices, keep an encrypted workspace available across them, and send private links to people outside your Pocket.',
    problem: 'Moving things between your own devices usually means trusting a third-party file store with your data.',
    features: [
      'Application-layer end-to-end encryption; explicit device trust via a shared safety phrase',
      'Direct peer-to-peer path first; policy-controlled encrypted relay as fallback',
      'Private Drive with local search and per-item access',
      'Encrypted clipboard handoff between paired devices (opt-in)',
      'Expiring guest links for people outside your Pocket',
      'Optional Pocket Node to hold encrypted replicas on hardware you own',
    ],
    decisions: [
      '“Route choice changes availability, not the encryption boundary.”',
      'Changing access rotates key material instead of relying on hidden UI rows.',
      'Apps listed for Windows, Android and modern browsers.',
    ],
    stackDetected: ['Next.js'],
    fromPriyanshu: null,
    postmortem: null,
    role: null,
    year: null,
    contribution: null,
    media: { hero: '/projects/airpocket/hero.webp', detail: '/projects/airpocket/detail.webp' },
    theme: { surface: 'paper', frame: 'browser', display: 'grotesk' },
    sourceNote: OBSERVED,
  },
  {
    id: 'keytune',
    name: 'KeyTune',
    kind: 'Musical typing trainer',
    collections: ['applications', 'experiments'],
    url: 'https://keytune.app',
    github: null,
    status: 'Live',
    tagline: 'Turn your keyboard into a harmonium.',
    presents:
      'A free touch-typing trainer where every keystroke plays a note: the keys are mapped to a three-octave harmonium scale, so practice sounds like Indian classical music.',
    problem: 'Typing practice is repetitive; KeyTune makes it feel like playing an instrument.',
    features: [
      '47 typing keys mapped to a 3-octave scale — the home row plays the full saptak',
      'Structured lessons that introduce keys in touch-typing order; wrong keys play a dissonant note',
      'Songs to type along to, including Raag Bhupali',
      'Live WPM, accuracy and rhythm feedback',
      'Duet mode and typing battle rooms',
      '“Typing DNA” — a visual fingerprint of your rhythm; sessions exportable as audio',
      'Raga of the day — the keyboard retunes daily',
    ],
    decisions: ['No sign-up required to start.', 'Space bar acts as the harmonium’s bellows.'],
    stackDetected: ['Next.js'],
    fromPriyanshu: { source: 'Priyanshu’s brief', points: ['A digital product and experimentation project.'] },
    postmortem: null,
    role: null,
    year: null,
    contribution: null,
    media: { hero: '/projects/keytune/hero.webp', detail: '/projects/keytune/detail.webp' },
    theme: { surface: 'ink', frame: 'browser', display: 'serif' },
    sourceNote: OBSERVED,
  },
  {
    id: 'artdiy',
    name: 'ArtDIY · Do It Yar',
    kind: 'Papercraft e-commerce',
    collections: ['websites', 'businesses'],
    url: 'https://artdiy.vercel.app/',
    github: null,
    status: 'Live store',
    tagline: 'Less scroll. More soul.',
    presents:
      'A playful store for papercraft kits of dream cars — flat paper you cut, fold and glue into the car you doodled as a kid — wrapped in games and secrets.',
    problem: 'Screens replaced making things with your hands; the brand invites people back “one fold at a time”.',
    features: [
      'A “paper garage” of 15 car kits with prices in ₹',
      'Five-step build story: get ready, cut, fold, glue, flex',
      'The Paper Arcade — small games (pairs, tic-tac-toe, colour echo) with a seasonal leaderboard',
      'The Paper Grand Prix — race kits against a bot, a friend on the same screen, or online',
      'Wins unlock discounts on orders; hidden secrets on the site',
    ],
    decisions: [
      'Play is part of commerce: winning a game unlocks real money off an order.',
      'Bold poster typography and loud copy (“RATATATA!”, “VROOM VROOM!”).',
    ],
    stackDetected: [],
    fromPriyanshu: { source: 'Priyanshu’s brief', points: ['A DIY paper craft e-commerce experience.'] },
    postmortem: null,
    role: null,
    year: null,
    contribution: null,
    media: { hero: '/projects/artdiy/hero.webp', detail: '/projects/artdiy/detail.webp' },
    theme: { surface: 'signal', frame: 'poster', display: 'grotesk' },
    sourceNote: OBSERVED,
  },
  {
    id: 'nirogbhumi',
    name: 'Nirog Bhumi',
    kind: 'Wellness business · website & store',
    collections: ['websites', 'businesses'],
    url: 'https://nirogbhumi.com',
    github: null,
    status: 'Live',
    tagline: 'Reverse diabetes, naturally.',
    presents:
      'The website and store of a diabetes-reversal wellness programme: consultations, a six-month programme, education, an interactive “diabetes reversal map” and a store of practice tools.',
    problem: 'Explaining why type 2 diabetes develops — and how lifestyle tools address each cause — in a way a visitor can explore.',
    features: [
      'Interactive reversal map: click a root cause to see a summary and the tool that addresses it',
      'Programme pages, consultation booking, FAQs and education',
      'WooCommerce store for practice tools (jal neti pot, acupressure tools and more)',
      'Medical disclaimer and full policy set',
    ],
    decisions: ['“Wellness education only” is stated plainly in the footer.'],
    stackDetected: ['WordPress', 'WooCommerce'],
    fromPriyanshu: {
      source: 'Priyanshu’s previous portfolio',
      points: [
        'Founder-office work: turning a live business into a running system',
        'Shared-drive architecture, consultation booking flow, wellness-commerce product pages',
        'Content calendar and operations documentation',
      ],
    },
    postmortem: {
      broke: ['An early folder structure no one could navigate', 'Scope kept drifting without a written system'],
      fixed: ['Rebuilt the drive around how people actually search', 'Wrote the system down so it survives without me'],
      lesson: 'Operating is building. The system is the product when the product is a business.',
    },
    role: 'Founder-office · operator (from his previous portfolio)',
    year: null,
    contribution: null,
    media: { hero: '/projects/nirogbhumi/hero.webp', detail: '/projects/nirogbhumi/detail.webp' },
    theme: { surface: 'paper', frame: 'browser', display: 'serif' },
    sourceNote: 'Live site reviewed 5 Dec 2026; operating notes are Priyanshu’s own words from his previous portfolio.',
  },
  {
    id: 'expedition',
    name: 'Nirog Bhumi Expedition',
    kind: 'Immersive event experience',
    collections: ['websites'],
    url: 'https://expedition.nirogbhumi.com',
    github: null,
    status: 'Event site',
    tagline: 'World Diabetes Day Himalayan Expedition 2026.',
    presents:
      'A scroll-driven, sound-optional microsite for a Himalayan trek for adults living with type 2 diabetes or prediabetes, explaining purpose, preparation, safety and how to apply.',
    problem: 'Inviting people with diabetes to a high-altitude trek demands trust: the site has to explain safety and preparation as clearly as it inspires.',
    features: [
      '“Scroll to descend” forest opening with an optional soundscape',
      'Expedition at a glance: 6 days, 7K–12K ft, trek partner Indiahikes',
      'Five-stage participant journey, from application to continuing at home',
      '60-day preparation across five pillars: medical, lifestyle, fitness & yoga, mind, community',
      'Safety and screening section; eligibility checklist',
    ],
    decisions: ['Safety comes first — medical clearance is stated as overriding personal goals.', 'Application starts with a 20-second expression of interest.'],
    stackDetected: [],
    fromPriyanshu: { source: 'Priyanshu’s brief', points: ['An immersive, green, nature-inspired digital experience.'] },
    postmortem: null,
    role: null,
    year: '2026',
    contribution: null,
    media: { hero: '/projects/expedition/hero.webp', detail: '/projects/expedition/detail.webp' },
    theme: { surface: 'forest', frame: 'poster', display: 'grotesk' },
    sourceNote: OBSERVED,
  },
  {
    id: 'hackorizon',
    name: 'Hackorizon',
    kind: 'Virtual hackathon website',
    collections: ['websites'],
    url: 'https://v0-hackorizon.vercel.app',
    github: null,
    status: 'Event site',
    tagline: 'India’s most ambitious virtual hackathon.',
    presents:
      'The website of Hackorizon 2026, a free 24-hour virtual hackathon for Indian students presented by the NextMove student community, with six problem tracks.',
    problem: 'Giving a student hackathon a presence ambitious enough that people want to build something “that survives the demo”.',
    features: [
      'Six tracks: AI, fintech, edtech, climate, health & biotech, open innovation',
      'Phase-by-phase schedule with a drag-to-explore timeline',
      'Prize, panel, sponsor and FAQ sections; registration and community links',
      'An optional soundscape toggle',
    ],
    decisions: ['Unannounced details are shown honestly as “TBA”.'],
    stackDetected: ['Next.js'],
    fromPriyanshu: {
      source: 'Priyanshu’s previous portfolio (“Hackathon platforms”)',
      points: ['Event websites, sponsorship systems and on-the-ground coordination for hackathons.'],
    },
    postmortem: {
      broke: ['Unclear scope between organisers', 'Last-minute content changes under pressure'],
      fixed: ['Defined who owns what, in writing', 'Built pages flexible enough to absorb changes'],
      lesson: 'In community work, the system that survives chaos beats the plan that looks clean.',
    },
    role: null,
    year: '2026',
    contribution: null,
    media: { hero: '/projects/hackorizon/hero.webp', detail: '/projects/hackorizon/detail.webp' },
    theme: { surface: 'signal', frame: 'browser', display: 'grotesk' },
    sourceNote: 'Live site reviewed 5 Dec 2026. The postmortem is from Priyanshu’s earlier notes on hackathon platforms in general.',
  },
  {
    id: 'babiesmamas',
    name: 'Babies & Mamas',
    kind: 'WooCommerce development',
    collections: ['websites', 'businesses'],
    url: 'https://babiesmamas.com',
    github: null,
    status: 'Live store',
    tagline: 'Custom WooCommerce, built around the shopper.',
    presents: 'An e-commerce store. The live site could not be reviewed for this portfolio (its firewall blocks automated browsers), so this case uses only Priyanshu’s own description.',
    problem: 'To be written with Priyanshu.',
    features: [],
    decisions: [],
    stackDetected: [],
    fromPriyanshu: {
      source: 'Priyanshu’s brief',
      points: [
        'Custom WooCommerce functionality',
        'Promotional systems and gift automation',
        'Product experience improvements',
        'Custom WordPress development',
      ],
    },
    postmortem: null,
    role: null,
    year: null,
    contribution: null,
    media: { hero: null, detail: null },
    theme: { surface: 'paper', frame: 'browser', display: 'serif' },
    sourceNote: 'Live site not reviewed (blocked automated access). Content is Priyanshu’s own description; screenshots pending.',
  },
];

export const projectById = (id: string) => projects.find((p) => p.id === id) ?? null;
