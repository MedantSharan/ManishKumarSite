// Hero + preloader lab (phone-first). Choreography, in order:
//  1. off-white screen, a grid of equal white dots moving in a sine wave
//  2. a small, pixelated dither logo pulses in the centre and calms/pushes the wave around it;
//     the colour fills the grid outward from the logo as the page loads
//  3. loaded: the logo's dots flow and multiply into a halftone of the doctor (the "dither-blur"),
//     which then resolves into the photo while the grid drains back to a faint, still-moving rest state
//  4. the logo assembles top-left, the dot menu pops in top-right
//  5. the texts dither in (blurred → fade → dots grow and merge → full colour); dither clouds drift
//     around the front line (or the front line itself is made of dots, variant B); Who · Where · What · When rise
import { live, panel, clamp, mix, smooth, ease, hex, mixRgb, css, tone3, rnd, binLogo } from './lab.js';

const FONTS = ['Clash Display', 'Satoshi', 'Cabinet Grotesk', 'General Sans'];
const S = {
  gridStep:   { v: 8, min: 4, max: 30, step: .5, g: 'preloader · grid', h: 'px between dots: ONE grid draws the wave, the logo and the portrait' },
  gridDot:    { v: 1.5, min: .3, max: 6, step: .05, g: 'preloader · grid', h: 'white dot radius, px (all equal)' },
  waveAmp:    { v: 4, min: 0, max: 30, step: .5, g: 'preloader · grid', h: 'px' },
  waveLen:    { v: 200, min: 40, max: 900, step: 5, g: 'preloader · grid', h: 'px per wave' },
  waveSpeed:  { v: 1.5, min: 0, max: 6, step: .05, g: 'preloader · grid' },
  waveAngle:  { v: 25, min: -90, max: 90, step: 1, g: 'preloader · grid', h: 'degrees' },
  waveSize:   { v: .3, min: 0, max: 1, g: 'preloader · grid', h: 'dots swell with the wave' },
  logoH:      { v: 170, min: 40, max: 420, step: 2, g: 'preloader · logo', h: 'px tall (fewer grid cells = more pixelated)' },
  logoFill:   { v: 1.3, min: .5, max: 3, step: .05, g: 'preloader · logo', h: 'how full the logo cells read' },
  pulse:      { v: .14, min: 0, max: .6, g: 'preloader · logo' },
  pulseSpeed: { v: 2.4, min: 0, max: 8, g: 'preloader · logo' },
  pulseRipple:{ v: .03, min: 0, max: .15, step: .002, g: 'preloader · logo', h: 'pulse travels outward from the centre' },
  disruptR:   { v: 120, min: 0, max: 400, step: 1, g: 'preloader · logo', h: 'px around the logo where the wave is calmed' },
  disruptGrow:{ v: 2.4, min: 1, max: 6, g: 'preloader · logo', h: '× that radius by the end of loading' },
  disruptPush:{ v: 5, min: 0, max: 30, step: .5, g: 'preloader · logo', h: 'px the dots are pushed outward' },
  minLoad:    { v: 2.4, min: .3, max: 8, step: .1, g: 'preloader · timeline', h: 's, even on a fast connection' },
  fillSoft:   { v: 140, min: 10, max: 600, step: 5, g: 'preloader · timeline', h: 'px soft edge of the colour fill' },
  morphDur:   { v: 1.2, min: .2, max: 4, step: .05, g: 'preloader · timeline', h: 's: cells switch from logo to portrait, in dither order' },
  morphStagger:{ v: .5, min: 0, max: .9, g: 'preloader · timeline', h: 'top-to-bottom + Bayer dither order' },
  duoContrast:{ v: 1.3, min: .3, max: 3, step: .05, g: 'preloader · timeline', h: 'green-blue portrait contrast' },
  tintHold:   { v: .4, min: 0, max: 3, step: .05, g: 'preloader · timeline', h: 's the portrait stays green-blue' },
  tintDur:    { v: .9, min: .1, max: 4, step: .05, g: 'preloader · timeline', h: 's cells flip from green-blue to true colour' },
  tintStagger:{ v: .6, min: 0, max: 3, step: .05, g: 'preloader · timeline', h: 's spread of the dither order' },
  resolveDur: { v: 1, min: .2, max: 4, step: .05, g: 'preloader · timeline', h: 's dots → photo' },
  resolveBlur:{ v: 8, min: 0, max: 40, step: .5, g: 'preloader · timeline', h: 'px blur the photo starts from' },
  drainDur:   { v: 1.4, min: .2, max: 5, step: .05, g: 'preloader · timeline', h: 's grid colour drains to rest' },
  restAlpha:  { v: .6, min: 0, max: 1, g: 'background at rest' },
  restWave:   { v: .45, min: 0, max: 1.5, g: 'background at rest', h: '× wave (never fully still)' },
  restColour: { v: .1, min: 0, max: 1, g: 'background at rest', h: 'palette left in the grid' },

  photo:      { v: 'front', opts: ['front', 'thirds'], g: 'hero' },
  cutout:     { v: 'nobg', opts: ['nobg', 'bg'], g: 'hero', h: 'nobg = text behind him; bg = full-bleed photo' },
  frontStyle: { v: 'clouds', opts: ['clouds', 'dots'], g: 'hero', h: 'A: solid line + dither clouds · B: the line is made of dots' },
  backText:   { v: 'Mind &|Behaviour', type: 'text', g: 'hero', h: '| = new line' },
  frontText:  { v: 'Dr. Manish Kumar', type: 'text', g: 'hero' },
  subText:    { v: 'Consulting Psychiatrist · Patna', type: 'text', g: 'hero' },
  backFont:   { v: 'Clash Display', opts: FONTS, g: 'hero' },
  frontFont:  { v: 'Clash Display', opts: FONTS, g: 'hero' },
  uiFont:     { v: 'Satoshi', opts: FONTS, g: 'hero' },
  backFit:    { v: .94, min: .4, max: 1.3, g: 'hero', h: 'share of the width the widest back line fills' },
  backTop:    { v: 10, min: 0, max: 60, step: .5, g: 'hero', h: 'svh' },
  imgH:       { v: 72, min: 30, max: 100, step: .5, g: 'hero', h: 'svh (nobg)' },
  imgBottom:  { v: 0, min: -20, max: 30, step: .5, g: 'hero', h: 'svh (nobg)' },
  frontFit:   { v: .84, min: .3, max: 1.2, g: 'hero' },
  frontTop:   { v: 64, min: 20, max: 90, step: .5, g: 'hero', h: 'svh' },
  veil:       { v: 1, min: 0, max: 1, g: 'hero', h: 'bg mode: fade at the bottom for legibility' },

  cloudStep:  { v: 7, min: 3, max: 20, step: .5, g: 'clouds' },
  cloudScale: { v: 120, min: 20, max: 500, step: 2, g: 'clouds', h: 'px size of the clouds' },
  cloudSpeed: { v: .35, min: 0, max: 2, g: 'clouds' },
  cloudDrift: { v: 12, min: -80, max: 80, step: 1, g: 'clouds', h: 'px/s sideways' },
  cloudThresh:{ v: .5, min: .1, max: .9, g: 'clouds', h: 'higher = sparser' },
  cloudSoft:  { v: .22, min: .02, max: .6, g: 'clouds' },
  cloudBand:  { v: 30, min: 5, max: 100, step: .5, g: 'clouds', h: 'svh tall band around the front line' },
  cloudAlpha: { v: .9, min: 0, max: 1, g: 'clouds' },
  cloudTone:  { v: .2, min: 0, max: 1, g: 'clouds', h: '0 light … 1 dark' },
  cloudPart:  { v: 70, min: 0, max: 200, step: 1, g: 'clouds', h: 'px: dots part around your finger' },

  tdCell:     { v: 5, min: 2, max: 14, step: .5, g: 'text dither', h: 'px dot cell' },
  tdDur:      { v: 1.3, min: .2, max: 4, step: .05, g: 'text dither', h: 's per line' },
  tdBlur:     { v: 14, min: 0, max: 40, step: .5, g: 'text dither', h: 'px blur it starts from' },
  tdStagger:  { v: .2, min: 0, max: 1, step: .01, g: 'text dither', h: 's between lines' },

  bg:         { v: '#f1f0eb', type: 'color', g: 'colour' },
  dot:        { v: '#ffffff', type: 'color', g: 'colour', h: 'grid dots before the colour fills' },
  light:      { v: '#43a582', type: 'color', g: 'colour', h: 'from the dither logo' },
  mid:        { v: '#2f7d78', type: 'color', g: 'colour' },
  dark:       { v: '#0a4f59', type: 'color', g: 'colour' },
  ink:        { v: '#0b3a43', type: 'color', g: 'colour', h: 'text' },
  backColour: { v: '#d3e6dd', type: 'color', g: 'colour', h: 'the back line' },
};
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const D = await (await fetch('logo-dots.json')).json();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('hero'), img = $('doctor'), back = $('back'), front = $('front'), sub = $('sub');
const bg = $('bg'), g = bg.getContext('2d'), fx = $('fx'), f = fx.getContext('2d');
let W = 0, H = 0, dpr = 1, HR = null;

