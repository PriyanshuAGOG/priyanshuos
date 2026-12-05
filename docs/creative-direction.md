# THE DESK — Creative Direction

*Derived from `portfolio-research.md` (60 portfolios). Status: **direction approved for planning; visual specifics are locked only after the workstation photographs arrive** (see `workstation-reference.md`).*

---

## 1. The idea in one sentence

> **You are sitting at Priyanshu’s real desk, in Jaipur, at this moment — and every screen on it is actually running.**

Three commitments follow from it, and they separate THE DESK from the dozens of “3D room” portfolios found in the research:

1. **Fidelity, not stylisation.** David Heckhoff already owns the cute two-monitor chibi desk. Jesse Zhou and Messenger own the miniature diorama. THE DESK is the *real* desk: true proportions, true materials, true cable runs, photographed and then modelled. The research shows that realism is what Henry Heffernan’s smudged CRT does best (research §1-1). It is also where nobody has yet built a *modern, three-screen* workstation.
2. **The screens are not pictures of websites. They *are* the website.** Real HTML on the glass, crisp and selectable, readable by screen readers (Ario Alavi’s homography technique, research §1-12). No canvas textures of text, and no “click to open a modal”.
3. **The physical controls work.** As with Sadok’s Game Boy (research §1-2), the keyboard and mouse on the desk respond to the visitor’s own keyboard and mouse. The desk is an instrument, not a diorama.

---

## 2. Design principles (in priority order)

| # | Principle | Test question |
|---|---|---|
| 1 | **The desk is interactive within one second of seeing it.** | Can I click a screen before any “Enter” gate? |
| 2 | **Everything readable is read flat.** In-scene text is glanceable; long text appears only in the expanded state. | Would this sentence be comfortable at 16 px on a phone? |
| 3 | **One continuous space.** Every transition is a camera move or a screen hand-off, never a cut or a modal. | Did the visitor lose track of where they are on the desk? |
| 4 | **Truth over effect.** No fabricated metrics, posts, testimonials or fake system alerts; the loader shows real loading. | Is anything here invented? |
| 5 | **Never refuse, always degrade.** Weak GPU → baked still with hotspots; no JS → plain HTML portfolio. | What does a 2019 Android phone see? |
| 6 | **Motion earns its place.** Every animation improves realism, navigation, or creates a memory (brief §7). | Which of the three does this do? |

---

## 3. The experience, beat by beat

### 3.1 Arrival — “the desk wakes up” (≤ 2.5 s, skippable)

- **First paint (< 1 s):** a pre-rendered still of the desk — the same camera, the same baked lighting — appears immediately as an image. On slow or blocked devices *this is already the portfolio*, with HTML hotspots over the three screens.
- **Boot strip:** a single line of monospace text on the Victus screen, in Priyanshu’s voice, listing **what is actually loading** (Henry Heffernan’s honesty plus Poolsuite’s wit). For example: `desk.glb ✓  monitors ✓  restosio-case ✓  domtu: stretching…`. The line is only as long as the real load. On repeat visits (cached), it is skipped.
- **Cross-fade to live 3D:** the still dissolves into the real-time scene at the identical framing, so there is no visual jump. Then a slow ~1.5 s settle: the camera eases a few centimetres forward and the monitors flicker on left to right, with the Victus last.
- **One line of instruction**, fading after the first pointer movement: *“Move around. Explore the screens. There’s more than meets the eye.”*
- **Sound:** off. A small speaker icon on the desk mat is the only invitation (Rogier’s consent-at-the-door, research §1-18).

### 3.2 Looking around — “seated, not flying”

- The camera is a **seated head**, not a drone. Pointer position maps to a small yaw/pitch and a few centimetres of head translation, about ±4° and ±3 cm, critically damped (no overshoot). This creates parallax between monitor bezels and the wall, which is what sells depth.
- No orbit, no zoom, no drag in the overview. The visitor *cannot* get lost or break the composition (the forum lesson: freedom costs clarity).
- `prefers-reduced-motion`: the head follow is disabled and transitions become 200 ms cross-fades.

### 3.3 Hover — “the screen notices you”

- The hovered screen’s **backlight rises slightly** (+8% emissive). Because the screen is also a light source (§5.3), the desk mat and keyboard in front of it brighten in its colour — the light itself is the hover state.
- A small label appears at the screen’s bottom bezel edge in the style of a monitor OSD: `LG — WORK`, `LG — TAKES`, `VICTUS — DOMTU & MORE`. It never floats over the 3D.
- The cursor becomes a soft rectangle — a “screen grab” cursor.

