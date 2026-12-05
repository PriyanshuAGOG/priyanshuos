# THE DESK — Portfolio Research (Stage 2)

*Research conducted 5 December 2026. Author: Claude (creative-technology research), for Priyanshu Agarwal.*

---

## 0. Method, and an honest account of its limits

**How sites were studied.** Every site in this document was loaded in a real browser — headless Chromium 1440×900 with WebGL enabled (SwiftShader) — not merely read as HTML. For each site the browser:

1. waited 9 s after DOM load and captured a screenshot;
2. recorded the title, meta description, visible text, number of `<canvas>` elements, the three.js revision if exposed (`window.__THREE__`), GSAP/Next/Nuxt/Webflow signals, script names and computed fonts;
3. pressed any entry gate (“Start”, “Enter”, “Explore”), then moved the pointer and scrolled, and captured a second screenshot.

For five sites closest to THE DESK concept (Henry Heffernan, Sadok Cervantes, Jesse Zhou, Daniel In, Bruno Simon) a scripted session clicked, typed and drove the experience frame by frame to observe the transitions.

Award status was verified directly on **CSS Design Awards** detail pages (with jury scores) where available. Developer intent and critique came from **Three.js forum** threads written by the builders themselves.

**Evidence** — contact sheets of every capture are in `docs/research/` (`sheet_m1–m5` = first view, `sheet_s1–s2` = after entering or scrolling, `sheet_deep` = transition frames).

**Limitations (recorded, not papered over):**

| Source | What happened |
|---|---|
| **Awwwards** (`www.awwwards.com`) | Every request returned *“upstream request failed”* (HTTP 502) through this session’s network proxy. No Awwwards page could be read, so **no Awwwards award is claimed as verified here**. Where an Awwwards award is mentioned, it comes from web-search result snippets and is marked *[search snippet, unverified]*. |
| **The FWA** | Reachable, but the FWA moved to a new site in November 2026 and old case URLs now 404. The one FWA award cited (Jordan Breton) is evidenced by a link on his own site. |
| **SiteInspire, Lapa Ninja, neal.fun** | Served bot-verification checkpoints (Vercel / Cloudflare) to the headless browser. I did not attempt to bypass them. |
| **Godly** | `godly.website` did not resolve from this session. |
| **Webby Awards** | Allowed but not used; its portfolio coverage is thin compared with the design galleries. |
| **Mindsparkle Mag** | Reachable, but the category page is mostly gated behind a sign-in. |
| **Active Theory** | Displays “Your browser is not supported” to headless Chromium — studied only as that observation. |
| `renaudrohlinger.com`, `rleonardi.com` | HTTP 502 upstream failure — not studied. |
| `madebyigor.com`, `mathis-biabiany.fr`, `patrickheng.com` | Did not connect or resolve — not studied. |
| **Headless rendering** | Some heavy WebGL sites were still loading at 9 s (Lusion, Garden Eight, Samsy, Igloo, Martin Laxenaire). This is partly an artefact of software-rendered WebGL, so their *load time is not judged*; only what rendered is described. |
| **Henry Heffernan’s monitor** | The 3D desk rendered, but the content inside the monitor did not. It appears to be an embedded page on another host, which was not on the allowed list. |

Each entry below is tagged **[full]** (rendered and interacted with), **[partial]** (loaded, but key content did not render or was gated) or **[write-up]** (documented through the builder’s own post, not visited).

---

## 1. The sites

### A. Desk, room and device worlds — the closest relatives of THE DESK

**1. Henry Heffernan** — https://henryheffernan.com — [full]
- *Concept:* a photoreal 2000s office desk with a beige CRT computer. The CRT runs an operating-system-style portfolio.
- *Observed:* the site boots like a PC. A BIOS screen (“HHBIOS (C)2000 Heffernan Henry Inc. … Checking RAM : 14000 OK”) prints **the real assets as they load**: `monitorSmudgeTexture`, `keyboardKeydown6`, `environmentTexture` … then “Click start to begin”. The desk scene that follows has a smudged CRT glass, a mug, folders and a paper sheet, with a clock in a small HUD (top left). three.js r137. The named textures point to a baked-texture workflow (lighting painted into textures in Blender).
- *Why it works:* the loader *is* the story. Waiting is turned into authenticity, and the smudge texture on the glass is the kind of detail that sells “real object”.
- *Weakness:* the start click plus a slow boot equals friction, and the screen content depends on a second site (in this session it did not render at all).