// ---------- vars, text, image ----------
function vars() {
  const r = document.documentElement.style;
  for (const k of ['bg', 'ink', 'light', 'mid', 'dark']) r.setProperty('--' + k, P[k]);
  r.setProperty('--backC', P.backColour); r.setProperty('--frontC', P.ink);
  r.setProperty('--backF', `'${P.backFont}'`); r.setProperty('--frontF', `'${P.frontFont}'`); r.setProperty('--ui', `'${P.uiFont}'`);
  r.setProperty('--backTop', P.backTop); r.setProperty('--frontTop', P.frontTop); r.setProperty('--imgH', P.imgH); r.setProperty('--imgBottom', P.imgBottom);
  r.setProperty('--cell', P.tdCell + 'px'); r.setProperty('--veil', P.veil); r.setProperty('--blend', 'normal');
  hero.classList.toggle('bgphoto', P.cutout === 'bg');
  front.classList.toggle('as-dots', P.frontStyle === 'dots');
}
function fit(el, frac) {
  el.style.fontSize = '100px';
  const w = Math.max(1, ...[...el.querySelectorAll('span')].map(s => s.getBoundingClientRect().width));
  const px = 100 * W * frac / w; el.style.fontSize = px + 'px'; return px;
}
function texts() {
  back.innerHTML = P.backText.split('|').map(l => `<div class="dt"><span>${l.replace(/&(?!amp;)/g, '&amp;')}</span></div>`).join('');
  front.innerHTML = `<span>${P.frontText}</span>`; front.className = 'front dt' + (P.frontStyle === 'dots' ? ' as-dots' : '');
  sub.innerHTML = `<span>${P.subText}</span>`; sub.className = 'sub dt';
  layout();
}
function layout() {
  fit(back, P.backFit);
  const fp = fit(front, P.frontFit); document.documentElement.style.setProperty('--frontPx', fp);
  HR = hero.getBoundingClientRect();
  fx.width = HR.width * dpr; fx.height = HR.height * dpr; f.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildMask();
}
const srcOf = () => `../assets/img/hero/doctor_${P.photo === 'front' ? 'front' : 'thirds'}_ai${P.cutout === 'nobg' ? '_nobg' : ''}.webp`;

