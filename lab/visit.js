// Visit & Consult (2027-01-02). See visit.html.
// The hero for the page transition: the title. The field settles (as on About), "Visit & Consult" rises through its masks,
// then the two rows rise one after the other and their little dot graphics spring in. Nothing pops: every entry is eased.
// Rows: santalarch's accordion (vault s004): tap a row and its body opens (height 0 → auto, land ease) while its contents
// rise in; opening one closes the other, and the page glides so the opened row sits near the top.
// Graphics, in the field's dots (a shape painted into a tiny canvas, one pixel per dot; dot size = coverage):
//   walking figure (In person): a simple body-and-limbs walk cycle; open → he sits down in meditation (elastic morph), closed → walks on
//   opening a row sends a ripple of the field's dots out of its graphic
//   the rows are dark cards (home's navy end screen, drawn by the field with pale dots inside); the header and the cards weigh on the field
//   phone (Online): twirls now and then (anticipation squash, then an elastic spin that overshoots and settles), with signal
//   waves; tap → a double spin with a big elastic pop
// Map: map.js (shared with the map.html bench), drawn only while In person is open and on screen. Navigate: hazy glass.
import Lenis from './vendor/lenis.mjs';
import { live, panel, clamp } from './lab.js';
import { FIELD_S, createField, clock, cardRect, weightRect } from './field.js';
import { TR_S, initTransitions, fadeChromeIn, settleField } from './transition.js';
import { MENU_S, glassMenu } from './glassmenu.js';
import { MAP_S, createMap } from './map.js';