**2. Sadok Cervantes** — https://sadok.mx — [full] — *CSS Design Awards Website of the Day, 27 Nov 2026 (verified, final jury score 9.67)*
- *Concept:* a 3D Game Boy Color floating on a pixel rainbow road in space; the portfolio runs as a game on its screen.
- *Observed:* the physical buttons **are** the navigation. Arrows or WASD move, Enter is the A button, Backspace is B. The full control map sits beside the device (“MOVE / BUTTONS”). Pressing a key powers on with boot text (“SADOK IS A PRODUCT DESIGNER, ENGINEER, AND FOUNDER. HERE IS HIS WORK…”), then a project carousel (“Projects, 1 of 9: Madonna livestream”). A public counter reads “You are player/visitor #71,168”. Press Start 2P and Handjet fonts; three.js r186; Astro.
- *Why it works:* the device’s real affordances (d-pad, A/B) are the interface, so nothing needs to be learned. There is also a screen-reader-friendly text description of the controls.
- *Lesson for THE DESK:* the 3D keyboard and mouse on Priyanshu’s desk should be *working controls*, not decoration.

**3. Daniel In** — https://www.danielyesung.com — [full] (listed on One Page Love: Experimental / Game / Portfolio)
- *Concept:* “a small world of the cities I’ve lived in” — Seoul, Seattle, Austin and New York as isometric 3D islands.
- *Observed:* the loading line “NYC Ferry to Seoul, where it all started” is copy that tells the story. Controls: WASD walk, Shift skate, Space ollie, E interact (“pet, feed the pigeons, read a postcard, open my work”), F sit on a bench. “Red pins are my work … Visit all 14 to fill your passport” (0/14 counter). A “See my work” shortcut skips the game. three.js r186 and Rapier physics.
- *Why it works:* personal geography as information architecture. The **passport** counter gamifies discovery without hiding content, because the shortcut always exists.

**4. Jesse Zhou** — https://www.jesse-zhou.com — [full]
- *Concept:* “Jesse’s Ramen” — a neon ramen-stall diorama whose street signs are the navigation (projects, articles, about).
- *Observed:* a single START gate, then a self-contained glowing miniature on black. three.js r139.
- *Why it works:* one object holds everything, with strong silhouette and lighting.
- *Weakness:* the scene floats in a void. There is no environment to ground it, and the text is legible only once you are close.

**5. David Heckhoff** — https://david-hckh.com — [full]
- *Concept:* a stylised 3D isometric room with a chibi avatar coding at a two-monitor desk. On scroll the avatar becomes a holographic figure on a pedestal for About.
- *Observed:* pill navigation (About / Projects / Contact), an orange “Get in touch” CTA, a sound toggle and a music credit. Projects are games (CubeWar, Quibbo, Sharkie). three.js r181. Urbanist plus a pixel font.
- *Lesson:* the **two-monitor desk is already a recognisable trope** in stylised form. THE DESK must win on *realism and fidelity to an actual desk*, not on the idea alone.

**6. Jordan Breton** — https://jordan-breton.com — [full] — *FWA of the Day (link on the site; the FWA page now 404s after the FWA’s Nov 2026 migration)*
- *Concept:* a contemplative 3D island world.
- *Observed:* loader flavour text (“FEEDING THE FISH…”, “CALIBRATING RAINBOWS…”), a **Settings panel** (audio volume, renderer: WebGL), **Achievements**, and a touch hint (“TOUCH & MOVE TO LOOK AROUND / TAP HERE TO EXPLORE”). Orbitron font, three.js r182.
- *Lesson:* user-facing quality and sound settings, plus achievements, are signs of a mature 3D portfolio.

**7. Bruno Simon** — https://bruno-simon.com — [partial] — *Awwwards Portfolio Honors Dec 2025 and Site of the Month Jan 2026 [search snippet, unverified]*
- *Observed:* the intro rendered as a glowing ring on an × grid (three.js r187, **Rapier physics** loaded), but did not progress past it in headless mode. The famous drivable-car world could not be observed this session.
- *Why it matters:* it is the reference point for “portfolio as a playable physical world”. Not repeating his car or open world is itself a design constraint.

**8. Dustin Brett — daedalOS** — https://dustinbrett.com — [full]
- *Concept:* a complete desktop operating system in the browser: desktop icons (My PC, Blog Posts, Doom), an animated galaxy wallpaper, a taskbar and clock. Next.js.
- *Why it works:* depth — a whole working desktop rather than a picture of one (the desktop exposes apps such as Doom and a blog; I did not launch them). *Weakness:* it is a **clone of Windows**, which is exactly what the brief forbids for the Victus OS. Its lesson is functional depth, not look.

