# Revamp lab: Mind and Behaviour Clinic

*Shri Gurudev Kripahi Kevalam.*

This folder is where the clinic site's new design is worked out, one fold at a time. Phone first, then desktop. The old site (the Colorlib "Medical Center" template in the repo root) stays untouched until the new folds are approved. Branch: `revamp`.

The design language and the effects come from the curators' effects library, **IdeaVault** (`../../../../IdeaVault`, repo `MedantSharan/UIVault`). Its `docs/DESIGN-PHILOSOPHY.md` holds the curators' generic taste. **This site's own rules are in [../DESIGN.md](../DESIGN.md) and its to-do list is in [../TODO.md](../TODO.md).** Read both first.

## Run it
From the repo root, serve the folder statically. We use IdeaVault's server on port 5174:
```
node ../../../IdeaVault/tools/serve.mjs 5174
```
Then open http://localhost:5174/lab/hero4.html (the current hero; edited in place from now on, git keeps the history).

Every lab page has a ⚙ panel. **copy link** puts the current settings into a `?p=` URL; that is how the curators send back the values they like.

## Files
| File | What it is | Verdict |
|---|---|---|
| `logo.html`, `logo-dots.json`, `tools/logo-dots.mjs` | the curators' dither logo (`assets/img/logo/logo_dither.png`) turned into data (658 dots) and a modifiable SVG playground | kept as data; **the logo is no longer in the navbar** |
| `hero.html` + `hero.js` (v1) | one-grid preloader (sine wave → logo cells → portrait cells), dither text, bottom sheets | "quite bad": first two grids, then the dither looked cheap |
| `hero2.html` + `hero2.js` (v2) | holographic card shader, orbit clouds, slot reels, 3D parallax scene | rejected: holographic "drama", static splatter dots, green clouds, a home-made slot machine (lines above letters, words breaking) |
| `hero3.html` + `hero3.js` (v3) | measured motion: masked text rises, ripple field, title → navbar | "very good direction"; the base v4 grew from |
| `hero4.html` + `hero4.js` (v4) | **current hero**: dither-logo preloader, v2 pixelation reveal, 3D split into an ID card | "Ooof very nice"; see below |
| `glassmenu.js` (+ bench `menu.html`, `menu.js`) | **the navbar and glass menu, shared by every page** (2027-01-02): frosted strip, quynh.moe icon and timings, tint from the button, dither-stream edge. Its ⚙ group is "menu" | in hero4; curators tuning |
| `about.html` + `about.js` | **About page** (2027-01-02): hero composed as home (back "Dr. Manish" · photo through the dither · front "Kumar"), daddyyankee year counter (years are placeholders), fellowships, videos (tap to play), blurred testimonials, profiles | scaffold; curators reviewing |
| `field.js`, `dither.js` | the home field and the home photo shader (from hero4), shared by the other pages. Keep them in step with hero4 | shared |
| `transition.js` | **page transitions**: full-screen dither dissolve out (the preloader dissolve), logo + menu fade; the next page lands its hero. Home skips its preloader when arrived at this way | first pass |
| `dots.js` | the field's dots drawn **batched by colour** (one fill per colour, not per dot): the field went from ~100% of the CPU to ~10%. Any new dotted canvas should draw through it | shared |
| `tools/logo-mono.mjs` | the affiliation logos (`assets/img/affiliations/src/`) turned into one-colour masks (white ink, 160 px tall) for the ending's logo lane; the page tints them. New logo: drop it in `src`, add a line, run it | shared |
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

## v4: what it does (2026-12-31)
| Moment | How | Source |
|---|---|---|
| Preloader | counter (time-based, 2.4 s) + the dither logo drawn **in the field's own dots**, monochrome, same colour as the field: only the dot size draws the shape. It sits still at the ripple's epicentre, where his head will be | v2 (`logo-dots.json`) |
| Hero build | his photo pixelates **in place** on the field's grid: dots appear in Bayer order, resolution refines 6.5 → 3.25 → 1.6 → .8 px → photo, duo tint → graded. The logo dissolves in the same order as he builds | v2 `dots()` shader, v3 timing |
| Text | title, then name and credentials .5 s later; every letter rises from its own mask, 2.65 s `power3.out`, .03 s stagger. Text waits until .1 s before the photo is built | daddyyankee |
| Field | v3's analytic ripple drops. Once he is built, a lava zone eases in round him (ripples damp, slow swell, denser dots, pale glow). In About the drops crossfade into a noisy sine. From .4 screens the card weighs on the field: wide rings from its edges, bigger and more accented dots | ours |
| Camera | v2's 3D: idle drift + mouse + sideways drag + phone tilt, eased .07 | v2 |
| Title → navbar | as v3; the navy copy fades while the difference copy's tint ramps up from black, so the sum stays navy (no green, no snap) | ours |
| Scroll split | a full-screen copy of the page peels to the left and becomes an ID card turned in depth (right edge back), he stays big inside it. The name plate sits ahead in z. Timings in screens of scroll: card in .06, blue .25 → .35, shine/grain .3 → .42, banner lanes slide in from the sides .3 → .46 | santalarch centre split, our sketch |
| ID card | matte: palette holographic foil, paper grain tile, 5-layer shadow, 3 s float, a slow 4-lane "MIND & BEHAVIOUR" banner. The photo gets matte grain, a sheen and a glare. Parallax inside: the card's back drifts against him | Uiverse "Holographic ticket" (dexter-st, MIT) adapted; glare as a soft hot spot: simeydotme/pokemon-cards-css |
| Name plate | glossy and calm: dark palette foil, soft overlay glare, grain; the name's grain crossfades in with the card | same |
| About lines | rise centred, slide into the column beside the card, and fill letter by letter (opacity .16 → 1, no dither) between 80% and 50% of the screen. Body text bold with a paper halo so the dots don't eat it | our sketch |