const S = {
  ...MENU_S, ...FIELD_S, ...TR_S, ...MAP_S,
  swell: { ...FIELD_S.swell, v: 0 },   // flat dots, as on About
  navFrostAt:  { v: .02, min: 0, max: 2, step: .01, g: 'navbar', h: 'navbar starts to frost at … screens' },
  navFrostEnd: { v: 1.1, min: .1, max: 3, step: .01, g: 'navbar', h: 'navbar fully frosted at … screens' },
  openT:   { v: .95, min: .3, max: 2, step: .05, g: 'rows', h: 's: a row opens (land ease)' },
  textT:   { v: 1.35, min: .3, max: 3, step: .05, g: 'rows', h: 's: each letter rises out of its mask as a row opens (power3.out)' },
  textStag:{ v: .35, min: 0, max: 1.5, step: .01, g: 'rows', h: 's: the letters of one block, first to last' },
  reelEnd: { v: 1, min: 0, max: 3, step: .05, g: 'rows', h: 's after the row has opened: the phone number\'s last digit lands' },
  waveEvery:{ v: 2.3, min: .8, max: 6, step: .1, g: 'rows', h: 's between the little dither waves an open row\'s graphic sends out' },
  waveAmp: { v: .38, min: 0, max: 1.5, step: .01, g: 'rows', h: 'strength of those waves' },
  closeT:  { v: .7, min: .2, max: 2, step: .05, g: 'rows', h: 's: a row closes' },
  hud:     { v: 'on', opts: ['on', 'off'], g: 'rows', h: 'scroll position in screens, while scrolling' },
};
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const gsap = window.gsap;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); };
window.CustomEase.create('land', 'M0,0 C0.19,1 0.22,1 1,1');
const LANDF = gsap.parseEase('land'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- scroll, field, transitions, menu ----------
const lenis = new Lenis({ lerp: .1 });
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
const scrollPos = () => lenis.animatedScroll ?? scrollY;
const FIELD = createField($('field'), P, { scroll: scrollPos });
initTransitions({ P, scroll: scrollPos, onLeave: () => lenis.stop(), before: () => { if (!MENU.isOpen()) return 0; const d = MENU.closeDur(); MENU.setOpen(false); return d * P.trAfter; } });
const MENU = glassMenu({ P, button: $('menu'), current: 'Visit & Consult', onOpen: () => lenis.stop(), onClose: () => lenis.start() });

// ---------- dot graphics ----------
const INK = '#cbf4f9', ACC = '#0e95ad';   // on the dark cards: ice dots, light-teal accents
function dotGraphic(canvas, paint) {
  const SZ = 84, G = 2.8, n = Math.round(SZ / G), dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(SZ * dpr);
  const off = new OffscreenCanvas(n, n), o = off.getContext('2d', { willReadFrequently: true }), c = canvas.getContext('2d');
  return t => {
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, n, n); o.setTransform(n / 100, 0, 0, n / 100, 0, 0);
    paint(o, t);
    const d = o.getImageData(0, 0, n, n).data, pN = new Path2D(), pT = new Path2D();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = (j * n + i) * 4, a = d[q + 3] / 255; if (a < .05) continue;
      const r = G * .5 * Math.sqrt(a) * 1.05, x = (i + .5) * G, y = (j + .5) * G, p = d[q] > 128 ? pT : pN;   // red paint = teal dots
      p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.2832);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, SZ, SZ);
    c.fillStyle = INK; c.fill(pN); c.fillStyle = ACC; c.fill(pT);
  };
}
// the walker: a body-and-limbs rig facing right, walking on the spot. m 0 → 1 morphs him into sitting in meditation
// (cross-legged, hands on the knees, breathing); WK carries the squash of the change
const WK = { sx: 1, sy: 1, y: 0, in: 0, m: 0 };
const LOTUS = { hip: [50, 80], legs: [[[71, 86], [43, 90]], [[29, 86], [58, 89]]], arms: [[[63, 68], [70, 81]], [[37, 68], [30, 81]]] };
const lp = (a, b, m) => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
function walkPose(t) {
  const ph = t * 2 * Math.PI / 1.15, bob = 2.4 * Math.abs(Math.sin(ph)), lean = 2.5, hip = [50, 57 - bob], sh = [50 + lean, 34 - bob];
  // swing: the leg moves forward (cos > 0) with the knee bent; stance: straight, the foot travels back under him
  const leg = p => { const a = .46 * Math.sin(p), b = .1 + .8 * Math.pow(Math.max(0, Math.cos(p + .25)), 1.3);
    const k = [hip[0] + 19 * Math.sin(a), hip[1] + 19 * Math.cos(a)]; return [k, [k[0] + 19 * Math.sin(a - b), k[1] + 19 * Math.cos(a - b)]]; };
  const arm = p => { const a = -.42 * Math.sin(p), e = [sh[0] + 14 * Math.sin(a), sh[1] + 14 * Math.cos(a)]; return [e, [e[0] + 13 * Math.sin(a + .45), e[1] + 13 * Math.cos(a + .45)]]; };
  return { hip, sh: [50 + lean, 31 - bob], neck: sh, head: [51 + lean, 20 - bob], legs: [leg(ph), leg(ph + Math.PI)], arms: [arm(ph), arm(ph + Math.PI)] };
}
const walk = dotGraphic($('gWalk'), (o, t) => {
  const m = WK.m, W0 = walkPose(t), br = Math.sin(t * 2 * Math.PI / 4.6) * 1.1 * clamp(m);   // a slow breath once seated
  const Lsh = [50, 53 - br], Lhead = [50, 41 - br];
  const hip = lp(W0.hip, LOTUS.hip, m), top = lp(W0.sh, Lsh, m), neck = lp(W0.neck, [Lsh[0], Lsh[1] + 2], m), head = lp(W0.head, Lhead, m);
  o.save(); o.translate(50, 94 + WK.y); o.scale(WK.sx * WK.in, WK.sy * WK.in); o.translate(-50, -94);
  o.globalAlpha = .28; o.fillStyle = '#000'; o.beginPath(); o.ellipse(50, 95, 16 + 8 * m, 2.6, 0, 0, 6.2832); o.fill();   // his shadow
  o.lineCap = o.lineJoin = 'round'; o.strokeStyle = '#000';
  const far = .5 + .4 * clamp(m), toe = 5 * (1 - clamp(m));
  const leg = (i, al) => { const k = lp(W0.legs[i][0], LOTUS.legs[i][0], m), f = lp(W0.legs[i][1], LOTUS.legs[i][1], m);
    o.globalAlpha = al; o.lineWidth = 7; o.beginPath(); o.moveTo(...hip); o.lineTo(...k); o.lineTo(...f); if (toe > .3) o.lineTo(f[0] + toe, f[1] + .5); o.stroke(); };
  const arm = (i, al) => { const e = lp(W0.arms[i][0], LOTUS.arms[i][0], m), h = lp(W0.arms[i][1], LOTUS.arms[i][1], m);
    o.globalAlpha = al; o.lineWidth = 6; o.beginPath(); o.moveTo(...neck); o.lineTo(...e); o.lineTo(...h); o.stroke(); };
  leg(1, far); arm(1, far);                       // far side, fainter (smaller dots)
  o.globalAlpha = 1; o.lineWidth = 8; o.beginPath(); o.moveTo(...hip); o.lineTo(...top); o.stroke();
  o.beginPath(); o.arc(head[0], head[1], 8, 0, 6.2832); o.fillStyle = '#000'; o.fill();
  leg(0, 1); arm(0, 1);
  o.restore();
});
function sit(on) {   // open: he sits down into meditation; close: he gets up and walks on. A squash, then an elastic settle
  if (reduced) { WK.m = on ? 1 : 0; return; }
  gsap.killTweensOf(WK, 'm,sx,sy');
  gsap.timeline().to(WK, { sy: .82, sx: 1.12, duration: .14, ease: 'power2.in' })
    .to(WK, { m: on ? 1 : 0, duration: 1.5, ease: 'elastic.out(1,.55)' })
    .to(WK, { sy: 1, sx: 1, duration: 1.1, ease: 'elastic.out(1.1,.35)' }, '<');
}
const ripple = (cv, A = 1.15) => { const r = cv.getBoundingClientRect(); FIELD.drop(r.left + r.width / 2, r.top + r.height / 2, A); };   // dither ripples out of the graphic
// the phone: twirls (turning about its upright axis, drawn as a flat card whose width is cos of the turn), signal waves
const PH = { th: 0, s: 1, sq: 1, in: 0 };
const phone = dotGraphic($('gPhone'), (o, t) => {
  // signal waves either side, teal (red paint), travelling out
  o.save(); o.translate(50, 52); o.lineCap = 'round'; o.strokeStyle = '#f00';
  for (let q = 0; q < 2; q++) { const p = (t / 1.9 + q / 2) % 1, r = 27 + p * 21; o.globalAlpha = (1 - p) * .95 * PH.in; o.lineWidth = 4;
    for (const a0 of [0, Math.PI]) { o.beginPath(); o.arc(0, 0, r, a0 - .55, a0 + .55); o.stroke(); } }
  const cs = Math.cos(PH.th), w = Math.sign(cs || 1) * Math.max(.06, Math.abs(cs));
  o.scale(w * PH.s * (2 - PH.sq) * PH.in, PH.s * PH.sq * PH.in); o.globalAlpha = 1; o.strokeStyle = o.fillStyle = '#000';
  o.lineWidth = 5; o.beginPath(); o.roundRect(-15, -27, 30, 54, 7); o.stroke();
  if (cs > 0) { o.globalAlpha = .32; o.beginPath(); o.roundRect(-10, -20, 20, 35, 3); o.fill();
    o.globalAlpha = 1; o.lineWidth = 2.2; o.beginPath(); o.moveTo(-4, -23.5); o.lineTo(4, -23.5); o.stroke(); o.beginPath(); o.arc(0, 21, 2.2, 0, 6.2832); o.fill(); }
  else { o.beginPath(); o.arc(-7, -18, 3.2, 0, 6.2832); o.fill(); o.globalAlpha = .35; o.beginPath(); o.arc(0, 2, 5, 0, 6.2832); o.fill(); }
  o.restore();
});
let nextTwirl = null;
function twirl(strong) {
  gsap.killTweensOf(PH, 'th,s,sq');
  const spins = strong ? 2 : 1, tl = gsap.timeline();
  tl.to(PH, { sq: strong ? .78 : .88, s: strong ? 1.2 : .95, duration: strong ? .14 : .2, ease: 'power2.in' })      // anticipation
    .to(PH, { th: `+=${(spins * 2 * Math.PI).toFixed(4)}`, duration: strong ? 1.9 : 1.45, ease: strong ? 'elastic.out(1,.33)' : 'elastic.out(1,.5)' })
    .to(PH, { sq: 1, s: 1, duration: strong ? 1.2 : .95, ease: 'elastic.out(1.1,.32)' }, '<');
}
function idleTwirl() { if (!reduced) twirl(false); nextTwirl = gsap.delayedCall(4.2, idleTwirl); }