// ---------- header: logo (dots assemble) + dot menu ----------
function header() {
  const L = binLogo(D, 2), s = 10, svg = $('mark');
  svg.setAttribute('viewBox', `${-s} ${-s} ${(L.cols + 1) * s} ${(L.rows + 1) * s}`);
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  svg.innerHTML = L.dots.map((d, i) => `<circle cx="${d.c * s}" cy="${d.r * s}" r="${(d.size * s * .5).toFixed(2)}" fill="${css(tone3(Lc, M, K, d.tone))}" style="transform:translate(${(rnd(i, 1) - .5) * 260}px,${(rnd(i, 2) - .2) * 220}px) scale(0);transition-delay:${(rnd(i, 3) * .7).toFixed(2)}s"/>`).join('');
  $('menuDots').innerHTML = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => `<circle cx="${3 + c * 8}" cy="${3 + r * 8}" r="2.1" style="transition-delay:${(.15 + (r + c) * .07).toFixed(2)}s"/>`)).join('');
}
function showChrome(on) {
  document.body.classList.toggle('pre', !on);
  $('mark').querySelectorAll('circle').forEach((c, i) => { c.style.transform = on ? 'none' : `translate(${(rnd(i, 1) - .5) * 260}px,${(rnd(i, 2) - .2) * 220}px) scale(0)`; });
}

