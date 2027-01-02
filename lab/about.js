// About page, scaffold (2027-01-02). See about.html.
//
// THE YEAR COUNTER, ported from daddyyankee (IdeaVault sites/s005-daddyyankee, app.js: fp / Db / ka / Fb / Hb, config `wt`):
//   span: from the section's top at mid-screen to its bottom at mid-screen (scrubbed)
//   year: piecewise linear between anchors; each entry's year is reached as the entry's top crosses mid-screen
//   digits: each a masked roller 0–9(0); only digits that change roll; digit i moves only in the last unit of the digits
//           below it (ka); each higher digit lags 0.12 s
//   settle 0.6 (power2.inOut) towards whole years · inertia 0.45 s power3.out, stagger 0.12
//   fast (> 12 years/s, hysteresis ×0.6): quick rolls 0.3 s power2.out, stagger 0.05
//   after 0.3 s still: snap to the exact year 0.6 s power2.inOut, stagger 0.12
//   eras: masked slide ±140 %, 0.6 s power3.inOut (theirs had one change; ours has two)
import Lenis from './vendor/lenis.mjs';
import { live, panel } from './lab.js';
import { FIELD_S, createField, clock, cardRect, weightRect } from './field.js';
import { MQ_S, AFFIL, createMarquee } from './marquee.js';   // the home field (hero4 drawField), shared
import { PHOTO_S, createDitherImage } from './dither.js';    // the home photo shader (hero4), shared
import { TR_S, initTransitions, fadeChromeIn, settleField } from './transition.js';
import { MENU_S, glassMenu } from './glassmenu.js';

const S = {
  ...MENU_S, ...FIELD_S, ...PHOTO_S, ...TR_S, ...MQ_S,
  heroWK:   { v: 1, min: 0, max: 2.5, step: .05, g: 'weight', h: 'how heavily the hero weighs on the field' },
  heroWW:   { v: .34, min: .05, max: 1, step: .01, g: 'weight', h: 'width of his weight, share of the photo' },
  swell: { ...FIELD_S.swell, v: 0 },   // curators 2027-01-02: flat dots on About (crests don't grow them)
  // the hero landing: hero4's values
  morphLen: { v: 1.9, min: .6, max: 4, step: .05, g: 'landing', h: 's: dots appear → full-resolution photo' },
  zoomAt:   { v: .6, min: 0, max: .95, step: .01, g: 'landing', h: 'share of the morph when the zoom + titles start' },
  landLen:  { v: 1.8, min: .4, max: 4, step: .05, g: 'landing', h: 's the zoom + titles take (land ease)' },
  photoFrom:{ v: .85, min: .4, max: 1, step: .01, g: 'landing', h: 'photo size before the zoom' },
  nameFrom: { v: .8, min: .4, max: 1, step: .01, g: 'landing', h: 'front text size before the zoom (nearest: grows most)' },
  backFrom: { v: .92, min: .4, max: 1, step: .01, g: 'landing', h: 'back text size as it slides down (farthest: grows least)' },
  // hero layout (curators set it up with these)
  imgH:     { v: 87, min: 30, max: 110, step: .5, g: 'hero', h: 'photo height, svh (stands on the bottom edge)' },
  imgX:     { v: 0, min: -60, max: 60, step: .5, g: 'hero', h: 'photo left/right, % of the screen width' },
  imgY:     { v: 0, min: -40, max: 40, step: .5, g: 'hero', h: 'photo up/down, svh (+ = down)' },
  backFit:  { v: 1, min: .3, max: 1.6, step: .01, g: 'hero', h: 'back text size: width as a share of the screen' },
  backTop:  { v: 11, min: -10, max: 80, step: .5, g: 'hero', h: 'back text top, svh' },
  backX:    { v: 0, min: -50, max: 50, step: .5, g: 'hero', h: 'back text left/right, % of the screen width' },
  nameFit:  { v: .95, min: .3, max: 1.6, step: .01, g: 'hero', h: 'front text size: width as a share of the screen' },
  nameTop:  { v: 64.5, min: 20, max: 95, step: .5, g: 'hero', h: 'front text top, svh' },
  nameX:    { v: 0, min: -50, max: 50, step: .5, g: 'hero', h: 'front text left/right, % of the screen width' },
  subPx:    { v: 13, min: 8, max: 24, step: .5, g: 'hero', h: 'credentials size, px' },
  subGap:   { v: .3, min: 0, max: 3, step: .05, g: 'hero', h: 'gap between the name and the credentials, × name size' },
  parBack:  { v: .45, min: 0, max: 1, g: 'landing', h: 'scroll parallax: back text moves at (1 − this) of the page' },
  parFig:   { v: .22, min: 0, max: 1, g: 'landing', h: 'scroll parallax: photo' },
  navFrostAt:  { v: .02, min: 0, max: 2, step: .01, g: 'navbar', h: 'navbar starts to frost at … screens' },
  navFrostEnd: { v: 1.1, min: .1, max: 3, step: .01, g: 'navbar', h: 'navbar fully frosted at … screens' },
  fillBand:    { v: .25, min: .05, max: .6, step: .01, g: 'text', h: 'letters fill over this share of the screen as a line crosses mid-screen' },
  hud:         { v: 'on', opts: ['on', 'off'], g: 'text' },
};
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const gsap = window.gsap;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); };