// ---------- rows ----------
// letters in their own roomy masks, words kept whole (the home's About lines / the hero name): they rise, power3.out, in order
const SKIP = 'svg,canvas,i,.big';
function slotify(root) {
  const out = [];
  const go = n => { for (const c of [...n.childNodes]) {
    if (c.nodeType === 3) { if (!c.textContent.trim()) continue; const f = document.createDocumentFragment();
      for (const part of c.textContent.split(/(\s+)/)) { if (!part) continue; if (/^\s+$/.test(part)) { f.append(' '); continue; }
        const w = document.createElement('span'); w.className = 'w';
        for (const ch of part) { const m = document.createElement('span'), x = document.createElement('span'); m.className = 'am'; x.className = 'c'; x.textContent = ch; m.append(x); w.append(m); out.push(x); }
        f.append(w); }
      c.replaceWith(f); }
    else if (c.nodeType === 1 && !c.matches(SKIP)) go(c); } };
  go(root); return out;
}
// the phone number: a slot machine. Every digit is a reel of digits that spins up and lands on its own digit, left to right;
// the last one lands reelEnd s after the row has opened
function reel(el) {
  const txt = el.textContent; el.textContent = ''; el.setAttribute('aria-label', txt); const R = [];
  [...txt].forEach((ch, i) => {
    if (!/\d/.test(ch)) { const m = document.createElement('span'); m.className = 'rm'; m.textContent = ch === ' ' ? '\u00a0' : ch; el.append(m); R.push({ el: m, fixed: true }); return; }
    const m = document.createElement('span'), col = document.createElement('span'), n = 7 + R.length; m.className = 'rm'; col.className = 'rc';
    for (let k = 0; k < n; k++) { const d = document.createElement('span'); d.textContent = k === n - 1 ? ch : (+ch + n - 1 - k) % 10; col.append(d); }
    m.append(col); el.append(m); R.push({ el: m, col, n });
  });
  return R;
}
const ROWS = [...document.querySelectorAll('.way')].map(w => {
  const blks = [...w.querySelectorAll('.blk')];
  return { w, h: w.querySelector('.wh'), b: w.querySelector('.wb'), open: false, g: w.querySelector('canvas'), wave: null,
    blks: blks.map(el => ({ el, ch: slotify(el), solid: [...el.querySelectorAll('.mapw,.hplix,.code')] })),
    reels: [...w.querySelectorAll('.big')].map(reel) };
});
const hideRow = R => { for (const B of R.blks) { gsap.set(B.ch, { yPercent: 230, autoAlpha: 1 }); gsap.set(B.solid, { autoAlpha: 0, y: 14 }); }
  for (const RL of R.reels) for (const d of RL) if (d.col) gsap.set(d.col, { yPercent: 0 }); else gsap.set(d.el, { yPercent: 230 }); };
