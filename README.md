# THE DESK — Priyanshu Agarwal

Priyanshu's portfolio, built as an interactive 3D model of his workstation in Jaipur.
Every screen on the desk is real, live HTML:

| Device | Screen | What it holds |
|---|---|---|
| LG monitor, left | **Work** | The nine projects as cards or an index, each with a case study |
| LG monitor, right | **Takes** | An editorial reader for posts (placeholders until Priyanshu supplies posts) |
| HP Victus laptop | **Desktop** | An original Windows 11-style desktop: lock screen, windows, taskbar, Start, apps and four games |

![The desk](docs/screenshots/desk-overview.webp)

Click a screen, or press **1**, **2** or **3**, and the camera leans in until that screen becomes the page. Press **Esc** or use **Back to the desk** to return.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/
```

Static output: deploy `dist/` to Vercel, Netlify or any static host. Nothing in it needs a server.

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
├── domtu/                # Domtu's provider contract, idle provider, avatar
├── ui/                   # HUD, intro, plain page (fallback), global input
├── lib/                  # homography, screen registry, clock, sound
└── styles/
```

**Screens are HTML, not textures.** Each screen's DOM sits *under* a transparent WebGL canvas. The glass mesh writes
`alpha = 0`, punching a hole the HTML shows through. Anything in front of a screen occludes it naturally. Every frame,
`Director` projects the four corners of each glass and maps the DOM onto them with a CSS `matrix3d` homography
(`lib/homography.ts`).

**Lean-in without a jump.** On desktop each screen's DOM is laid out at exactly the largest 16:9 box that fits the
viewport (×0.94, so a sliver of bezel stays visible). The camera's focus distance is solved so the glass projects to
that same box. When the move ends the transform is the identity, the HTML layer is raised above the canvas, and the
screen is an ordinary, scrollable and selectable page. On phones the screen instead cross-fades into a full-screen
responsive layout.

**Black and white by default, RGB on request.** Everything physical is black, and every light starts white. Visitors can
change that the way a real setup works: see *Lighting* below.

## Lighting (RGB)

Six lighting zones: the keyboard (per key), the mouse (wheel, logo, base ring and underglow), the laptop keyboard, the
cooling stand (fans and rim), the monitor backlights (they wash the wall) and the desk strip. One store drives them all
(`src/rgb/rgb.ts`), saved in `localStorage` so a visitor's choice survives a reload.

- **Effects:** Static, Breathing, Spectrum, Wave (sweeps across the desk from left to right), Reactive (lights up as
  you type) and Off. You can also set the colour, brightness and speed, and switch each zone on or off.
- **Default:** static white, so the desk keeps its black-and-white look until someone changes it.
- **Where to control it:**
  - the **Lighting** button at the top of the page;
  - the knob on the keyboard (cycles the effect);
  - clicking the mouse (cycles the colour);
  - the laptop's Settings → Lighting and its quick settings;
  - the Terminal: `rgb wave`, `rgb #ff3366`, `lights off`.

## The laptop OS

The HP Victus runs an **original** Windows 11-style desktop, built for this site in `src/screens/victus/os/`. It looks
and behaves like the real thing, but it contains no Microsoft code, logos, wallpapers, icons or product names. The
Start button is a "P" monogram, and every icon and wallpaper is drawn here.

**Why not an open-source Windows clone?** We evaluated win11React, the best-known one. It is CC0, but:

- it is archived;
- it pulls in Redux, Tailwind, Firebase, Sentry and Tauri;
- the licence of the Microsoft-style assets it bundles is unclear;
- it assumes it owns the whole browser window, so it would not fit on a laptop screen inside a 3D scene.

Building the shell natively kept the bundle small and the legal position clean.

- **Shell:**
  - power on and off, restart and lock;
  - a lock screen with the time and date in Jaipur;
  - desktop icons (double-click to open, right-click for a context menu);
  - windows you can move, resize from any edge or corner, snap to the left or right half, and maximise by dragging to
    the top;
  - a centred taskbar showing running apps;
  - Start with search across apps, projects and documents;
  - quick settings: room lights, night light, sound, RGB, brightness and volume;
  - a calendar and notification centre.
- **Apps:**
  - **File Explorer:** a virtual disk generated from `src/content`;
  - **Browser:** `desk://` pages for every project, with external sites opened in a real tab and never iframed;
  - **Notepad:** edits are saved in this browser;
  - **Terminal:** `help`, `ls`, `cat`, `open`, `deskfetch`, `rgb`…;
  - **Settings**, **Photos**, **Calculator**;
  - **Mail:** composes a `mailto:` link and sends nothing itself;
  - **Domtu**, still idle;
  - **About**, **Experiments**, and **Night Shift** (hidden until the light switch is found).
- **Honesty:**
  - The OS shows no battery percentage, Wi-Fi network or hardware specs that weren't supplied.
  - About this device and `deskfetch` say "not supplied yet" for the CPU and GPU.
  - It never shows an alert that imitates a real OS or browser warning.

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

Domtu is **idle**. No AI provider is connected, no API is called, nothing costs money. The UI says so plainly and the
input is disabled. The previous voice agent, which introduced itself as Priyanshu, is not connected. Its token endpoint
was moved out of the deploy path to `legacy-site/api-elevenlabs-token.js`.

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