// ---------- ONE grid. Every cell samples the logo (while loading) and the portrait (after). ----------
// The logo and the portrait are not separate dot sets: they are the same wave dots changing size and colour.
let G = null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function gridInit() {
  const st = P.gridStep, ox = (W % st) / 2, oy = (H % st) / 2, cols = Math.ceil((W - ox) / st) + 1, rows = Math.ceil((H - oy) / st) + 1, n = cols * rows;
  G = { st, ox, oy, cols, rows, n, lc: new Float32Array(n), lcol: new Uint8ClampedArray(n * 3), pa: new Float32Array(n), pr: new Float32Array(n),
        duo: new Uint8ClampedArray(n * 3), rgb: new Uint8ClampedArray(n * 3), bay: new Float32Array(n), has: false };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) G.bay[j * cols + i] = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
  sampleLogo();
}
function cellCanvas() {   // one canvas pixel per grid cell; draw in screen px and it lands on the cells
  const c = document.createElement('canvas'); c.width = G.cols; c.height = G.rows;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.setTransform(1 / G.st, 0, 0, 1 / G.st, -G.ox / G.st + .5, -G.oy / G.st + .5);
  return x;
}
function sampleLogo() {
  const x = cellCanvas(), s = P.logoH / D.rows, x0 = W / 2 - (D.cols - 1) / 2 * s, y0 = H / 2 - (D.rows - 1) / 2 * s;
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  for (const [c, r, size, tone] of D.dots) { x.fillStyle = css(tone3(Lc, M, K, tone)); x.beginPath(); x.arc(x0 + c * s, y0 + r * s, Math.max(.3, size * s * .5), 0, 6.283); x.fill(); }
  const d = x.getImageData(0, 0, G.cols, G.rows).data;
  for (let k = 0; k < G.n; k++) { G.lc[k] = d[k * 4 + 3] / 255; G.lcol[k * 3] = d[k * 4]; G.lcol[k * 3 + 1] = d[k * 4 + 1]; G.lcol[k * 3 + 2] = d[k * 4 + 2]; }
}
function samplePhoto() {
  if (!G || !img.naturalWidth) return;
  const R = img.getBoundingClientRect(); if (!R.width) return;
  const x = cellCanvas(), iw = img.naturalWidth, ih = img.naturalHeight;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (P.cutout === 'bg') { const k = Math.max(R.width / iw, R.height / ih); sw = R.width / k; sh = R.height / k; sx = (iw - sw) / 2; sy = (ih - sh) * .2; }
  x.drawImage(img, sx, sy, sw, sh, R.left, R.top, R.width, R.height);
  const d = x.getImageData(0, 0, G.cols, G.rows).data, Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  for (let k = 0; k < G.n; k++) {
    const a = d[k * 4 + 3] / 255, q = k * 3; G.pa[k] = a; if (a < .02) continue;
    const l = (.2126 * d[k * 4] + .7152 * d[k * 4 + 1] + .0722 * d[k * 4 + 2]) / 255;
    G.pr[k] = .35 + .65 * (1 - l);                                   // darker = bigger dot
    const duo = tone3(Lc, M, K, clamp(.5 + (.5 - l) * P.duoContrast));  // light skin → green, shadows → blue
    G.duo[q] = duo[0]; G.duo[q + 1] = duo[1]; G.duo[q + 2] = duo[2];
    G.rgb[q] = d[k * 4]; G.rgb[q + 1] = d[k * 4 + 1]; G.rgb[q + 2] = d[k * 4 + 2];
  }
  G.has = true;
}