function setRow(R, on) {
  R.open = on; R.w.classList.toggle('open', on); R.h.setAttribute('aria-expanded', on);
  const all = [R.b, ...R.blks.flatMap(B => [...B.ch, ...B.solid]), ...R.reels.flat().map(d => d.col || d.el)];
  gsap.killTweensOf(all);
  R.wave?.kill(); R.wave = null;
  if (on) {
    hideRow(R);
    gsap.to(R.b, { height: 'auto', duration: P.openT, ease: 'land' });
    R.blks.forEach((B, i) => {
      const d = .12 + i * .1;
      gsap.to(B.ch, { yPercent: 0, duration: P.textT, ease: 'power3.out', stagger: { amount: Math.min(P.textStag, B.ch.length * .03) }, delay: d });
      gsap.to(B.solid, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'land', delay: d + .1 });
    });
    const end = P.openT + P.reelEnd;   // the reel: each digit lands a little after the one before; the last at `end`
    for (const RL of R.reels) { const ds = RL.filter(d => d.col), t0 = .2;
      RL.filter(d => d.fixed).forEach(d => gsap.to(d.el, { yPercent: 0, duration: .9, ease: 'power3.out', delay: t0 }));
      ds.forEach((d, i) => { const land = t0 + (end - t0) * (.45 + .55 * i / Math.max(1, ds.length - 1));
        gsap.fromTo(d.col, { yPercent: 0 }, { yPercent: -100 * (d.n - 1) / d.n, duration: land - t0, ease: 'power2.out', delay: t0 }); }); }   // power2: the last digits still visibly tick as they land
    // while open, its graphic sends little dither waves into the field
    const beat = () => { if (!R.open) return; ripple(R.g, P.waveAmp); R.wave = gsap.delayedCall(P.waveEvery, beat); };
    R.wave = gsap.delayedCall(P.waveEvery * .8, beat);
  } else {
    gsap.to(R.b, { height: 0, duration: P.closeT, ease: 'power3.inOut' });
    gsap.to(R.blks.flatMap(B => [...B.ch, ...B.solid]), { autoAlpha: 0, duration: .3, ease: 'power2.in', onComplete: () => { if (!R.open) hideRow(R); } });
  }
}
function toggle(R) {
  const opening = !R.open;
  let shift = 0;   // a row above that is closing pulls this one up by its body's height: glide with it, not after it
  for (const o of ROWS) if (o !== R && o.open) { if (o.w.compareDocumentPosition(R.w) & Node.DOCUMENT_POSITION_FOLLOWING) shift += o.b.offsetHeight; setRow(o, false); }
  setRow(R, opening);
  if (opening) {
    const top = R.w.getBoundingClientRect().top - shift;
    if (shift || top < 70 || top > innerHeight * .42) lenis.scrollTo(scrollPos() + top - 84, { duration: shift ? P.closeT + .25 : 1.2, easing: LANDF, force: true });
  }
  ripple(R.g);
  if (R.g.id === 'gWalk') sit(opening); else { nextTwirl?.kill(); twirl(true); nextTwirl = gsap.delayedCall(4.6, idleTwirl); if (!ROWS[0].open && WK.m > .5) sit(false); }   // In person closing stands him up
}
ROWS.forEach(R => { gsap.set(R.b, { height: 0 }); hideRow(R); R.h.addEventListener('click', () => toggle(R)); });