The ⚙ panel has every number, and a live scroll readout (bottom-left) so the curators can say "at .3 screens do X".

## Design rules
They are in [../DESIGN.md](../DESIGN.md).

## Fold 2 and the start of Fold 3, as built (2026-12-31, v4)
Fold order: **1 hero** (done) → **2 About / trust** (done) → **3 What we treat** (ring built; art, sheets and copy open) → **4 Clinic gallery** (not started).

Every number below is a ⚙ panel param, **in screens of scroll** (1 screen = one viewport height), and the HUD (bottom-left) shows the live scroll position, so "at 1.65 screens do X" maps directly onto a param.

### Fold 2: About lines (trust)
- **Content:** "Calm," / "private care" / "for the mind." (teal), then four trust lines, all taken from the old site's own pages:
  - "25+ years in Patna."
  - "MD Psychiatry, CIP Ranchi."
  - "Senior Consultant, Paras HMRI."
  - "Psychologist, lab and pharmacy, under one roof."

  Note that the old site says both "25+ years" and "over two decades": confirm with the clinic.
- **Entry:** each line is a paused GSAP timeline (letters rise from roomy masks, then the letter-by-letter opacity fill), **scrubbed by scroll** with `tl.progress()`.
  - It is never autoplayed, so it runs fast when you scroll fast and backwards when you scroll back.
  - Timing: first line at `aboutAt .72`, each next line `aboutGap .05` later, entry length `aboutIn .16`.
- **Hold and exit:** each line holds at least `aboutHold .15`, then leaves with the entry reversed (`aboutOut .12`), last line first, finishing by `aboutExit 1.35`.
- **Shape:** the block is foreshortened like the card but mirrored (the card's right edge goes back, the text's left edge goes back), so the two turn inward like an open book. Parallax `aboutPar .08`.
- **Readability:** the body lines are 700 weight with a paper-coloured halo (text-shadow), so the dots don't eat them.
- **Before the preloader:** the block is `visibility:hidden` until JS has set its start state, so no text shows early.

### The turnover: the card is a deck, thrown into a ring
- **Start:** at `turnAt 1.62` the ID card turns over (ease `turn`, a fast flick then a slow-motion glide, over `turnLen 1.1`). Its back is a navy foil with the ice dither logo and "MIND & BEHAVIOUR".
- **The deck was always there.** Ten cards sit stacked *behind* the ID card from the start, backs to the viewer, hidden by it, so as the card turns they are already there: nothing spawns.
- **The throw** (3DStackMotion's trail): the cards leave one after another (`turnLag .04`) with a spin (`turnSpin -360`) and a lift (`turnLift 240`), and float straight into a ring, as if the deck were thrown.
- **The ring (3DCarousel), seen from outside:**
  - its centre is away from us, so we see one cross-section of a circular fan
  - width `ringW .6`, radius `ringR 1.8` card widths, tilt `ringTilt 9°`
  - the front card bobs gently
- **Spin:** it starts turning slowly at `spinAt 2.4` (`spinStart .2` of full speed), then accelerates to a cruise of one turn per `ringSpin 40` s. Scrolling back above 2.4 eases the ring home.
- **Browsing:** swipe **sideways** (`ringDrag .22`), and it snaps to the nearest card (0.9 s `power3.out`). Swiping *up* will lead to the gallery (fold 4).
- **Hand-off:** the real ID-card layers follow card 0's pose, with backfaces hidden and the layers hidden past 180°, so the photo never shows through the back.
- **Pinning:** the fold stays pinned for `fanHold 1` screen after the ring has formed.
- **Cards:** same skin family as the ID card.
  - Front: ice holo, number, title, one line, placeholder art.
  - Back: navy foil + logo.
  - Ten draft conditions drawn from the old site's services wording: Depression & Anxiety, Addiction, Sleep, Headaches & Migraines, Memory & Dementia, Schizophrenia, OCD, Children & Teens, Epilepsy, Sexual Health. **These are drafts for the curators to sign off.**

### References used (open these, copy their numbers)
- Codrops **3DStackMotion**, effect 1: the twist and trail (rotationZ ≈ −220, rotationY −30, z travel, stagger .005, scrub ≈ 1.5 screens).
- Codrops **3DCarousel**: `rotateY(angle) translateZ(radius)`, scrubbed `sine.inOut`, drag spin. Also the base for fold 4.
- Uiverse "Holographic ticket" by dexter-st (MIT; credit kept in `hero4.html`); simeydotme/pokemon-cards-css for the glare.

### Open
See [../TODO.md](../TODO.md).

## Done from the 2026-12-31 plan (now in v4)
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

## Old-site facts
See [../TODO.md](../TODO.md) (the Facts table).
