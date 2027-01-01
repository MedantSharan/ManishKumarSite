# Revamp lab: Mind and Behaviour Clinic

*Shri Gurudev Kripahi Kevalam.*

This folder is where the clinic site's new design is worked out, one fold at a time. Phone first, then desktop. The old site (the Colorlib "Medical Center" template in the repo root) stays untouched until the new folds are approved. Branch: `revamp`.

The design language and the effects come from the curators' effects library, **IdeaVault** (`../../../../IdeaVault`, repo `MedantSharan/UIVault`). Its `CLAUDE.md`, `docs/DESIGN-PHILOSOPHY.md` and `docs/COLLABORATION.md` hold the rules and the curators' taste. Read them first.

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

## Design rules for this site
- **Palette = the original logo** (`assets/img/logo/logo.png`): bg `#f1f0eb`, navy `#081339`, deep blue `#0f2d4f`, teal `#0d758f`, light teal `#0e95ad`, pale `#93c9d3`, ice `#cbf4f9`. Leaf `#769747` and sun `#e6b818` are **accents only**. Nothing escapes the palette, and it is fixed: no new colours unless the curators say so.
- **The grid is the rule.** Change happens through the dot field; dots for motion, grain and print screen for photos. No smooth swipes or colour fades as the style.
- **Everything is layered; everything has parallax.** The layer order is field → back title → photo → front text. Overlap is intentional (the title sits behind his head).
- **Contrast by ground.** Text on the light ground is darker; text over the dark coat is lighter.
- **Nothing snaps.** Every change, including blend modes, eases in with the movement.
- **The dot field never ends.** It runs under the whole page, and each fold has its own motion (drops in the hero, a noisy sine in About…).
- **Tactile controls in the flow.** Nothing is stuck frontmost except the nav.
- Clean, serene, with a "wow". Normal people from Bihar use it on phones: plain words, not narrative-heavy.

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
1. **Card art: done (2027-01-01).** The curators' ten images (`assets/img/conditions/`) are drawn as a breathing dot screen (⚙ "card art").
2. **Tap a card (focus), first version built (2027-01-01):** the card comes to you and its dots clear into the photo; swipe sideways through all ten; swipe down or tap outside to close (the mirror). No buttons yet; proof copy per condition still to come.
   - **To do:** the grey dots under the open card vanish on the dither background. Make them very rounded squares (not circles), give them a slight outline, and adjust the colour so they read.
3. **Copy: signed off (2027-01-01):** the ten conditions and "25+ years" are fine.
4. **Fold 4, clinic gallery:** a 3DCarousel ring, one ring, every card different, reached by scrolling up out of the treat ring.
5. **Where the ring settles** (open question D): judge once the art is in.
6. **Desktop layout** (everything so far is phone-first).

## Lessons for whoever picks this up next
**How the curators direct**
- **Quick fix** means: change just that, now, and reply briefly. **Discuss** means: say back what you understood and wait.
- They speak in **screens of scroll** and read the HUD, so keep it on and expose new boundaries as params.
- **Sketches are specs:** read every stroke. When the words and the sketch disagree, ask.
- **Edit `hero4.*` in place;** git keeps the history.

**Their taste on this site**
- **All motion that follows scroll is scrubbed.** Only idle life (float, drift, ripples, ring cruise) runs on time.
- **Big moves:** a fast flick, then a slow-motion glide.
- **Continuity:** things exist before they're revealed (the deck behind the card), and one object becomes the next.
- **Texture comes with the change:** grain, gloss and foil crossfade in with the card, never before.
- **The palette is fixed.** If unsure, go monochrome in the field's own colour. The preloader logo is exactly that: dots the same colour as the field, only their size draws the shape, sitting still at the ripple's epicentre, with no pulse and no extra colour.
- **Matte card, calm glossy plate.** Glare is a soft hot spot following the tilt; sliding stripes read as artificial, strong foil as "disco".
- **Keep what they liked** when fixing something else (v2's camera and logo were lost once and missed).

**Pitfalls in this code**
- **Hide text until its start state is set,** or it flashes before the preloader.
- **3D layers:** check `z-index` and `perspective` per stage and set `backface-visibility`. The deck layer sits under the card but above the field because of DOM order.
- **No `//` comments inside one-line loops** (it once swallowed code). Run `node tools/check.mjs <url>` (in IdeaVault) after every change, for JS errors only. The curators do the visual checks.
- **Blend modes:** never fade a plain copy against a `difference` copy unevenly (it turned green). Ramp the tint instead.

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

## Old-site facts to fix later
PIN code is 800020 (the old site says 80020). The HealthPlix helpline link dials the clinic. The support mailto opens the clinic's own email. Testimonial names show "�". The social links go to `#`. There are no clinic hours anywhere. Hours, WhatsApp and Facebook are to be confirmed with the clinic.