// ---------- text mask for the dot-made front line (variant B) ----------
let MASK = null, MW = 0;
function buildMask() {
  if (!HR) return;
  const c = document.createElement('canvas'); MW = Math.ceil(HR.width); c.width = MW; c.height = Math.ceil(HR.height);
  const x = c.getContext('2d', { willReadFrequently: true }), r = front.querySelector('span')?.getBoundingClientRect();
  if (!r) return;
  x.font = `600 ${parseFloat(front.style.fontSize)}px '${P.frontFont}'`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000';
  x.fillText(P.frontText, r.left - HR.left + r.width / 2, r.top - HR.top + r.height / 2);
  const d = x.getImageData(0, 0, c.width, c.height).data; MASK = new Uint8Array(c.width * c.height);
  for (let i = 0; i < MASK.length; i++) MASK[i] = d[i * 4 + 3];
}

// ---------- text dither ----------
let TD = [];
function ditherIn(els, at, dur = P.tdDur, stagger = P.tdStagger) {
  els.forEach((el, i) => { el.classList.add('dt'); el.classList.remove('done'); el.style.opacity = 0; TD.push({ el, st: at + i * stagger, dur, to: hex(getComputedStyle(el).getPropertyValue('--to') || P.ink) }); });
}
function stepTD(now) {
  TD = TD.filter(o => {
    const q = clamp((now - o.st) / 1000 / o.dur); if (q <= 0) return true;
    const el = o.el, target = el === back.firstElementChild || el.parentElement === back ? hex(P.backColour) : hex(P.ink);
    el.style.opacity = clamp(q * 2.2);
    el.style.filter = q < 1 ? `blur(${(P.tdBlur * Math.pow(1 - ease.out(q), 1.4)).toFixed(2)}px)` : '';
    el.style.setProperty('--r', (P.tdCell * .75 * ease.inOut(clamp((q - .12) / .88))).toFixed(2) + 'px');
    if (!el.classList.contains('as-dots')) el.style.color = q < 1 ? css(mixRgb(hex(P.light), target, ease.out(q))) : '';
    if (q >= 1) { el.classList.add('done'); el.style.filter = ''; return false; }
    return true;
  });
}

// ---------- timeline ----------
let t0 = 0, ready = false, tm = null, tText = Infinity, revealed = false, textsStarted = false;
async function load() {
  ready = false;
  img.style.opacity = 0; img.src = srcOf();
  try { await Promise.all([img.decode(), document.fonts.ready]); } catch {}
  layout(); ready = true;
}
function replay() {
  scrollTo(0, 0); document.body.classList.add('loading'); document.body.classList.remove('shown');
  showChrome(false); TD = [];
  [...back.children, front, sub].forEach(el => { el.classList.remove('done'); el.style.opacity = 0; });
  img.style.opacity = 0; t0 = performance.now(); tm = null; tText = Infinity; revealed = false; textsStarted = false;
  gridInit();
  if (reduced) { tm = -100; }
}