// ---------- the map + Navigate ----------
const mapCv = $('mapCv'), MAP = createMap(mapCv, P, { disc: true });
const navG = document.querySelector('#navb .ng'), press = (el, down) => gsap.to(el, down ? { scale: .9, duration: .16, ease: 'power2.out' } : { scale: 1, duration: .8, ease: 'elastic.out(1,.35)' });
const navb = $('navb');
navb.addEventListener('pointerdown', () => press(navG, true));
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) navb.addEventListener(ev, () => press(navG, false));

// ---------- the doctor code: tap to copy ----------
const code = $('code'), codeLbl = $('codeLbl'), LBL = codeLbl.textContent;
let copyBack = null;
const swapLbl = txt => gsap.timeline().to(codeLbl, { autoAlpha: 0, y: -6, duration: .18, ease: 'power2.in' })
  .add(() => { codeLbl.textContent = txt; }).fromTo(codeLbl, { y: 6 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'land' });
code.addEventListener('click', () => {
  navigator.clipboard?.writeText('HP1014').catch(() => {});
  gsap.fromTo(code, { scale: .95 }, { scale: 1, duration: .9, ease: 'elastic.out(1,.38)' });
  copyBack?.kill(); swapLbl('Copied'); copyBack = gsap.delayedCall(1.8, () => swapLbl(LBL));
});
code.addEventListener('pointerdown', () => gsap.to(code, { scale: .96, duration: .14, ease: 'power2.out' }));

