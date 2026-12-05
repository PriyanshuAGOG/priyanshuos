# THE DESK — Workstation Reference (Stage 3)

**Status: waiting for photographs.** No desk photographs exist in the repository yet. The only photos present are of Priyanshu himself (`public/assets/avatar/reference/`), which were used for the earlier avatar. Nothing below has been guessed or filled in; the analysis tables are completed only once the photos arrive.

---

## 1. Photographs needed

Use a phone camera in daylight, with the desk exactly as it normally is (do not tidy it for the photos). Overhead light on, curtains as usual. The monitors and laptop can be on or off, but take one set with them **on** and one with them **off**.

| # | Shot | Why it is needed |
|---|---|---|
| 1 | **Seated eye view** — sit in your normal chair, hold the phone at your eye height, centred on the Victus | Becomes the hero camera of the experience |
| 2 | **Wide front** — step back 1.5–2 m so the whole desk, chair and wall behind are in frame | Room context, wall, lighting direction |
| 3 | **Top-down** — stand on something stable and shoot straight down over the desk | Exact layout, object footprints; mobile camera feasibility |
| 4 | **Left 45°** and **5. Right 45°** | Depth, stands, cable routes |
| 6 | **Each device close-up**: left LG, right LG, Victus (open), keyboard, mouse, mat | Materials, logos, ports, keycap legends |
| 7 | **Victus lid closed / back** (if the logo is visible from the seat) | Possible hidden-app trigger |
| 8 | **Model stickers / labels** on both monitors, the laptop underside, keyboard and mouse | Exact dimensions from manufacturer specs |
| 9 | **Under-desk / cable** view (optional) | Cable realism where visible |
| 10 | A short **10-second video** panning slowly left to right from the seat | Helps judge reflections and the parallax range |

**Measurements (a tape measure is enough):** desk width, depth and height from floor · desk mat width and depth · distance from the desk front edge to the base of each monitor and to the laptop hinge · height of the bottom bezel of each monitor above the desk.

---

## 2. Analysis template (filled in after the photos)

### 2.1 Inventory
| Object | Exact model | Real dimensions (spec / measured) | Material notes | Modelling priority |
|---|---|---|---|---|
| Desk | — | — | — | — |
| LG monitor (left) | — | — | — | — |
| LG monitor (right) | — | — | — | — |
| HP Victus | — | — | — | — |
| Gaming keyboard | — | — | — | — |
| Gaming mouse | — | — | — | — |
| Desk mat | — | — | — | — |
| Stands / risers | — | — | — | — |
| Cables (visible) | — | — | — | — |

### 2.2 Spatial layout
Positions in a desk-centred coordinate system (origin = centre of the desk’s front edge, metres), including the rotation (toe-in) of each monitor, and the screen plane of each device: centre, normal, width and height of the glass.

### 2.3 Camera
The estimated eye position and field of view from photo #1, the parallax range from video #10, and the mobile top-down framing from photo #3.

### 2.4 Light and material
Key light direction and colour temperature, window position, wood species and finish (gloss / satin / matte), mat texture, bezel finish, and the Victus deck and lid colour.

### 2.5 Decisions
Anything that must deviate from the real arrangement for a technical reason. Each deviation is listed with its justification; per the brief, none is made for aesthetic convenience.

---

## 3. Modelling plan (once the photos are analysed)

1. Block-out in Blender from manufacturer dimensions plus the measurements; camera-match photo #1 (fSpy or Blender camera matching).
2. Model at the **closest camera distance** each object will be seen from (the lean-in distance for screens; overview distance for the mouse and cables).
3. Bake lighting and ambient occlusion to lightmaps; author micro-imperfection maps.
4. Export glTF + meshopt + KTX2; validate against the budgets in `creative-direction.md` §8.
5. Render the **pre-rendered still** used as the first paint and the low-tier fallback from the same file and camera.

---

## 4. Content questions for Priyanshu

THE DESK must not contain invented facts. These items are needed before the screens can be filled:

**Projects** — for each of Restosio, Team Lyfix, Nirog Bhumi, “NeuroGumi” (is this a separate project, or another spelling of Nirog Bhumi?), Babies & Mamas, ArtDIY, StudentsSocial, KeyTune and Nirog Bhumi Expedition:
- live URL and/or GitHub repository (or “private”)
- your exact role and the year(s)
- 2–4 sentences on the problem and what you built
- screenshots or screen recordings, if you have them
- anything confidential that must *not* be shown

**Identity and contact**
- the email address to publish (the code currently uses `hello@priyanshu.os`, which cannot receive mail)
- LinkedIn URL; GitHub URL; Team Lyfix URL
- the short bio you want Domtu to use (or approval of the existing “builder-operator from Jaipur” text)

**Takes / LinkedIn**
- the texts (or links) of the LinkedIn posts you want shown. I will not scrape your profile.

**Domtu**
- live mode needs an LLM API key, stored as a Vercel environment variable and never in code. Which provider would you prefer? (Without one, Domtu ships in a clearly labelled demo mode.)
- the existing ElevenLabs agent introduces itself as you (“I’m Priyanshu”). Should it be re-voiced as Domtu?

**Brand**
- keep the lime `#C7FF3D` as a small signature, or retire it entirely?