### 3.4 The signature transition — **“lean in”**

This is THE DESK’s defining moment and gets the most engineering care.

1. Click a screen. The camera **dollies and rotates so the screen’s plane becomes perpendicular to the view axis**, like leaning in toward a monitor (≈ 900 ms, ease-in-out-cubic).
2. The dolly’s end point is computed so that **the screen’s glass exactly fills the browser viewport**, letterboxed to the screen’s real aspect ratio.
3. Throughout the move, the screen’s UI is **live DOM projected onto the glass** via a CSS `matrix3d` homography. At the final frame the projection matrix *is* the identity transform, so the DOM simply stops being projected and becomes an ordinary full-viewport page. **Zero swap, zero jump** — the pixel the visitor was looking at stays put.
4. The bezel and desk remain visible at the edges for a beat, then fade. The persistent **return control** is the monitor’s physical power-LED corner rendered as UI: `← Back to desk` (Esc key, browser Back and a two-finger swipe all work).
5. Return reverses the exact path. Spatial continuity is preserved both ways.

*Why this is new:* Ario proved DOM-on-glass. The research found no site that turns the projected screen into the flat page **without a cut**. That hand-off is the thing to get right.

### 3.5 Desk life (ambient, purposeful)

| Detail | Purpose (brief §7) |
|---|---|
| Visitor’s key presses depress and light the matching key on the 3D gaming keyboard | Realism and delight (Sadok, Andrii) |
| Keyboard lighting reflects state: idle breathing → Domtu thinking → game running | Navigation feedback |
| The 3D mouse slides slightly with the visitor’s pointer in overview | Realism; it tells you “this is your hand” |
| Screen backlight tints the desk (each app has a dominant colour) | Realism and a sense of where you are |
| Victus status bar shows **Jaipur time** and, for the visitor, “your time” | An inhabited place (Quynh, Siman Li) |
| Scene light tracks Jaipur’s real time of day (warm afternoon → lamp-lit night) | Memory. Implemented only if it looks right in tests; it is cut if it muddies the materials. |
| Monitors idle into a screensaver after ~60 s untouched | Realism |

### 3.6 Hidden discoveries (never gating content)

- **Keyboard Easter egg:** typing `domtu` anywhere on the desk wakes Domtu with a special greeting.
- **A hidden app** on the Victus dock, revealed by clicking the HP logo on the lid back (if visible in the photographed angle).
- **Desk inventory:** a tiny counter in the Victus status bar (“3 / 7 found”), à la Daniel In’s passport, with a “show me everything” escape hatch as Martin Laxenaire does.

---

## 4. The three screens

All three share one **system layer** (typography scale, focus rings, return control, motion tokens), but each has its own personality, like three apps from one maker.

### 4.1 Left LG — **WORK** (project workspace)

- **Metaphor:** a studio *case file cabinet*, not a file explorer clone. A left rail of collections (All · Websites · Applications · AI & Automation · Businesses · Experiments · Archive), and a main area showing projects as **index cards with archival metadata rows** (Aristide Benoist’s A/B/C/D grammar):
  `A STATUS · B TYPE · C ROLE · D STACK · E YEAR`.
- **Two views, same data:** *Cards* and *Index (list)* — Robin Payot’s lesson.
- **Case study pages** use one shared skeleton (Name, Category, Role, Problem, Approach, What I built, Decisions, Stack, Media, Links) but **per-project art direction tokens**. An e-commerce case gets product-grid media frames and warm paper; an AI SaaS case gets a monospace system-log sidebar. Variation lives in tokens, not bespoke layouts, so new projects stay cheap.
- **Live mini-demos inside cases** where real (Ciechanowski’s lesson) — e.g. an embedded QR-menu flow for Restosio *only if a real demo exists*.
- Priyanshu’s existing **“what broke / what I fixed”** material appears as a section in every case. None of the 60 sites foregrounds failure; it is a genuine differentiator.

### 4.2 Right LG — **TAKES** (editorial)

- **Metaphor:** a small printed publication on a screen — *Takes, Vol. 1* — following Lynn Fisher’s edition framing.
- **Typography:** an editorial serif for headlines and reading text, with a grotesk for metadata. Generous measure (60–70 characters), reading progress as a thin rule at the top, and date-based sections.
- **Sections:** Takes · LinkedIn · Articles · Notes · Learning · Experiments. Sections without real content show an **honest, designed empty state**: “Nothing published here yet — this is where my notes on X will live.” No placeholder posts.
- LinkedIn posts appear as quoted entries with a source link (real text supplied by Priyanshu — not scraped).

