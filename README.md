# THE DESK — Priyanshu Agarwal

Priyanshu's portfolio, built as an interactive 3D model of his workstation in Jaipur.
Every screen on the desk is real, live HTML:

| Device | Screen | What it holds |
|---|---|---|
| LG 24" monitor, left | **Work** | The desktop OS, with **Projects** open maximised: the nine projects as cards or an index, each with a case study |
| LG 24" monitor, right | **Takes** | The desktop OS, with **Takes** open maximised: an editorial reader (placeholders until Priyanshu supplies posts) |
| HP Victus laptop | **Desktop** | The same original Windows 11-style OS: lock screen, windows, taskbar, Start, apps and games |
| Phone | **Phone** | An original Android-style phone: Mail, WhatsApp, YouTube, LinkedIn, Projects, Takes, a desk remote and more |

The three big screens are one computer: minimise Projects or Takes and you are on that monitor's desktop, and one
panorama wallpaper runs across all three. Above the setup, Priyanshu's name glows as a neon sign.

![The desk](docs/screenshots/desk-overview.webp)

Click a screen, or press **1**, **2**, **3** or **4**, and the camera leans in until that screen becomes the page. Press **Esc** or use **Back to the desk** to return.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/
```

Deploy to Vercel (it serves `dist/` and the one function in `api/`) or put `dist/` on any static host. Everything works on a
static host except AI Priyanshu's voice, which needs that function; there he answers in text instead.

## How it works

```text
src/
├── config/desk.ts        # ALL physical dimensions, positions and colours (provisional — see below)
├── content/              # ALL words: profile, projects, takes, experiments
├── state/store.ts        # zustand store: scene phase machine, focus, discoveries, lights, sound
├── scene/                # react-three-fiber scene
│   ├── DeskCanvas.tsx    #   canvas, renderer settings, adaptive DPR
│   ├── Director.tsx      #   camera (intro, parallax, lean-in, return) + projects screens to the DOM
│   ├── ScreenSurface.tsx #   screen glass: punches a hole through the canvas, glare, power, hover outline
│   ├── Monitor.tsx / Laptop.tsx / Keyboard.tsx / Mouse.tsx / Props.tsx / Room.tsx / Lights.tsx
│   └── keyLayout.ts      #   tenkeyless layout mapped to KeyboardEvent.code
├── screens/              # the live HTML on each screen
│   ├── ScreenLayer.tsx   #   hosts; raises the focused screen above the canvas
│   ├── work/ takes/
│   └── victus/           #   VictusOS (shell), os/ (window manager, apps, icons, file system), games/
├── rgb/                  # lighting store, effects and the shared lighting controls
├── agent/                # AI Priyanshu: the character, his brains, the actions he can take
├── domtu/                # Domtu's provider contract, idle provider, avatar
├── ui/                   # HUD, intro, plain page (fallback), global input
├── lib/                  # homography, screen registry, clock, sound
└── styles/
```

**Screens are HTML, not textures.** Each screen's DOM sits *under* a transparent WebGL canvas. The glass mesh writes
`alpha = 0`, punching a hole the HTML shows through. Anything in front of a screen occludes it naturally. Every frame,
`Director` projects the four corners of each glass and maps the DOM onto them with a CSS `matrix3d` homography
(`lib/homography.ts`).

**The opening.** While the 3D engine loads, Priyanshu's name is drawn as a neon tube and strikes up, and a
three-step bar tracks what is really loading: the page, the 3D engine, then the desk. When the desk is ready the
curtain lifts onto the opening camera move. On a fast connection it still waits about 2.7 seconds so the name can
finish drawing.

**Proportions.** The monitors are 24" 16:9 panels (531 × 299 mm of glass). The laptop is taken as a 17.3" panel
(382 × 215 mm) — an assumption until the exact model is confirmed. It sits on a raised stand whose height is
*solved* (`standFrontH` in `config/desk.ts`) so the top of the open lid is level with the tops of the monitors.

**Lean-in without a jump.** On desktop each screen's DOM is laid out at exactly the largest box of that screen's shape that fits the
viewport (×0.94, so a sliver of bezel stays visible). The camera's focus distance is solved so the glass projects to
that same box. When the move ends the transform is the identity, the HTML layer is raised above the canvas, and the
screen is an ordinary, scrollable and selectable page. On phones the screen instead cross-fades into a full-screen
responsive layout.

**Everything on the desk can be handled.** Drag the mug, headphones, plant, moon lamp or phone around the desk
(press, then move). Click instead of dragging and each one does something: sip the coffee (and refill it when it's
empty), lift the headphones off their stand (that turns site sound on), switch the moon lamp, rustle the plant, or
pick up the phone. The props are stand-ins until photographs of the real ones arrive.

## AI Priyanshu

A 3D character of Priyanshu sits on the edge of the page, talks with visitors, and **works the desk for them**: he opens
a project, scrolls to the part he is explaining, starts a game, changes the lights, puts contact cards on screen or
drafts a message. When a screen is open he moves to a small portrait in the corner so he never covers what he is
explaining. He always says he is the AI version, and he never sends anything or opens another site by himself: the
visitor taps the card.

![AI Priyanshu on the desk](docs/screenshots/ai-priyanshu.webp)

**Ways to start:** press *Talk*, type, tap a suggestion, tap him, type `hi priyanshu` on the desk, or switch on
*Wake me with "Hi Priyanshu"* and say it. The wake phrase uses the browser's own speech recognition (Chrome, Edge and
Safari), which may send audio to the browser's maker. That is why it is off until the visitor turns it on.

**Two brains, one set of actions** (`src/agent/actions.ts`, defined once in `src/agent/tools.json`):

| | When | What it does |
|---|---|---|
| ElevenLabs agent (`voice.ts`) | The two keys below are set | Real-time conversation in Priyanshu's cloned voice; you can interrupt him. Typed questions go to the same agent |
| Built-in brain (`brain.ts`) | No keys, no server, or the service is down | Recognises common questions, answers from `src/content`, gives the guided tour. Silent, with captions |

### Switch the voice on

1. Create an API key in the ElevenLabs account **that holds the cloned voice**, then run (Node 22.18 or newer):

   ```bash
   ELEVENLABS_API_KEY=sk_your_key node agent/setup.mjs
   ```

   It finds the cloned voice, creates the tools and the agent, and prints an agent id. If the account has several clones
   it lists them; choose one with `ELEVENLABS_VOICE_ID`. `--dry-run` shows what would be sent.
2. On Vercel, set `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` and redeploy. For `npm run dev`, put them in `.env.local`.

Run the script again after changing `src/content` or `agent/prompt.md`: his knowledge is generated from those files.

**Cost and privacy guards.** The key stays on the server (`api/voice-token.js`), which only answers this site's own pages
and limits each address to 12 conversations in 10 minutes. The agent itself is capped at 4 conversations at once, 150 a
day, 10 minutes each, and hangs up after a minute of silence or when the tab stays hidden. Audio is not recorded; text
transcripts are kept for 30 days in ElevenLabs. Change any of this in `agent/setup.mjs`.

### The character

`public/avatar/priyanshu.glb` (1.3 MB) is sculpted in code by `tools/avatar/` and is a **stylised likeness**: it was
modelled from the cartoon of Priyanshu in the previous portfolio, because no usable photograph is in this repository.
Rebuild it with `tools/avatar/build.sh` (Python; packages in `tools/avatar/requirements.txt`).

**For a photorealistic one**, replace that single file with an avatar made from Priyanshu's own photos by a service that
exports a full-body GLB with *Mixamo-style bone names* and *ARKit blendshapes*. The rig, the lip-sync and the gestures
address bones and face shapes by those standard names, and the size is normalised on load. This has not been tried with
a third-party file yet, so expect some tuning.

## Lighting (RGB)

Seven lighting zones: the keyboard (per key, with a glow under every cap), the mouse (side strips, split line, wheel,
logo and underglow), the laptop keyboard, the stand, the monitor backlights (they wash the wall), the desk strip and
the neon name sign. One store drives them all
(`src/rgb/rgb.ts`), saved in `localStorage` so a visitor's choice survives a reload.

- **Effects:** Static, Breathing, Spectrum, Wave (sweeps across the desk from left to right), Reactive (lights up as
  you type) and Off. You can also set the colour, brightness and speed, and switch each zone on or off.
- **Default:** a rainbow wave across the whole desk. *Reset to default* brings it back.
- **The neon sign** is a monoline script (Sacramento, SIL Open Font Licence) drawn as one glowing tube with a
  white-hot core, mounted straight on the wall above the monitors. Its texture is sized from the font's real ink
  bounds, so swashes and the descender of the "y" are never clipped. It glows warm amber by default. It can follow the desk effect instead (the wave runs along the
  letters), take any colour, or switch off — from the Lighting panel's *Name sign* section, the phone, the laptop's
  widgets, or by clicking the sign itself (own colour → desk effect → off).
- **Where to control it:**
  - the **Lighting** button at the top of the page;
  - the knob on the keyboard (cycles the effect);
  - clicking the mouse (cycles the colour);
  - the laptop's Settings → Lighting, its quick settings and widgets;
  - the phone: pull down the status bar, or open **Desk remote**;
  - the Terminal: `rgb wave`, `rgb #ff3366`, `lights off`.

