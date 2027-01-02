# DESIGN: Mind and Behaviour Clinic

*Shri Gurudev Kripahi Kevalam.*

This site's own design rules and the curators' taste as it shows on this project. The generic design philosophy lives in IdeaVault (`docs/DESIGN-PHILOSOPHY.md`); this file holds what is specific to this site. The to-do list is in [TODO.md](TODO.md), and how the lab runs and what each fold does is in [lab/README.md](lab/README.md).

Update this file whenever the curators settle something about this site.

## Who it's for
- Normal people from Bihar, on phones. Use plain words; don't lean on narrative.
- Clean and serene, with a "wow".
- **Always "Dr." before his name:** "Dr. Manish Kumar", everywhere.

## The one split: content is dither, UI is glass
- **Content** (photos, art, the field, maps, video) is made of **dots**: the dot field, print screens, dither reveals.
- **UI and HUD** (nav, menu, buttons, tickets, overlays) are **light, frosty glass**.
- The glass must be lightweight. Make the frost from the field's own dots rather than `backdrop-filter`, which is heavy on phones.
  - *Update 2027-01-02:* the curators chose plain frosted glass: a real blur (`backdrop-filter`, about 10 px) with a light ice tint. It is measured on a real phone in the smoothness pass.
- **The logo is the "Mind & Behaviour" title text** that docks top-left in the navbar, not the round image logo (curators, 2027-01-02). It sits on the frosted strip, sharp.
- **The navbar is a full-width strip of colourless frost.** It is invisible on the empty background and hazy wherever something passes under it. The menu button is top-right. The menu is `lab/glassmenu.js`, shared by every page.
- **The dither motif in UI:** panels such as the menu end in a row of big overlapping circles, never a straight edge, with circles streaming out of it in step, shrinking as they go.

## Palette and type
- **The palette comes from the original logo** (`assets/img/logo/logo.png`) and is fixed:
  - bg `#f1f0eb`, navy `#081339`, deep blue `#0f2d4f`, teal `#0d758f`, light teal `#0e95ad`, pale `#93c9d3`, ice `#cbf4f9`
  - leaf `#769747` and sun `#e6b818` are **accents only**
  - no new colours unless the curators say so
  - if unsure, go monochrome in the field's own colour
- **Type:**
  - titles in Anton
  - body in Satoshi, **17px bold with a paper halo** on the dotted ground (smaller or lighter is unreadable, so don't shrink it)
  - the name in Archivo
- **Hierarchy:** the title leads clearly. Keep body text readable, and fix hierarchy elsewhere, such as the title's size or how its lines break.

## Motion
- **Every animation starts fast and eases out** to a slow settle (the `land` ease, expo-style). Big moves get a fast flick, then a slow-motion glide (the `turn` ease).
- **Motion that follows scroll is scrubbed,** never autoplayed after a trigger, and its timings are measured **in screens of scroll**, shown on the live HUD. Only idle life runs on time: float, drift, ripples, the ring's cruise.
- **Interactions that aren't scroll** (opening a card in focus) are time-based transitions. Closing mirrors opening.
- **Nothing snaps and nothing pops.** Every change, including blend modes, eases in with the movement. Cards that enter should slide in from their own side rather than fade in.
- **Continuity:**
  - things exist before they're revealed (the deck sits behind the card)
  - one object becomes the next
  - after a detour, you come back where you were: the card you were looking at in focus is the one facing you in the ring
- **Texture comes with the change:** grain, gloss and foil crossfade in with the card, never before.
- **Smoothness is non-negotiable:** not even slight lag. If something is heavy, scrap it for a lightweight version that's just as smooth. Move things by transform and opacity; layers that move shouldn't repaint.

## Composition
- **Layers and parallax everywhere.** The layer order is field → back title → photo → front text. Overlap is intentional (the title sits behind his head).
- **The dot field never ends.** It runs under the whole page, and each fold has its own motion (drops in the hero, a noisy sine in About…).
- **Contrast by ground:** darker text on light ground, lighter text over the dark coat.
- **Pairs in 3D face the middle line:** a card on one side and text on the other are turned by the same angle, mirrored, so they're equally foreshortened and both point at the middle of the screen.
- **Don't leave a dead column in the middle,** where the eye wants to rest. Nothing may overlap (card, plate and text). If something is too wide, shrink the thing that repeats: the name appears several times in a fold, so the plate's letters can be small.
- **Tactile controls live in the flow.** Nothing is stuck frontmost except the nav.

## Cards
- **Matte card, calm glossy plate.** A strong foil reads as "disco", and sliding stripes read as artificial.
- The foil **moves with the card's own turn** (by transform, so it glides). There's no sheen on the card fronts.
- Cards have real thickness: silver edges whose bright spot follows the turn.
- **Picture crops follow the subject:** in focus, a picture whose subject is low in the frame (Children & Teens) shows its bottom, not the sky.
- Lists of cards loop: after 10 comes 01.

## Embeds and media
- **No live heavy embeds on page load.**
  - Maps are drawn by us: dotted, in perspective, with OSM credited. A glass button opens Google Maps.
  - Videos are short muted clips we host ourselves, playing in view; a tap loads YouTube.
- Photos arrive through the dither.

## How the curators direct (this project)
- **"Quick fix"** means change just that, now, and reply briefly. **"Discuss"** means say back what you understood and wait.
- They speak in **screens of scroll** and read the HUD, so keep it on and expose new boundaries as ⚙ params. The ⚙ panel shows only the groups still being worked on.
- **Sketches are specs:** read every stroke. When the words and the sketch disagree, ask.
- **Vault first:** copy a measured reference's technique *and its timing* before inventing one.
- **The curators are the eyes:** no Playwright or screenshots unless they ask; they look and iterate. A JS error check (`node tools/check.mjs <url>` in IdeaVault) after changes is fine.
- **Keep what they liked** when fixing something else.
- Edit `lab/hero4.*` in place; git keeps the history.

## Pitfalls in this code
- **Hide text until its start state is set,** or it flashes before the preloader.
- **3D layers:**
  - check `z-index` and `perspective` per stage, and set `backface-visibility`
  - **opacity below 1 on a `preserve-3d` element flattens it,** so fade its faces (the `--op` variable), not the card
- **Never put a `//` comment mid-statement on a one-line statement.** It once swallowed code and blew the name up to 718 px.
- **Blend modes:** never fade a plain copy against a `difference` copy unevenly (it turned green). Ramp the tint instead.