**9. Poolsuite** — https://poolsuite.net — [full]
- *Concept:* a retro Mac-style “OS” for an internet radio station. The loader is a fake installer window: “PFM Leisure Enhancer Version 3.0.2 … Copyright 1986–2026 Ultraleisure Ltd … Applying Vacation-SPF-30… 30%”.
- *Lesson:* **a loader written in the product’s voice** is memorable and costs nothing.

**10. Messenger (Abeto)** — https://messenger.abeto.co — [full]
- *Concept:* “It’s a small planet, but someone’s gotta make the deliveries.” A tiny 3D planet of houses, the subject of a game. three.js r180; a single bundled WebGL module.
- *Lesson:* a whole world compressed into one hand-sized object reads instantly and is cheap to frame.

**11. Andrii Babintsev — “My Interactive Workspace”** — https://www.andriibabintsev.com — [write-up]
- From the builder’s Three.js forum post: a 3D workplace with **14 interactive objects**. You can rotate the chair, open the window two ways, use multimedia keys on the 3D keyboard, change the keyboard RGB highlight (9 modes), click icons on the screens, play a mini-game, flip a book and switch lights.
- *Lesson:* the closest functional precedent to THE DESK. The keyboard RGB modes are a direct parallel to a gaming keyboard.

**12. Ario Alavi — low-poly room, “fly into the CRT”** — https://arioalavi.com — [write-up]
- From the builder’s post: power on and the **camera flies into the screen**, which boots a terminal OS. The screen is **a real HTML element perspective-mapped onto the CRT quad with a 2D→matrix3d homography**, “so it tracks the glass pixel-perfectly as the camera moves… crisp, selectable, and fully interactive”. Also: green/amber/cyan phosphor themes, idle screensaver, Snake, a working contact form, and a **mobile fallback that drops the skewed overlay for a full-screen terminal in portrait**. A reply in the thread reads “Your page is jacked”, a reminder that DOM-over-WebGL alignment breaks visibly when it goes wrong.
- *Lesson:* this is **the core technique for THE DESK’s screens** (see creative direction §4).

**13. Joan Ramos Refusta — 3D room** — http://joanramosrefusta.com — [write-up]
- Room with a playable Tetris, a drawable whiteboard and a working Rubik’s cube. PC only. A forum reviewer listed z-fighting on a logo, static chair shadows while the chair spins, flat coffee vapour, heavy carpet geometry and missing anisotropic filtering.
- *Lesson:* **the craft checklist** — at close-up range, every one of these flaws becomes visible. It applies directly to THE DESK’s camera dolly-ins.

**14. Ayush Kumar — Night Workspace** — https://www.ayushkumar.tech — [write-up]
- A warm-lit studio: books open into reading spreads, the monitor introduces him, and a softboard shows skills. Three.js + React + Next + GSAP. The builder names his two hardest problems as **keeping text readable inside the 3D scene** and **mobile performance**, and asks: “Is it clear which objects you can interact with?”
- *Lesson:* validates three explicit requirements in the brief.

**15. Taha Shajarian — interactive portfolio room** — https://taha-shajarian.ir — [write-up]
- R3F. A character walks the room; there is a guided tour, physics-like books, a chess puzzle, a collaborative canvas and interactive lighting.

**16. Garuda 2026 / OFFWG — Interactive 3D Locker Room** — https://garuda2026.offwg.com — [full] — *CSS Design Awards Website of the Day, 30 Nov 2026 (verified)*
- Not a personal portfolio, but a 3D *room as an archive*: 24 illustrated posters arranged radially around a trophy, “ENTER THE LOCKERS”, DRAG / OPEN affordances. three.js r186.
- *Lesson:* when an object is the menu, explicit verbs (“DRAG”, “OPEN”) next to it remove guesswork.

### B. Creative-developer portfolios with strong 3D or WebGL art direction

**17. Robin Payot** — https://robinpayot.com — [full]
- “Enter” gate, then a pale-blue world with a ROAD / OVERVIEW / LIST view switcher. The same work can be explored spatially or as a plain list. Roadgeek font (road-sign typography as identity).
- *Lesson:* **always offer the LIST view** alongside the spatial view.