// ---------- scroll + menu ----------
const lenis = new Lenis({ lerp: .1 });
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
const FIELD = createField($('field'), P, { scroll: () => lenis.animatedScroll ?? scrollY });
initTransitions({ P, scroll: () => lenis.animatedScroll ?? scrollY, onLeave: () => lenis.stop(), before: () => { if (!MENU.isOpen()) return 0; const d = MENU.closeDur(); MENU.setOpen(false); return d * P.trAfter; } });
const MENU = glassMenu({ P, button: $('menu'), current: 'About', onOpen: () => lenis.stop(), onClose: () => lenis.start() });

// ---------- hero: back text · photo · front text, landing as home (hero4 enter()) ----------
window.CustomEase.create('land', 'M0,0 C0.19,1 0.22,1 1,1');
const hback = $('hback'), hfig = $('hfig'), hfront = $('hfront'), hname = $('hname'), hsub = $('hsub');
hname.innerHTML = [...hname.textContent].map(c => `<span class="cm"><span>${c}</span></span>`).join('');
const nameChars = [...hname.querySelectorAll('.cm > span')];
const PHOTO = createDitherImage($('hcv'), $('himg'), P, { scroll: () => lenis.animatedScroll ?? scrollY });
const LAND = { z: 0 }, HB = { land: 0 };
gsap.set([...nameChars, hsub], { yPercent: 110 });
function layoutHero() {
  hfig.style.height = P.imgH + 'svh'; hfig.style.bottom = (-P.imgY) + 'svh'; hfig.style.marginLeft = P.imgX + 'vw';
  hback.style.top = P.backTop + 'svh'; hback.style.marginLeft = P.backX + 'vw';
  hfront.style.top = P.nameTop + 'svh'; hfront.style.marginLeft = P.nameX + 'vw';
  const sb = hsub.closest('.hsub'); sb.style.fontSize = P.subPx + 'px';
  // fit each text to a share of the screen width: measure the text itself (not its full-width box)
  const fit = (el, share) => { el.style.fontSize = '100px'; el.style.width = 'max-content'; const w = el.offsetWidth; el.style.width = ''; el.style.fontSize = (100 * innerWidth * share / w) + 'px'; };
  fit(hback, P.backFit); fit(hname, P.nameFit);
  sb.style.marginTop = (parseFloat(hname.style.fontSize) * P.subGap) + 'px';
  HB.land = -(hback.offsetTop + hback.offsetHeight * 1.2 + 40);   // the back text starts fully above the screen
  PHOTO.resize();
}
// the hero weighs on the field: a slim column through his body (the photo is a cut-out, so not its box); rings go out from him
const HEROW = { k: 0 };
function heroWeight() { const r = hfig.getBoundingClientRect(), hw = r.width * P.heroWW / 2, top = r.top + r.height * .12;
  return { x: r.left + r.width / 2, y: (top + r.bottom) / 2, hw, hh: (r.bottom - top) / 2, k: HEROW.k * P.heroWK }; }