// ---------- pointer (clouds part) ----------
let ptr = { x: -1e4, y: -1e4 };
addEventListener('pointermove', e => { ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr = { x: -1e4, y: -1e4 }; });

// ---------- frame ----------
const WHITE = () => hex(P.dot);
function frame(now) {
  const t = (now - t0) / 1000;
  let loadP = clamp(t / P.minLoad); if (!ready) loadP = Math.min(loadP, .92);
  if (tm === null && ready && loadP >= 1) { tm = t; samplePhoto(); }
  const morph = tm === null ? 0 : clamp((t - tm) / P.morphDur);
  const tTint = tm === null ? Infinity : tm + P.morphDur + P.tintHold, tRes = tTint + P.tintDur * .6 + P.tintStagger;
  const res = clamp((t - tRes) / P.resolveDur);
  const drain = tm === null ? 0 : clamp((t - tm - P.morphDur * .5) / P.drainDur);
  if (tm !== null && !revealed && t >= tRes) { revealed = true; showChrome(true); tText = now + P.resolveDur * 400; }
  if (revealed && !textsStarted && now >= tText) {
    textsStarted = true; ditherIn([...back.children, front, sub], now);
    setTimeout(() => { document.body.classList.add('shown'); document.body.classList.remove('loading'); }, 250);
  }

  // --- background grid ---
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  // --- the one grid: wave dot / logo cell / portrait cell are three states of the same dot ---
  if (!G || G.st !== P.gridStep) gridInit();
  const st = G.st, ang = P.waveAngle * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang), kw = 2 * Math.PI / P.waveLen;
  const amp = P.waveAmp * mix(1, P.restWave, ease.inOut(drain)) * (reduced ? 0 : 1);
  const cx = W / 2, cy = H / 2, pv = Math.sin(t * P.pulseSpeed);
  const R = P.disruptR * mix(1, P.disruptGrow, ease.out(loadP)) * (1 - ease.inOut(morph));
  const maxD = Math.hypot(W / 2, H / 2) + P.fillSoft, fillR = ease.inOut(loadP) * maxD;
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark), Wh = WHITE();
  const colourKeep = mix(1, P.restColour, ease.inOut(drain)), alpha = mix(1, P.restAlpha, ease.inOut(drain));
  const sy = scrollY, sm = sy % st, cellsOn = res < 1 && sy < 1, ms = P.morphStagger, lfade = ease.out(clamp(t / .6));
  for (let j = -1; j <= G.rows; j++) {
    const y0 = G.oy + j * st - sm, rowF = clamp(j / G.rows);
    for (let i = 0; i < G.cols; i++) {
      const x0 = G.ox + i * st, k = cellsOn && j >= 0 && j < G.rows ? j * G.cols + i : -1;
      const ph = kw * (x0 * ca + (y0 + sy) * sa) - P.waveSpeed * t;
      const ddx = x0 - cx, ddy = y0 + sy - cy, dc = Math.hypot(ddx, ddy);
      let dx = 0, dy = amp * Math.sin(ph), lw = 0, pw = 0;
      if (k >= 0) {
        const bay = G.bay[k];
        const e = tm === null ? 0 : ease.inOut(clamp((morph - (rowF * .45 + bay * .55) * ms) / Math.max(.05, 1 - ms)));
        if (G.lc[k] > 0) lw = smooth(0, .15, G.lc[k]) * (1 - e) * lfade;
        if (G.has && G.pa[k] > .02) { const rq = clamp((t - tRes - bay * P.resolveDur * .4) / (P.resolveDur * .6)); pw = smooth(.02, .2, G.pa[k]) * e * (1 - ease.inOut(rq)); }
      }
      if (R > 0 && dc < R && dc > 0) { const fq = 1 - dc / R, push = P.disruptPush * fq * fq * (1 + .5 * pv) * (1 - lw); dy *= 1 - fq * fq; dx += ddx / dc * push; dy += ddy / dc * push; }
      const bw = Math.max(0, 1 - lw - pw);
      const fill = (1 - smooth(fillR - P.fillSoft, fillR, dc)) * colourKeep;
      const tc = tone3(Lc, M, K, clamp((y0 + sy) / Math.max(H, 1) * .8 + .1 + .08 * Math.sin(x0 * .013)));
      let cr = (Wh[0] + (tc[0] - Wh[0]) * fill) * bw, cg = (Wh[1] + (tc[1] - Wh[1]) * fill) * bw, cb = (Wh[2] + (tc[2] - Wh[2]) * fill) * bw;
      let rad = Math.max(.2, P.gridDot * (1 + P.waveSize * Math.sin(ph))) * bw, al = alpha * bw;
      if (lw > 0) {
        const q = k * 3, rl = st * .56 * Math.sqrt(Math.min(1, G.lc[k] * P.logoFill)) * (1 + P.pulse * Math.sin(t * P.pulseSpeed - dc * P.pulseRipple));
        rad += rl * lw; cr += G.lcol[q] * lw; cg += G.lcol[q + 1] * lw; cb += G.lcol[q + 2] * lw; al += lw;
      }
      if (pw > 0) {   // portrait cell: green-blue first, then flips to true colour in dither order
        const q = k * 3, tq = ease.inOut(clamp((t - tTint - G.bay[k] * P.tintStagger) / P.tintDur));
        rad += st * .58 * G.pr[k] * pw;
        cr += (G.duo[q] + (G.rgb[q] - G.duo[q]) * tq) * pw; cg += (G.duo[q + 1] + (G.rgb[q + 1] - G.duo[q + 1]) * tq) * pw; cb += (G.duo[q + 2] + (G.rgb[q + 2] - G.duo[q + 2]) * tq) * pw; al += pw;
      }
      if (rad < .2) continue;
      const still = bw;   // logo and portrait cells hold still; only plain wave dots move
      g.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${al.toFixed(3)})`;
      g.beginPath(); g.arc(x0 + dx * still, y0 + dy * still, rad, 0, 6.283); g.fill();
    }
  }
  img.style.opacity = res ? ease.out(res) : 0;
  img.style.filter = res > 0 && res < 1 ? `blur(${(P.resolveBlur * (1 - ease.out(res))).toFixed(2)}px)` : '';

  // --- dither clouds around the front line (+ the dot-made line, variant B) ---
  f.clearRect(0, 0, fx.width, fx.height);
  if (textsStarted && HR) {
    const cin = ease.out(clamp((now - tText) / 1500)), fr = front.getBoundingClientRect(), yc = fr.top + fr.height / 2 - HR.top + sy;
    const band = P.cloudBand / 100 * HR.height, cs = P.cloudStep, sc = P.cloudScale, tt = t * P.cloudSpeed, drift = t * P.cloudDrift;
    const dots = P.frontStyle === 'dots' && MASK, tin = dots ? ease.out(clamp((now - tText) / 1000 / (P.tdDur * 1.3))) : 0;
    const pxp = ptr.x - HR.left, pyp = ptr.y - HR.top + sy - sy;
    for (let y = Math.max(0, yc - band); y < Math.min(HR.height, yc + band); y += cs) for (let x = cs / 2; x < HR.width; x += cs) {
      const wv = Math.exp(-Math.pow((y - yc) / (band * .5), 2));
      const X = (x - drift) / sc, Y = y / sc;
      const n = .5 + .25 * Math.sin(X + tt * .9 + Math.sin(Y * 1.3 - tt * .5) * 1.4) + .17 * Math.sin(Y * 1.7 - tt * .6 + Math.sin(X * .7 + tt * .4) * 1.7) + .08 * Math.sin((X - Y) * 2.9 + tt * 1.3);
      const v = n * wv * cin;
      let r = cs * .5 * smooth(P.cloudThresh, P.cloudThresh + P.cloudSoft, v), col = tone3(Lc, M, K, clamp(P.cloudTone + v * .5)), a = P.cloudAlpha;
      if (dots) {
        const m = MASK[(y | 0) * MW + (x | 0)] / 255;
        if (m > .3 && rnd(((x / cs) | 0) * 977 + ((y / cs) | 0), 5) < tin * 1.15) { const rr = cs * .5 * m * (1 + .1 * Math.sin(t * 2 + x * .05 + y * .03)); if (rr > r) { r = rr; col = hex(P.ink); a = 1; } }
      }
      if (P.cloudPart) { const dp = Math.hypot(x - pxp, y - (ptr.y - HR.top)); if (dp < P.cloudPart) r *= dp / P.cloudPart; }
      if (r < .25) continue;
      f.fillStyle = css(col, a); f.beginPath(); f.arc(x, y, r, 0, 6.283); f.fill();
    }
  }
  stepTD(now);
  requestAnimationFrame(frame);
}

// ---------- bottom sheets ----------
const sheet = $('sheet'), scrim = $('scrim'), body = $('sheetBody');
const MENU = `<div class="eyebrow">Menu</div><h3>Mind &amp; Behaviour Clinic</h3><ul><li><a href="../index.html">Home</a></li><li><a href="../about.html">About</a></li><li><a href="../services.html">Services</a></li><li><a href="../contact.html">Contact</a></li></ul>`;
function openSheet(name) {
  body.innerHTML = name === 'menu' ? MENU : $('t-' + name).innerHTML;
  sheet.style.transform = ''; sheet.classList.add('on'); scrim.classList.add('on'); sheet.scrollTop = 0;
  ditherIn([...body.querySelectorAll('.eyebrow,h3,p,li,.acts')], performance.now() + 120, .7, .05);
}
function closeSheet() { sheet.classList.remove('on'); scrim.classList.remove('on'); sheet.style.transform = ''; }
document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => openSheet(b.dataset.sheet));
document.querySelector('.menu').onclick = () => openSheet('menu');
scrim.onclick = closeSheet; addEventListener('keydown', e => e.key === 'Escape' && closeSheet());
let drag = null;
sheet.addEventListener('pointerdown', e => { if (sheet.scrollTop <= 0) drag = { y: e.clientY, dy: 0 }; });
addEventListener('pointermove', e => { if (!drag) return; drag.dy = Math.max(0, e.clientY - drag.y); sheet.style.transition = 'none'; sheet.style.transform = `translateY(${drag.dy}px)`; });
addEventListener('pointerup', () => { if (!drag) return; sheet.style.transition = ''; if (drag.dy > 90) closeSheet(); else sheet.style.transform = ''; drag = null; });

// ---------- boot ----------
function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; bg.width = W * dpr; bg.height = H * dpr; layout(); gridInit(); }
vars(); header(); texts(); size();
addEventListener('resize', () => { size(); if (tm !== null) samplePhoto(); });
panel(S, DEF, {
  title: 'hero + preloader',
  actions: { 'replay': () => replay(), 'skip': () => { t0 = performance.now() - 1e5; } },
  onChange: k => {
    vars();
    if (['backText', 'frontText', 'subText', 'frontStyle'].includes(k)) { texts(); [...back.children, front, sub].forEach(el => { el.classList.add('done'); el.style.opacity = 1; }); }
    else if (['photo', 'cutout'].includes(k)) load().then(() => { samplePhoto(); img.style.opacity = 1; });
    else if (/Font|Fit|Top|img|frontTop/.test(k)) setTimeout(layout, 60);
    if (['gridStep', 'logoH', 'light', 'mid', 'dark'].includes(k)) { gridInit(); if (tm !== null) samplePhoto(); }
    if (k === 'duoContrast') samplePhoto();
  },
});
replay(); load();
requestAnimationFrame(frame);