## The desktop OS (three screens)

The HP Victus and both monitors run one **original** Windows 11-style desktop, built for this site in `src/screens/victus/os/`. It looks
and behaves like the real thing, but it contains no Microsoft code, logos, wallpapers, icons or product names. The
Start button is a "P" monogram, and every icon and wallpaper is drawn here.

**Why not an open-source Windows clone?** We evaluated win11React, the best-known one. It is CC0, but:

- it is archived;
- it pulls in Redux, Tailwind, Firebase, Sentry and Tauri;
- the licence of the Microsoft-style assets it bundles is unclear;
- it assumes it owns the whole browser window, so it would not fit on a laptop screen inside a 3D scene.

Building the shell natively kept the bundle small and the legal position clean.

- **Three displays:** each screen has its own desktop and taskbar. New windows open on the screen you are using.
  Hover a window's maximise button for **snap layouts** (halves, two-thirds, thirds, quarters) and **Move to** another
  screen. **Task View** (taskbar) shows every window on every screen and brings any of them to this one. The monitors
  open with Projects and Takes maximised; the desktop icons reopen them anywhere.
- **Panorama wallpaper:** one original dusk landscape (hills, a fort wall, a sun behind the laptop, a moon on the
  right) cut into three by the real positions and sizes of the glass, so it lines up across the bezels.