**18. Rogier de Boevé** — https://rogierdeboeve.com — [full]
- A smoky monochrome atmosphere. “ENTER” plus an explicit **“ENTER WITHOUT SOUND”** choice. A version number (“V-004”), “AVAILABLE FOR FREELANCE”, monospace UI. Astro, three.js r164, and **one script chunk per project** (code-splitting by project).
- *Lesson:* sound consent at the door, versioning as identity, and per-project lazy loading.

**19. Robert Borghesi** — https://robertborghesi.is — [full]
- Loader text “READY (NOW JUST CLICK SOMEWHERE)”, with parenthetical nav: (PRJ) (WHO) (MSG) (REEL). The project list self-reports awards per project (FWA, SOTD) and dates (“//25 LAB ASTRODITHER”). Nuxt + three.js r160.
- *Lesson:* a terse, coded micro-language gives a voice to the interface.

**20. Felix Turner — Airtight Interactive** — https://airtight.cc — [full]
- A halftone shader over a pink organic form, with a plain-spoken bio over it. A single strong shader is the entire visual identity.

**21. Kenta Toshikura** — https://kentatoshikura.com — [full]
- Giant white grotesk type (“STONE & STYLE”, “GARDEN EIGHT”) cut through a fractured circular WebGL mask; a 1/5 project pager. Nuxt + GSAP + three.js.
- *Lesson:* typography and a single WebGL mask carry an entire portfolio.

**22. Garden Eight** — https://garden-eight.com — [partial]
- A Tokyo studio (Kenta’s). Nuxt + three.js + GSAP. Its copy: “make a great website in a playful, yet humble way”. Still loading at capture.

**23. Keita Yamada (p5aholic)** — https://p5aholic.me — [full]
- A grainy monochrome generative field, with **LIGHT / DARK / MONOSPACED** display modes and a “Copycats” page listing sites that copied him.
- *Lesson:* reader-selectable modes. Also a warning: distinct ideas *get copied*, so originality must come from personal content, not technique.

**24. Ingrassia Daniel** — https://ingrassiadaniel.it — [full] — *CSS Design Awards Website of the Day, 22 Nov 2026 (verified)*
- “A particle portfolio in constant metamorphosis”: a particle field on near-black. Next.js (Turbopack), three.js r185, 5 canvases.

**25. Surya Aditya** — https://surya-aditya.com — [full] — *CSS Design Awards Website of the Day, 18 Nov 2026 (verified, public score 8.66)*
- Project images float as tilted cards along a 3D arc in black space. All-caps monospace copy (“HE CREATES EXPERIENCES THROUGH CODE AND CREATIVE TECHNOLOGY, EXPLORING WHAT A WEBSITE CAN BE”).

**26. Mathias Adolfsson** — https://mathiasadolfsson.dev — [full] (One Page Love, 3D / Three.js)
- A curved 3D carousel of projects (“Tentipi”) on black; KTX2/Basis texture transcoder loaded (`basis_transcoder`). Shows compressed GPU textures in production on a personal site.

**27. Belen Jones** — https://www.belenjones.com — [full] (One Page Love)
- A giant extruded 3D box displaying project media, over a stack of outlined client names (ASAP ROCKY, BVLGARI, GANT…). Next.js + three.js r184.

**28. Anatolii Grashchenko** — https://agrshch.com — [full] (One Page Love, Experimental)
- three.js 0.163 with `PLYLoader` and `OrbitControls`: point-cloud scans as the portfolio. A minimal text column (“Creative Technology Director, Founder @Afterimage, Teacher @Creative Coding Class”).

**29. Melike Turgut — “me · like”** — https://meliketurgut.com — [full] (One Page Love)
- The wordmark “me ✶ like” with eight glossy 3D chrome blobs between the words. Each blob is one of “eight little worlds” or chapters of her career. three.js r186, 8 canvases.
- *Lesson:* a personal, meaningful **chapter system rendered as objects** — very close in spirit to devices-as-chapters.

**30. Samsy (SMSY-Gen02)** — https://www.samsy.ninja — [partial]
- Two red glowing eyes in darkness during load; a “Creative Graphics Engineer” in WebGPU/WebGL. A character presence before any content appears.

**31. Igloo Inc.** — https://www.igloo.inc — [partial]
- A crystalline ice-dome structure in grey fog; three.js r165. Corporate rather than personal, but a benchmark for material rendering.

**32. Lusion** — https://lusion.co — [partial]
- A studio site; a “000” numeric loader counter (three.js r158). The text claims “3D visual storytelling… visually striking and technically…”. Content had not loaded at capture.

**33. Phantom Studios** — https://www.phantom.land — [full] — *Awwwards SOTD 18 Jun 2025 [search snippet, unverified]*
- A curved, cylindrical wall of project tiles in WebGL that you look *into*. Next.js + three.js r175. Work / About / Careers pill nav.

**34. Immersive Garden** — https://immersive-g.com — [full] — *Awwwards SOTM Jan 2025 [search snippet, unverified]*
- Pale, near-empty first frame (“Innovative digital experiences studio”), then serif case lines. Nuxt + three.js r151, 12 canvases.

**35. Resn** — https://resn.co.nz — [full]
- A faceted dark 3D object and a **“CLICK & HOLD”** instruction. The verb of interaction is part of the identity.

**36. Active Theory** — https://activetheory.net — [partial]
- Showed “Your browser is not supported” to headless Chromium over a particle scene.
- *Lesson (negative):* hard-blocking a browser is a dead end. THE DESK must degrade, never refuse.

**37. Basement Studio** — https://basement.studio — [full]
- Next.js + three.js r180 (3 canvases). A dark home page with a **HUMAN / MACHINE** toggle visible at the bottom, a “Lab” section, and a confident, profane studio voice.

### C. Editorial, craft-led and playful personal sites (non-3D lessons)

**38. Rauno Freiberg** — https://rauno.me — [full]
- A large typographic statement over a yellow disc that follows interaction. Sections: Craft, Projects, Field Notes. The manifesto lines “Make it fast. Make it beautiful… Make it soulful.” Interaction detail as identity.

**39. Paco Coursey** — https://paco.me — [full]
- Extreme restraint: small type, columns (Building / Projects / Writing), and the line “Experimenting with magical details in user interfaces.” Proves calm UI earns trust.

**40. Emil Kowalski** — https://emilkowal.ski — [full]
- A minimal text page with an announcement banner; the projects are well-known UI components (Sonner, Vaul). The work speaks; the site gets out of the way.

**41. Josh W. Comeau** — https://www.joshwcomeau.com — [full]
- A playful 3D-ish mascot (himself) on a rainbow arc, with **“Disable sounds”**, “Activate dark mode” and “Edit the generative art” controls in the header. Sound is opt-out and visible.

**42. Lynn Fisher** — https://lynnandtonic.com — [full]
- A book-like title page (Sydonia display type) with a dotted table of contents (About … I, Work … II), versioned **“v. XIX”** (the version number reflects her known practice of redesigning the site each year). Paper texture, no JS framework.
- *Lesson:* treating the site as a dated *edition* is a strong frame for the right-monitor editorial.

**43. Bartosz Ciechanowski** — https://ciechanow.ski — [full]
- Long-form interactive essays (the latest is “Moon”) with **120 canvases** on one page, and sliders that let the reader manipulate the subject (“drag it around to change your point of view… slider to control the date and time”).
- *Lesson:* explanation through manipulation. Case studies can contain small live demos.

**44. Seán Halpin** — https://www.seanhalpin.xyz — [full]
- A green gradient, big friendly “Hi. I’m Seán. A Designer.”, sparkles, and pastel project cards. Sections include Play and Notes. SvelteKit.

**45. Quynh Cao** — https://quynh.moe — [full] — *CSS Design Awards Website of the Day, 24 Nov 2026 (verified, final jury score 9.67)*
- A **live local clock and location** (“NAM DINH, VIETNAM 06:28”) on a radial dial; INVERT COLOR and SOUND toggles; WORK / ABOUT / PLAYGROUND. Painterly surreal hero illustration.
- *Lesson:* the creator’s real local time makes the site feel inhabited — the Jaipur-time idea in THE DESK.

**46. Siman Li** — https://www.siman.li — [partial] — *CSS Design Awards nominee, 3 Dec 2026 (verified)*
- Per the CSS Design Awards description: “a living Chinese landscape painting, reflecting New York’s real-time sky, lunar phases, weather and seasons.” The page loaded, but text extraction failed in my capture.
- *Lesson:* a strong precedent for the brief’s **time-aware environment**.

**47. Gianluca Gradogna** — https://gianlucagradogna.com — [full] — *Awwwards SOTD 23 Jan 2025 [search snippet, unverified]*
- Editorial: “Crafting Narrative Through Design”, chapters (“Chapter Zero — THE WORLD UNFOLDS THROUGH THIS LENS”), travel photography with GPS coordinates (“68°14′00″N 14°34′00″E”). Neue Montreal + serif. Nuxt.

**48. Martin Laxenaire** — https://www.martin-laxenaire.fr — [full] — *Awwwards HM 23 Sep 2025 [search snippet, unverified]*
- **The portfolio is an XP game**: “Interact with the site to gain experience points and unlock new contents and features!”, with “Unlocked 0/4” and an honest “Don’t want to play the game? Too bad! — UNLOCK EVERYTHING” button. Nuxt, 8 canvases.
- *Lesson:* gamified unlocking — with an escape hatch so content is never held hostage.

**49. Niccolò Miranda — Paper Portfolio** — https://www.niccolomiranda.com — [full] — *Awwwards SOTM Mar 2025 (Siena Film Foundation) [search snippet, unverified]*
- Webflow + GSAP. A “paper” motif; shows “Please rotate your device” on mobile portrait. *Negative lesson:* never ask a phone user to rotate.

**50. Aristide Benoist** — https://aristidebenoist.com — [full]
- A dark index of projects as vertical image strips, numbered “01/30”, with lettered metadata rows (A COMPLETED / B TYPE / C ROLE / D CLIENT). A clinical, archival information design.
- *Lesson:* a beautiful **case-study metadata grammar** for the left monitor.

**51. Locomotive** — https://locomotive.ca — [full]
- A red-washed portrait, an editorial agency site with a playful voice (“Seven Years Running, 2018–2024, The dynasty”). three.js r165 behind otherwise flat pages.

**52. Dennis Snellenberg** — https://dennissnellenberg.com — [full]
- GSAP + ScrollTrigger; a custom font, a magnetic menu and a location line (“Located in the Netherlands”). A reference for polished but conventional motion — the *ceiling* of a non-3D portfolio.

**53. Cyd Stumpel** — https://cydstumpel.nl — [full]
- Huge repeated condensed name (“CYD STUMPEL CYD S…”), stickers and badges (“Award winning developer”, accessibility badge), “Copy email” button, availability date. WordPress. Accessibility as part of the brand.

**54. Adham Dannaway** — https://www.adhamdannaway.com — [full]
- The classic split face: “designer” on the left (painted half) and “<coder>” on the right (code half). jQuery. *Lesson:* a single visual metaphor for a dual identity — Priyanshu’s builder/operator duality could be similar, but through the desk, not a face.

**55. Brittany Chiang** — https://brittanychiang.com — [full]
- The widely-copied dark two-column developer layout with sticky nav and an experience list. Included as **the reference for what THE DESK must not look like** — clean but heavily templated across the industry.

**56. Aidan Nelson** — https://www.aidanjnelson.com — [full]
- Plain text bio beside a fisheye 360° street photo. Next.js + three.js r186. A tiny 3D touch inside a calm page.

**57. Mr.doob** — https://mrdoob.com — [full]
- A chronological strip of thumbnails for “digital toys” back to 2010 (three.js Doom, Quake, Descent, sketches). A personal **playground as archive** — the model for the Victus “Playground” and “Experiments” apps.

**58. Samuel Räikkönen** — https://honest.fi — [full] (One Page Love)
- A blue line-art figure sleeping in flowing lines (the “Sleep Aid, UNICEF” project as hero) and a serif selected-work list.

**59. Josh Puckett** — https://joshpuckett.me — [full] (One Page Love)
- Text-led with Signifier serif; small WebGL accent; projects include “Autumn Moon, a limited drop of one-of-one lamps”.

**60. Andrew Woan** — https://www.andrewwoan.com — [full]
- Known for a 3D room portfolio, but **currently a hand-drawn “thanks 4 stopping by — site under construction” page** with panda doodles. Recorded as found.

*Not studied — failed to load (see §0):* Renaud Rohlinger, Robby Leonardi, Mathis Biabiany, Patrick Heng, Made by Igor, Isaak De Coninck, Elliott Mangham, Olha Lazarieva, Valentin Mor, bleibtgleich’25, Artiom Yakushev, neal.fun. Also, two forum-listed room portfolios were not opened: migueljimenezbenajes.com and shahbaj-sheikh.vercel.app.

**Count:** 60 sites documented. Of these, **55 were visited in the browser** (48 full, 7 partial) and 5 were studied through their builders’ write-ups.

---

## 2. Synthesis — patterns that recur, and *why* they work

### 2.1 Ten exceptional visual design techniques

1. **Baked lighting into textures** (Henry Heffernan’s named `environmentTexture` / `computerSetupTexture`). Realism comes from light painted once in Blender, not computed each frame. *Why:* cinematic quality at mobile cost.
2. **Imperfection textures** — the smudge on Henry’s CRT. *Why:* the brain reads micro-flaws as “real object”.
3. **One hero object in a controlled void** (Jesse Zhou’s ramen stall, Sadok’s Game Boy, Messenger’s planet). *Why:* instant figure–ground and a readable silhouette — but it needs grounding (shadow or contact) to avoid “floating asset”.
4. **A single signature shader as identity** (Airtight’s halftone, p5aholic’s grain). *Why:* consistency across every frame is cheaper and stronger than many effects.
5. **Material-honest palettes from the object itself** (Henry’s beige plastic, Sadok’s teal Game Boy). *Why:* the colour system is pre-justified by reality.
6. **Typography cut through 3D** (Kenta Toshikura). *Why:* type and image fuse into one composition instead of type sitting on top of 3D.
7. **Editorial book frames** — Lynn Fisher’s contents page and “v. XIX”, Gianluca’s chapters. *Why:* borrowed reading conventions signal “take your time”.
8. **Archival metadata grammar** (Aristide Benoist’s A/B/C/D rows, “01/30”). *Why:* rigour reads as seriousness and makes scanning easy.
9. **Personal artefacts as visual system** (Melike’s eight blobs, Daniel’s four cities). *Why:* visuals that only make sense for *this* person cannot be templated.
10. **Live place and time** (Quynh’s Nam Dinh clock, Siman Li’s real New York sky). *Why:* evidence that a real person exists somewhere, right now.

### 2.2 Ten exceptional interaction patterns

1. **The device’s real controls are the UI** (Sadok’s d-pad and A/B, mapped to the physical keyboard).
2. **Power-on / boot as the first interaction** (Sadok, Henry, Ario). It gives a deliberate, ceremonial start.
3. **Spatial view and list view of the same content** (Robin Payot’s ROAD / OVERVIEW / LIST).
4. **Consent at the door for sound** (Rogier’s “ENTER WITHOUT SOUND”; Josh Comeau’s visible “Disable sounds”).
5. **Discovery counters with an escape hatch** (Daniel’s passport 0/14 with “See my work”; Martin’s XP plus “UNLOCK EVERYTHING”).
6. **Interactive objects with genuine function** (Andrii’s keyboard RGB modes and multimedia keys; Joan’s Rubik’s cube and Tetris).
7. **Explicit verbs on objects** (Resn’s CLICK & HOLD; Garuda’s DRAG / OPEN).
8. **User-facing settings** (Jordan Breton’s audio, renderer and achievements panel; p5aholic’s LIGHT / DARK / MONOSPACED).
9. **Manipulable explanations** (Ciechanowski’s sliders inside the article).
10. **Real HTML living on a 3D screen** (Ario’s homography-mapped DOM: crisp, selectable, accessible text in 3D).

### 2.3 Ten animation and motion techniques

1. **Camera dolly into a screen** that ends where the UI takes over (Ario’s fly-into-CRT).
2. **Boot-sequence text animation** that reflects real loading (Henry).
3. **Character-based loader copy** (Poolsuite’s “Applying Vacation-SPF-30”, Jordan’s “Feeding the fish”, Daniel’s ferry).
4. **Restrained parallax from the pointer** (subtle head-movement framing, seen across the 3D sites).
5. **Curved-space layouts** (Phantom’s cylindrical wall, Mathias’s curved carousel, Surya’s arc) — depth without free navigation.
6. **Morphing particle states** (Ingrassia’s metamorphosing particles).
7. **Transformation on scroll** (David Heckhoff’s avatar becoming a hologram for About).
8. **Typographic mask reveals** (Kenta’s fractured sphere cutting the type).
9. **Numeric counters as loaders** (Lusion’s “000”).
10. **Interface micro-motion as identity** (Rauno’s following disc, Paco’s “magical details”).

### 2.4 Ten navigation and storytelling approaches

1. **Personal geography as information architecture** (Daniel In’s cities).
2. **Objects as chapters** (Melike’s blobs; signs on Jesse’s stall).
3. **The site as an edition or version** (Lynn’s v. XIX, Rogier’s V-004, Robert’s ©2024:V.0).
4. **Boot narrative** (Sadok: “HERE IS HIS WORK…”).
5. **Coded micro-language nav** — Robert Borghesi’s (PRJ) (WHO) (MSG).
6. **Chronological playground archive** (Mr.doob’s toy strip).
7. **Self-reported proof inline** — per-project award tags (Robert Borghesi).
8. **Failure as narrative** — already present in Priyanshu’s current site (“Things that broke”). None of the 60 sites does this prominently, which makes it a differentiator worth keeping.
9. **Dual identity in one metaphor** (Adham’s split face; Basement’s HUMAN / MACHINE).
10. **Visitor as participant** (Sadok’s “You are player/visitor #71,168”).

### 2.5 Ten technical implementations worth exploring

1. **CSS3D / homography-mapped DOM screens** (Ario) — real, accessible HTML on 3D glass.
2. **Baked lightmaps from Blender** (Henry’s named textures).
3. **KTX2 / Basis compressed textures** (Mathias’s `basis_transcoder`).
4. **Per-route / per-project code-splitting** (Rogier’s per-project chunks).
5. **Rapier physics, loaded only where needed** (Bruno, Daniel).
6. **Point-cloud / PLY capture** (Anatolii) — photogrammetry is an option for desk objects.
7. **Astro or static islands for text-heavy surfaces** (Sadok, Rogier) — fast HTML first, 3D as an island.
8. **Graceful mobile fallback that swaps the presentation, not the content** (Ario’s full-screen terminal in portrait).
9. **Quality / renderer settings exposed to users** (Jordan Breton).
10. **Real-time environmental data driving the scene** (Siman Li’s sky, weather and moon phase).

### 2.6 Ten ideas that could be combined into something new

1. **Sadok’s working controls + a real gaming keyboard** → typing on the *visitor’s* keyboard lights the matching keys on Priyanshu’s 3D keyboard, and shortcuts work as shown.
2. **Ario’s DOM-on-glass + an exact hand-off** → the camera dolly ends when the 3D screen fills the viewport *exactly*, and the projected DOM becomes the flat page with zero visual jump.
3. **Henry’s honest boot log + Poolsuite’s voice** → a ~2-second loader printing Priyanshu’s actual loading assets in his own voice.
4. **Quynh’s live clock + Siman Li’s real sky** → the desk lit by Jaipur’s actual time of day, with Priyanshu’s local time on the Victus status bar.
5. **Daniel’s passport + Martin’s escape hatch** → a discreet “desk inventory” of hidden interactions, never gating core content.
6. **Robin’s spatial-and-list duality** → every screen also reachable from a plain “index” view (accessibility, recruiters, mobile).
7. **Melike’s objects-as-chapters** → each physical device *is* a chapter: Work, Thoughts, Self.
8. **Andrii’s RGB modes** → keyboard lighting that reflects state (Domtu thinking, a game running).
9. **Lynn’s edition framing** → the right monitor as “Takes, Vol. 1”.
10. **Basement’s HUMAN / MACHINE** → Domtu (machine) and Priyanshu (human) as two voices inside the same desk.

---

## 3. What to avoid (observed failure modes)

| Failure mode | Seen at | Rule for THE DESK |
|---|---|---|
| Empty first frames while heavy WebGL loads | Lusion, Garden Eight, Samsy, Igloo, Martin Laxenaire (in headless) | Show a meaningful first paint in < 1 s; stream the model progressively. |
| Click-to-enter gates stacked on top of loaders | Henry, Robin, Rogier, Robert, Jesse | At most **one** optional gate (sound consent); the desk is interactive immediately. |
| Browser refusal | Active Theory | Degrade to a pre-rendered still and HTML; never refuse. |
| “Rotate your device” | Niccolò Miranda | Design a portrait-native mobile experience. |
| PC-only | Joan Ramos Refusta | Mobile is a first-class design target. |
| Text unreadable inside 3D | Ayush (self-reported) | Read text only in the flat, expanded state; in-scene text stays big and glanceable. |
| DOM-over-WebGL misalignment | Ario thread (“Your page is jacked”) | Single source of truth for the screen transform; test on resize, zoom and DPR changes. |
| Close-up craft flaws (z-fighting, static shadows, heavy invisible geometry) | Joan thread | Model to the closest camera distance; polygon budget per object. |
| OS clones | daedalOS (Windows), many retro-Mac sites | The Victus OS is Priyanshu’s own design language. |
| Template sameness | Brittany Chiang-style dark two-column sites | Nothing in THE DESK’s UI should be mistakable for that layout. |
| Copyable technique without personal content | p5aholic’s “Copycats” page | The moat is *his* desk, *his* projects and *his* voice. |