// ---------- the landing (the page-transition hero: the title) ----------
// the title rises letter by letter out of its masks, like the hero's name on home
const titleSpans = [...document.querySelectorAll('.top .m > span')].flatMap(el => { el.innerHTML = el.textContent.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="cm"><span>${c === '&' ? '&amp;' : c}</span></span>`).join('')}</span>`).join(' '); return [...el.querySelectorAll('.cm > span')]; });
gsap.set(titleSpans, { yPercent: 110 });
const h1 = document.querySelector('.top h1'), HW = { k: 0 };   // the heavy header weighs on the field
gsap.set(ROWS.map(R => R.w), { autoAlpha: 0, y: 30 });
async function land() {
  try { await document.fonts.ready; } catch {}
  MAP.build();
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('tr-in')));
  settleField(2.2, .2);
  gsap.timeline()
    .add(() => FIELD.drop(innerWidth / 2, innerHeight * .3, 1.2), .2)
    .to(titleSpans, { yPercent: 0, duration: 2.65, ease: 'power3.out', stagger: .03 }, .4)   // home's textDur / charStag
    .to(HW, { k: 1, duration: 2.2, ease: 'power2.inOut' }, .45)
    .to(ROWS.map(R => R.w), { autoAlpha: 1, y: 0, duration: 1.3, ease: 'land', stagger: .12 }, 1.1)
    .to([WK, PH], { in: 1, duration: 1.4, ease: 'elastic.out(1,.45)', stagger: .12 }, 1.35)
    .add(() => { nextTwirl = gsap.delayedCall(3.2, idleTwirl); }, 1.2);
  fadeChromeIn(['.brand', '.menu'], 1);
}
land();

// ---------- frame ----------
const hud = $('hud'), HUDS = { y: -1, t: -9, txt: '', o: '' };
const onScreen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
addEventListener('resize', () => MAP.build());
gsap.ticker.add(() => {
  const s = scrollPos(), sc = s / innerHeight, now = performance.now() / 1000;
  FIELD.draw(clock(), 0, { cards: ROWS.map(R => cardRect(R.w, 18)), weights: [weightRect(h1, HW.k * 1.2), ...ROWS.map(R => weightRect(R.w, .8))] });
  MENU.setFrost(smooth(P.navFrostAt, Math.max(P.navFrostAt + .01, P.navFrostEnd), sc));
  if (WK.in > 0 && onScreen(ROWS[0].g)) walk(now);
  if (PH.in > 0 && onScreen(ROWS[1].g)) phone(now);
  if (ROWS[0].open || gsap.isTweening(ROWS[0].b)) { if (onScreen(mapCv)) MAP.draw(now); }
  if (Math.abs(s - HUDS.y) > .5) { HUDS.y = s; HUDS.t = now; }
  if (P.hud === 'on') { const txt = `${sc.toFixed(2)} screens`; if (txt !== HUDS.txt) { HUDS.txt = txt; hud.textContent = txt; } }
  const o = P.hud === 'on' && now - HUDS.t < 1 ? '1' : '0'; if (o !== HUDS.o) { HUDS.o = o; hud.style.opacity = o; }
});
panel(S, DEF, { title: 'visit', onChange: k => { MENU.onParam(k); MAP.build(); }, groups: ['rows', 'weight', 'map', 'lines', 'type', 'pulse', 'transition', 'menu'] });
