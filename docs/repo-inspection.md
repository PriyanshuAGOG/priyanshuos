# THE DESK — Stage 1: Repository Inspection

*Inspected: 5 Dec 2026, branch `claude/adoring-bardeen-481ykj` (HEAD `e3102e5`).*

## 1. What exists today

| Area | Finding |
|---|---|
| Framework | **Vite 8 + React 19**, plain JavaScript (no TypeScript). `npm ci && npm run build` succeeds (verified, 102 modules, ~330 ms build). |
| Dependencies | `react`, `react-dom`, `vite`, `@vitejs/plugin-react` (all pinned to `latest` — should be pinned to exact versions), `@elevenlabs/react` 1.9. |
| Structure | `src/components/sections/*` are thin React wrappers that inject **static HTML strings** via `RawHtml.jsx`; all behaviour lives in `src/legacy/main.js` (DOM-querying engine) and `src/mascot/*`. React is effectively a shell. |
| `os` (root file, 82 KB) | A legacy single-file HTML version of “Priyanshu OS” (earlier build). Not referenced by the Vite app. |
| 3D | `src/mascot/mascot-engine.js` loads **three.js r180 from a CDN** at runtime (`cdn.jsdelivr.net`) to render a 3D avatar from `public/assets/avatar/priyanshu-avatar.gltf` + a pose atlas. |
| Media | `public/assets/videos/` — **29 MB** of mascot gesture clips (mp4 + webm). |
| Voice | `src/components/voice/ElevenLabsMascotBridge.jsx` — ElevenLabs Conversational AI (WebRTC → WebSocket fallback, code-split, mounted at idle). |
| Backend | `api/elevenlabs-token.js` — a **Vercel serverless function** that mints a conversation token server-side; the API key stays in `ELEVENLABS_API_KEY` (never in the browser). Good pattern to reuse for Domtu. |
| Deployment | README targets Vercel/Netlify static + `/api`. `.vercel/` ignored. |
| Fonts | Google Fonts: Space Grotesk, Inter, JetBrains Mono. |
| Visual identity | Near-black UI with lime `#C7FF3D` accent, “chaos → system” narrative, boot-log loader. |

## 2. Real content already in the repo (usable, but must be re-verified with Priyanshu)

Found in `src/legacy/main.js` and `src/mascot/mascot.js`:

- **Name / location:** Priyanshu Agarwal, “builder-operator from Jaipur”.
- **Projects with written case data:** Student Social / PeerSpark (Next.js, Appwrite, React, Tailwind; problems/fixes/lessons), Nirog Bhumi founder-office work (Google Workspace, WordPress, WooCommerce, content ops), Hackathon platforms, AI QA workflow, Agency/client websites (WordPress, WooCommerce, HTML/PHP, Shopify API, Next.js).
- **Story route, “things that broke”, now-board, fragments, AI-workflow loop** — rich first-person material useful for About and Domtu.
- **A keyword knowledge base** (`KB` in `mascot.js`) — a starting point for Domtu’s controlled knowledge base.

## 3. Content requested by the brief that is **NOT** in the repo

No text, links, screenshots or repositories were found for: **Restosio, Team Lyfix, NeuroGumi, Babies & Mamas, ArtDIY, KeyTune, Nirog Bhumi Expedition**. Student Social and Nirog Bhumi are the only overlaps. These cannot be written up without source material (see questions in `workstation-reference.md` §5).

**Contact details:** the only email in the code is `hello@priyanshu.os` — `.os` is not a real top-level domain, so this address cannot receive mail. No LinkedIn/GitHub URLs exist in the repo. Real contact details are needed.

## 4. What to preserve vs. replace

| Keep | Why |
|---|---|
| Vite + React toolchain and `/api` serverless pattern | Works, fast builds, already deploy-ready. Next.js adds SSR the 3D experience doesn’t need; staying on Vite avoids a risky migration. |
| `api/elevenlabs-token.js` and the ElevenLabs agent integration | A secure, working voice pipeline — becomes Domtu’s optional voice mode. |
| Written project/story content | Becomes the seed of the centralized content files (after verification). |

| Replace / retire | Why |
|---|---|
| `RawHtml` + `legacy/main.js` DOM engine | Not compatible with a component/3D architecture; move to typed React components. |
| CDN-loaded three.js | Bundle three via npm (R3F) for version control, tree-shaking and offline reliability. |
| 29 MB of mascot videos + avatar mascot | Domtu replaces the human-avatar mascot. Keep in git history; remove from the shipped bundle. |
| `latest` version pins | Reproducibility. |
| Neon-lime-on-black identity | The brief rejects generic dark developer aesthetics; the desk’s real materials drive the new palette. |

## 5. Proposed migration path (not yet executed)

1. Add TypeScript, R3F (`@react-three/fiber`, `@react-three/drei`), GSAP, pin versions.
2. Build THE DESK in a new `src/desk/` tree beside the old site; switch the root route when it reaches parity.
3. Move content into `src/content/*.ts` (typed), shared by UI and Domtu.
4. Delete legacy files only after the new experience ships.