async function landHero() {
  try { await Promise.all([PHOTO.load(), document.fonts.ready]); } catch {}
  layoutHero();
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('tr-in')));   // start state is set: show
  settleField(2.2, .2);   // arrived through a transition: the neutral field settles into this page's
  const m0 = .3, mL = P.morphLen, m1 = m0 + mL, zAt = m0 + P.zoomAt * mL, land = { duration: P.landLen, ease: 'land' }, tl = gsap.timeline();
  tl.add(() => FIELD.drop(innerWidth / 2, innerHeight * .45, 1.3), .2);
  PHOTO.build(tl, m0, mL);
  tl.to(LAND, { z: 1, ...land }, zAt)
    .to([...nameChars, hsub], { yPercent: 0, ...land, stagger: .03 }, zAt)
    .to(HEROW, { k: 1, duration: 1.8, ease: 'power2.inOut' }, zAt)          // his weight on the field comes in as the photo resolves
    .add(() => { const r = hfig.getBoundingClientRect(); FIELD.drop(r.left + r.width / 2, r.top + r.height * .45, 1); }, m1 - .2);   // and a wave out of him as he lands
  fadeChromeIn(['.brand', '.menu'], m1 - .5);
}
landHero();

// ---------- letter fill (like the About lines on the home page): grey → navy as the line crosses mid-screen ----------
const fills = [...document.querySelectorAll('.fill')].map(el => {
  el.innerHTML = el.textContent.split(' ').map(w => `<span style="white-space:nowrap">${[...w].map(c => `<span class="c">${c}</span>`).join('')}</span>`).join(' ');
  return { el, cs: [...el.querySelectorAll('.c')], n: -1 };
});
function drawFills() {
  const mid = innerHeight / 2, band = innerHeight * P.fillBand;
  for (const f of fills) {
    const r = f.el.getBoundingClientRect();
    const k = clamp((mid + band / 2 - r.top) / (r.height + band));
    const n = Math.round(k * f.cs.length);
    if (n === f.n) continue;
    for (let i = 0; i < f.cs.length; i++) f.cs[i].classList.toggle('on', i < n);
    f.n = n;
  }
}

// ---------- the year counter ----------
const WT = { settle: .6, settleEase: 'power2.inOut', inertia: .45, inertiaStagger: .12, inertiaEase: 'power3.out', snapDelay: .3, snapDuration: .6,
  snapEase: 'power2.inOut', fastSpeed: 12, fastDuration: .3, fastEase: 'power2.out', eraDuration: .6, eraEase: 'power3.inOut' };
const tl = $('tl'), yearEl = $('year'), eraEl = $('era');
const Y0 = +tl.dataset.start, Y1 = +tl.dataset.end;
const entries = [...tl.querySelectorAll('.tl-entry')];
const ERAS = [['Training', -Infinity], ['Practice', 1999], ['The clinic', 2001]];   // [label, from year]; years are placeholders

// Db: one masked roller per digit (cells 0..9 and a trailing 0, so 9 → 0 rolls on)
const NDIG = String(Y1).length;
yearEl.innerHTML = Array.from({ length: NDIG }, () => `<span class="mk"><span class="ro">${Array.from({ length: 11 }, (_, i) => `<span>${i % 10}</span>`).join('')}</span></span>`).join('');
const cols = [...yearEl.querySelectorAll('.ro')].reverse().map(ro => {   // cols[0] = units
  const c = { ro, proxy: { p: 0 }, tween: null, motion: null, last: '' };
  c.apply = () => { const t = `translate3d(0,${(-((c.proxy.p % 10 + 10) % 10)).toFixed(4)}em,0)`; if (t !== c.last) ro.style.transform = c.last = t; };
  return c;
});
function layoutYear() {   // turned -90°: the strip reads bottom to top; push it down by its own length
  yearEl.style.width = 'max-content'; const w = yearEl.scrollWidth; yearEl.style.width = w + 'px'; yearEl.style.transform = `translateY(${w}px) rotate(-90deg)`;
}