- **Shell:**
  - power on and off, restart and lock (lock and power affect all three screens);
  - a lock screen with the time and date in Jaipur;
  - desktop icons (double-click to open, right-click for a context menu);
  - windows you can move, resize from any edge or corner, snap to the left or right half, and maximise by dragging to
    the top;
  - a centred taskbar showing running apps;
  - Start with search across apps, projects and documents;
  - quick settings: room lights, night light, sound, RGB, brightness and volume;
  - a calendar and notification centre;
  - **Widgets**: the time in Jaipur, what's being built and learned, desk lighting, discoveries.
- **Apps:**
  - **File Explorer:** a virtual disk generated from `src/content`;
  - **Browser:** `desk://` pages for every project, with external sites opened in a real tab and never iframed;
  - **Notepad:** edits are saved in this browser;
  - **Terminal:** `help`, `ls`, `cat`, `open`, `deskfetch`, `rgb`…;
  - **Settings**, **Photos**, **Calculator**, **Paint** (save as PNG);
  - **Task Manager:** frame rate, memory and cores measured live in your browser, plus End task for any window;
  - **Mail:** composes a `mailto:` link and sends nothing itself;
  - **Domtu**, still idle;
  - **About**, **Experiments**, and **Night Shift** (hidden until the light switch is found).
- **Honesty:**
  - The OS shows no battery percentage, Wi-Fi network or hardware specs that weren't supplied.
  - About this device and `deskfetch` say "not supplied yet" for the CPU and GPU.
  - It never shows an alert that imitates a real OS or browser warning.

