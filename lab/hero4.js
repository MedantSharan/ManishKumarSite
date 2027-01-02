// Hero v4 (edited in place from now on; git keeps the history).
//   Field:   v3's analytic ripple drops (smooth, liked) + a lava zone around him: ripples damp, slow lava swell, denser dots,
//            lighter palette shades + a soft glow. The zone only blends amplitude/colour (no time warp, so nothing tears).
//            In the About fold the drops crossfade into a noisy sine swell.
//   Photo:   v2's pixelation in place: dots appear on the field's grid in Bayer order, then the resolution refines
//            (6.5 → 3.25 → 1.6 → .8 → photo), duo tint (pale/teal/navy) → graded photo. v3 timing.
//   Text:    title first (daddyyankee masked rise 2.65 s power3.out), name + credentials .5 s later.
//   Scroll:  v2's 3D: the photo becomes a card on the left, turned in depth (right edge back) with a soft shadow;
//            the name plate sits ahead in z at its bottom-right. About lines rise centred, slide into the right
//            column beside the card, and fill letter by letter (opacity crossfade) as they pass the middle.
// PALETTE (logo.png): bg #f1f0eb · navy #081339 · deep #0f2d4f · teal #0d758f · teal2 #0e95ad · pale #93c9d3 · ice #cbf4f9
//                     accents: leaf #769747 · sun #e6b818. Nothing else.
import Lenis from './vendor/lenis.mjs';
import { live, panel, clamp, mix, smooth, hex, tone3 } from './lab.js';
import { MENU_S, glassMenu } from './glassmenu.js';   // the navbar + glass menu, shared by every page
import { TR_S, initTransitions, arrived, TR, NEUTRAL, settleField, ditherTiles, DSTEPS } from './transition.js';
import { dotPut, dotFlush, DOTS } from './dots.js';   // the field's dots, batched by colour (one fill per colour, not per dot)   // page transitions, shared
// the field runs on wall time (as field.js on the other pages), so its drift carries on unbroken across a transition
const CLK = (Date.now() % 1e7) / 1000 - performance.now() / 1000;

const gsap = window.gsap; gsap.registerPlugin(window.CustomEase);
CustomEase.create('chande', 'M0,0 C0.625,0.05 0,1 1,1');
CustomEase.create('land', 'M0,0 C0.19,1 0.22,1 1,1');      // expo-style ease out (.19,1,.22,1): quick to leave, long slow settle
// the turnover: a fast flick, then a long slow-motion glide that eases to rest
CustomEase.create('turn', 'M0,0 C0.07,0.5 0.16,0.66 0.4,0.74 0.62,0.81 0.8,0.98 1,1');
const turnE = gsap.parseEase('turn'), fanE = gsap.parseEase('power3.inOut');