### 4.3 HP Victus — **the desktop** (the only true “OS”)

- **Not Windows, not macOS.** A custom shell. A slim top status bar (Jaipur clock, your clock, discovery counter, sound toggle, Domtu presence dot) and a **bottom dock with six apps**: **Domtu · Playground · About · Contact · Experiments** + one hidden app.
- **Wallpaper:** a quiet, single-colour field derived from the desk’s wood or the room — not a galaxy, not a gradient.
- **Windows** open as sheets that scale from their dock icon (spatial continuity at the micro level); one window is focused at a time; keyboard: `⌘/Ctrl + 1…6`.
- **Notifications** are rare, plainly worded and clearly in-app — for example, “New: Restosio case study on the left monitor →”. Nothing that imitates browser or OS security dialogs.

#### Apps

| App | Direction |
|---|---|
| **Domtu** | §6 below. Opens by default on first wake. |
| **Playground** | A shelf of small originals. **First ship: one fully playable game** (proposal: *“Ship It”* — a one-button timing game where you deploy builds through a moving pipeline of bugs, tied to Priyanshu’s “build → break → fix → ship” loop). Original mechanics, keyboard + touch, a best score saved locally. |
| **About** | Not a résumé: a **route map** you scrub horizontally (his existing non-linear story), plus “How I work” (the prompt → build → test → break → fix → ship loop as an interactive strip) and a skills panel grouped by what he *does*, not logo soup. |
| **Contact** | Three clear actions (Email · LinkedIn · Team Lyfix), plus the existing “signal builder” form reworked: type → chaos → need → contact. Real addresses only (see open questions). |
| **Experiments** | A chronological strip of experiments (Mr.doob’s archive model). Seeded with things that actually exist: this site’s own voice agent, the AI QA loop and the 3D avatar experiment. |

---

## 5. Look and feel

### 5.1 Palette — taken from the desk, not from a trend

Until the photographs arrive, these are **roles**, not hex values:

| Role | Source | Use |
|---|---|---|
| **Wood** | The brown tabletop | Scene key tone; wallpaper base; warm neutrals in UI |
| **Mat black** | The black desk mat | Deep UI background on Work and the Victus; never pure #000 |
| **Bezel graphite** | LG monitor bezels | Chrome, dividers |
| **Victus** | The actual lid/deck colour from the photo (Victus ships in several finishes, so this must be confirmed) | Victus OS accent |
| **Screen light** | Emitted by each app | The *only* glowing colour in the experience |
| **Paper** | Takes editorial | Warm off-white reading surface |

The current lime `#C7FF3D` accent is retired as the primary colour. It can survive as one tiny signature (Domtu’s presence dot) if Priyanshu wants continuity.

### 5.2 Type system (direction; final pairing in the design stage)

- **System grotesk** for all three OS layers (one family, multiple weights) — neutral and precise.
- **Editorial serif** for Takes (headlines and reading).
- **Monospace** for system text, the boot strip, case metadata rows and Domtu’s tool/action lines.
- Self-hosted, subset WOFF2, `font-display: swap`. No Google Fonts request on the critical path.

### 5.3 Lighting and materials

- **Baked** global illumination and soft shadows from Blender into lightmaps (Henry’s approach) for the static desk.
- **Real-time** only for what changes: the three screen emissions (rect-area lights whose colour comes from each screen’s current dominant colour) and the keyboard lighting.
- **Micro-imperfection maps:** faint fingerprints and dust on the monitor glass, wear on the mat where the mouse rests, and wood grain with directional roughness. Subtle — visible only on lean-in.
- Glass reflections from a low-resolution environment map; no real-time SSR.

### 5.4 Sound (opt-in)

A short soft click for keys, a low “power on” hum per screen and paper sounds in Takes. Under 60 KB total, loaded only after the visitor enables sound.

---

## 6. Domtu

**Identity.** Domtu is the *machine* voice of the desk; Priyanshu is the *human* voice (Basement’s HUMAN / MACHINE duality). Domtu speaks about Priyanshu in the third person (“He built Restosio to…”), which keeps the line between AI and person honest.