### Web games

`src/content/webgames.ts` lists browser pages the desk can run **full screen**: no window frame, address bar or tabs,
the taskbar hidden. Today it holds one entry, a fan-made GTA VI page, with an original icon.

A game frame takes every click, scroll and key, so the way out is built into the edges, like a real full-screen game:

| Do this | Result |
|---|---|
| Move the pointer to the **bottom edge** | The taskbar slides up over the game: Start, other apps, the clock |
| **Swipe up** (two fingers, wheel or touch) on the top or bottom edge | The game minimises and Task View opens |
| Move to the **top edge** | A bar with Task View, Desktop and Close |
| **Esc** (after touching an edge) | Minimise the game; Esc again goes back to the desk |
| Tap the **Windows / ⌘ key** | Start opens |

The same gestures work on the desktop: a two-finger swipe up on the wallpaper opens Task View, a swipe down shows
the desktop. Browsers never receive three-finger swipes (the operating system keeps them), so two fingers stand in.
On Windows, the system may also catch the Windows key; the taskbar's Start button always works.

- The page runs in a sandboxed frame without `allow-popups` or `allow-top-navigation`, so it cannot open pop-up ads or
  redirect the desk. Ads drawn *inside* the page itself cannot be removed from here: no web page can filter another
  site's content inside a frame.
- Some sites refuse to be framed. If a page has not loaded after a few seconds, the player offers to open it in a new tab.
- The entry is marked unverified: it could not be loaded from the build environment.
- Only add pages whose owners allow it, and use original icons, not game publishers' logos.

### Games

All four are original: the code, the art and the levels were made here. Two take their *mechanics* from well-known
genres but do not reproduce any specific game.

| Game | Genre | Play |
|---|---|---|
| **Chair Climb** | Physics climber | You sit in an office chair holding a long umbrella. Move the mouse (or drag a finger) to swing it; plant the tip on something and push to haul yourself up through an office, to the roof |
| **Lights Out** | Top-down stealth | The office is closed. Collect your badge, charger and laptop, and reach the exit without the night-guard bot seeing you. Hide under desks. Arrow keys / WASD, or the on-screen pad |
| **Mines** | Minesweeper genre | 9×9 or 16×12. The first click is always safe. Right-click or *Flag mode* to flag; click a number to clear around it |
| **Ship It** | One-button runner | Jump the bugs and get the build through test and deploy to production |

![The laptop desktop](docs/screenshots/victus-desktop.webp)

## The phone

Click the phone on the desk (or press **4**) to pick it up. It runs an original Android-style shell
(`src/screens/phone/`), with no Google or vendor artwork:

- **Shell:** a lock screen (tap the fingerprint), a home screen with search and a dock, an app drawer, Back / Home /
  Recents buttons (Backspace also goes back), and a pull-down quick-settings shade that drives the real desk: room
  lights, RGB effect, the neon sign, sound, the moon lamp, keyboard lighting, brightness and colour.
- **Apps:**
  - **Mail** drafts a message to Priyanshu and hands it to your own mail app;
  - **WhatsApp** opens a `wa.me` chat with Priyanshu (number in `profile.whatsapp`), with a message you can edit first;
  - **YouTube** says no channel is linked until `profile.youtube` is set;
  - **LinkedIn** opens his profile;
  - **Projects**, **Takes**, **Gallery**;
  - **Desk remote** has every lighting control and jumps to any screen;
  - **Clock** (world clock and stopwatch), **Calculator**, **Mines**, **Settings**.
- On phones, the phone fills the screen when you lean in.

## Updating the desk when the real photographs arrive

The 3D model is **provisional**. Its proportions come from product specs for a 24" 16:9 LG monitor and a 15.6"
HP Victus, and the layout follows the concept image. The concept image was **not** used as a measurement reference.
When the photographs and tape measurements listed in [`docs/workstation-reference.md`](docs/workstation-reference.md)
arrive:

1. Edit only `src/config/desk.ts`: desk size, mat, monitor glass/bezel/stand sizes, positions (`x`, `z`, `yaw`), laptop
   lid angle and stand height, keyboard and mouse positions, and the palette.