const S = {
  grid:      { v: 6.5, min: 4, max: 24, step: .5, g: 'ripple field', h: 'px between dots' },
  dot:       { v: 1.1, min: .3, max: 4, step: .05, g: 'ripple field', h: 'resting dot radius' },
  alpha:     { v: .34, min: .02, max: 1, g: 'ripple field', h: 'dot strength while loading' },
  restAlpha: { v: .22, min: 0, max: 1, g: 'ripple field', h: 'dot strength at rest' },
  speed:     { v: 315, min: 40, max: 800, step: 5, g: 'ripple field', h: 'px/s the rings travel' },
  wave:      { v: 97, min: 16, max: 240, step: 1, g: 'ripple field', h: 'px between rings' },
  width:     { v: 300, min: 20, max: 500, step: 5, g: 'ripple field', h: 'px: how many rings in one drop' },
  decay:     { v: 7.2, min: .3, max: 10, step: .1, g: 'ripple field', h: 's for a drop to calm' },
  noise:     { v: .22, min: 0, max: 1, g: 'ripple field', h: 'slow drifting noise' },
  swell:     { v: 1.5, min: 0, max: 4, g: 'ripple field', h: 'crests grow the dots' },
  lift:      { v: 3, min: 0, max: 12, step: .5, g: 'ripple field', h: 'px crests rise' },
  idleEvery: { v: 4.5, min: 1, max: 20, step: .5, g: 'ripple field', h: 's between quiet drops' },
  tapDrop:   { v: .9, min: 0, max: 2, g: 'ripple field', h: 'tap = a drop' },
  fieldPar:  { v: .63, min: 0, max: 1, g: 'ripple field', h: 'field scroll speed (parallax)' },

  lava:      { v: .85, min: 0, max: 1, g: 'lava zone', h: 'how strongly the zone around him takes over' },
  lavaSpeed: { v: .35, min: .05, max: 1.5, g: 'lava zone', h: 'lava swell speed' },
  lavaDense: { v: 1, min: 0, max: 1, g: 'lava zone', h: 'extra dots in the zone (0 = off)' },
  lavaAlpha: { v: .6, min: .1, max: 1, g: 'lava zone' },
  glow:      { v: .55, min: 0, max: 1, g: 'lava zone', h: 'soft pale glow under the zone' },
  aboutAt:   { v: .72, min: 0, max: 2, step: .01, g: 'about fold', h: 'screens of scroll: the first About line rises' },
  aboutGap:  { v: .05, min: 0, max: .3, step: .005, g: 'about fold', h: 'screens of scroll between lines' },
  aboutExit: { v: 1.35, min: .5, max: 3, step: .01, g: 'about fold', h: 'screens of scroll: the text leaves (entry reversed)' },
  aboutIn:   { v: .16, min: .02, max: 1, step: .01, g: 'about fold', h: 'screens of scroll one line takes to rise and fill' },
  aboutOut:  { v: .12, min: .02, max: 1, step: .01, g: 'about fold', h: 'screens of scroll one line takes to leave' },
  aboutHold: { v: .15, min: 0, max: 1, step: .01, g: 'about fold', h: 'screens the last line stays before the text leaves (at least)' },
  aboutPar:  { v: .08, min: 0, max: .5, g: 'about fold', h: 'parallax drift of the block' },
  turnAt:    { v: 1.62, min: .5, max: 4, step: .01, g: 'deck', h: 'screens of scroll: the card starts turning over (after the text has left)' },
  turnLen:   { v: 1.1, min: .1, max: 3, step: .01, g: 'deck', h: 'screens the turnover takes (fast, then slow motion)' },
  turnLag:   { v: .04, min: 0, max: .1, step: .001, g: 'deck', h: 'screens each deck card trails the one in front' },
  turnSpin:  { v: -360, min: -720, max: 360, step: 10, g: 'deck', h: 'deg the deck spins on its face (3DStackMotion twists ~ -220)' },
  turnLift:  { v: 240, min: 0, max: 600, g: 'deck', h: 'px the deck swings toward you mid-turn' },
  ringW:     { v: .5, min: .3, max: .9, g: 'deck', h: 'front card width, share of the screen' },
  ringR:     { v: 1.8, min: 1, max: 4, step: .05, g: 'deck', h: 'ring radius, in front-card widths' },
  ringTilt:  { v: 9, min: 0, max: 30, step: .5, g: 'deck', h: 'deg we look down on the ring (far cards peek over the top)' },
  spinAt:    { v: 2.4, min: 1, max: 5, step: .01, g: 'deck', h: 'screens of scroll: the ring starts turning (cards still floating in)' },
  spinStart: { v: .2, min: 0, max: 1, step: .01, g: 'deck', h: 'its starting speed, share of the cruise' },
  ringSpin:  { v: 40, min: 10, max: 300, step: 5, g: 'deck', h: 's for one slow turn on its own' },
  ringDrag:  { v: .22, min: .05, max: 1, step: .01, g: 'deck', h: 'deg the ring turns per px of sideways swipe' },
  fanHold:   { v: .42, min: 0, max: 4, step: .01, g: 'deck', h: 'screens the ring stays before the gallery starts (.42: it starts at 3.50 screens of scroll)' },
  // Fold 4 gallery. Every "screens" value is counted from the end of the ring's hold (HUD: gallery +x.xx)
  galExpand: { v: 1.2, min: .3, max: 3, step: .05, g: 'gallery', h: 'screens: the ring spins faster and opens out until only the front card is left' },
  galSpin:   { v: 108, min: 0, max: 360, step: 6, g: 'gallery', h: 'deg of extra spin (36 = one more card passes)' },
  galR:      { v: 6, min: 1, max: 12, step: .1, g: 'gallery', h: 'ring radius at the end, times its normal radius' },
  galTextAt: { v: .75, min: 0, max: 3, step: .01, g: 'gallery', h: 'screens: "Gallery" starts rising at the bottom' },
  galTextIn: { v: .45, min: .05, max: 1.5, step: .01, g: 'gallery', h: 'screens the letters take to rise' },
  galTextY:  { v: .86, min: .5, max: .97, step: .01, g: 'gallery', h: 'where it rises: share of the screen height' },
  lensBlur:  { v: 5, min: 0, max: 20, step: .5, g: 'gallery', h: 'px: frost inside the "Gallery" letters (the navbar\'s blur)' },
  lensBright:{ v: 1.3, min: 1, max: 2, step: .05, g: 'gallery', h: 'the photo inside the letters: brightness' },
  lensSat:   { v: 1.6, min: 1, max: 3, step: .05, g: 'gallery', h: 'the photo inside the letters: saturation' },
  lensTint:  { v: .18, min: 0, max: .5, step: .01, g: 'gallery', h: 'a faint paper tint inside the letters (reads over flat areas)' },
  lensEdge:  { v: .05, min: 0, max: 1, step: .05, g: 'gallery', h: 'a thin navy edge just inside each letter (keeps the word readable over bright, flat walls)' },
  galTextFit:{ v: .78, min: .3, max: 1.2, step: .01, g: 'gallery', h: 'its width, share of the centre photo' },
  galFlipAt: { v: 1.05, min: 0, max: 3, step: .01, g: 'gallery', h: 'screens: the front card\'s contents start dissolving into clinic1 (the page-transition dots)' },
  galFlipLen:{ v: .8, min: .1, max: 2, step: .01, g: 'gallery', h: 'screens: the dissolve (first 60%), then the photo opens out to the centre (last 50%)' },
  galCenterAt:{ v: 1.55, min: 0, max: 4, step: .01, g: 'gallery', h: 'screens: "Gallery" moves up onto the centre photo' },
  galCenterLen:{ v: .4, min: .05, max: 1.5, step: .01, g: 'gallery' },
  galEnterAt:{ v: .7, min: .1, max: 1, step: .05, g: 'gallery', h: 'the 8 photos around enter (timed, all at once) when the dissolve is this far done' },
  galEnterT: { v: 1.4, min: .3, max: 3, step: .05, g: 'gallery', h: 's they take to glide in from off the screen (land ease)' },
  galHold:   { v: .5, min: 0, max: 4, step: .05, g: 'gallery', h: 'screens the gallery stays before the page moves on' },
  galCellW:  { v: .7, min: .4, max: 1, step: .01, g: 'gallery', h: 'photo width, share of the screen (theirs: 70%)' },
  galCellH:  { v: .6, min: .3, max: 1, step: .01, g: 'gallery', h: 'photo height, share of the screen (theirs: 60%)' },
  galGap:    { v: 32, min: 0, max: 80, step: 1, g: 'gallery', h: 'px between photos (theirs: 2rem)' },
  galRad:    { v: 0, min: 0, max: 30, step: 1, g: 'gallery', h: 'px photo corner radius (0 = sharp)' },
  galPar:    { v: .24, min: 0, max: .26, step: .01, g: 'gallery', h: 'sideways parallax: a photo drifts in its frame as it moves (the photo has 28% spare each side)' },
  galParY:   { v: .12, min: 0, max: .14, step: .01, g: 'gallery', h: 'up/down parallax (16% spare)' },
  galTapT:   { v: 1.2, min: .3, max: 3, step: .05, g: 'gallery', h: 's a tapped photo takes to come to the centre (land ease)' },
  morphLen:  { v: 1.9, min: .6, max: 4, step: .05, g: 'landing', h: 's: dots appear → full-resolution photo (the whole morph)' },
  zoomAt:    { v: .6, min: 0, max: .95, step: .01, g: 'landing', h: 'share of the morph when the zoom + titles start (they all land as it ends)' },
  landLen:   { v: 1.8, min: .4, max: 4, step: .05, g: 'landing', h: 's the zoom + titles take (long slow settle; most of it lands with the photo)' },
  photoFrom: { v: .85, min: .4, max: 1, step: .01, g: 'landing', h: 'his size before the zoom (share of full)' },
  nameFrom:  { v: .8, min: .4, max: 1, step: .01, g: 'landing', h: 'name block size before the zoom (nearest layer: grows most)' },
  backFrom:  { v: .92, min: .4, max: 1, step: .01, g: 'landing', h: 'back title size as it starts sliding down (farthest layer: grows least)' },
  specAt:    { v: 2.2, min: 1, max: 5, step: .01, g: 'deck', h: 'screens of scroll: the "Specializations" title starts rising (as the ring forms)' },
  specGap:   { v: .06, min: 0, max: .3, step: .005, g: 'deck', h: 'screens between its lines' },
  specIn:    { v: .18, min: .02, max: 1, step: .01, g: 'deck', h: 'screens one line takes to rise and fill' },
  specTop:   { v: 11, min: 2, max: 40, step: .5, g: 'deck', h: 'svh: title block from the top of the screen' },
  focLen:    { v: 1.3, min: .3, max: 3, step: .05, g: 'focus', h: 's: a tapped card comes to you (and goes home again); long slow settle' },
  focW:      { v: .74, min: .4, max: .95, step: .01, g: 'focus', h: 'open card width, share of the screen' },
  focY:      { v: .46, min: .3, max: .6, step: .01, g: 'focus', h: 'open card centre, share of the screen height' },
  focGap:    { v: .84, min: .5, max: 1.3, step: .01, g: 'focus', h: 'distance between cards when flipping, share of the screen width' },
  cardThick: { v: 7, min: 0, max: 20, step: .5, g: 'deck', h: 'px thickness of each card (edge slices between its faces)' },
  artCell:   { v: 3.7, min: 1.2, max: 8, step: .1, g: 'card art', h: 'px between dots (smaller = higher resolution)' },
  artBreath: { v: .5, min: 0, max: 1, g: 'card art', h: 'how much the dots swell and shrink as the wave passes' },
  artPeriod: { v: 3, min: 1, max: 12, step: .1, g: 'card art', h: 's for one breath (one wave passing a dot)' },
  artWave:   { v: 1.45, min: .2, max: 3, step: .05, g: 'card art', h: 'wave length, in card-art heights' },
  artWarp:   { v: .35, min: 0, max: 2, step: .05, g: 'card art', h: 'noise bending the wave front (0 = straight lines)' },
  artPhoto:  { v: .36, min: 0, max: 1, g: 'card art', h: 'how much of the photo shows under the dots' },
  artInk:    { v: .45, min: 0, max: 1, g: 'card art', h: 'dot colour: 0 = the photo\'s own colour, 1 = navy' },
  artGrade:  { v: .35, min: 0, max: 1, g: 'card art', h: 'pull the photo toward the palette (deep blue shadows, paper highlights)' },
  artEdge:   { v: .05, min: 0, max: .3, g: 'card art', h: 'dots dissolve toward the window edge' },
  weightFrom:{ v: .4, min: 0, max: 1.5, step: .01, g: 'about fold', h: 'screens of scroll: the card starts weighing on the field' },
  weightTo:  { v: .58, min: 0, max: 1.5, step: .01, g: 'about fold' },
  weightAmp: { v: .7, min: 0, max: 2, g: 'about fold', h: 'height of the wide rings around the card' },
  weightReach:{ v: 150, min: 40, max: 400, step: 5, g: 'about fold', h: 'px the weight reaches from the card edge' },
  sineAmp:   { v: .75, min: 0, max: 2, g: 'about fold', h: 'noisy sine swell height' },
  sineSpeed: { v: .55, min: .05, max: 2, g: 'about fold' },

  logoH:     { v: 170, min: 40, max: 420, step: 2, g: 'preloader', h: 'px logo height (v2: 170)' },
  logoY:     { v: .13, min: 0, max: .6, g: 'preloader', h: 'logo centre, from the top of his figure (head ≈ .13)' },
  logoDy:    { v: 20, min: -200, max: 200, step: 1, g: 'preloader', h: 'px nudge down' },
  logoAlpha: { v: 1, min: .1, max: 1, g: 'preloader', h: 'logo strength (v2: full)' },
  logoFill:  { v: 1.3, min: .5, max: 3, step: .05, g: 'preloader', h: 'logo dot fullness (v2)' },
  logoOut:   { v: 1, min: .3, max: 3, step: .05, g: 'preloader', h: 's the logo dissolves (Bayer order) as he builds' },
  minLoad:   { v: 2.4, min: .4, max: 6, step: .1, g: 'timing', h: 's' },
  textDur:   { v: 2.65, min: .3, max: 4, step: .05, g: 'timing', h: 's masked rise' },
  lineStag:  { v: .12, min: 0, max: .5, step: .01, g: 'timing' },
  charStag:  { v: .03, min: 0, max: .15, step: .005, g: 'timing' },
  imgDur:    { v: 1.5, min: .3, max: 4, step: .05, g: 'timing', h: 's pixelation refine' },
  nameLag:   { v: .5, min: 0, max: 1.5, step: .05, g: 'timing', h: 's name after title' },
  dockEnd:   { v: .71, min: .15, max: 1.2, g: 'timing', h: 'screens of scroll to dock the title' },
  splitEnd:  { v: .75, min: .2, max: 1.5, g: 'timing', h: 'screens of scroll to finish the 3D split' },
  cardIn:    { v: .06, min: 0, max: 1, step: .01, g: 'timing', h: 'screens of scroll: the page-copy card is fully in' },
  skinFrom:  { v: .25, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: the whole card starts crossfading to blue' },
  skinTo:    { v: .35, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: fully blue' },
  shineFrom: { v: .3, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: card gloss + photo sheen/glare/matte grain start' },
  mqFrom:    { v: .3, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: the banner lanes start sliding in from the card sides' },
  mqTo:      { v: .46, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: banner settled' },
  shineTo:   { v: .42, min: 0, max: 1.5, step: .01, g: 'timing', h: 'screens of scroll: fully a card' },
  dotMode:   { v: 'grouped', opts: ['grouped', 'original'], g: 'performance', h: 'field dots: grouped by colour (lighter), or exactly as before 2 Jan (compare the smoothness)' },
  hud:       { v: 'on', opts: ['on', 'off'], g: 'timing', h: 'live scroll numbers (bottom-left)' },

  backTop:   { v: 4.5, min: 0, max: 40, step: .5, g: 'layout', h: 'svh' },
  backFit:   { v: .89, min: .4, max: 1.2, g: 'layout' },
  navPx:     { v: 21, min: 10, max: 30, step: .5, g: 'layout' },
  imgH:      { v: 76, min: 40, max: 100, step: .5, g: 'layout', h: 'svh' },
  nameTop:   { v: 69, min: 30, max: 92, step: .5, g: 'layout', h: 'svh' },
  nameFit:   { v: .84, min: .3, max: 1.2, g: 'layout' },
  cardW:     { v: .5, min: .3, max: .7, g: 'layout', h: 'card width, share of the screen' },
  cardH:     { v: .44, min: .25, max: .7, g: 'layout', h: 'card height, share of the screen' },
  cardTop:   { v: .19, min: .05, max: .4, g: 'layout' },

  parRot:    { v: 3, min: 0, max: 10, step: .1, g: '3D', h: 'deg the camera turns' },
  parX:      { v: 10, min: 0, max: 40, g: '3D', h: 'px' },
  parY:      { v: 7, min: 0, max: 40, g: '3D', h: 'px' },
  idle:      { v: .6, min: 0, max: 1.5, g: '3D', h: 'idle drift' },
  cardRot:   { v: 24, min: 0, max: 35, step: .5, g: '3D', h: 'deg the card turns (right edge back)' },
  depth:     { v: 60, min: 0, max: 200, g: '3D', h: 'px the card goes back / the plate comes forward' },

  grade:     { v: .55, min: 0, max: 1, g: 'photo' },
  sat:       { v: .78, min: 0, max: 1.5, g: 'photo' },
  screen:    { v: .22, min: 0, max: 1, g: 'photo' },
  screenCell:{ v: 3, min: 1.5, max: 10, step: .25, g: 'photo', h: 'px' },
  grain:     { v: .045, min: 0, max: .3, step: .005, g: 'photo' },
  duoC:      { v: 1.4, min: .2, max: 3, g: 'photo', h: 'duo-tone contrast while pixelating' },
};
Object.assign(S, MENU_S, TR_S, {
  // the navbar strip starts clean (the big title sits under it) and frosts up slowly with scroll (curators 2027-01-02)
  navFrostAt:  { v: .35, min: 0, max: 2, step: .01, g: 'menu', h: 'navbar starts to frost at … screens of scroll' },
  navFrostEnd: { v: 1.1, min: .1, max: 3, step: .01, g: 'menu', h: 'navbar fully frosted at … screens' },
});
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BG = hex('#f1f0eb'), NAVY = hex('#081339'), DEEP = hex('#0f2d4f'), TEAL = hex('#0d758f'), TEAL2 = hex('#0e95ad'),
  PALE = hex('#93c9d3'), ICE = hex('#cbf4f9'), LEAF = hex('#769747'), SUN = hex('#e6b818');
const RAMP = [DEEP, NAVY, TEAL, TEAL2, PALE], LRAMP = [TEAL2, PALE, ICE];
const rampInto = (o, R, u) => { const n = R.length - 1, x = clamp(u) * n, i = Math.min(n - 1, x | 0), f = x - i, a = R[i], b = R[i + 1]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; };
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
const io3 = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const f2 = v => v.toFixed(2);
let W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);

// ---------- smooth scroll ----------
const lenis = new Lenis({ lerp: .1 });
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
lenis.stop();
const scrollPos = () => lenis.animatedScroll ?? scrollY;
// arriving from another page: no preloader; the field is already there and he builds straight in (curators 2027-01-02)
const ARR = arrived();
initTransitions({ P, chrome: ['#titleX', '.menu'], scroll: scrollPos, onLeave: () => lenis.stop(), before: () => { if (!MENU.isOpen()) return 0; const d = MENU.closeDur(); MENU.setOpen(false); return d * P.trAfter; } });

// ---------- text ----------
const nameEl = $('name'), subEl = $('sub');
// always "Dr." before his name (curators' rule)
nameEl.innerHTML = 'Dr. Manish Kumar'.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="cm"><span>${c}</span></span>`).join('')}</span>`).join(' ');
const titleEl = $('title'), titleX = $('titleX');
// letters in their own masks (title lines of both copies, and the credentials), so they rise letter by letter
const esc = c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : c;
const splitChars = el => { el.innerHTML = el.textContent.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="cm"><span>${esc(c)}</span></span>`).join('')}</span>`).join(' '); return [...el.querySelectorAll('.cm > span')]; };
const TCH = [titleEl, titleX].map(el => [...el.querySelectorAll('.m > span')].map(splitChars));   // [copy][line] → chars
const tLine = i => [TCH[0][i], TCH[1][i]];
const nameChars = [...nameEl.querySelectorAll('.cm > span')], subLine = subEl.querySelector('.m > span'), subChars = splitChars(subLine);
const preSpans = document.querySelectorAll('#pre .m > span');
gsap.set([...TCH.flat(2), ...nameChars, ...subChars, ...preSpans], { yPercent: 110 });
// the glass menu (glassmenu.js): frosted navbar strip, quynh.moe icon, the dither-stream pane. Scroll is held while it is open.
const MENU = glassMenu({ P, button: $('menu'), current: 'Home', onOpen: () => lenis.stop(), onClose: () => { if (!FOC.on) lenis.start(); } });
const menuDots = MENU.dots; gsap.set(menuDots, { scale: 0 });
nameEl.style.transformOrigin = '50% 0'; subEl.style.transformOrigin = '50% 0';

// About lines (Fold 2): words kept whole, every letter in its own roomy mask. Each line has one paused timeline:
// letters rise from their masks (the title's rise), then fill grey → navy letter by letter. Exit = the same timeline reversed.
const LINES = [...document.querySelectorAll('#ablock .al')].map(mkLine);
const SPEC = [...document.querySelectorAll('#sblock .al')].map(mkLine);   // Fold 3 title: the same entry as the About lines
function mkLine(el, i) {
  el.innerHTML = el.textContent.trim().split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="am"><span class="c">${esc(c)}</span></span>`).join('')}</span>`).join(' ');
  const ch = [...el.querySelectorAll('.c')], head = el.classList.contains('ah');
  gsap.set(ch, { yPercent: 230, opacity: .16 });   // fully below the roomy mask (115% left the tops showing)
  const tl = gsap.timeline({ paused: true })
    .to(ch, { yPercent: 0, duration: P.textDur, ease: 'power3.out', stagger: head ? P.charStag : P.charStag * .5 }, 0)
    .to(ch, { opacity: 1, duration: 1.4, ease: 'power2.inOut', stagger: head ? .05 : .02 }, .35);
  return { el, ch, tl, i, pr: -1 };
}

// ---------- layout ----------
const fig = $('fig'), img = $('doctor'), card = $('card'), port = $('port'), clipEl = $('clip'), cardbg = $('cardbg');
const LANES = [...document.querySelectorAll('#mq .lane')];
// ---------- Fold 3 deck: ten condition cards (lines from the original site, signed off 2027-01-01; art = the curators' images) ----------
const ART_LOW = new Set([7]);   // 08 Children & Teens: keep the child, not the sky, in the open card
const ART = ['01-depression', '02-addiction', '03-sleep', '04-headache', '05-dementia', '06-schizophrenia', '07-ocd', '08-childadolescent', '09-epilepsy', '10-sexualhealth']
  .map(n => `../assets/img/conditions/${n}.png`);
const CONDS = [
  ['Depression & Anxiety', 'Low mood, worry, panic and phobias.'],
  ['Addiction', 'Alcohol, tobacco and drug dependence: de-addiction care.'],
  ['Sleep', 'Insomnia and sleep problems.'],
  ['Headaches & Migraines', 'Chronic headaches, migraines, tension and cluster headaches.'],
  ['Memory & Dementia', "Alzheimer's, memory loss and late-life care."],
  ['Schizophrenia', 'Hallucinations, delusions, disordered thinking.'],
  ['OCD', 'Intrusive thoughts and compulsions.'],
  ['Children & Teens', 'ADHD, autism, behaviour and learning.'],
  ['Epilepsy', 'Seizure disorders and long-term care.'],
  ['Sexual Health', 'Confidential care for sexual concerns.'],
];
const deckLay = $('deckLay');
// the open card's small line (placeholder: true clinic facts only, same on every card, until per-condition copy is signed off)
const PX = 'Diagnosis and care by Dr. Manish Kumar, MD Psychiatry. Counselling, lab and pharmacy under one roof.';
// dither masks for text: 17 steps of a 4×4 Bayer pattern (3 px cells); step k shows the cells whose rank is below k
const BAYER = (() => {
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], c = 3, cv = document.createElement('canvas'); cv.width = cv.height = 4 * c;
  const x = cv.getContext('2d'), out = []; x.fillStyle = '#000';
  for (let k = 0; k <= 16; k++) { x.clearRect(0, 0, 4 * c, 4 * c); for (let i = 0; i < 16; i++) if (B[i] < k) x.fillRect((i % 4) * c, (i >> 2) * c, c, c); out.push(`url(${cv.toDataURL()})`); }
  return out;
})();
const BACK_HTML = `<i class="fc dk-b"><span class="bf"></span><span class="ring"></span><svg class="lg"></svg><span class="bw">MIND &amp; BEHAVIOUR</span><span class="gl"></span><span class="gr"></span></i>`;
const DECK = CONDS.map(([tt, tx], i) => {
  const el = document.createElement('div'); el.className = 'dk';
  el.innerHTML = `<i class="fc dk-f"><span class="hf"></span><span class="hg"></span><span class="art"></span><span class="tt">${tt}</span><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="tx">${tx}</span><span class="px">${PX}</span></i>`   // front grain: baked into the face background (CSS) + the art shader, no live blend layer
    + BACK_HTML;
  el.insertAdjacentHTML('afterbegin', '<b class="sl"></b>'.repeat(4));   // edge slices between the faces: the card's thickness (4 keeps it light)
  deckLay.append(el);
  const art = el.querySelector('.art'), cv = document.createElement('canvas'); art.append(cv);
  const px = el.querySelector('.px'); px.style.webkitMaskImage = px.style.maskImage = BAYER[0];   // hidden until the card opens
  return { el, f: el.querySelector('.dk-f'), b: el.querySelector('.dk-b'), sl: [...el.querySelectorAll('.sl')], art, cv, px, cx: cv.getContext('2d'), ci: i, face: false, hfe: el.querySelector('.hf') };
});                           // DECK[0] = card 01, on top: its back IS the ID card's back; 02–10 sit behind it
DECK.forEach((d, i) => d.el.style.zIndex = 100 - i);
function deckBacks() {        // the dither logo on every card back, monochrome ice
  if (!LG.D) return; const D = LG.D, s = 10;
  const svg = `<svg viewBox="${-s} ${-s} ${(D.cols + 1) * s} ${(D.rows + 1) * s}">` + D.dots.map(d => `<circle cx="${d[0] * s}" cy="${d[1] * s}" r="${(d[2] * s * .5).toFixed(2)}"/>`).join('') + '</svg>';
  deckLay.querySelectorAll('svg.lg').forEach(el => el.outerHTML = svg);
}
// ---------- Fold 4 gallery: the clinic photos, an endless grid (cells keyed by their grid place, never the same photo side by side) ----------
const GIMG = [1, 2, 3, 4, 5, 6].map(n => `../assets/img/gallery/clinic${n}.jpg`);
GIMG.forEach(u => { const im = new Image(); im.src = u; });
const gIdx = (a, b) => (((a * 5 + b * 2) % 6) + 6) % 6;             // (0,0) = clinic1; neighbours across, down and diagonal all differ
const galLay = $('galLay'), galT = $('galT'), galL = $('galL');
const GCELL = [];                                                      // a 5×5 pool around the centre cell, reassigned as the grid pans
for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
  const el = document.createElement('div'); el.className = 'gcell'; el.innerHTML = '<i></i>'; galLay.append(el);
  GCELL.push({ el, in: el.firstChild, pi: di + 2, pj: dj + 2, a: null, b: null, k: '' });   // a frame keeps its grid place (and photo) while it is on screen
}
const galChars = splitChars(galT.querySelector('.m > span'));
gsap.set(galChars, { yPercent: 110 });
const galTL = gsap.timeline({ paused: true }).to(galChars, { yPercent: 0, duration: P.textDur, ease: 'power3.out', stagger: P.charStag });   // the title's rise
const GAL = { at: 9, x: 0, y: 0, tw: null, formed: false, C: null, tap: null, e: 0, want: 0, etw: null, on: null };
// ---------- card art: the curators' images as a breathing, high-resolution dot screen ----------
// One offscreen WebGL2 canvas draws every card that faces us, then copies into that card's own 2D canvas (one GL context for all ten).
// Dots on a fine grid, sized by darkness. Breathing: a slow wave rolls across the image and the dots swell as it passes
// and shrink behind it; slow noise bends the wave front so it never reads as straight lines. Each card has its own phase.
// The photo shows faintly under the dots; toward the window edge the dots shrink away, so there is no hard border.
const AFS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 R, uS, uO; uniform float cell, t, br, under, ink, grade, edge, seed, texK, per, wl, warp, clr;
uniform vec3 cK, cS, cP;
in vec2 v; out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
vec3 gradeC(vec3 c){ float l = lum(c); return clamp(mix(c, mix(cS, cP, smoothstep(.04, .96, l)) * (.62 + .38 * c / max(l, .05)), grade), 0., 1.); }
vec3 img(vec2 p, float lod){ return gradeC(textureLod(T, p / R * uS + uO, lod).rgb); }
float edg(vec2 p){ float d = min(min(p.x, R.x - p.x), min(p.y, R.y - p.y)) / min(R.x, R.y); return smoothstep(0., max(edge, .001), d); }
void main(){
  // clarity (clr 0 → 1, the card comes to you): the dots get finer and calmer, then dissolve into the clear photo
  float cl = smoothstep(0., .75, clr), ce = cell * mix(1., .35, cl);
  vec2 p = v * R, q = floor(p / ce), cc = (q + .5) * ce;
  vec3 c = img(cc, log2(max(1., ce * texK)));
  float l = lum(c);
  vec2 u = cc / R.y;                                                                  // in art heights
  float bend = (vn(u * 2.2 + vec2(t * .07, -t * .05) + seed) - .5) * warp * 4.;        // the wave front, bent by slow noise
  float wv = sin(6.2832 * (dot(u, vec2(.51, .86)) / wl - t / per) + bend + seed);      // rolls diagonally, top-left to bottom-right
  float r = ce * .5 * (.15 + .85 * (1. - l)) * (1. + br * (1. - cl) * wv) * edg(cc);
  r = min(r, ce * .74);
  float m = 1. - smoothstep(r - .6, r + .6, length(p - cc));
  float pa = under * edg(p);
  vec3 dc = mix(c * .82, cK, ink);
  o = vec4(dc * m, m) + vec4(img(p, log2(max(1., texK))) * pa, pa) * (1. - m);
  o = mix(o, vec4(img(p, log2(max(1., texK))), 1.), smoothstep(.45, 1., clr));       // the clear photo
  o.rgb = clamp(o.rgb + (hash(floor(p)) - .5) * .07 * o.a, 0., 1.);                   // fine fixed grain (was a live overlay layer)
}`;
const agl = document.createElement('canvas').getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
let AG = null;
function artInit() {
  if (!agl) { DECK.forEach(d => { d.cv.remove(); d.art.style.backgroundImage = `url(${ART[d.ci]})`; }); return; }   // no WebGL2: the plain photo
  const g = agl, mk = (ty, src) => { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
  const pr = g.createProgram();
  g.attachShader(pr, mk(g.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`));
  g.attachShader(pr, mk(g.FRAGMENT_SHADER, AFS)); g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
  g.useProgram(pr);
  const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const al = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(al); g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
  const U = {}; for (const n of 'T R uS uO cell t br under ink grade edge seed texK per wl warp clr cK cS cP'.split(' ')) U[n] = g.getUniformLocation(pr, n);
  AG = { U, tex: [], sz: [] };
  ART.forEach((src, i) => {
    const im = new Image();
    im.onload = () => {
      const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      AG.tex[i] = tx; AG.sz[i] = [im.naturalWidth, im.naturalHeight];
    };
    im.src = src;
  });
}
const artDpr = () => Math.min(dpr, 1.5);   // the dots are ~3.7 px apart: 1.5× density is plenty, and much lighter than 2×
const AS = { wR: 1, hR: 1, wF: 1, hF: 1, focus: false };
function sizeArt(focus = AS.focus) {   // art canvases match the window's size on screen: ring size, or focus size while a card is open
  AS.focus = focus;
  const a = DECK[0].art, px = (s) => [Math.max(1, Math.round(a.offsetWidth * s * artDpr())), Math.max(1, Math.round(a.offsetHeight * s * artDpr()))];
  [AS.wR, AS.hR] = px(FAN.s); [AS.wF, AS.hF] = px(FOC.s);
  const [w, h] = focus ? [AS.wF, AS.hF] : [AS.wR, AS.hR];
  for (const d of DECK) if (d.cv.width !== w || d.cv.height !== h) { d.cv.width = w; d.cv.height = h; }
  const gw = Math.max(AS.wF, AS.wR), gh = Math.max(AS.hF, AS.hR);      // one GL canvas big enough for either size
  if (agl && (agl.canvas.width !== gw || agl.canvas.height !== gh)) { agl.canvas.width = gw; agl.canvas.height = gh; }
  if (AG) AG.last = -1;       // redraw on the next frame (a resized canvas is blank)
}
function drawArt(t) {
  if (!AG || t - (AG.last ?? -1) < 1 / 30 - .002) return;             // 30 fps is plenty for a 3 s breath
  AG.last = t;
  const g = agl, cv = g.canvas, U = AG.U, v3 = (u, c) => g.uniform3f(u, c[0] / 255, c[1] / 255, c[2] / 255);
  g.activeTexture(g.TEXTURE0); g.uniform1i(U.T, 0);
  g.uniform1f(U.t, reduced ? 0 : t); g.uniform1f(U.br, P.artBreath);
  g.uniform1f(U.per, P.artPeriod); g.uniform1f(U.wl, P.artWave); g.uniform1f(U.warp, P.artWarp);
  g.uniform1f(U.under, P.artPhoto); g.uniform1f(U.ink, P.artInk); g.uniform1f(U.grade, P.artGrade); g.uniform1f(U.edge, P.artEdge);
  v3(U.cK, NAVY); v3(U.cS, DEEP); v3(U.cP, BG);
  for (const d of DECK) {
    const tx = AG.tex[d.ci]; if (!d.face || d.far || !tx) continue;
    const w = d.cv.width, h = d.cv.height;                              // ring or focus size; the dot grid scales with the card
    const [iw, ih] = AG.sz[d.ci], ra = w / h, ia = iw / ih;             // cover-fit the image into the window
    const uS = ia > ra ? [ra / ia, 1] : [1, ia / ra];
    g.viewport(0, 0, w, h); g.uniform2f(U.R, w, h); g.uniform1f(U.cell, P.artCell * artDpr() * w / AS.wR); g.uniform1f(U.clr, d.clr || 0);
    g.bindTexture(g.TEXTURE_2D, tx);
    g.uniform2f(U.uS, uS[0], uS[1]); g.uniform2f(U.uO, (1 - uS[0]) / 2, (1 - uS[1]) / 2);
    g.uniform1f(U.texK, iw * uS[0] / w); g.uniform1f(U.seed, d.ci * 3.7);
    g.enable(g.SCISSOR_TEST); g.scissor(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.SCISSOR_TEST);
    g.drawArrays(g.TRIANGLES, 0, 3);
    d.cx.clearRect(0, 0, w, h); d.cx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);   // GL draws bottom-left
  }
}
artInit();
const aboutLay = $('aboutLay'), ablock = $('ablock'), specLay = $('specLay'), sblock = $('sblock');
const focDots = $('focDots'), FDOTS = CONDS.map(() => focDots.appendChild(document.createElement('i')));   // which card you are on
const nGrainM = $('ngrainM'); let nGrainK = -1;
const pfoil = $('pfoil'), pgloss = $('pgloss'), cardStage = $('cardStage'), hud = $('hud'), gloss = $('gloss'), grainL = $('grainL'), skin = $('skin'), skinIn = $('skinIn'), holo = $('holo');
const nameLay = $('nameLay'), plate = $('plate'), about = $('about'), cue = $('cue');
let FOIL = 0, FAN = {}, T = {}, FR = {}, PL = {}, NM = {}, COL = {}, aboutTop = 0, unstickAt = 1e9;
const LAND = { z: 0 };        // the landing zoom, 0 → 1 (enter())
function layout() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  const r = document.documentElement.style;
  r.setProperty('--imgH', P.imgH); r.setProperty('--nameTop', P.nameTop);
  // title (two identical copies)
  for (const el of [titleEl, titleX]) el.style.fontSize = '100px';
  const F = 100 * W * P.backFit / titleEl.offsetWidth;
  for (const el of [titleEl, titleX]) el.style.fontSize = F + 'px';
  T = { F, x0: (W - titleEl.offsetWidth) / 2, y0: P.backTop / 100 * H, s: P.navPx / F, x1: 16, y1: 14 };
  T.land = -(T.y0 + titleEl.offsetHeight * 1.2 + 40);       // the landing starts the back title fully above the screen
  // name fitted to the width, sub under it
  // the size is fitted on "Manish Kumar" alone, so adding "Dr." widens the line instead of shrinking the letters
  // (only if the full line would not fit the screen does it shrink, just enough to fit)
  nameEl.style.fontSize = '100px';
  const nws = [...nameEl.querySelectorAll('.w')].map(s => s.offsetWidth);
  const nw100 = nws.slice(1).reduce((a, b) => a + b, 0) + 30, nwAll100 = nws.reduce((a, b) => a + b, 0) + 30 * 1.7;
  const nf = Math.min(100 * W * P.nameFit / nw100, 100 * (W - 24) / nwAll100); nameEl.style.fontSize = nf + 'px';
  const nameTopPx = P.nameTop / 100 * H, nameW = nw100 * nf / 100, nameWAll = nwAll100 * nf / 100;
  subEl.style.top = (nameTopPx + nf * 1.12) + 'px';
  subLine.style.display = 'inline-block'; const subW = subLine.offsetWidth, subH = subLine.offsetHeight; subLine.style.display = '';
  // the card (sketch: left, about half the width, upper middle)
  FR = { l: 12, w: W * P.cardW - 8, t: H * P.cardTop, h: H * P.cardH };
  skin.style.setProperty('--mqF', (FR.h * .25).toFixed(1) + 'px');
  const figH = fig.offsetHeight || H * P.imgH / 100;
  FR.k = FR.h * 1.21 / figH;                               // he stays big: head near the card top, bottom cropped by it
  FR.cx = FR.l + FR.w / 2; FR.bot = FR.t + FR.h * .05 + FR.h * 1.21;
  // the name plate: under the card's bottom-right, ahead in z
  // the plate stays within the card's width (slight offset right); the full "Dr. Manish Kumar" is sized to fit it,
  // so it never reaches into the text column (the name appears elsewhere in this fold, it need not be big here)
  const pw = FR.w * .86, ns = (pw - 26) / nameWAll, ss = Math.min(.85, (pw - 26) / Math.max(1, subW));
  const ph = 13 + nf * ns * 1.04 + 5 + subH * ss + 13;
  PL = { l: FR.l + FR.w * .1, t: FR.t + FR.h - 24, w: pw, h: ph };
  PL.cx = PL.l + pw / 2; PL.cy = PL.t + ph / 2;
  Object.assign(plate.style, { left: PL.l + 'px', top: PL.t + 'px', width: pw + 'px', height: ph + 'px' });
  NM = { top: nameTopPx, ns, ss, dx: PL.cx - W / 2, ny: PL.t + 13 - nameTopPx, sy: PL.t + 13 + nf * ns * 1.04 + 5 - (nameTopPx + nf * 1.12) };
  // the column beside the card
  COL = { l: FR.l + FR.w + 20, t: FR.t }; COL.w = W - COL.l - 14;
  Object.assign(ablock.style, { left: COL.l + 'px', top: COL.t + 'px', width: COL.w + 'px', visibility: 'visible' });
  const heads = LINES.filter(L => L.el.classList.contains('ah'));
  if (heads.length) {
    heads.forEach(L => L.el.style.fontSize = '100px');
    const widest = Math.max(...heads.map(L => { const ws = [...L.el.querySelectorAll('.w')]; return ws.reduce((a, w) => a + w.offsetWidth, 0) + (ws.length - 1) * 25; }));
    const hf = Math.min(80, 100 * COL.w / widest * .98); heads.forEach(L => L.el.style.fontSize = hf + 'px');
  }
  // scroll length: About + the turnover + the fan + its hold; the deck lets go after that
  const fanEnd = P.turnAt + P.turnLen + (DECK.length - 1) * P.turnLag;
  GAL.at = fanEnd + P.fanHold;
  about.style.height = ((GAL.at + Math.max(P.galFlipAt + P.galFlipLen, P.galCenterAt + P.galCenterLen) + P.galHold) * H) + 'px';   // the ring, then the gallery, then the page moves on
  galT.style.fontSize = '100px'; galT.style.fontSize = (100 * W * P.galCellW * P.galTextFit / Math.max(1, galT.querySelector('.w').offsetWidth)) + 'px';
  GAL.th = galT.offsetHeight;
  // the lens's mask: the word drawn into a canvas from the DOM letters' own places (same font, same spacing), once per layout
  { const r0 = galT.getBoundingClientRect(), fsz = parseFloat(galT.style.fontSize), dp = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.width = Math.round(W * dp); cv.height = Math.max(1, Math.round(GAL.th * dp));
    const x = cv.getContext('2d'); x.scale(dp, dp); x.font = `400 ${fsz}px Anton`; x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
    const m = x.measureText('G'), asc = m.fontBoundingBoxAscent ?? fsz * .9, dsc = m.fontBoundingBoxDescent ?? fsz * .25, base = (fsz - asc - dsc) / 2 + asc;
    const ev = document.createElement('canvas'); ev.width = cv.width; ev.height = cv.height; const xe = ev.getContext('2d'); xe.scale(dp, dp); xe.font = x.font; xe.textBaseline = 'alphabetic';
    xe.strokeStyle = `rgba(8,19,57,${P.lensEdge})`; xe.lineWidth = 2; xe.lineJoin = 'round';   // stroked on the outline: the mask keeps only its inner half (1 px)
    for (const cm of galT.querySelectorAll('.cm')) { const r = cm.getBoundingClientRect(), ch = cm.textContent.toUpperCase(), lx = r.left - r0.left, ly = r.top - r0.top + base; x.fillText(ch, lx, ly); xe.strokeText(ch, lx, ly); }
    const url = `url(${cv.toDataURL()})`, st = galL.style;
    st.webkitMaskImage = st.maskImage = url; st.height = GAL.th + 'px';
    st.backdropFilter = st.webkitBackdropFilter = `blur(${P.lensBlur}px) brightness(${P.lensBright}) saturate(${P.lensSat})`;
    st.background = `url(${ev.toDataURL()}) 0 0 / 100% 100% no-repeat, rgba(241,240,235,${P.lensTint})`; }
  for (const c of GCELL) Object.assign(c.el.style, { width: (W * P.galCellW) + 'px', height: (H * P.galCellH) + 'px' });
  for (const d of DECK) { Object.assign(d.el.style, { left: FR.l + 'px', top: FR.t + 'px', width: FR.w + 'px', height: FR.h + 'px' }); d.el.querySelectorAll('.gr').forEach(g => g.style.backgroundImage = GRAIN_URL); }
  Object.assign(sblock.style, { left: '24px', width: (W - 48) + 'px', top: (P.specTop / 100 * H) + 'px', visibility: 'visible' });
  const cw = W * P.ringW; FAN = { x: W / 2, y: H * .52 + 40, s: cw / FR.w, R: cw * P.ringR, step: 360 / DECK.length };
  // card titles stay on one line: a long one ("Headaches & Migraines") shrinks just enough to fit its card
  for (const d of DECK) { const tt = d.f.querySelector('.tt'); tt.style.fontSize = ''; if (tt.scrollWidth > tt.clientWidth) tt.style.fontSize = (20 * tt.clientWidth / tt.scrollWidth).toFixed(2) + 'px'; }
  FOC.s = W * P.focW / FR.w;
  focDots.style.top = (H * P.focY + FR.h * FOC.s / 2 + 20) + 'px';   // the dots sit under the open card
  sizeArt();
  FOIL = Math.ceil(Math.hypot(FR.w, FR.h) * 1.08 + FR.w * .25); for (const d of DECK) Object.assign(d.hfe.style, { width: FOIL + 'px', height: FOIL + 'px' });
  // thickness: faces at ±half, silver slices in between (CSS .sl; the hot spot follows each card's turn via --ex)
  const th = P.cardThick, hz = th / 2;
  for (const d of DECK) {
    if (d.f) d.f.style.transform = `translateZ(${hz}px)`; d.b.style.transform = `rotateY(180deg) translateZ(${hz}px)`;
    d.sl.forEach((s, j) => { const f = (j + .5) / d.sl.length;
      s.style.display = th < 1 ? 'none' : ''; s.style.transform = `translateZ(${(hz - f * th).toFixed(2)}px)`; });
  }
  aboutTop = about.offsetTop;
  unstickAt = aboutTop + about.offsetHeight - H;
  COL.cx = COL.l + COL.w / 2; COL.cy = COL.t + ablock.offsetHeight / 2;
  field.width = W * dpr; field.height = H * dpr;
  sizeCard(); sampleLogo();
}