**Avatar direction:** a small, abstract, *screen-native* character — two eyes plus a simple form made of the Victus UI’s own geometry (a rounded rectangle that can squash, blink and tilt). It is not a human face and not a robot head. States map to motion: **idle** (slow blink), **listening** (eyes widen; *the Victus webcam LED in the 3D scene lights up*), **thinking** (eyes drift, keyboard lighting pulses), **responding** (text streams in), **speaking** (mouth-bar driven by audio amplitude), **acting** (eyes look toward the target screen while the camera moves there).

**Acting in the world.** Domtu can *do* things on the desk through declared tools — e.g. `open_project("restosio")` leans into the left monitor and opens the case. This is the bridge between conversation and the 3D space, and it reuses the client-tools pattern already present in `ElevenLabsMascotBridge.jsx`.

**Honesty architecture.**

- **Knowledge:** a single typed knowledge file (`src/content/knowledge.ts`), generated from the same content files the screens render, so Domtu and the UI can never disagree.
- **Live mode:** a serverless endpoint `/api/domtu` (same pattern as `api/elevenlabs-token.js`, key only on the server) calls an LLM with the knowledge file as its only source, plus an explicit refusal rule: answer only from the file, otherwise say “I don’t know that about him yet.”
- **Demo mode:** if no key is configured, Domtu runs on deterministic retrieval over the same file and **says so in its header**: `DEMO · answers from Priyanshu’s notes, not a live model`.
- **Voice:** the existing ElevenLabs agent becomes Domtu’s optional voice, off by default and started only by a tap. It needs its persona updated from “I’m Priyanshu” to Domtu.

---

## 7. Mobile — “the desk from above”

Shrinking the landscape desk into a phone fails (research: “rotate your device”, “PC only”). Instead:

- **Camera:** a portrait, near top-down view looking down at the desk. In this framing the three screens stack naturally: left monitor top, right monitor middle, Victus and keyboard bottom. *(The exact framing depends on the photos; if the real arrangement makes top-down awkward, the fallback is a horizontal swipe between three device close-ups.)*
- **Interaction:** tap a device → the same “lean in” transition into a full-screen app designed natively for portrait; swipe down or Back to return.
- **Rendering tier:** lower-resolution lightmaps, no real-time screen lights (baked glow instead), DPR capped at 1.5.
- **Lowest tier:** the pre-rendered still with tappable hotspots — still unmistakably THE DESK.

---

## 8. Technical direction

| Layer | Choice | Reason |
|---|---|---|
| App | **Vite + React + TypeScript** (keep Vite) | Already working in the repo; the experience is client-side; `/api` serverless already deployed. |
| 3D | **three.js via React Three Fiber + drei** | Declarative scene, ecosystem (`<Html transform>` as the starting point for DOM-on-glass, custom homography if drei’s precision is insufficient). |
| Animation | **GSAP** for camera timelines; CSS/Motion for UI | One timeline system for the critical path. |
| Assets | Blender → **glTF + meshopt**, **KTX2** textures, baked lightmaps | Evidence from research (Henry, Mathias). |
| State | A small store (Zustand) for scene state (`overview → leaning → screen:{id} → app:{id}`) | One explicit state machine for all transitions. |
| Content | Typed files in `src/content/` | Single source for UI and Domtu. |
| Domtu backend | Vercel function `/api/domtu` (secrets server-side) | Mirrors the existing secure token pattern. |

**Budgets (initial targets, verified in Stage 6):**
first paint < 1 s on 4G · interactive 3D < 2.5 s on desktop broadband · initial 3D payload ≤ 3 MB · ≤ 150k triangles · ≤ 60 draw calls · 60 fps on a mid-range laptop GPU, with adaptive DPR below 50 fps.

**Accessibility:** a skip link to a plain “Index” (all content in semantic HTML); every screen is reachable with Tab/Enter, with `1` `2` `3` as screen shortcuts and Esc for back; visible focus; reduced-motion support; and DOM-on-glass keeps text real for screen readers.

---

## 9. What is decided vs. pending

| Decided now | Pending the photographs | Pending Priyanshu’s input |
|---|---|---|
| Concept, principles, transition model, screen roles, Domtu architecture, mobile strategy, tech stack, budgets | Camera position, desk proportions, monitor sizes, Victus finish, palette hex values, top-down feasibility, which details are modelled | Project facts and links (7 of 8 projects have no source in the repo), real email/LinkedIn, LinkedIn post texts, whether to keep the lime signature, AI provider for Domtu live mode |