// ka: send every digit towards the value r; motion = { duration, stagger, ease } or null (jump)
function ka(r, motion) {
  r = Math.round(Math.max(0, r) * 1e6) / 1e6;
  cols.forEach((o, i) => {
    const s = Math.pow(10, i); let a;
    if (i === 0) a = r; else { const u = r % s; a = Math.floor(r / s) + Math.max(0, u - (s - 1)); }
    if (!motion || motion.duration <= 0) { gsap.killTweensOf(o.proxy); o.tween = null; o.proxy.p = a; o.apply(); return; }
    const l = a - o.proxy.p; if (Math.abs(l) >= 10) o.proxy.p = a - l % 10;
    if (o.tween && o.motion === motion) { o.tween.resetTo('p', a, o.proxy.p); return; }
    o.motion = motion;
    o.tween = gsap.to(o.proxy, { p: a, duration: motion.duration + i * motion.stagger, ease: motion.ease, overwrite: true, onUpdate: o.apply });
  });
}
const settleEase = gsap.parseEase(WT.settleEase);
const Fb = v => { const r = Math.floor(v), o = v - r; return r + lerp(o, settleEase(o), WT.settle); };   // settle towards whole years
const M = { normal: { duration: WT.inertia, stagger: WT.inertiaStagger, ease: WT.inertiaEase },
  fast: { duration: WT.fastDuration, stagger: .05, ease: WT.fastEase },
  snap: { duration: WT.snapDuration, stagger: WT.inertiaStagger, ease: WT.snapEase } };

// eras (Hb/Ib, generalised to several): the current label slides out, the next slides in from the other side
let eraIdx = -1, eraSpan = null;
function setEra(i, dir) {
  if (i === eraIdx) return;
  const old = eraSpan, s = document.createElement('span'); s.textContent = ERAS[i][0]; eraEl.append(s); eraSpan = s;
  if (eraIdx < 0) { eraIdx = i; return; }
  gsap.fromTo(s, { yPercent: dir > 0 ? 140 : -140 }, { yPercent: 0, duration: WT.eraDuration, ease: WT.eraEase });
  if (old) gsap.to(old, { yPercent: dir > 0 ? -140 : 140, duration: WT.eraDuration, ease: WT.eraEase, onComplete: () => old.remove() });
  eraIdx = i;
}
const eraOf = y => ERAS.reduce((k, e, i) => (y >= e[1] ? i : k), 0);

// anchors: [progress, year]
let T = [[0, Y0], [1, Y1]], span = { start: 0, end: 1 };
function measure() {
  const top = tl.getBoundingClientRect().top + scrollY;
  span = { start: top - innerHeight / 2, end: top + tl.offsetHeight - innerHeight / 2 };
  const q = span.end - span.start || 1;
  const a = entries.map(e => [clamp((e.getBoundingClientRect().top + scrollY - innerHeight / 2 - span.start) / q), +e.dataset.year]);
  T = [[0, Y0], ...a, [1, Y1]].sort((x, y) => x[0] - y[0]);
  layoutYear();
}
function Q(p) {
  for (let q = 0; q < T.length - 1; q++) { const [a, ya] = T[q], [b, yb] = T[q + 1]; if (p <= b) return b - a <= 0 ? yb : lerp(ya, yb, clamp((p - a) / (b - a))); }
  return T[T.length - 1][1];
}
const Cn = { v: Y0, b: Y0, t: performance.now(), C: 0, fast: false, snapAt: 0, timer: null };
function update(v) {            // their P()
  const now = performance.now(), dt = Math.max(1, now - Cn.t) / 1000;
  Cn.C = lerp(Cn.C, Math.abs(v - Cn.b) / dt, .35); Cn.b = v; Cn.t = now;
  Cn.fast = Cn.fast ? Cn.C > WT.fastSpeed * .6 : Cn.C > WT.fastSpeed;
  const target = Cn.fast ? Math.round(v) : Fb(v), motion = Cn.fast ? M.fast : M.normal;
  ka(target, motion); setEra(eraOf(target), Math.sign(target - (Cn.lastT ?? target)) || 1); Cn.lastT = target;
  const wait = Math.max(WT.snapDelay, motion.duration);
  Cn.snapAt = now + wait * 1000; Cn.timer ??= setTimeout(snap, wait * 1000);
}
function snap() {               // their N()
  const z = Cn.snapAt - performance.now();
  if (z > 1) { Cn.timer = setTimeout(snap, z); return; }
  Cn.timer = null; Cn.C = 0; Cn.fast = false;
  const y = clamp(Math.round(Cn.v), Math.min(Y0, Y1), Math.max(Y0, Y1));
  ka(y, M.snap); setEra(eraOf(y), Math.sign(y - (Cn.lastT ?? y)) || 1); Cn.lastT = y;
}
ka(Y0, null); setEra(0, 1);