// ---------- the ripple field ----------
const field = $('field'), fx = field.getContext('2d');
const drops = [];
function drop(x, y, A, t = performance.now() / 1000 + CLK) { drops.push({ x, y: y + scrollPos() * P.fieldPar, A, t }); if (drops.length > 10) drops.shift(); }
let loadP = 0, rest = 0, lavaIn = 0;
// the dither logo (v2): logo-dots.json drawn into the field's own cells while it loads; dissolves in Bayer order on enter
const BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const LG = { D: null, lc: null, col: null, cols: 0, rows: 0, out: 0, fade: 0 };
fetch('logo-dots.json').then(r => r.json()).then(D => { LG.D = D; sampleLogo(); deckBacks(); }).catch(() => {});
function sampleLogo() {
  const D = LG.D; if (!D) return;
  const st = P.grid, ox = (W % st) / 2, cols = Math.ceil(W / st) + 1, rows = Math.ceil(H / st) + 2;
  const c = document.createElement('canvas'); c.width = cols; c.height = rows; const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(1 / st, 0, 0, 1 / st, -ox / st + .5, .5);
  // where his head will be: the figure stands centred on the bottom edge, imgH tall
  const fh = H * P.imgH / 100, cyH = H - fh + fh * P.logoY + P.logoDy, s = P.logoH / D.rows;
  LG.cy = cyH; const x0 = W / 2 - (D.cols - 1) / 2 * s, y0 = cyH - (D.rows - 1) / 2 * s;
  for (const [cc, r, size, tone] of D.dots) { const k = tone3(TEAL, DEEP, NAVY, tone); x.fillStyle = `rgb(${k[0] | 0},${k[1] | 0},${k[2] | 0})`; x.beginPath(); x.arc(x0 + cc * s, y0 + r * s, Math.max(.3, size * s * .5), 0, 6.283); x.fill(); }
  const d = x.getImageData(0, 0, cols, rows).data;
  LG.cols = cols; LG.rows = rows; LG.lc = new Float32Array(cols * rows); LG.col = new Uint8ClampedArray(cols * rows * 3);
  for (let q = 0; q < cols * rows; q++) { const a = d[q * 4 + 3] / 255; LG.lc[q] = a; if (a > 0) for (let ch = 0; ch < 3; ch++) LG.col[q * 3 + ch] = d[q * 4 + ch] / a; }
}
const cA = [0, 0, 0], cB = [0, 0, 0];
function drawField(t, s, Z, fold) {
  DOTS.mode = P.dotMode;
  const p_grid = P.grid, p_fieldPar = P.fieldPar, p_wave = P.wave, p_width = P.width, p_alpha = P.alpha, p_restAlpha = P.restAlpha, p_swell = P.swell, p_decay = P.decay, p_lava = P.lava, p_lavaSpeed = P.lavaSpeed, p_glow = P.glow, p_speed = P.speed, p_noise = P.noise, p_sineAmp = P.sineAmp, p_sineSpeed = P.sineSpeed, p_weightReach = P.weightReach, p_weightAmp = P.weightAmp, p_lavaAlpha = P.lavaAlpha, p_dot = P.dot, p_logoFill = P.logoFill, p_lift = P.lift, p_lavaDense = P.lavaDense;   // params read once per frame (each P.x read is a Proxy call)
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
  const N = TR.N, st = p_grid, fs = s * p_fieldPar, oy = mix(-(fs % st), 0, N), ox = (W % st) / 2, k = 2 * Math.PI / p_wave, w2 = p_width * p_width;
  const cx = W / 2, cy = H / 2, maxR = Math.hypot(cx, cy), showR = smooth(0, 1, loadP) * (maxR + 160);
  const baseA = mix(mix(p_alpha, p_restAlpha, rest), NEUTRAL.alpha, N), wt = Z.wt * (1 - N), swl = mix(p_swell, NEUTRAL.swell, N), live = drops.filter(d => t - d.t < p_decay * 3.5);
  const zk = Z.k * p_lava * (1 - N), irx = 1 / Z.rx, iry = 1 / Z.ry, ls = p_lavaSpeed;
  const logoOn = LG.lc && LG.out < 1 && LG.fade > 0 && s < 2;
  // the glow: one soft pale ellipse under the zone
  if (zk > .01 && p_glow > 0) {
    fx.save(); fx.translate(Z.cx, Z.cy); fx.scale(Z.rx, Z.ry);
    const g = fx.createRadialGradient(0, 0, 0, 0, 0, 1.1);
    g.addColorStop(0, rgba(PALE, .42 * p_glow * zk)); g.addColorStop(.5, rgba(ICE, .3 * p_glow * zk)); g.addColorStop(1, rgba(ICE, 0));
    fx.fillStyle = g; fx.beginPath(); fx.arc(0, 0, 1.1, 0, 6.283); fx.fill(); fx.restore();
  }
  const zoneV = (x, y) => { if (zk <= 0) return 0; const u = (x - Z.cx) * irx, v = (y - Z.cy) * iry; return zk * (1 - smooth(.3, 1, u * u + v * v)); };
  const lavaN = (x, gy) => .55 * Math.sin(x * .017 + t * ls + 1.6 * Math.sin(gy * .012 - t * ls * .6)) * Math.sin(gy * .015 - t * ls * .8 + 1.2 * Math.sin(x * .01 + t * ls * .5));
  for (let y = oy - st; y < H + st; y += st) for (let x = ox; x < W; x += st) {
    const vis = 1 - smooth(showR - 160, showR, Math.hypot(x - cx, y - cy));
    let lw = 0, lq = 0, lc = 0;
    if (logoOn) { const i = Math.round((x - ox) / st), j = Math.round((y - oy) / st);
      if (i >= 0 && j >= 0 && i < LG.cols && j < LG.rows) { lq = j * LG.cols + i; lc = LG.lc[lq];
        if (lc > 0) lw = smooth(0, .15, lc) * (1 - io3(clamp(LG.out * 1.5 - BAY4[(j & 3) * 4 + (i & 3)] * .5))) * LG.fade; } }
    if (vis <= 0 && lw <= 0) continue;
    const gy = y + fs; let h = 0;
    if (fold < 1) for (const d of live) {
      const a = t - d.t; if (a < 0) continue;
      const r = Math.hypot(x - d.x, gy - d.y), dr = r - a * p_speed;
      h += d.A * Math.exp(-a / p_decay) * Math.exp(-dr * dr / w2) * Math.sin(dr * k) / (1 + r / 500);
    }
    const n = Math.sin(x * .011 + t * .33 + 1.7 * Math.sin(gy * .008 - t * .21)) * Math.sin(gy * .012 - t * .26 + 1.3 * Math.sin(x * .007 + t * .17));
    const V = zoneV(x, y);
    let z = h * (1 - .7 * V) + p_noise * n * .6;
    if (fold > 0) z = mix(z, p_sineAmp * (.6 * Math.sin(x * .016 + gy * .005 - t * p_sineSpeed + 1.3 * n) + .3 * n), fold);
    if (V > 0) z += V * lavaN(x, gy);
    if (N > 0) { const nN = Math.sin(x * .011 + t * .33 + 1.7 * Math.sin(y * .008 - t * .21)) * Math.sin(y * .012 - t * .26 + 1.3 * Math.sin(x * .007 + t * .17)); z = mix(z, p_noise * nN * .6, N); }
    // the card weighs on the ground: wide slow rings from its edges, bigger and more accented dots near it
    let wp = 0;
    if (wt > 0) { const ddx = Math.max(Math.abs(x - Z.wx) - Z.whw, 0), ddy = Math.max(Math.abs(y - Z.wy) - Z.whh, 0), dd = Math.sqrt(ddx * ddx + ddy * ddy);
      wp = wt * Math.exp(-dd / p_weightReach); z += wp * p_weightAmp * Math.sin(dd * .045 - t * 1.1); }
    rampInto(cA, RAMP, .35 + z * .55 + wp * .22);
    let a = clamp(baseA * (1 + .9 * z) * (1 + .9 * wp)) * vis;
    if (V > 0) {
      rampInto(cB, LRAMP, .35 + z * .6);
      const ak = V * smooth(.4, .95, z) * .35, ac = .5 + .5 * Math.sin(x * .013 + gy * .009 + t * .1);
      cB[0] += (LEAF[0] + (SUN[0] - LEAF[0]) * ac - cB[0]) * ak; cB[1] += (LEAF[1] + (SUN[1] - LEAF[1]) * ac - cB[1]) * ak; cB[2] += (LEAF[2] + (SUN[2] - LEAF[2]) * ac - cB[2]) * ak;
      cA[0] += (cB[0] - cA[0]) * V; cA[1] += (cB[1] - cA[1]) * V; cA[2] += (cB[2] - cA[2]) * V;
      a = mix(a, clamp(p_lavaAlpha * (1 + .5 * z)) * vis, V);
    }
    let rad = Math.max(.15, p_dot * (1 + swl * z) * (1 + .25 * V) * (1 + .45 * wp));
    if (lw > 0) { const q3 = lq * 3, rl = st * .56 * Math.sqrt(Math.min(1, lc * p_logoFill));   
      rad = mix(rad, rl, lw); }   // monochrome: same colour and strength as the field dots; only the dot size draws the shape
    if (a < .01) continue;
    dotPut(cA, a, x, y - z * p_lift * (1 - lw), rad);   // logo dots sit still
  }
  dotFlush(fx);
  // denser dots inside the zone: a second grid offset by half a cell, fading in with the zone
  if (zk > .02 && p_lavaDense > 0) {
    const x0 = Math.max(0, Z.cx - Z.rx), x1 = Math.min(W, Z.cx + Z.rx), y0 = Math.max(-st, Z.cy - Z.ry), y1 = Math.min(H + st, Z.cy + Z.ry);
    const bx = ox + st / 2, by = oy + st / 2;
    const xs = bx + Math.ceil((x0 - bx) / st) * st, ys = by + Math.ceil((y0 - by) / st) * st;
    for (let y = ys; y < y1; y += st) for (let x = xs; x < x1; x += st) {
      const V = zoneV(x, y) * p_lavaDense; if (V < .06) continue;
      const vis = 1 - smooth(showR - 160, showR, Math.hypot(x - cx, y - cy)); if (vis <= 0) continue;
      const gy = y + fs, z = V * lavaN(x, gy) + p_noise * .3 * Math.sin(x * .011 + t * .33) * Math.sin(gy * .012 - t * .26);
      rampInto(cB, LRAMP, .45 + z * .6);
      const a = clamp(p_lavaAlpha * .85 * V * (1 + .5 * z)) * vis; if (a < .01) continue;
      dotPut(cB, a, x, y - z * p_lift, Math.max(.15, p_dot * .85 * (1 + p_swell * z)));
    }
    dotFlush(fx);
  }
}