2. Units are metres. The origin is the centre of the desk's front edge, at desk-surface height. `−z` points to the wall.
3. **Props are placeholders.** The headset on its stand, the snake plant, the moon lamp, the mug and the phone
   (`props` in `desk.ts`) are generic stand-ins. Each has `show` and a position, so remove or move them once the photos
   show what is really on the desk. The cooling stand under the laptop (`stand`) is modelled from the description
   "a big laptop stand with fans below", not from measurements.

## Updating content

| What | Where | Rules |
|---|---|---|
| Name, intro, email, LinkedIn, Team Lyfix | `src/content/profile.ts` | `teamLyfix` is `null` until Priyanshu supplies the links; the UI then shows them automatically |
| Projects | `src/content/projects.ts` | `role`, `year`, `contribution` stay `null` until confirmed; the UI shows “to confirm”. Never estimate metrics |
| Project images | `public/projects/<id>/hero.webp`, `detail.webp` | Babies & Mamas has none yet (its firewall blocked automated capture) |
| Takes | `src/content/takes.ts` | Replace the samples with real posts and set `placeholder: false`. Add `sourceUrl` for LinkedIn originals |
| Experiments | `src/content/experiments.ts` | Only things that verifiably exist |

## Domtu

Domtu is **idle**. No AI provider is connected to it and its input is disabled, and the UI says so plainly. It is a separate
character from [AI Priyanshu](#ai-priyanshu), who does the talking on this site.

To bring Domtu to life later:

1. Implement `DomtuProvider` (`src/domtu/types.ts`) in a new provider file. It declares its `capabilities`
   (`text`, `voice`, `actions`) and reports a `status`.
2. The provider must call a **server** route (for example a serverless `/api/domtu`). API keys stay on the server and
   never reach the browser.
3. Return it from `getDomtuProvider()` in `src/domtu/useDomtu.ts`. The avatar and app already react to `status` and
   `capabilities`.
4. Domtu speaks as Domtu. It must never present itself as Priyanshu.

## Interaction, accessibility and performance

- **Keyboard:**
  - **1**, **2** and **3** lean in to a screen; **Esc** comes back. **Esc**, **Space** or **Enter** skips the intro.
  - Screens you are not using are `inert`, so Tab never wanders into a screen that isn't open.
  - A skip link and the **Plain page** button (`/#plain`) give the whole portfolio as one accessible HTML page.
- **Reduced motion:** with `prefers-reduced-motion`, the intro is skipped, camera moves become cuts and parallax is
  off.
- **No WebGL:** the plain page is shown instead, with a note explaining why.
- **Sound** is off by default. When it is on, keys click and the game blips; the sound is synthesised, with no audio
  files.
- **Easter eggs:** there are four discoveries. The laptop's notification centre (click the clock) counts them and gives
  hints, and each new one arrives as a notification.
- **Performance:**
  - Device pixel ratio is capped and lowered automatically if the frame rate drops.
  - The 3D engine is one lazily loaded chunk of about 370 kB gzipped.
  - Textures are generated on the client, so there is no HDR download.
  - Measured only with software rendering here, which runs at a few frames per second. Real-GPU frame rates have not
    been measured yet.
  - Keycaps are instanced (one draw call per key width), with per-key lighting.

## Documentation

| Document | Stage |
|---|---|
| [`docs/repo-inspection.md`](docs/repo-inspection.md) | 1 — what existed, what to keep or replace |
| [`docs/portfolio-research.md`](docs/portfolio-research.md) | 2 — portfolios studied, synthesis, failure modes |
| [`docs/creative-direction.md`](docs/creative-direction.md) | 2 — concept, transitions, screens, Domtu, mobile, tech |
| [`docs/workstation-reference.md`](docs/workstation-reference.md) | 3 — photo brief, analysis template, content questions |
| [`docs/research/`](docs/research/) | Screenshot evidence from the research |

The previous portfolio (React + three.js avatar + voice agent) is preserved in [`legacy-site/`](legacy-site/) for
reference. It is not part of the build.