// ---------- videos: a tap swaps the poster for the real player ----------
document.querySelectorAll('.vbox').forEach(b => b.addEventListener('click', () => {
  if (b.querySelector('iframe')) return;
  b.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`);
}, { once: false }));
// the glass buttons press in and spring back (the Navigate button's feel)
document.querySelectorAll('.gbtn').forEach(el => {
  const host = el.closest('.vbox') || el;
  host.addEventListener('pointerdown', () => gsap.to(el, { scale: .93, duration: .16, ease: 'power2.out', overwrite: 'auto' }));
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) host.addEventListener(ev, () => gsap.to(el, { scale: 1, duration: .8, ease: 'elastic.out(1,.35)', overwrite: 'auto' }));
});

// ---------- frame ----------
const hud = $('hud');
// ---------- trusted by his peers: the associations lane (home's wavy logo lane) on a frosty glass pane ----------
const felLane = $('felLane'), FEL = createMarquee({ lane: felLane, list: $('felList'), P, logos: ['ips', 'pmch', 'apa', 'practo', 'cip', 'healthplix', 'mirchi'].map(k => AFFIL[k]) });
let felT = performance.now();
gsap.ticker.add(() => { const now = performance.now(), dt = Math.min(.05, (now - felT) / 1000); felT = now;
  const r = felLane.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) FEL.tick(dt, lenis.velocity, lenis.direction); });
function resize() { layoutHero(); measure(); FEL.build(); }
addEventListener('resize', resize);
document.fonts?.ready.then(() => { measure(); FEL.build(); });
addEventListener('load', measure);

gsap.ticker.add(() => {
  const s = lenis.animatedScroll ?? scrollY, sc = s / innerHeight;
  // like home: ripples at the top, crossfading into the noisy sine as the timeline arrives (hero4: hero → About fold)
  const tlTop = span.start + innerHeight / 2, fold = smooth(tlTop - innerHeight * .7, tlTop - innerHeight * .05, s);
  const tlR = document.querySelector('.tl-right');   // the timeline's right half: a dark card, weighing on the field
  FIELD.draw(clock(), fold, { cards: [cardRect(tlR, 18)], weights: [heroWeight(), weightRect(tlR, 1)] });
  // hero layers: the landing zoom (nearer grows more) + scroll parallax (farther moves slower)
  const lz = LAND.z;
  hback.style.transform = `translate3d(0,${(HB.land * (1 - lz) + s * P.parBack).toFixed(2)}px,0) scale(${(P.backFrom + (1 - P.backFrom) * lz).toFixed(4)})`;
  hfig.style.transform = `translate3d(-50%,${(s * P.parFig).toFixed(2)}px,0) scale(${(P.photoFrom + (1 - P.photoFrom) * lz).toFixed(4)})`;
  hfront.style.transform = `scale(${(P.nameFrom + (1 - P.nameFrom) * lz).toFixed(4)})`;
  PHOTO.draw(performance.now() / 1000);
  drawFills();
  MENU.setFrost(smooth(P.navFrostAt, Math.max(P.navFrostAt + .01, P.navFrostEnd), sc));
  const p = clamp((s - span.start) / (span.end - span.start || 1)), v = Q(p);
  if (Math.abs(v - Cn.v) > 1e-4) { Cn.v = v; update(v); }
  if (P.hud === 'on') hud.textContent = `scroll ${sc.toFixed(2)} screens\ntimeline ${(p * 100) | 0}%  year ${v.toFixed(2)}${Cn.fast ? '  fast' : ''}\nera ${ERAS[Math.max(0, eraIdx)][0]}  (years: placeholder)`;
  hud.style.display = P.hud === 'on' ? '' : 'none';
});

resize();
panel(S, DEF, { title: 'about', onChange: k => { MENU.onParam(k); layoutHero(); if (k.startsWith('mq')) FEL.build(); }, groups: ['hero', 'landing', 'transition', 'navbar', 'text', 'field', 'weight', 'logos', 'photo', 'menu'] });
