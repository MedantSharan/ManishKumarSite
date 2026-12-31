# Revamp lab: Mind and Behaviour Clinic

*Shri Gurudev Kripahi Kevalam.*

This folder is where the clinic site's new design is worked out, one fold at a time. Phone first, then desktop. The old site (the Colorlib "Medical Center" template in the repo root) stays untouched until the new folds are approved. Branch: `revamp`.

The design language and the effects come from the curators' effects library, **IdeaVault** (`../../../../IdeaVault`, repo `MedantSharan/UIVault`). Its `CLAUDE.md`, `docs/DESIGN-PHILOSOPHY.md` and `docs/COLLABORATION.md` hold the rules and the curators' taste. Read them first.

## Run it
From the repo root, serve the folder statically. We use IdeaVault's server on port 5174:
```
node ../../../IdeaVault/tools/serve.mjs 5174
```
Then open http://localhost:5174/lab/hero3.html.

Every lab page has a ⚙ panel. **copy link** puts the current settings into a `?p=` URL; that is how the curators send back the values they like.

## Files
| File | What it is | Verdict |
|---|---|---|
| `logo.html`, `logo-dots.json`, `tools/logo-dots.mjs` | the curators' dither logo (`assets/img/logo/logo_dither.png`) turned into data (658 dots) and a modifiable SVG playground | kept as data; **the logo is no longer in the navbar** |
| `hero.html` + `hero.js` (v1) | one-grid preloader (sine wave → logo cells → portrait cells), dither text, bottom sheets | "quite bad": first two grids, then the dither looked cheap |
| `hero2.html` + `hero2.js` (v2) | holographic card shader, orbit clouds, slot reels, 3D parallax scene | rejected: holographic "drama", static splatter dots, green clouds, a home-made slot machine (lines above letters, words breaking) |
| `hero3.html` + `hero3.js` (v3) | **current direction** ("very good direction") | see below |
| `lab.js` | shared tuning panel + `?p=` params + colour and ease utils | |
| `vendor/` | GSAP 3.15, CustomEase, Lenis (copied, no install) | |

## v3: what it does, and where each number comes from
Every movement copies a measured reference instead of being invented (curators' rule: **vault first**). The captures are in IdeaVault: `sites/s005-daddyyankee/` and `sites/s006-chandebootcamp/`.

| Moment | How | Reference |
|---|---|---|
| Smooth scroll under everything | Lenis `lerp 0.1` on the GSAP ticker; parallax rides on it | daddyyankee.com |
| Text entering | each line (or letter) rises out of a clip mask: `yPercent 110 → 0`, **1.8 s `power3.out`**, stagger **0.12 s** lines / **0.03 s** letters, starts when the top reaches 75% of the screen | daddyyankee.com `app.js` (split defaults) |
| Text swapping | the old text exits to −140%, 0.6 s `power3.inOut` (the "overextension") | daddyyankee.com era swap |
| Image reveal | clip from the bottom, **1.25 s**, ease `cubic-bezier(.625,.05,0,1)` (registered as `chande`) | chandebootcamp.com entrance |
| Title → navbar | the big "Mind & Behaviour" behind the doctor glides and shrinks into the top-left as you scroll; `mix-blend-mode: difference` keeps it readable over anything | Chande's loading bar → header; santalarch's difference header |
| Intro paragraph | **dither fill**: text sits at 12% and fills to navy line by line with a dithered teal lead (Bayer 8×8, 4 px cells, bands 18% of the line, from 95% to 45% of the screen). It uses a `lighten` blend layer that slides, so the text is never redrawn | chandebootcamp.com `chande-titlefx` |
| Background | one dot field (canvas) that ripples like water: drops send rings out, with slow noise; a tap drops a new one | ours (the curators' "ripple drop as a sine wave in z") |
| Photo | WebGL: palette grade (shadows to deep blue, highlights to paper), 45° print dot screen, grain. Nothing holographic. | ours |

Curators' preferred v3 settings (2026-12-31), to become the defaults:
`grid 6.5, speed 315, wave 97, width 300, decay 7.2, fieldPar .63, minLoad .8, textDur 2.65, imgDur .3, dockEnd .71, backTop 4.5, backFit .89`

## Design rules for this site
- **Palette = the original logo** (`assets/img/logo/logo.png`): navy `#081339`, deep blue `#0f2d4f`, teal `#0d758f`, light teal `#0e95ad`. Leaf green and sun yellow are **accents only**. Nothing escapes the palette.
- **The grid is the rule.** Change happens through the dot field; dots for motion, grain and print screen for photos. No smooth swipes or colour fades as the style.
- **Everything is layered; everything has parallax.** The layer order is field → back title → photo → front text. Overlap is intentional (the title sits behind his head).
- **Contrast by ground.** Text on the light ground is darker; text over the dark coat is lighter.
- **Nothing snaps.** Every change, including blend modes, eases in with the movement.
- **The dot field never ends.** It runs under the whole page, and each fold has its own motion (drops in the hero, a noisy sine in About…).
- **Tactile controls in the flow.** Nothing is stuck frontmost except the nav.
- Clean, serene, with a "wow". Normal people from Bihar use it on phones: plain words, not narrative-heavy.

## Next (agreed 2026-12-31)
1. **Hero polish.** Lava zone around the doctor: thicker liquid, so ripples slow and stretch there; denser dots; a glow in lighter palette shades, leaf and yellow.
   - The portrait builds in through a dotted wave front, v2-style, but with v3 timing.
   - The title comes first; the name and credentials follow about 0.5 s later.
   - The navbar title crossfades into the difference blend over the move (no snap). The field stays behind the back title.
   - The name becomes a light tint of the navy, and the subtitle reads "MBBS · MD (Psy) · DPM".
2. **Scroll into the next fold.**
   - The hero doesn't leave: the portrait shrinks to the left (80% of the left half) inside a viscous, glowing, denser rounded-square frame of field dots.
   - It sinks slightly in z while the name and credentials lift slightly forward (santalarch's centre split, s004-e04).
   - It sticks on the left while "Calm, private care / for the mind." rises from below, centred, and slides right line by line beside the frame.
   - The field changes to a calm noisy sine wave for this fold.

## Old-site facts to fix later
PIN code is 800020 (the old site says 80020). The HealthPlix helpline link dials the clinic. The support mailto opens the clinic's own email. Testimonial names show "�". The social links go to `#`. There are no clinic hours anywhere. Hours, WhatsApp and Facebook are to be confirmed with the clinic.