// ---------- the photo: v2 pixelation on the field's grid → v3 graded photo ----------
const gl = card.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 R, off, tilt; uniform float shine, t, cellBase, lvl, steps, appear, tintQ, duoC, texK, grade, sat, scr, scrCell, grain;
uniform vec3 cL, cM, cK, cS, cP;
in vec2 v; out vec4 o;
const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bay(vec2 q){ ivec2 i = ivec2(mod(q, 4.)); return (B[i.y * 4 + i.x] + .5) / 16.; }
vec3 tone3(float x){ return x < .5 ? mix(cL, cM, x * 2.) : mix(cM, cK, x * 2. - 1.); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 gradeC(vec3 c){
  float l = lum(c); c = mix(vec3(l), c, sat);
  vec3 split = mix(cS, cP, smoothstep(.04, .96, l));
  return clamp(mix(c, split * (.62 + .38 * c / max(l, .05)), grade * .6), 0., 1.);
}
vec4 dots(vec2 p){
  vec2 q0 = floor((p - off) / cellBase + .5);
  float th = bay(q0) * .72 + clamp(q0.y * cellBase / R.y, 0., 1.) * .28;   // Bayer order, a touch top-first
  float ap = smoothstep(th * .82, th * .82 + .18, appear);
  if (ap <= 0.) return vec4(0.);
  float L0 = floor(lvl), f = lvl - L0, cA = cellBase / exp2(L0);
  vec2 qA = floor((p - off) / cA + .5);
  float L = L0 + (bay(qA) < f ? 1. : 0.);
  if (L >= steps) return vec4(-1.);
  float c = cellBase / exp2(L);
  vec2 q = floor((p - off) / c + .5), cc = q * c + off;
  vec4 s = textureLod(T, cc / R, log2(max(1., c * texK)));
  vec3 col = s.a > .001 ? s.rgb / s.a : vec3(0.);
  float l = lum(col), r = c * .58 * (.35 + .65 * (1. - l)) * smoothstep(.02, .2, s.a) * ap;
  if (r < .35) return vec4(0.);
  float m = 1. - smoothstep(r - .75, r + .75, length(p - cc));
  float tq = smoothstep(0., 1., clamp(tintQ * 1.8 - bay(q) * .8, 0., 1.));
  vec3 fc = mix(tone3(clamp(.5 + (.5 - l) * duoC, 0., 1.)), gradeC(col), tq);
  return vec4(fc * m, m);
}
vec4 photo(vec2 p){
  vec4 s = texture(T, v); if (s.a < .002) return vec4(0.);
  vec3 c = gradeC(s.rgb / s.a);
  vec2 rc = fract(mat2(.7071, -.7071, .7071, .7071) * p / scrCell) - .5;
  float dm = 1. - smoothstep(-.08, .08, length(rc) - sqrt(max(0., 1. - lum(c))) * .6);
  c = c * (1. - scr * .38 * dm) + scr * .05 * (1. - dm);
  // printed on a card: flatter matte tone, coarser grain, a sheen band and a soft glare that follow the tilt
  c = mix(c, c * .9 + .05, shine * .6);
  c += (hash(floor(p / (1. + shine)) + floor(t * 9.) * 17.) - .5) * (grain + shine * .07);
  float sb = exp(-pow((v.x * .8 + v.y * .5 - .62 - tilt.x * .55 + tilt.y * .3 - .12 * sin(t * .25)) * 5., 2.));
  vec2 gp = vec2(.28, .22) + tilt * vec2(.25, .18);
  float gw = exp(-dot(v - gp, v - gp) * 12.);
  c += shine * (sb * .2 * cL + gw * .16 * cP);
  return vec4(clamp(c, 0., 1.) * s.a, s.a);
}
void main(){
  vec2 p = v * R; vec4 d = dots(p);
  o = d.a < 0. ? photo(p) : d;
}`;
let G = null, shineO = 0, GRAIN_URL = '';
// matte grain for the card: one 160px noise tile made once (cheap; no live SVG filter on a full-screen layer)
{ const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = 96 + Math.random() * 64 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const u = `url(${c.toDataURL()})`; document.getElementById('grainL').style.backgroundImage = u; document.getElementById('pgrain').style.backgroundImage = u; GRAIN_URL = u;
  // a softer tile (half the contrast ≈ the old .45 overlay) baked into the deck fronts' own background: painted once, free per frame
  for (let i = 0; i < d.data.length; i += 4) { const s = Math.random() * 2 - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = s > 0 ? 255 : 0; d.data[i + 3] = Math.abs(s) * 30 | 0; }
  x.putImageData(d, 0, 0); document.getElementById('deckLay').style.setProperty('--grain', `url(${c.toDataURL()})`); }
function glInit() {
  if (!gl) { fig.classList.add('noGL'); return; }
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of 'T R off tilt shine t cellBase lvl steps appear tintQ duoC texK grade sat scr scrCell grain cL cM cK cS cP'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
  G = { U, tex: gl.createTexture(), ok: false };
}
function glTex() {
  if (!G) return;
  gl.bindTexture(gl.TEXTURE_2D, G.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  G.ok = true;
}
function sizeCard() { if (fig.offsetWidth) { card.width = Math.round(fig.offsetWidth * dpr); card.height = Math.round(fig.offsetHeight * dpr); } }
const REV = { appear: 0, lvl: 0, tint: 0 }, STEPS = 4;
let gridOff = [0, 0];
function drawCard(t) {
  if (!G?.ok || !card.width) return;
  const U = G.U, st = P.grid, md = (a, m) => ((a % m) + m) % m;
  gl.viewport(0, 0, card.width, card.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1i(U.T, 0); gl.uniform2f(U.R, card.width, card.height); gl.uniform1f(U.t, t);
  gl.uniform2f(U.tilt, cam.x, cam.y); gl.uniform1f(U.shine, shineO);
  gl.uniform2f(U.off, md(gridOff[0], st) * dpr, md(gridOff[1], st) * dpr);
  gl.uniform1f(U.cellBase, st * dpr); gl.uniform1f(U.lvl, REV.lvl); gl.uniform1f(U.steps, STEPS); gl.uniform1f(U.appear, REV.appear);
  gl.uniform1f(U.tintQ, REV.tint); gl.uniform1f(U.duoC, P.duoC); gl.uniform1f(U.texK, img.naturalWidth / card.width);
  gl.uniform1f(U.grade, P.grade); gl.uniform1f(U.sat, P.sat); gl.uniform1f(U.scr, P.screen); gl.uniform1f(U.scrCell, P.screenCell * dpr); gl.uniform1f(U.grain, P.grain);
  const v3 = (u, c) => gl.uniform3f(u, c[0] / 255, c[1] / 255, c[2] / 255);
  v3(U.cL, PALE); v3(U.cM, TEAL); v3(U.cK, NAVY); v3(U.cS, DEEP); v3(U.cP, BG);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------- load + entrance ----------
let ready = false, entered = false, parOn = 0, cueIn = 0;
async function load() {
  img.src = '../assets/img/hero/doctor_front_ai_nobg.webp';
  try { await Promise.all([img.decode(), document.fonts.ready]); } catch {}
  layout(); glTex(); ready = true;
}
const tPre = gsap.timeline({ delay: .15 }).to(preSpans, { yPercent: 0, duration: P.textDur * .5, ease: 'power3.out', stagger: P.lineStag });
function enter() {
  entered = true; tPre.kill(); settleField(2.4, .3);   // arrived through a transition: the neutral field settles into home's
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('tr-in')));   // the landing is in its start state now                               // the intro tween must not fight the exit (that was the stuck "100")
  // one continuous landing: the morph (dots appear → resolution refines → photo) runs m0 → m1; from zoomAt of the way the camera
  // moves in (he grows from photoFrom, the name block from nameFrom, nearer grows more), the back title slides down from above
  // the screen as one block (no slot machine) and the name block rises out of its masks; everything lands as the photo resolves
  // ease: expo out with a long, slow tail (Codrops-grade); ~90% of the move is done as the photo resolves, the rest glides to rest
  const m0 = .3, mL = P.morphLen, m1 = m0 + mL, zAt = m0 + P.zoomAt * mL, land = { duration: P.landLen, ease: 'land' }, tl = gsap.timeline();
  tl.to(preSpans, { yPercent: -140, duration: .6, ease: 'power3.inOut', stagger: .05, overwrite: true })
    .set('#pre', { autoAlpha: 0 }, .75)
    .add(() => drop(W / 2, LG.cy ?? H * .4, 1.3), .2)
    .to(LG, { out: 1, duration: P.logoOut, ease: 'power1.inOut' }, .15)
    .to(REV, { appear: 1, duration: mL * .45, ease: 'power2.out' }, m0)
    .to(REV, { lvl: STEPS, duration: mL * .8, ease: 'power2.inOut' }, m0 + mL * .2)
    .to(REV, { tint: 1, duration: mL * .75, ease: 'power1.inOut' }, m0 + mL * .25)
    .set(TCH.flat(2), { yPercent: 0 }, zAt)                                   // the back title arrives whole (it is above the screen here)
    .to(LAND, { z: 1, ...land }, zAt)
    .to([...nameChars, ...subChars], { yPercent: 0, ...land }, zAt)
    .to(menuDots, { scale: 1, duration: .9, ease: 'chande', stagger: .04 }, m1 - .5)
    .to({}, { duration: 1.2, onUpdate() { cueIn = this.progress(); } }, m1 - .2)
    .to({}, { duration: 1.4, onUpdate() { rest = this.progress(); } }, .6)
    .to({}, { duration: 1.4, ease: 'power2.inOut', onUpdate() { lavaIn = this.ratio; } }, m1)   // the lava zone eases in only once he is fully built
    .add(() => { document.body.classList.remove('loading'); lenis.start(); }, m1 - .3);
  if (!G) gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out', delay: .4 });
  if (reduced) tl.progress(1);
}

// ---------- camera (v2): idle drift + pointer + sideways drag + tilt, eased .07 ----------
const cam = { x: 0, y: 0 }; let drag = null, gyro = null, mouse = null;
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 };
  if (drag && e.pointerId === drag.id) drag.dx = clamp((e.clientX - drag.x) / (innerWidth * .45), -1, 1);
}, { passive: true });
addEventListener('pointerdown', e => {
  if (e.target.closest('.gm-content,.gm-pane,.menu,.lp,.lp-btn,#titleX')) return;
  if (e.pointerType !== 'mouse') drag = { id: e.pointerId, x: e.clientX, dx: 0 };
  drop(e.clientX, e.clientY, P.tapDrop);
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission && !gyro) DeviceOrientationEvent.requestPermission().catch(() => {});
}, { passive: true });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
addEventListener('deviceorientation', e => { if (e.gamma == null) return; gyro = { x: clamp(e.gamma / 25, -1, 1), y: clamp((e.beta - 50) / 25, -1, 1) }; });

// ---------- every frame ----------
let nextIdle = 0, readyAt = null, DECKC = null;
// the ring: turns slowly on its own; a sideways swipe turns it and snaps the nearest card to the front
const RING = { rot: 0, sc: 0, doneAt: 9, live: false, drag: null, last: -1e9, snap: null }; let lastNow = performance.now() / 1000;
addEventListener('pointerdown', e => {
  if (e.target.closest('.gm-content,.gm-pane,.menu,.lp,.lp-btn')) return;
  if (FOC.on) { if (FOC.e > .98) { FOC.drag = { x: e.clientX, y: e.clientY, p: FOC.pos, on: false, t: performance.now() }; FOC.snap?.kill(); } return; }
  if (!RING.live && !RING.tapOK) return; RING.drag = { x: e.clientX, y: e.clientY, r: RING.rot, on: false }; RING.snap?.kill();
});
addEventListener('pointermove', e => {
  const f = FOC.drag;
  if (f) {                    // focus: sideways flips through the cards (it loops); down closes
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (!f.on && Math.hypot(dx, dy) > 8) f.on = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (f.on === 'x') FOC.pos = f.p - dx / (W * P.focGap);   // the strip loops: after 10 comes 01, no ends
    return;
  }
  const d = RING.drag; if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) d.on = true;
  if (d.on) { RING.rot = d.r - dx * P.ringDrag; RING.last = performance.now() / 1000; }
}, { passive: true });
const ringUp = e => {
  const f = FOC.drag;
  if (f) {
    FOC.drag = null; const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (f.on === 'x') {       // a flick counts: fast short swipes still move one card
      const v = dx / Math.max(1, performance.now() - f.t);
      focusGo(Math.round(FOC.pos - (Math.abs(v) > .5 ? Math.sign(v) * .5 : 0)));
    } else if (f.on === 'y') { if (Math.abs(dy) > 60) closeFocus(); }   // a swipe up or down (a scroll either way) goes back to the ring
    else {                    // a tap: on a side card → go to it; above or below the open card → back to the ring
      const r = DECK.find(d => d.ci === FOC.cur).el.getBoundingClientRect(), x = e.clientX, y = e.clientY;
      if (y >= r.top && y <= r.bottom) { if (x > r.right) focusGo(FOC.cur + 1); else if (x < r.left) focusGo(FOC.cur - 1); }
      else closeFocus();
    }
    return;
  }
  const d = RING.drag; RING.drag = null; if (!d) return;
  if (!d.on) { const c = hitRing(e.clientX, e.clientY); if (c) openFocus(c); return; }   // a tap on a ring card opens it
  const st = 360 / DECK.length;
  RING.snap = gsap.to(RING, { rot: Math.round(RING.rot / st) * st, duration: .9, ease: 'power3.out' }); RING.last = performance.now() / 1000;
};
addEventListener('pointerup', ringUp);
addEventListener('pointercancel', () => { if (FOC.drag?.on === 'x') focusGo(Math.round(FOC.pos)); FOC.drag = null; RING.drag = null; });
// scrolling (either way) while a card is open brings back the ring; the page scrolls on at once (it is held still only while open)
addEventListener('wheel', e => { if (FOC.on && !FOC.closing && FOC.e > .5 && Math.abs(e.deltaY) > 2) closeFocus(); }, { passive: true });   // scrolling either way closes
// Fold 4: tap a photo beside the centre → the grid glides so it comes to the centre (time-based, the land ease); endless
addEventListener('pointerdown', e => { GAL.tap = GAL.formed && !FOC.on && !e.target.closest('.gm-content,.gm-pane,.menu,.lp,.lp-btn,#titleX') ? { x: e.clientX, y: e.clientY } : null; });
addEventListener('pointerup', e => {
  const tp = GAL.tap; GAL.tap = null; if (!tp || !GAL.formed || Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 8) return;
  const C = GAL.C, fa = (e.clientX - C.x) / C.SX + GAL.x, fb = (e.clientY - C.y) / C.SY + GAL.y, a = Math.round(fa), b = Math.round(fb);
  if (Math.abs(fa - a) * C.SX > C.CW / 2 || Math.abs(fb - b) * C.SY > C.CH / 2) return;   // the gap between photos
  if (a === Math.round(GAL.x) && b === Math.round(GAL.y)) return;
  GAL.tw?.kill(); GAL.tw = gsap.to(GAL, { x: a, y: b, duration: reduced ? 0 : P.galTapT, ease: 'land' });
});
const t0 = performance.now() / 1000;

// ---------- focus: tap a ring card → it comes to you and clears up (time-based, not scroll) ----------
// FOC.e 0 → 1: the tapped card flies from its ring place to the centre, its dots resolve into the clear photo; the rest of
// the ring fades back. Once in, a sideways swipe flips through the cards on a strip (FOC.pos, in card numbers 0–9) and
// the dots below follow. Closing is the opening played back: the card in front flies home and its dots return.
const FOC = { on: false, e: 0, pos: 0, cur: 0, drag: null, snap: null, tw: null, s: 1 };
function hitRing(x, y) {      // the nearest facing card under the finger
  let best = null, bz = -1e9;
  for (const d of DECK) { if (!d.face || d.far) continue; const r = d.el.getBoundingClientRect(), z = +d.el.style.zIndex || 0;
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && z > bz) { bz = z; best = d; } }
  return best;
}
// the strip loops (01 follows 10): wrapD gives the short way round between two card positions
const wrapD = x => { const n = DECK.length; return ((x % n) + n * 1.5) % n - n / 2; }, wrapI = x => ((Math.round(x) % DECK.length) + DECK.length) % DECK.length;
function focusGo(to) {       // glide to a card on the strip (fast start, slow settle), the short way round
  FOC.snap?.kill(); FOC.cur = wrapI(to); const target = FOC.pos + wrapD(to - FOC.pos);
  FOC.snap = gsap.to(FOC, { pos: target, duration: .8, ease: 'land', onComplete: () => { FOC.pos = FOC.cur; } });
}
function openFocus(d) {
  FOC.on = true; FOC.closing = false; FOC.cur = d.ci; FOC.pos = d.ci; FOC.tw?.kill(); lenis.stop(); sizeArt(true);
  document.documentElement.style.touchAction = 'none';    // the browser must not pan while open (it cancelled swipes)
  FOC.tw = gsap.to(FOC, { e: 1, duration: reduced ? 0 : P.focLen, ease: 'land' });
}
function closeFocus() {
  FOC.closing = true; FOC.snap?.kill(); FOC.pos = FOC.cur; FOC.tw?.kill();
  lenis.start(); document.documentElement.style.touchAction = '';   // scroll is free the moment it closes (waiting for the card to land felt stuck)
  // the card you were looking at is the one that faces you when the ring comes back: turn the ring (while it is still
  // faded out) so that card's slot is at the front, the nearest way round; it then flies home to the front slot
  const st = 360 / DECK.length, a = DECK.findIndex(d => d.ci === FOC.cur) * st;
  RING.snap?.kill(); RING.rot = a + 360 * Math.round((RING.rot - a) / 360);
  FOC.tw = gsap.to(FOC, { e: 0, duration: reduced ? 0 : P.focLen, ease: 'land', onComplete: () => {
    FOC.on = false; FOC.closing = false; sizeArt(false); RING.last = performance.now() / 1000; document.documentElement.style.touchAction = ''; } });
}
gsap.ticker.add(() => {
  const now = performance.now() / 1000, t = now - t0, dt = Math.min(.1, now - lastNow); lastNow = now;
  // the ring starts turning while the cards are still floating in (spinAt), slowly, and speeds up to its cruise as it completes
  if (RING.sc >= P.spinAt && !RING.drag && !FOC.on && !RING.snap?.isActive() && now - RING.last > 2 && !reduced)
    RING.rot += dt * 360 / P.ringSpin * mix(P.spinStart, 1, smooth(P.spinAt, RING.doneAt + .25, RING.sc)) * (1 - smooth(GAL.at, GAL.at + P.galExpand * .5, RING.sc));   // the gallery's scroll spin takes over
  if (!entered && ARR) { loadP = 1; LG.fade = 0; $('pre').style.visibility = 'hidden'; if (ready) enter(); }
  else if (!entered) {
    const tp = clamp(t / P.minLoad), ep = tp < .5 ? 2 * tp * tp : 1 - Math.pow(-2 * tp + 2, 2) / 2;
    if (ready && readyAt === null) readyAt = now;
    const tail = readyAt === null ? 0 : clamp((now - readyAt) / .45);
    loadP = ready ? Math.min(ep, mix(Math.min(ep, .9), 1, tail)) : Math.min(ep, .9);
    $('num').textContent = String(Math.round(loadP * 100)).padStart(3, '0');
    LG.fade = io3(clamp(t / .6));
    if (loadP >= 1) enter();
  }
  if (t > .3 && !drops.length) drop(W / 2, LG.cy ?? H / 2, 1);   // the ripple starts under the logo
  if (entered && now > nextIdle) { nextIdle = now + P.idleEvery * (.7 + Math.random() * .6); if (rest > .9) drop(W * (.15 + Math.random() * .7), H * (.15 + Math.random() * .7), .35); }

  // camera
  if (entered) parOn = Math.min(1, parOn + .015);
  let tx = (Math.sin(t * .23) * .5 + Math.sin(t * .11) * .3) * P.idle, ty = Math.sin(t * .17 + 1) * .4 * P.idle;
  if (mouse) { tx += mouse.x; ty += mouse.y; }
  if (gyro) { tx += gyro.x; ty += gyro.y; }
  if (drag) tx += drag.dx * 1.6;
  cam.x += (clamp(tx, -1.4, 1.4) * parOn - cam.x) * .07; cam.y += (clamp(ty, -1.2, 1.2) * parOn - cam.y) * .07;
  if (reduced) cam.x = cam.y = 0;

  const s = scrollPos(), u = Math.max(0, s - unstickAt);
  // title: docks into the navbar; the plain navy copy crossfades into the difference copy over the move (no snap)
  const e = io3(clamp(s / (H * P.dockEnd))), lz = LAND.z, sc = mix(1, T.s, e) * mix(P.backFrom, 1, lz);
  const tt = `translate3d(${f2(mix(T.x0, T.x1, e) - cam.x * 5 * (1 - e))}px,${f2(mix(T.y0, T.y1, e) - cam.y * 3 * (1 - e) + T.land * (1 - lz))}px,0) scale(${sc.toFixed(4)})`;
  const xf = smooth(.15, .85, e);
  titleEl.style.transform = tt; titleX.style.transform = tt;
  // the difference copy stays opaque; its tint ramps from black (= no change under difference) to #e1eec3 while the navy copy
  // fades. Over the plain bg the sum stays navy the whole way (an opacity crossfade mixed the two into olive mid-move).
  titleEl.style.opacity = (1 - xf).toFixed(3); titleX.style.opacity = 1;
  titleX.style.color = `rgb(${(225 * xf) | 0},${(238 * xf) | 0},${(195 * xf) | 0})`; titleX.classList.toggle('on', e > .5);

  // the 3D split
  const k = io3(clamp(s / (H * P.splitEnd)));
  const ox = mix(W / 2, FR.cx, k), oy = mix(H * .6, FR.t + FR.h / 2, k);
  // the float once it has landed (reference: 3 s ease, lifts 7 px); the plate floats a beat later, it is nearer
  const bw = smooth(.8, 1, k) * (reduced ? 0 : 1), bob = bw * 7 * (1 - Math.cos(t * 2.094)) / 2, bob2 = bw * 7 * (1 - Math.cos((t - .25) * 2.094)) / 2;
  port.style.transformOrigin = `${f2(ox)}px ${f2(oy)}px`;
  port.style.transform = `perspective(1100px) translate3d(${f2(cam.x * P.parX * .7)}px,${f2(cam.y * P.parY * .7 - u - bob)}px,${f2(-P.depth * k)}px) rotateY(${(k * P.cardRot + cam.x * P.parRot).toFixed(3)}deg) rotateX(${(k * 2.5 - cam.y * P.parRot * .6).toFixed(3)}deg)`;
  cardStage.style.transformOrigin = port.style.transformOrigin; cardStage.style.transform = port.style.transform;   // same 3D move, one layer lower
  clipEl.style.clipPath = k > 0 ? `inset(${f2(FR.t * k)}px ${f2((W - FR.l - FR.w) * k)}px ${f2((H - FR.t - FR.h) * k)}px ${f2(FR.l * k)}px round ${f2(22 * k)}px)` : '';
  // the card: a full-screen copy of the page (paper + dots) that peels to the side, following the crop around him;
  // its skin (foil, relief, carousel) crossfades in on the way
  Object.assign(cardbg.style, { left: f2(FR.l * k) + 'px', top: f2(FR.t * k) + 'px', width: f2(mix(W, FR.w, k)) + 'px', height: f2(mix(H, FR.h, k)) + 'px', borderRadius: f2(22 * k) + 'px' });
  const sc_ = s / H, cardO = smooth(0, Math.max(.001, P.cardIn), sc_), skinO = smooth(P.skinFrom, Math.max(P.skinFrom + .01, P.skinTo), sc_);
  cardbg.style.opacity = cardO.toFixed(3);
  skin.style.opacity = skinO.toFixed(3);
  // banner lanes slide in from alternating card sides
  const mqIn = io3(smooth(P.mqFrom, Math.max(P.mqFrom + .01, P.mqTo), sc_)), cw = mix(W, FR.w, k) * 1.15;
  LANES.forEach((ln, i) => { ln.style.transform = `translate3d(${f2((i % 2 ? 1 : -1) * cw * (1 - mqIn))}px,0,0)`; });
  shineO = smooth(P.shineFrom, Math.max(P.shineFrom + .01, P.shineTo), sc_);
  gloss.style.opacity = (shineO * .9).toFixed(3); grainL.style.opacity = (shineO * .55).toFixed(3);
  // glare hot spot rides the tilt (light from the upper left at rest), drifting a touch so it is never frozen
  gloss.style.setProperty('--gx', f2(38 + cam.x * 34 + Math.sin(t * .3) * 6) + '%'); gloss.style.setProperty('--gy', f2(26 + cam.y * 26) + '%');
  const navF = smooth(P.navFrostAt, Math.max(P.navFrostAt + .01, P.navFrostEnd), sc_); MENU.setFrost(navF);
  if (P.hud === 'on') hud.textContent = `scroll ${sc_.toFixed(2)} screens  (${s | 0}px)\nnav frost ${(navF * 100) | 0}%  (${P.navFrostAt}→${P.navFrostEnd})\nsplit  ${(clamp(s / (H * P.splitEnd)) * 100) | 0}%\ndock   ${(clamp(s / (H * P.dockEnd)) * 100) | 0}%\ncard   ${(cardO * 100) | 0}%   blue ${(skinO * 100) | 0}%   shine ${(shineO * 100) | 0}%\ngallery ${sc_ >= GAL.at ? '+' + (sc_ - GAL.at).toFixed(2) : (sc_ - GAL.at).toFixed(2)}  (ring ends at ${GAL.at.toFixed(2)}; text ${P.galTextAt} · turn ${P.galFlipAt} · centre ${P.galCenterAt} · side photos at ${(P.galEnterAt * 100) | 0}% of the dissolve)`;
  hud.style.display = P.hud === 'on' ? '' : 'none';
  // parallax inside the card: the back lags him (he rides the camera forward, the card's back drifts against it)
  skinIn.style.transform = `translate3d(${f2(-cam.x * P.parX * .7)}px,${f2(-cam.y * P.parY * .7)}px,0)`;
  holo.style.setProperty('--hx', f2(60 + cam.x * 18) + '%'); holo.style.setProperty('--hy', f2(50 + cam.y * 14) + '%');
  fig.style.transform = `translate3d(calc(-50% + ${f2((FR.cx - W / 2) * k)}px),${f2((FR.bot - H) * k)}px,0) scale(${(mix(1, FR.k, k) * mix(P.photoFrom, 1, lz)).toFixed(4)})`;
  nameLay.style.transformOrigin = `${f2(mix(W / 2, PL.cx, k))}px ${f2(mix(NM.top, PL.cy, k))}px`;
  nameLay.style.transform = `perspective(1100px) translate3d(${f2(-cam.x * P.parX * .6)}px,${f2(-cam.y * P.parY * .6 - u - bob2)}px,${f2(P.depth * .25 * k)}px) rotateY(${(k * P.cardRot * .45 + cam.x * P.parRot * .6).toFixed(3)}deg) scale(${mix(P.nameFrom, 1, lz).toFixed(4)})`;
  // ---------- the turnover (scrubbed): a flick, then slow motion; the ID card shows it is a deck; then the magician's fan ----------
  const scT = s / H, n = DECK.length, fcx = FR.l + FR.w / 2, fcy = FR.t + FR.h / 2;
  const cx0 = cam.x * P.parX * .7, cy0 = cam.y * P.parY * .7 - u - bob, ry0 = P.cardRot + cam.x * P.parRot, rx0 = 2.5 - cam.y * P.parRot * .6;
  // one throw: every card flies from its place in the stack straight to its place on the ring, trailing the one before it
  // (3DStackMotion's trail), twisting on the way; fast flick, then slow motion as it floats into the ring
  const fanDoneAt = P.turnAt + P.turnLen + (n - 1) * P.turnLag;
  // Fold 4: past the ring's hold, scroll spins it faster (power2.inOut, so it lands with one card square to you) and opens
  // its radius (slow, then faster) until the side cards have swung out of the screen
  const gS = scT - GAL.at, gA = clamp(gS / P.galExpand), eS = gA < .5 ? 2 * gA * gA : 1 - Math.pow(-2 * gA + 2, 2) / 2, rStep = 360 / n;
  const rEnd = Math.round((RING.rot + P.galSpin) / rStep) * rStep;   // stable once the time spin has stopped (gA ≥ .5)
  const RR = RING.rot + P.galSpin * eS + smooth(.5, 1, gA) * (rEnd - RING.rot - P.galSpin), RAD = FAN.R * mix(1, P.galR, gA * gA);
  const gFront = ((Math.round(rEnd / rStep) % n) + n) % n;             // the card that ends up facing you
  // its contents dissolve into clinic1 in the page-transition dots (gD, on the transition's ease), then the photo opens out (gG)
  const gFl = clamp((gS - P.galFlipAt) / P.galFlipLen), gD = clamp(gFl / .6), gDe = gD < .5 ? 2 * gD * gD : 1 - Math.pow(-2 * gD + 2, 2) / 2, gG = io3(clamp((gFl - .5) / .5));
  const gH2 = gG;
  // card 01 (i = 0, id) rides the ID card's flip: his photo, then the shared back, then card 01's face forms as it turns on.
  // Cards 02–10 sit behind it in slots 1..9, backs to you, and turn the short way to their ring places.
  const pose = (i, id = i === 0) => {
    const j = i;                                                      // slot in the stack (and in the trail)
    const qa = clamp((scT - P.turnAt - j * P.turnLag) / P.turnLen), ea = turnE(qa), sw = Math.sin(Math.PI * ea);
    const ryS = id ? ry0 : ry0 + 180, zS = -P.depth - j * Math.max(5, P.cardThick + 1);
    // end: its place on the ring (we stand outside it; its centre is away from us)
    const th = ((i * FAN.step - RR) % 360 + 540) % 360 - 180, tr = th * Math.PI / 180, tl = P.ringTilt * Math.PI / 180, back = RAD * (1 - Math.cos(tr));
    const front = 1 - smooth(0, FAN.step * .9, Math.abs(th));
    const ex = FAN.x + RAD * Math.sin(tr) - fcx + cx0 * .5, ey = FAN.y - back * Math.sin(tl) - fcy + cy0 * .5 - front * 6 * (1 - Math.cos(t * 2.094)) / 2 * ea, ez = -back * Math.cos(tl);
    // turn: card 01 flips right over with his card (photo → back → its face); 02–10 turn the short way from their backs
    const th0 = ((i * FAN.step) % 360 + 540) % 360 - 180, base = id ? 360 : (th0 < 0 ? th0 + 360 : th0), ryE = base - RR;   // continuous while the ring turns
    const x = mix(cx0, ex, ea), y = mix(cy0, ey, ea) - sw * H * .07, z = mix(zS, ez, ea) + sw * P.turnLift * (1 - j / (n * 1.6));
    const fk = i === gFront ? smooth(.3, 1, gA) : 0, ryR = mix(ryS, ryE, ea) + cam.x * P.parRot * (.6 + .4 * (1 - ea));
    const rz = P.turnSpin * ea, ry = mix(ryR, Math.round(ryR / 360) * 360, fk), rx = mix(mix(rx0, -P.ringTilt * .5, ea) - sw * 16 - cam.y * P.parRot * .5, 0, fk);
    const sc = mix(1, FAN.s, ea);
    const ryT = mix(ryS, base, ea);                                  // the turnover alone, without the ring's spin
    const far = ea > .5 && Math.abs(th) > 75;                         // the back of the ring: small, edge-on, not worth drawing art for
    return { qa, qb: qa, z, ry, ryT, far, rz, rx, sc, css: `perspective(1100px) translate3d(${f2(x)}px,${f2(y)}px,${f2(z)}px) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`, x, y };
  };
  const p0 = pose(0);
  if (p0.qa > 0) {            // the real ID card (photo + skin) rides card 01's pose until it has turned away (backface hidden)
    port.style.transformOrigin = cardStage.style.transformOrigin = `${f2(fcx)}px ${f2(fcy)}px`;
    port.style.transform = cardStage.style.transform = p0.css;
    // past half the turnover the top card (deck) carries on alone; judged on the turn only, so the ring's spin never brings
    // the ID card (his photo) back into the ring of conditions
    const gone = p0.ryT > 180 ? 'hidden' : '';
    if (port.style.visibility !== gone) port.style.visibility = cardStage.style.visibility = gone;
    nameLay.style.opacity = (1 - smooth(0, .22, p0.qa)).toFixed(3);
  } else { nameLay.style.opacity = ''; if (port.style.visibility) port.style.visibility = cardStage.style.visibility = ''; }
  const fanOn = p0.qa > 0;
  RING.live = scT >= fanDoneAt && gS < 0; RING.sc = scT; RING.doneAt = fanDoneAt;
  RING.tapOK = scT >= P.turnAt + P.turnLen * .6 && gS < 0;   // taps and swipes work once the cards have mostly landed (the ring looks formed well before the last card settles)
  if (scT < P.spinAt && !RING.drag) { const st = 360 / n, home = Math.round(RING.rot / 360) * 360; RING.rot += (home - RING.rot) * .06; }   // scrolled back above: eases home (no jump) so the throw replays the same
  // focus (time-based): fe 0 → 1 as a tapped card comes to you; the strip holds the cards you flip through once it is open
  const fe = FOC.on ? FOC.e : 0, nrm = a => ((a % 360) + 540) % 360 - 180;
  const strip = dd => { const a = Math.min(Math.abs(dd), 1.6);
    return { x: W / 2 - fcx + dd * W * P.focGap, y: H * P.focY - fcy, z: -a * 140, rz: 0, ry: -dd * 22 + cam.x * P.parRot * .5, rx: -cam.y * P.parRot * .4, sc: FOC.s * (1 - .06 * a) }; };
  const css3 = o => `perspective(1100px) translate3d(${f2(o.x)}px,${f2(o.y)}px,${f2(o.z)}px) rotateZ(${o.rz.toFixed(2)}deg) rotateY(${o.ry.toFixed(2)}deg) rotateX(${o.rx.toFixed(2)}deg) scale(${o.sc.toFixed(4)})`;
  DECK.forEach((d, i) => {
    if (!fanOn && k < .98) { d.face = false; if (d.el.style.opacity !== '0') d.el.style.opacity = 0; return; }   // once the card has landed the deck sits behind it
    const pz = i === 0 ? p0 : pose(i);
    d.face = fanOn && Math.cos(pz.ry * Math.PI / 180) > -.05;             // only faces we can see get their art drawn
    d.far = pz.far; d.clr = 0;
    let css = pz.css, op = 1, ryV = pz.ry, zi = pz.qa > 0 ? 1000 + Math.round(pz.z) : 100 - i, fo = 0;   // nearer cards on top once thrown
    if (FOC.on) {
      const dd = wrapD(d.ci - FOC.pos), ad = Math.abs(dd);
      // closing: the two cards beside the front slot on the ring (the ring wraps: 10 sits beside 01) slide into their places
      // from their own side instead of fading in; the rest of the ring fades back
      const thI = nrm(i * FAN.step - RING.rot), rnb = FOC.closing && d.ci !== FOC.cur && Math.abs(Math.abs(thI) - FAN.step) < FAN.step * .5;
      if (rnb && fe < .4) {
        const o = { x: pz.x + Math.sign(thI) * W * .7 * (fe / .4), y: pz.y, z: pz.z, rz: pz.rz, ry: pz.ry, rx: pz.rx, sc: pz.sc };
        css = css3(o);
      } else if (rnb && ad >= 1.5) { op = 0; d.face = false; }   // a ring neighbour not on the strip waits out of sight
      else if (d.ci === FOC.cur && fe < .999) {          // the card that travels: ring place ↔ centre, lifting toward you on the way
        const S = strip(dd), R = { x: pz.x, y: pz.y, z: pz.z, rz: nrm(pz.rz), ry: nrm(pz.ry), rx: pz.rx, sc: pz.sc }, o = {};
        for (const key in S) o[key] = mix(R[key], S[key], fe);
        o.z += Math.sin(Math.PI * fe) * 120;
        css = css3(o); ryV = o.ry; zi = 3000; d.clr = fe * (1 - Math.min(1, ad)); d.face = true; d.far = false;
        fo = clamp((fe - .25) / .6);                // fe is already eased (fast start, slow end); a linear slice keeps that feel
      } else if (ad < 1.5 && fe >= .4) {            // the strip you flip through; clearest at the centre; arrives already open.
        // While opening, the neighbours enter from their own side (next from the right, previous from the left); closing mirrors it
        const S = strip(dd), sl = fe >= .999 ? 0 : 1 - clamp((fe - .4) / .6);
        S.x += Math.sign(dd) * W * .7 * sl;
        css = css3(S); ryV = S.ry; zi = 3000 - Math.round(ad * 10); d.clr = 1 - Math.min(1, ad); d.face = true; d.far = false; fo = 1;
      } else if (ad < 1.5) { op = 1 - fe / .4; if (op < .01) d.face = false; }   // neighbours first leave the ring (quickly)
      else { op = 1 - fe; if (op < .01) d.face = false; }   // the rest of the ring fades back while one is open
    }
    if (gS > 0 && (!FOC.on || FOC.closing)) {
      if (i !== gFront) { op *= 1 - smooth(.55, .95, gA); if (op < .01) d.face = false; }
      else if (gG > 0) { op = 0; d.face = false; }   // the photo lies on it and opens out of it
    }
    // the front card's contents (art, title, number, lines, foil) dissolve in the transition dots; the card itself stays
    const mi = i === gFront && gS > 0 && (!FOC.on || FOC.closing) ? Math.round(gDe * DSTEPS) : 0;
    if (mi !== (d.mi || 0)) {
      d.mi = mi; d.cont ||= [...d.f.querySelectorAll('.art,.tt,.no,.tx,.hf,.hg')];
      const TL = ditherTiles(P.grid), ts = (P.grid * 4 / FAN.s).toFixed(2) + 'px';   // the card is scaled by FAN.s: same dot size on screen
      for (const el of d.cont) { const st = el.style; st.maskImage = st.webkitMaskImage = mi ? TL[mi] : ''; st.maskSize = st.webkitMaskSize = mi ? `${ts} ${ts}` : ''; st.maskRepeat = st.webkitMaskRepeat = mi ? 'repeat' : ''; }
    }
    d.el.style.opacity = 1; d.el.style.transform = css; d.el.style.zIndex = zi;
    const ops = op.toFixed(3); if (ops !== d.ops) { d.ops = ops; d.el.style.setProperty('--op', ops); }   // fade the faces, keep the card 3D
    // the open card makes room: the picture's window closes from the bottom (to the top half) and the picture drifts up more
    // slowly than the window does (parallax); then the small line dither-fades in, in Bayer order, like the hero photo.
    // Closing plays it back (fo follows the same fe). Throughout, the picture lags the card's turn a little (frame vs picture).
    if (Math.abs(fo - (d.fo ?? -1)) > .002) { d.fo = fo; d.art.style.clipPath = fo > 0 ? `inset(0 0 ${(fo * 40).toFixed(2)}% 0 round 14px)` : ''; }
    const ms = Math.round(clamp((fo - .4) / .6) * 16);
    if (ms !== d.ms) { d.ms = ms; d.px.style.webkitMaskImage = d.px.style.maskImage = ms >= 16 ? 'none' : BAYER[ms]; }
    // pictures whose subject is low in the frame (Children & Teens: sky in the middle) rise further, so the open window
    // shows the bottom of the picture: its lower edge meets the window lower edge (window = top 60%; canvas scaled 1.06 → 43%)
    const plx = clamp(-nrm(ryV) * .35, -14, 14), ply = -fo * (ART_LOW.has(d.ci) ? 43 : 12);
    if (Math.abs(plx - (d.plx ?? -99)) > .3 || Math.abs(ply - (d.ply ?? -99)) > .1) { d.plx = plx; d.ply = ply; d.cv.style.transform = `translate3d(${f2(plx)}px,${ply.toFixed(2)}%,0) scale(1.06)`; }
    const exv = 50 + Math.sin(ryV * Math.PI / 180) * 55;                  // silver edge: the hot spot follows the card's turn
    if (Math.abs(exv - (d.exv ?? -99)) > 1.5) { d.exv = exv; d.el.style.setProperty('--ex', f2(exv) + '%'); }   // repaint only when it has really moved
    // front foil: turns with the card own turn (and a little with the camera); transform only, so it glides every frame
    if (d.face) { const sr = Math.sin(ryV * Math.PI / 180), hr = ryV * .6 + cam.x * 12, hx = sr * FR.w * .12, hy = cam.y * FR.h * .04;
      d.hfe.style.transform = `translate3d(${f2(hx - FOIL / 2)}px,${f2(hy - FOIL / 2)}px,0) rotate(${hr.toFixed(2)}deg)`; }
  });
  // the dots under the open card: the one you are on grows and turns navy, the rest stay small and grey; they follow the swipe
  focDots.style.opacity = fe.toFixed(3);
  if (FOC.on) FDOTS.forEach((el, j) => { const a = Math.max(0, 1 - Math.abs(wrapD(j - FOC.pos))), sz = (6 + 5 * a).toFixed(1) + 'px';
    el.style.width = el.style.height = sz; el.style.background = `rgb(${[170, 180, 183].map((c, q) => Math.round(mix(c, NAVY[q], a))).join(',')})`; });
  specLay.style.opacity = (1 - fe).toFixed(3);
  drawArt(t);
  { const gx = 40 + cam.x * 40, gy = 25 + cam.y * 30;                   // gloss spot: repaint the 20 faces only when it has really moved
    if (Math.abs(gx - (deckLay._gx ?? -99)) + Math.abs(gy - (deckLay._gy ?? -99)) > 1) { deckLay._gx = gx; deckLay._gy = gy; deckLay.style.setProperty('--gx', f2(gx) + '%'); deckLay.style.setProperty('--gy', f2(gy) + '%'); } }
  DECKC = fanOn ? { x: fcx + p0.x, y: fcy + p0.y } : null;
  // ---------- Fold 4 gallery (scrubbed; the side photos' entry is timed) ----------
  {
    const CW = W * P.galCellW, CH = H * P.galCellH, SX = CW + P.galGap, SY = CH + P.galGap, Cx = W / 2, Cy = H / 2 - u;
    // the 8 around enter all at once, time-based, once the dissolve is galEnterAt done; scrolled back above that, they leave
    const want = gD >= P.galEnterAt ? 1 : 0;
    if (want !== GAL.want) { GAL.want = want; GAL.etw?.kill(); GAL.etw = gsap.to(GAL, { e: want, duration: reduced ? 0 : want ? P.galEnterT : P.galEnterT * .6, ease: want ? 'land' : 'power2.in' }); }
    const on = gD > 0;
    GAL.formed = GAL.e >= 1 && gG >= 1 && u < H * .2; GAL.C = { x: Cx, y: Cy, CW, CH, SX, SY };
    // scrolled back: the grid stays where you left it; only once the photo is gone again does it return to clinic1, unseen
    if (!on && (GAL.x || GAL.y)) { GAL.tw?.kill(); GAL.x = GAL.y = 0; }
    if (on !== GAL.on) { GAL.on = on; galLay.style.visibility = on ? '' : 'hidden'; }
    const set = (c, k, v, f) => { if (c[k] !== v) { c[k] = v; f(v); } };   // write a style only when it really changes
    if (on) {
      const ra = Math.round(GAL.x), rb = Math.round(GAL.y), Hx = Cx + (ra - GAL.x) * SX, Hy = Cy + (rb - GAL.y) * SY;
      // the centre photo: on the front card (same place, size, corners) → the centre cell, corners going sharp
      const fp = pose(gFront), cw0 = FR.w * FAN.s, ch0 = FR.h * FAN.s;
      const ccx = mix(fcx + fp.x, Hx, gG), ccy = mix(fcy + fp.y, Hy, gG), cwN = mix(cw0, CW, gG), chN = mix(ch0, CH, gG), rr = mix(22 * FAN.s, P.galRad, gG);
      const fi = Math.round(gDe * DSTEPS), TL = ditherTiles(P.grid), T = P.grid * 4, md = (v, m) => ((v % m) + m) % m;
      const spread = mix(1.9, 1, GAL.e);   // the side photos start off the screen and glide in to their places
      for (const c of GCELL) {
        // each frame holds the grid place ≡ its slot (mod 5) nearest the view, so as the grid glides only frames far off
        // the screen (2.5 places away) take a new photo; the ones you see never swap (that swap was the flicker)
        const a = c.pi + 5 * Math.round((GAL.x - c.pi) / 5), b = c.pj + 5 * Math.round((GAL.y - c.pj) / 5), key = a + ',' + b;
        if (key !== c.k) { c.k = key; c.in.style.backgroundImage = `url(${GIMG[gIdx(a, b)]})`; }
        const home = a === ra && b === rb, da = a - ra, db = b - rb, es = c.el.style;
        if (home && (gG < 1 || fi < DSTEPS)) {   // only while it opens out of the card; once formed it moves like the rest
          const it = ccy - chN / 2 - (Hy - CH / 2), il = ccx - cwN / 2 - (Hx - CW / 2), ib = CH - it - chN, ir = CW - il - cwN;
          set(c, 'cp', `inset(${f2(it)}px ${f2(ir)}px ${f2(ib)}px ${f2(il)}px round ${f2(rr)}px)`, v => es.clipPath = v);
          set(c, 'tf', `translate3d(${f2(Hx - CW / 2)}px,${f2(Hy - CH / 2)}px,0)`, v => es.transform = v);
          set(c, 'it', `translate3d(${f2(-(Hx - Cx) * P.galPar)}px,${f2(-(Hy - Cy) * P.galParY)}px,0) scale(${mix(1.08, 1, gG).toFixed(4)})`, v => c.in.style.transform = v);
          // clinic1 comes through in the same dots, on the field's grid (as the page transition)
          set(c, 'mk', fi >= DSTEPS ? 'none' : TL[DSTEPS - fi], v => { es.maskImage = es.webkitMaskImage = v; es.maskSize = es.webkitMaskSize = T + 'px ' + T + 'px'; es.maskRepeat = es.webkitMaskRepeat = 'repeat'; });
          set(c, 'mp', `${f2(md((W % P.grid) / 2 - P.grid / 2 - (Hx - CW / 2), T))}px ${f2(md(-P.grid / 2 - (Hy - CH / 2), T))}px`, v => es.maskPosition = es.webkitMaskPosition = v);
          set(c, 'os', '1', v => es.opacity = v);
          continue;
        }
        set(c, 'mk', 'none', v => { es.maskImage = es.webkitMaskImage = v; });
        const x = Hx + da * SX * spread, y = Hy + db * SY * spread;
        let o = GAL.e > 0 && (GAL.e >= 1 || (Math.abs(da) <= 1 && Math.abs(db) <= 1)) ? 1 : 0;
        if (x + CW / 2 < -40 || x - CW / 2 > W + 40 || y + CH / 2 < -40 || y - CH / 2 > H + 40) o = 0;
        set(c, 'os', String(o), v => es.opacity = v);
        if (!o) continue;
        set(c, 'cp', `inset(0 round ${P.galRad}px)`, v => es.clipPath = v);
        set(c, 'tf', `translate3d(${f2(x - CW / 2)}px,${f2(y - CH / 2)}px,0)`, v => es.transform = v);
        set(c, 'it', `translate3d(${f2(-(x - Cx) * P.galPar)}px,${f2(-(y - Cy) * P.galParY)}px,0)`, v => c.in.style.transform = v);   // parallax: the photo lags its frame
      }
      GAL.rect = { x: ccx, y: ccy, hw: cwN / 2, hh: chN / 2 };
    }
    // the field's weight: glides from where it sat (card 01's spot, unscaled card size) to the card that ends up facing you
    // while the ring opens, then grows with the photo as it opens out of that card (one continuous path, no switch)
    if (gS > 0) {
      const fq = pose(gFront), fr = gH2 > 0 && GAL.rect ? GAL.rect : { x: fcx + fq.x, y: fcy + fq.y, hw: FR.w * FAN.s / 2, hh: FR.h * FAN.s / 2 };
      const b0 = DECKC || { x: FR.cx, y: FR.t + FR.h / 2 - u }, bk = smooth(0, .6, gA);
      GAL.w = { x: mix(b0.x, fr.x, bk), y: mix(b0.y, fr.y, bk), hw: mix(FR.w / 2, fr.hw, bk), hh: mix(FR.h / 2, fr.hh, bk) };
    } else GAL.w = null;
    // "Gallery": rises from its masks at the bottom, then moves onto the centre photo; it stays put while the grid pans
    const pT = clamp((gS - P.galTextAt) / P.galTextIn), pC = io3(clamp((gS - P.galCenterAt) / P.galCenterLen));
    if (Math.abs(pT - (GAL.pT ?? -1)) > .0005) { GAL.pT = pT; galTL.progress(pT); }
    // it rises in navy over the paper; as it moves onto the photo it turns softly into the lens (frosted, brighter, richer photo)
    const lk = pT > 0 ? smooth(.35, 1, pC) : 0;
    set(GAL, 'tv', pT > 0 && lk < 1 ? '' : 'hidden', v => galT.style.visibility = v);
    set(GAL, 'lv', lk > 0 ? 'visible' : 'hidden', v => galL.style.visibility = v);   // visible, not '': the stylesheet starts it hidden
    set(GAL, 'to', (1 - lk).toFixed(3), v => galT.style.opacity = v);
    set(GAL, 'lo', lk.toFixed(3), v => galL.style.opacity = v);
    if (pT > 0) { const gy = mix(H * P.galTextY, Cy, pC) - GAL.th / 2;
      set(GAL, 'ttf', `translate3d(${f2(cam.x * P.parX * .25)}px,${f2(gy + cam.y * P.parY * .25)}px,0)`, v => { galT.style.transform = v; galL.style.transform = v; }); }
  }
  nameEl.style.transform = `translate3d(${f2(NM.dx * k)}px,${f2(NM.ny * k)}px,0) scale(${mix(1, NM.ns, k).toFixed(4)})`;
  subEl.style.transform = `translate3d(${f2(NM.dx * k)}px,${f2(NM.sy * k)}px,0) scale(${mix(1, NM.ss, k).toFixed(4)})`;
  plate.style.opacity = smooth(.35, 1, k).toFixed(3);
  // plate crossfades in place (no slide); glossy: its sheen sweeps wider and faster than the card's, and follows the tilt harder
  pfoil.style.setProperty('--hx', f2(60 - cam.x * 26) + '%'); pfoil.style.setProperty('--hy', f2(50 - cam.y * 20) + '%');
  // the name's grain crossfades in with the card's shine (none at the start, as before)
  if (Math.abs(shineO - nGrainK) > .01 || (shineO === 0) !== (nGrainK === 0)) {
    nGrainK = shineO; nameEl.style.filter = shineO > 0 ? 'url(#ngrain)' : '';
    nGrainM.setAttribute('values', `0 0 0 0 .03  0 0 0 0 .07  0 0 0 0 .22  ${(-1.5 * shineO).toFixed(3)} 0 0 0 ${(1.05 * shineO).toFixed(3)}`);
  }
  pgloss.style.setProperty('--gx', f2(40 + cam.x * 45 + Math.sin(t * .4) * 10) + '%'); pgloss.style.setProperty('--gy', f2(20 + cam.y * 40) + '%');
  cue.style.opacity = (cueIn * (1 - smooth(0, H * .12, s))).toFixed(3);

  // the field's lava zone follows him: round the standing figure, then round the card
  const fold = smooth(aboutTop - H * .7, aboutTop - H * .05, s);
  const Z = { cx: mix(W / 2, FR.cx, k), cy: mix(H * .6, FR.t + FR.h / 2, k) - u, rx: mix(W * .42, FR.w * .78, k), ry: mix(H * .36, FR.h * .66, k), k: lavaIn * (1 - .35 * fold),
    wt: smooth(P.weightFrom, Math.max(P.weightFrom + .01, P.weightTo), s / H), wx: DECKC ? DECKC.x : FR.cx, wy: DECKC ? DECKC.y : FR.t + FR.h / 2 - u - bob, whw: FR.w / 2, whh: FR.h / 2 };
  if (GAL.w) Object.assign(Z, { wx: GAL.w.x, wy: GAL.w.y, whw: GAL.w.hw, whh: GAL.w.hh });
  // the photo's dots sit on the field's grid (only matters while it pixelates in, at the top)
  if (REV.lvl < STEPS) { const R = fig.getBoundingClientRect(), st = P.grid, fsy = s * P.fieldPar; gridOff = [(W % st) / 2 - R.left, -(fsy % st) - R.top]; }

  // Fold 2: lines arrive one by one on scroll (aboutAt + i·aboutGap screens), leave reversed at aboutExit (last line first)
  const scr = s / H, exitAt = Math.max(P.aboutExit, P.aboutAt + (LINES.length - 1) * P.aboutGap + P.aboutIn + P.aboutHold);   // every line stays at least aboutHold screens
  // scrubbed by scroll (no autoplay): each line's timeline progress is its own window of scroll screens.
  // In: aboutAt + i·aboutGap → + aboutIn. Out (entry reversed, last line first): exitAt + (n-1-i)·aboutGap/2 → + aboutOut.
  const nL = LINES.length;
  for (const L of LINES) {
    const pin = clamp((scr - P.aboutAt - L.i * P.aboutGap) / P.aboutIn);
    const pout = 1 - clamp((scr - exitAt - (nL - 1 - L.i) * P.aboutGap * .5) / P.aboutOut);
    const pr = Math.min(pin, pout);
    if (Math.abs(pr - L.pr) > .0005) { L.pr = pr; L.tl.progress(pr); }
  }
  // Fold 3 title: scrubbed like the About lines (specAt + i·specGap → + specIn); it leaves with the fold (u)
  for (const L of SPEC) {
    const pin = clamp((scr - P.specAt - L.i * P.specGap) / P.specIn), pout = 1 - clamp((scr - GAL.at - .3 - (SPEC.length - 1 - L.i) * P.specGap * .5) / P.aboutOut);
    const pr = Math.min(pin, pout);
    if (Math.abs(pr - L.pr) > .0005) { L.pr = pr; L.tl.progress(pr); }
  }
  specLay.style.transform = `translate3d(${f2(cam.x * P.parX * .3)}px,${f2(cam.y * P.parY * .3 - u)}px,0)`;
  // the block turns inward as the card's mirror (its left edge back), with the camera, and drifts up a touch (parallax)
  const drift = Math.max(0, scr - P.aboutAt) * H * P.aboutPar;
  aboutLay.style.transformOrigin = `${f2(COL.cx)}px ${f2(COL.cy)}px`;
  aboutLay.style.transform = `perspective(1100px) translate3d(${f2(cam.x * P.parX * .45)}px,${f2(cam.y * P.parY * .45 - u - drift)}px,${f2(-P.depth * .5 * k)}px) rotateY(${(-k * P.cardRot + cam.x * P.parRot).toFixed(3)}deg) rotateX(${(k * 2.5 - cam.y * P.parRot * .6).toFixed(3)}deg)`;

  drawField(now + CLK, s, Z, fold);
  if (REV.appear > 0) drawCard(t);
});

// ---------- title takes you home (the menu is glassmenu.js) ----------
titleX.onclick = () => lenis.scrollTo(0, { duration: 1.6, easing: x => 1 - Math.pow(1 - x, 4) });
// ---------- boot ----------
glInit(); layout(); load();
addEventListener('resize', () => layout());
// only what is still being worked on; every other group is decided (the values above are the approved ones)
panel(S, DEF, { title: 'hero v4', actions: { replay: () => location.reload() }, onChange: k => { layout(); MENU.onParam(k); }, groups: ['performance', 'gallery', 'transition', 'menu', 'focus', 'landing', 'deck', 'card art'] });
