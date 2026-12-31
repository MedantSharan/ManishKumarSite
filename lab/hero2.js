// Hero v2 (phone-first). Rules: the grid is the rule · everything is layered with parallax · controls are tactile.
//  preloader: one dot grid (sine wave) → logo cells pulse in the centre → colour fills → logo cells hand over to portrait
//             cells (green-blue) → the photo shader takes over AT THE SAME GRID and refines resolution in dithered steps
//             (8px → 4px → 2px → card), colour flipping green-blue → graded true colour in Bayer order
//  card:      the photo is a "holographic card": palette grade, print screen + grain, rainbow ring film, RGB split, sheen,
//             a dithered glow around the silhouette; it all shifts with the scene's tilt
//  scene:     back text · back clouds · doctor · front clouds · name, placed in 3D; parallax on scroll, sideways drag, tilt
//  clouds:    an orbit of dither clouds circling him (behind his shoulders, in front of his chest); tap sends a shockwave
//  text:      slot-machine letters that roll in grid-snapped steps under a dither mask, then settle clean
import { live, panel, clamp, mix, smooth, ease, hex, css, tone3, rnd, binLogo } from './lab.js';

const BACKF = ['Anton', 'Oswald', 'Antonio', 'Big Shoulders Display', 'Bebas Neue'];
const FRONTF = ['Archivo', 'Unbounded', 'Krona One', 'Clash Display', 'Anton'];
const S = {
  gridStep:   { v: 8, min: 4, max: 24, step: 1, g: 'preloader', h: 'px: the one grid' },
  gridDot:    { v: 1.5, min: .3, max: 5, step: .05, g: 'preloader' },
  waveAmp:    { v: 4, min: 0, max: 30, step: .5, g: 'preloader' },
  waveLen:    { v: 200, min: 40, max: 900, step: 5, g: 'preloader' },
  waveSpeed:  { v: 1.5, min: 0, max: 6, step: .05, g: 'preloader' },
  waveAngle:  { v: 25, min: -90, max: 90, step: 1, g: 'preloader' },
  waveSize:   { v: .3, min: 0, max: 1, g: 'preloader' },
  logoH:      { v: 170, min: 40, max: 420, step: 2, g: 'preloader' },
  logoFill:   { v: 1.3, min: .5, max: 3, step: .05, g: 'preloader' },
  pulse:      { v: .14, min: 0, max: .6, g: 'preloader' },
  pulseSpeed: { v: 2.4, min: 0, max: 8, g: 'preloader' },
  pulseRipple:{ v: .03, min: 0, max: .15, step: .002, g: 'preloader' },
  disruptR:   { v: 120, min: 0, max: 400, step: 1, g: 'preloader' },
  disruptGrow:{ v: 2.4, min: 1, max: 6, g: 'preloader' },
  disruptPush:{ v: 5, min: 0, max: 30, step: .5, g: 'preloader' },
  minLoad:    { v: 2.4, min: .3, max: 8, step: .1, g: 'preloader', h: 's' },
  fillSoft:   { v: 140, min: 10, max: 600, step: 5, g: 'preloader' },
  morphDur:   { v: 1.1, min: .2, max: 4, step: .05, g: 'preloader', h: 's logo cells → portrait cells' },
  morphStagger:{ v: .5, min: 0, max: .9, g: 'preloader' },
  duoContrast:{ v: 1.3, min: .3, max: 3, step: .05, g: 'preloader', h: 'green-blue portrait contrast' },
  tintHold:   { v: .45, min: 0, max: 3, step: .05, g: 'preloader', h: 's green-blue hold' },
  resolveDur: { v: 1.8, min: .3, max: 5, step: .05, g: 'preloader', h: 's grid refines into the card' },
  resSteps:   { v: 3, min: 1, max: 5, step: 1, g: 'preloader', h: 'resolution steps (each halves the cell)' },
  drainDur:   { v: 1.4, min: .2, max: 5, step: .05, g: 'preloader' },
  restAlpha:  { v: .55, min: 0, max: 1, g: 'preloader', h: 'background grid at rest' },
  restWave:   { v: .45, min: 0, max: 1.5, g: 'preloader' },
  restColour: { v: .1, min: 0, max: 1, g: 'preloader' },

  grade:      { v: .5, min: 0, max: 1, g: 'card (photo)', h: 'pull toward the palette' },
  sat:        { v: .8, min: 0, max: 1.5, g: 'card (photo)' },
  contrast:   { v: 1.05, min: .6, max: 1.6, g: 'card (photo)' },
  screen:     { v: .22, min: 0, max: 1, g: 'card (photo)', h: 'print dot screen' },
  screenCell: { v: 3, min: 1.5, max: 10, step: .25, g: 'card (photo)', h: 'px' },
  grain:      { v: .045, min: 0, max: .3, step: .005, g: 'card (photo)' },
  holo:       { v: .32, min: 0, max: 1, g: 'card (photo)', h: 'rainbow ring film' },
  ringScale:  { v: 16, min: 2, max: 60, step: .5, g: 'card (photo)' },
  ringSpeed:  { v: .12, min: 0, max: 1, step: .01, g: 'card (photo)' },
  aberration: { v: 2.5, min: 0, max: 12, step: .1, g: 'card (photo)', h: 'px RGB split toward the edges' },
  sheen:      { v: .35, min: 0, max: 1.5, g: 'card (photo)' },
  glow:       { v: .7, min: 0, max: 1, g: 'card (photo)', h: 'dithered glow around him' },
  glowCell:   { v: 4, min: 2, max: 12, step: .5, g: 'card (photo)', h: 'px' },
  glowSpread: { v: 4.5, min: 1, max: 7, step: .1, g: 'card (photo)' },

  photo:      { v: 'front', opts: ['front', 'thirds'], g: 'hero' },
  backText:   { v: 'Mind &|Behaviour', type: 'text', g: 'hero', h: '| = new line' },
  frontText:  { v: 'Manish Kumar', type: 'text', g: 'hero' },
  subText:    { v: 'Consulting Psychiatrist · Patna', type: 'text', g: 'hero' },
  backFont:   { v: 'Anton', opts: BACKF, g: 'hero' },
  frontFont:  { v: 'Archivo', opts: FRONTF, g: 'hero' },
  frontWidth: { v: 118, min: 62, max: 125, step: 1, g: 'hero', h: '% width (Archivo only)' },
  frontWeight:{ v: 800, min: 400, max: 900, step: 50, g: 'hero' },
  backFit:    { v: .9, min: .4, max: 1.3, g: 'hero' },
  backLH:     { v: .98, min: .7, max: 1.3, step: .01, g: 'hero' },
  backTop:    { v: 9, min: 0, max: 60, step: .5, g: 'hero', h: 'svh' },
  imgH:       { v: 76, min: 30, max: 100, step: .5, g: 'hero', h: 'svh' },
  imgBottom:  { v: 0, min: -20, max: 30, step: .5, g: 'hero', h: 'svh' },
  frontFit:   { v: .84, min: .3, max: 1.2, g: 'hero' },
  frontTop:   { v: 68, min: 20, max: 92, step: .5, g: 'hero', h: 'svh' },
  edge:       { v: .45, min: 0, max: 1, g: 'hero', h: 'dark edge on the light name' },

  slotDur:    { v: .95, min: .2, max: 3, step: .05, g: 'slot text', h: 's per letter' },
  slotGlyphs: { v: 6, min: 1, max: 14, step: 1, g: 'slot text', h: 'glyphs that roll past' },
  slotStagger:{ v: .045, min: 0, max: .2, step: .005, g: 'slot text', h: 's between letters' },
  slotLineGap:{ v: .22, min: 0, max: 1, step: .01, g: 'slot text', h: 's between lines' },
  slotSnap:   { v: 4, min: 1, max: 16, step: 1, g: 'slot text', h: 'px: the reel moves in grid steps' },
  tdCell:     { v: 4, min: 2, max: 12, step: .5, g: 'slot text', h: 'px dither cell while rolling' },
  slotBlur:   { v: 4, min: 0, max: 20, step: .5, g: 'slot text', h: 'px blur at the start' },

  orbitDy:    { v: -6, min: -200, max: 200, step: 1, g: 'orbit clouds', h: 'px: ring centre vs the name' },
  orbitRx:    { v: .6, min: .2, max: 1.2, g: 'orbit clouds', h: '× screen width' },
  orbitRy:    { v: 42, min: 0, max: 200, step: 1, g: 'orbit clouds', h: 'px: ring tilt (0 = edge-on)' },
  orbitThick: { v: 30, min: 5, max: 120, step: 1, g: 'orbit clouds', h: 'px' },
  orbitSpeed: { v: .22, min: -2, max: 2, step: .01, g: 'orbit clouds', h: 'rad/s' },
  cloudStep:  { v: 6, min: 3, max: 16, step: .5, g: 'orbit clouds' },
  cloudScale: { v: 1.6, min: .3, max: 6, step: .05, g: 'orbit clouds', h: 'clouds per radian' },
  cloudThresh:{ v: .46, min: .1, max: .9, g: 'orbit clouds' },
  cloudSoft:  { v: .22, min: .02, max: .6, g: 'orbit clouds' },
  backSize:   { v: .65, min: .2, max: 1.5, g: 'orbit clouds', h: 'dots behind him are smaller' },
  backAlpha:  { v: .7, min: 0, max: 1, g: 'orbit clouds' },
  frontAlpha: { v: .95, min: 0, max: 1, g: 'orbit clouds' },
  cloudTone:  { v: .15, min: 0, max: 1, g: 'orbit clouds', h: '0 light … 1 dark' },
  tapAmp:     { v: 1, min: 0, max: 3, g: 'orbit clouds', h: 'tap shockwave' },
  tapSpeed:   { v: 520, min: 100, max: 1500, step: 10, g: 'orbit clouds', h: 'px/s' },

  parScroll:  { v: .55, min: 0, max: 1.5, g: 'parallax', h: 'layers separate on scroll' },
  parX:       { v: 26, min: 0, max: 80, step: 1, g: 'parallax', h: 'px at the nearest layer: drag / tilt / pointer' },
  parY:       { v: 12, min: 0, max: 60, step: 1, g: 'parallax' },
  parRot:     { v: 5, min: 0, max: 20, step: .5, g: 'parallax', h: 'deg the scene turns' },
  depthZ:     { v: 140, min: 0, max: 500, step: 5, g: 'parallax', h: 'px between back and front layers' },
  persp:      { v: 900, min: 300, max: 3000, step: 10, g: 'parallax' },
  idle:       { v: .25, min: 0, max: 1, g: 'parallax', h: 'never fully still' },
  bgPar:      { v: .35, min: 0, max: 1, g: 'parallax', h: 'background grid scroll speed' },

  bg:         { v: '#f1f0eb', type: 'color', g: 'colour' },
  dot:        { v: '#ffffff', type: 'color', g: 'colour' },
  light:      { v: '#43a582', type: 'color', g: 'colour' },
  mid:        { v: '#2f7d78', type: 'color', g: 'colour' },
  dark:       { v: '#0a4f59', type: 'color', g: 'colour' },
  ink:        { v: '#0b3a43', type: 'color', g: 'colour' },
  backColour: { v: '#3d7a60', type: 'color', g: 'colour', h: 'darker: it sits on the light ground' },
  frontColour:{ v: '#e8f4ec', type: 'color', g: 'colour', h: 'lighter: it sits on the dark coat' },
  paper:      { v: '#f6eee2', type: 'color', g: 'colour', h: 'card highlights' },
};
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const D = await (await fetch('logo-dots.json')).json();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('hero'), scene = $('scene'), img = $('doctor'), fig = $('fig'), back = $('back'), front = $('front'), sub = $('sub');
const bg = $('bg'), g = bg.getContext('2d'), cb = $('cloudBack'), cbx = cb.getContext('2d'), cf = $('cloudFront'), cfx = cf.getContext('2d');
const LAYERS = [...document.querySelectorAll('.layer')].map(el => ({ el, d: +el.dataset.depth }));
const PARS = [...document.querySelectorAll('[data-par]')].map(el => ({ el, k: +el.dataset.par }));
let W = 0, H = 0, dpr = 1, HW = 0, HH = 0;

// ---------- css vars, text ----------
function vars() {
  const r = document.documentElement.style;
  for (const k of ['bg', 'ink', 'light', 'mid', 'dark']) r.setProperty('--' + k, P[k]);
  r.setProperty('--backC', P.backColour); r.setProperty('--frontC', P.frontColour);
  r.setProperty('--backF', `'${P.backFont}'`); r.setProperty('--frontF', `'${P.frontFont}'`); r.setProperty('--ui', `'Satoshi'`);
  r.setProperty('--frontW', P.frontWeight); r.setProperty('--frontS', P.frontWidth + '%');
  r.setProperty('--backTop', P.backTop); r.setProperty('--frontTop', P.frontTop); r.setProperty('--imgH', P.imgH); r.setProperty('--imgBottom', P.imgBottom);
  r.setProperty('--backLH', P.backLH); r.setProperty('--cell', P.tdCell + 'px'); r.setProperty('--edge', P.edge); r.setProperty('--persp', P.persp + 'px');
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const POOL = { up: 'ABCDEFGHKMNPRSTUVWXYZ', lo: 'abcdeghkmnoprstuvwxyz', n: '0123456789' };
function reels(text, seed) {
  return [...text].map((ch, i) => {
    if (ch === ' ') return '<span class="sp"> </span>';
    const pool = /[A-Z]/.test(ch) ? POOL.up : /[a-z]/.test(ch) ? POOL.lo : /[0-9]/.test(ch) ? POOL.n : '·•:';
    const rs = Array.from({ length: P.slotGlyphs }, (_, k) => `<span class="r" style="top:${-(k + 1)}em">${esc(pool[(rnd(i * 31 + k, seed) * pool.length) | 0])}</span>`).join('');
    return `<span class="sl"><span class="reel">${rs}<span class="f">${esc(ch)}</span></span></span>`;
  }).join('');
}
function texts() {
  back.innerHTML = P.backText.split('|').map((l, i) => `<div class="ln" data-to="back">${reels(l, i + 1)}</div>`).join('');
  front.innerHTML = `<div class="ln" data-to="front">${reels(P.frontText, 9)}</div>`;
  sub.textContent = P.subText;
  const h2 = document.querySelector('.intro h2');
  h2.querySelectorAll('span[class^=ln]').forEach((s, i) => { if (!s.dataset.txt) s.dataset.txt = s.textContent; s.innerHTML = reels(s.dataset.txt, 20 + i); });
  layout();
}
function fit(el, frac) {
  el.style.fontSize = '100px';
  const w = Math.max(1, ...[...el.querySelectorAll('.ln')].map(s => s.scrollWidth || s.getBoundingClientRect().width));
  const px = 100 * HW * frac / w; el.style.fontSize = px + 'px'; return px;
}
let ORB = { x: 0, y: 0 };
function layout() {
  HW = hero.clientWidth; HH = hero.clientHeight;
  [back, front].forEach(el => el.querySelectorAll('.ln').forEach(l => { l.style.display = 'inline-block'; }));
  fit(back, P.backFit); const fp = fit(front, P.frontFit);
  [back, front].forEach(el => el.querySelectorAll('.ln').forEach(l => { l.style.display = ''; }));
  document.documentElement.style.setProperty('--frontPx', fp);
  for (const c of [cb, cf]) { c.width = HW * dpr; c.height = HH * dpr; }
  ORB = { x: HW / 2, y: front.offsetTop + front.offsetHeight / 2 + P.orbitDy };
  sizeCard();
}
const srcOf = () => `../assets/img/hero/doctor_${P.photo === 'front' ? 'front' : 'thirds'}_ai_nobg.webp`;

// ---------- header ----------
function header() {
  const L = binLogo(D, 2), s = 10, svg = $('mark');
  svg.setAttribute('viewBox', `${-s} ${-s} ${(L.cols + 1) * s} ${(L.rows + 1) * s}`);
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  svg.innerHTML = L.dots.map((d, i) => `<circle cx="${d.c * s}" cy="${d.r * s}" r="${(d.size * s * .5).toFixed(2)}" fill="${css(tone3(Lc, M, K, d.tone))}" style="transition-delay:${(rnd(i, 3) * .7).toFixed(2)}s"/>`).join('');
  $('menuDots').innerHTML = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => `<circle cx="${3 + c * 8}" cy="${3 + r * 8}" r="2.1" style="transition-delay:${(.15 + (r + c) * .07).toFixed(2)}s"/>`)).join('');
}
function showChrome(on) {
  document.body.classList.toggle('pre', !on);
  $('mark').querySelectorAll('circle').forEach((c, i) => { c.style.transform = on ? 'none' : `translate(${(rnd(i, 1) - .5) * 260}px,${(rnd(i, 2) - .2) * 220}px) scale(0)`; });
}

// ---------- ONE grid (same as v1, now hands over to the card shader) ----------
let G = null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function gridInit() {
  const st = P.gridStep, ox = (W % st) / 2, oy = (H % st) / 2, cols = Math.ceil((W - ox) / st) + 1, rows = Math.ceil((H - oy) / st) + 1, n = cols * rows;
  G = { st, ox, oy, cols, rows, n, lc: new Float32Array(n), lcol: new Uint8ClampedArray(n * 3), pa: new Float32Array(n), pr: new Float32Array(n),
        duo: new Uint8ClampedArray(n * 3), bay: new Float32Array(n), has: false };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) G.bay[j * cols + i] = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
  sampleLogo();
}
function cellCanvas() {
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
  const x = cellCanvas(); x.drawImage(img, R.left, R.top, R.width, R.height);
  const d = x.getImageData(0, 0, G.cols, G.rows).data, Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  for (let k = 0; k < G.n; k++) {
    const a = d[k * 4 + 3] / 255, q = k * 3; G.pa[k] = a; if (a < .02) continue;
    const l = (.2126 * d[k * 4] + .7152 * d[k * 4 + 1] + .0722 * d[k * 4 + 2]) / 255;
    G.pr[k] = .35 + .65 * (1 - l);
    const duo = tone3(Lc, M, K, clamp(.5 + (.5 - l) * P.duoContrast));
    G.duo[q] = duo[0]; G.duo[q + 1] = duo[1]; G.duo[q + 2] = duo[2];
  }
  G.has = true;
}

// ---------- the card: WebGL2 shader on the photo ----------
const card = $('card'), gl = card.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 R, off, tilt; uniform float t, cellBase, lvl, steps, tintQ, duoC, texK;
uniform float grade, sat, con, grain, scr, scrCell, holo, ringS, ringV, ab, sheen, glow, glowCell, glowMip;
uniform vec3 cL, cM, cK, cP;
in vec2 v; out vec4 o;
const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bay(vec2 q){ ivec2 i = ivec2(mod(q, 4.)); return (B[i.y * 4 + i.x] + .5) / 16.; }
vec3 tone3(float x){ return x < .5 ? mix(cL, cM, x * 2.) : mix(cM, cK, x * 2. - 1.); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 gradeC(vec3 c){
  float l = lum(c);
  c = mix(vec3(l), c, sat); c = (c - .5) * con + .5;
  vec3 split = mix(cK, cP, smoothstep(.05, .95, l));          // shadows → deep teal, highlights → warm paper
  return clamp(mix(c, split * (.6 + .4 * c / max(l, .05)), grade * .6), 0., 1.);
}
vec4 dots(vec2 p){                                             // the grid, refining: cell halves per level, in Bayer order
  float L0 = floor(lvl), f = lvl - L0, cA = cellBase / exp2(L0);
  vec2 qA = floor((p - off) / cA + .5);
  float L = L0 + (bay(qA) < f ? 1. : 0.);
  if (L >= steps) return vec4(-1.);
  float c = cellBase / exp2(L);
  vec2 q = floor((p - off) / c + .5), cc = q * c + off;
  vec4 s = textureLod(T, cc / R, log2(max(1., c * texK)));
  vec3 col = s.a > .001 ? s.rgb / s.a : vec3(0.);
  float l = lum(col), r = c * .58 * (.35 + .65 * (1. - l)) * smoothstep(.02, .2, s.a);
  float m = 1. - smoothstep(r - .75, r + .75, length(p - cc));
  float tq = smoothstep(0., 1., clamp(tintQ * 1.8 - bay(q) * .8, 0., 1.));
  vec3 fc = mix(tone3(clamp(.5 + (.5 - l) * duoC, 0., 1.)), gradeC(col), tq);
  return vec4(fc * m, m);
}
vec4 cardC(vec2 p){
  vec2 cc = v - .5 - tilt * .12;
  vec2 dir = normalize(cc + 1e-5) * ab * (.3 + length(cc) * 1.6) / R;
  vec4 sr = texture(T, v + dir), sg = texture(T, v), sb = texture(T, v - dir);
  float a = max(sg.a, max(sr.a, sb.a));
  if (a < .002) return vec4(0.);
  vec3 col = gradeC(vec3(sr.r, sg.g, sb.b) / a);
  float l = lum(col);
  vec2 rp = mat2(.7071, -.7071, .7071, .7071) * p / scrCell, rc = fract(rp) - .5;   // 45° print screen
  float dm = 1. - smoothstep(-.08, .08, length(rc) - sqrt(max(0., 1. - l)) * .6);
  col = col * (1. - scr * .38 * dm) + scr * .05 * (1. - dm);
  col += (hash(floor(p) + floor(t * 9.) * 17.) - .5) * grain;
  vec2 hc = vec2(.5, .3) + tilt * vec2(.45, .3);                                     // holographic ring film
  float dr = length((v - hc) * vec2(R.x / R.y, 1.));
  float ph = dr * ringS - t * ringV + dot(tilt, vec2(1.4, .9));
  vec3 rb = .5 + .5 * cos(6.2832 * (ph + vec3(0., .33, .67)));
  float vis = .3 + .7 * pow(.5 + .5 * sin(dr * ringS * .3 - tilt.x * 2.6 + t * .2), 3.);
  float fine = pow(abs(sin(ph * 6.2832)), 28.);
  col = mix(col, col * (.72 + .56 * rb) + rb * .06, holo * vis) + fine * holo * .12;
  float sh = exp(-pow((v.x * .8 + v.y * .5 - .62 - tilt.x * .55 + tilt.y * .3 - .1 * sin(t * .25)) * 5., 2.));
  col += sh * sheen * .2;
  return vec4(clamp(col, 0., 1.) * a, a);
}
vec4 glowD(vec2 p){                                             // dithered glow just outside the silhouette
  float c = glowCell; vec2 q = floor((p - off) / c + .5), cc = q * c + off;
  float ga = textureLod(T, cc / R, glowMip).a, sa = texture(T, cc / R).a;
  float h = clamp(ga * 1.6 * (1. - smoothstep(.0, .5, sa)), 0., 1.);
  if (bay(q) > h) return vec4(0.);
  float r = c * .32 * (.6 + .4 * h);
  float m = 1. - smoothstep(r - .6, r + .6, length(p - cc));
  vec3 gc = mix(cL, cP, bay(q));
  return vec4(gc * m, m) * glow;
}
void main(){
  vec2 p = v * R;
  vec4 d = dots(p);
  vec4 c = d.a < 0. ? cardC(p) : d;
  vec4 gw = d.a < 0. ? glowD(p) : vec4(0.);
  o = c + gw * (1. - c.a);
}`;
let GLS = null;
function glInit() {
  if (!gl) { fig.classList.add('noGL'); return; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of 'T R off tilt t cellBase lvl steps tintQ duoC texK grade sat con grain scr scrCell holo ringS ringV ab sheen glow glowCell glowMip cL cM cK cP'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
  GLS = { U, tex: gl.createTexture(), loaded: false };
}
function glTexture() {
  if (!GLS || !img.naturalWidth) return;
  gl.bindTexture(gl.TEXTURE_2D, GLS.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  GLS.loaded = true;
}
function sizeCard() { const w = fig.offsetWidth, h = fig.offsetHeight; if (w && h) { card.width = Math.round(w * dpr); card.height = Math.round(h * dpr); } }
function drawCard(t, lvl, tintQ, holoK, tilt) {
  if (!GLS?.loaded || !card.width) return;
  const U = GLS.U, R = fig.getBoundingClientRect(), st = P.gridStep;
  gl.viewport(0, 0, card.width, card.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const md = (a, m) => ((a % m) + m) % m, Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark), Pp = hex(P.paper);
  gl.uniform1i(U.T, 0); gl.uniform2f(U.R, card.width, card.height);
  gl.uniform2f(U.off, md(G.ox - R.left, st) * dpr, md(G.oy - R.top, st) * dpr); gl.uniform2f(U.tilt, tilt.x, tilt.y);
  gl.uniform1f(U.t, t); gl.uniform1f(U.cellBase, st * dpr); gl.uniform1f(U.lvl, lvl); gl.uniform1f(U.steps, P.resSteps);
  gl.uniform1f(U.tintQ, tintQ); gl.uniform1f(U.duoC, P.duoContrast); gl.uniform1f(U.texK, img.naturalWidth / card.width);
  gl.uniform1f(U.grade, P.grade); gl.uniform1f(U.sat, P.sat); gl.uniform1f(U.con, P.contrast); gl.uniform1f(U.grain, P.grain);
  gl.uniform1f(U.scr, P.screen); gl.uniform1f(U.scrCell, P.screenCell * dpr); gl.uniform1f(U.holo, P.holo * holoK); gl.uniform1f(U.ringS, P.ringScale);
  gl.uniform1f(U.ringV, P.ringSpeed); gl.uniform1f(U.ab, P.aberration * dpr); gl.uniform1f(U.sheen, P.sheen * holoK);
  gl.uniform1f(U.glow, P.glow * holoK); gl.uniform1f(U.glowCell, P.glowCell * dpr); gl.uniform1f(U.glowMip, P.glowSpread);
  const v3 = (u, c) => gl.uniform3f(u, c[0] / 255, c[1] / 255, c[2] / 255); v3(U.cL, Lc); v3(U.cM, M); v3(U.cK, K); v3(U.cP, Pp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------- slot-machine text ----------
let SL = [];
function slotIn(lines, at) {
  lines.forEach((ln, li) => {
    const rs = [...ln.querySelectorAll('.reel')];
    rs.forEach((r, i) => { r._st = at + (li * P.slotLineGap + i * P.slotStagger + rnd(i, li + 3) * .06) * 1000; r._k = r.children.length - 1; r.style.visibility = 'hidden'; });
    ln.classList.add('dt'); ln.classList.remove('done'); ln.style.opacity = 1;
    const to = ln.dataset.to === 'back' ? P.backColour : ln.dataset.to === 'front' ? P.frontColour : getComputedStyle(ln).color;
    SL.push({ ln, rs, em: parseFloat(getComputedStyle(ln).fontSize), to: to.startsWith('#') ? hex(to) : null });
  });
}
const backOut = q => { const c = 1.4; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
function stepSL(now) {
  SL = SL.filter(o => {
    let qs = 0, all = true;
    for (const r of o.rs) {
      const q = clamp((now - r._st) / 1000 / P.slotDur); qs += q;
      if (q <= 0) { all = false; continue; }
      r.style.visibility = '';
      if (q < 1) { all = false; const y = (1 - backOut(q)) * r._k * o.em, sn = P.slotSnap; r.style.transform = `translateY(${(Math.round(y / sn) * sn).toFixed(1)}px)`; }
      else r.style.transform = '';
    }
    const qa = qs / Math.max(1, o.rs.length);
    o.ln.style.setProperty('--r', (P.tdCell * .75 * ease.inOut(clamp(qa * 1.25))).toFixed(2) + 'px');
    o.ln.style.filter = qa < 1 && P.slotBlur ? `blur(${(P.slotBlur * Math.pow(1 - qa, 2)).toFixed(2)}px)` : '';
    if (o.to) o.ln.style.color = css(o.to.map((c, i) => mix(hex(P.light)[i], c, ease.out(qa))));
    if (all) { o.ln.classList.add('done'); o.ln.style.color = ''; o.ln.style.filter = ''; return false; }
    return true;
  });
}

// ---------- input: pointer / drag / tilt → camera; taps → shockwaves ----------
const cam = { x: 0, y: 0, tx: 0, ty: 0 }; let drag = null, gyro = null, mouse = null, shocks = [];
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 };
  if (drag && e.pointerId === drag.id) drag.dx = clamp((e.clientX - drag.x) / (innerWidth * .45), -1, 1);
}, { passive: true });
hero.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') drag = { id: e.pointerId, x: e.clientX, dx: 0 };
  const r = hero.getBoundingClientRect(); shocks.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission && !gyro) DeviceOrientationEvent.requestPermission().catch(() => {});
});
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
addEventListener('deviceorientation', e => { if (e.gamma == null) return; gyro = { x: clamp(e.gamma / 25, -1, 1), y: clamp((e.beta - 50) / 25, -1, 1) }; });

// ---------- orbit clouds ----------
function clouds(t, now, cin) {
  for (const [c, x] of [[cb, cbx], [cf, cfx]]) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, c.width, c.height); }
  if (cin <= 0) return;
  const cs = P.cloudStep, Rx = P.orbitRx * HW, Ry = P.orbitRy, th = P.orbitThick, ox = ORB.x, oy = ORB.y, ph = t * P.orbitSpeed, sc = P.cloudScale;
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark);
  shocks = shocks.filter(s => now - s.t < 1800);
  const y0 = Math.max(0, oy - Ry - th * 2.2), y1 = Math.min(HH, oy + Ry + th * 2.2);
  for (let y = Math.floor(y0 / cs) * cs + cs / 2; y < y1; y += cs) for (let x = cs / 2; x < HW; x += cs) {
    const u = (x - ox) / Rx, uc = clamp(u, -1, 1), sq = Math.sqrt(1 - uc * uc), s = Math.asin(uc), endF = 1 - smooth(.92, 1.15, Math.abs(u));
    let bump = 0, px = 0, py = 0;
    for (const k of shocks) {
      const a = (now - k.t) / 1000, R = a * P.tapSpeed, dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) || 1, w = Math.exp(-Math.pow((d - R) / 34, 2)) * Math.max(0, 1 - a / 1.8) * P.tapAmp;
      bump += w; px += dx / d * w * 7; py += dy / d * w * 7;
    }
    for (let side = 0; side < 2; side++) {   // 0 = behind him (top of the ring), 1 = in front (bottom of the ring)
      const yr = side ? oy + Ry * sq : oy - Ry * sq, dist = (y - yr) / th, wv = Math.exp(-dist * dist) * endF;
      if (wv < .02 && bump < .05) continue;
      const ang = (side ? s : Math.PI - s) + ph;
      const n = .5 + .26 * Math.sin(ang * sc + Math.sin(ang * sc * .53 + t * .4) * 1.3) + .16 * Math.sin(ang * sc * 2.1 - dist * 1.3 + t * .7) + .08 * Math.sin(ang * sc * 4.3 + dist * 2.1 - t);
      const v = n * wv * cin + bump * .45 * wv + bump * .12;
      let r = cs * .5 * smooth(P.cloudThresh, P.cloudThresh + P.cloudSoft, v) * (side ? 1 : P.backSize) * (1 + .35 * bump);
      if (r < .25) continue;
      const ctx = side ? cfx : cbx, col = tone3(Lc, M, K, clamp(P.cloudTone + (side ? .1 : -.05) + v * .4));
      ctx.fillStyle = css(col, side ? P.frontAlpha : P.backAlpha);
      ctx.beginPath(); ctx.arc(x + px, y + py, r, 0, 6.283); ctx.fill();
    }
  }
}

// ---------- timeline ----------
let t0 = 0, ready = false, tm = null, revealed = false, textsStarted = false, introDone = false, parOn = 0, tReveal = 0;
async function load() {
  ready = false; GLS && (GLS.loaded = false);
  img.src = srcOf();
  try { await Promise.all([img.decode(), document.fonts.ready]); } catch {}
  layout(); glTexture(); ready = true;
}
function replay() {
  scrollTo(0, 0); document.body.classList.add('loading'); document.body.classList.remove('shown');
  showChrome(false); SL = [];
  document.querySelectorAll('.hero .ln').forEach(el => { el.classList.remove('done'); el.style.opacity = 0; });
  t0 = performance.now(); tm = null; revealed = false; textsStarted = false; parOn = 0;
  gridInit();
  if (reduced) tm = -100;
}

// ---------- frame ----------
function frame(now) {
  const t = (now - t0) / 1000, sy = scrollY;
  let loadP = clamp(t / P.minLoad); if (!ready) loadP = Math.min(loadP, .92);
  if (tm === null && ready && loadP >= 1) { tm = t; samplePhoto(); }
  const morph = tm === null ? 0 : clamp((t - tm) / P.morphDur);
  const tH = tm === null ? Infinity : tm + P.morphDur + P.tintHold;       // hand-over to the card shader
  const q = clamp((t - tH) / P.resolveDur);                               // grid refining into the card
  const drain = tm === null ? 0 : clamp((t - tm - P.morphDur * .5) / P.drainDur);
  if (tm !== null && !revealed && t >= tH + P.resolveDur * .55) { revealed = true; tReveal = now; showChrome(true); }
  if (revealed && !textsStarted && now - tReveal > 250) {
    textsStarted = true; slotIn([...back.querySelectorAll('.ln'), ...front.querySelectorAll('.ln')], now);
    setTimeout(() => { document.body.classList.add('shown'); document.body.classList.remove('loading'); }, 600);
  }

  // camera: idle drift + pointer + sideways drag + tilt, eased; parallax switches on after the preloader
  if (revealed) parOn = Math.min(1, parOn + .02);
  const idle = { x: Math.sin(t * .23) * .5 + Math.sin(t * .11) * .3, y: Math.sin(t * .17 + 1) * .4 };
  let tx = idle.x * P.idle, ty = idle.y * P.idle;
  if (mouse) { tx += mouse.x; ty += mouse.y; }
  if (gyro) { tx += gyro.x; ty += gyro.y; }
  if (drag) tx += drag.dx * 1.6;
  cam.x += (clamp(tx, -1.4, 1.4) * parOn - cam.x) * .07; cam.y += (clamp(ty, -1.2, 1.2) * parOn - cam.y) * .07;
  if (reduced) { cam.x = cam.y = 0; }
  const hs = Math.min(sy, HH) * parOn;
  scene.style.transform = `rotateY(${(cam.x * P.parRot).toFixed(3)}deg) rotateX(${(-cam.y * P.parRot * .6).toFixed(3)}deg)`;
  for (const L of LAYERS) {
    const k = (L.d - .55) * 2, z = (L.d - .55) * P.depthZ, s = (P.persp - z) / P.persp;
    L.el.style.transform = `translate3d(${(cam.x * P.parX * k).toFixed(2)}px,${(cam.y * P.parY * k + hs * P.parScroll * (.55 - L.d)).toFixed(2)}px,${z.toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  for (const p of PARS) { const r = p.el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue; p.el.style.translate = `0 ${((r.top + r.height / 2 - innerHeight / 2) * p.k * -1 * (reduced ? 0 : 1)).toFixed(1)}px`; }

  // --- the one grid ---
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  if (!G || G.st !== P.gridStep) gridInit();
  const st = G.st, ang = P.waveAngle * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang), kw = 2 * Math.PI / P.waveLen;
  const amp = P.waveAmp * mix(1, P.restWave, ease.inOut(drain)) * (reduced ? 0 : 1);
  const cx = W / 2, cy = H / 2, pv = Math.sin(t * P.pulseSpeed);
  const Rd = P.disruptR * mix(1, P.disruptGrow, ease.out(loadP)) * (1 - ease.inOut(morph));
  const maxD = Math.hypot(W / 2, H / 2) + P.fillSoft, fillR = ease.inOut(loadP) * maxD;
  const Lc = hex(P.light), M = hex(P.mid), K = hex(P.dark), Wh = hex(P.dot);
  const colourKeep = mix(1, P.restColour, ease.inOut(drain)), alpha = mix(1, P.restAlpha, ease.inOut(drain));
  const bsy = sy * P.bgPar, sm = bsy % st, cellsOn = t < tH + .05 && sy < 1, ms = P.morphStagger, lfade = ease.out(clamp(t / .6));
  const bShocks = shocks.map(k => ({ x: k.x + hero.getBoundingClientRect().left, y: k.y + hero.getBoundingClientRect().top, a: (now - k.t) / 1000 }));
  for (let j = -1; j <= G.rows; j++) {
    const y0 = G.oy + j * st - sm, rowF = clamp(j / G.rows);
    for (let i = 0; i < G.cols; i++) {
      const x0 = G.ox + i * st, k = cellsOn && j >= 0 && j < G.rows ? j * G.cols + i : -1;
      const ph = kw * (x0 * ca + (y0 + bsy) * sa) - P.waveSpeed * t;
      const ddx = x0 - cx, ddy = y0 + bsy - cy, dc = Math.hypot(ddx, ddy);
      let dx = 0, dy = amp * Math.sin(ph), lw = 0, pw = 0, sw = 1;
      if (k >= 0) {
        const e = tm === null ? 0 : ease.inOut(clamp((morph - (rowF * .45 + G.bay[k] * .55) * ms) / Math.max(.05, 1 - ms)));
        if (G.lc[k] > 0) lw = smooth(0, .15, G.lc[k]) * (1 - e) * lfade;
        if (G.has && G.pa[k] > .02 && t < tH) pw = smooth(.02, .2, G.pa[k]) * e;
      }
      if (Rd > 0 && dc < Rd && dc > 0) { const fq = 1 - dc / Rd, push = P.disruptPush * fq * fq * (1 + .5 * pv) * (1 - lw); dy *= 1 - fq * fq; dx += ddx / dc * push; dy += ddy / dc * push; }
      for (const s of bShocks) { const d = Math.hypot(x0 - s.x, y0 - s.y), w = Math.exp(-Math.pow((d - s.a * P.tapSpeed) / 40, 2)) * Math.max(0, 1 - s.a / 1.8) * P.tapAmp; sw += w * 1.4; }
      const bw = Math.max(0, 1 - lw - pw);
      const fill = (1 - smooth(fillR - P.fillSoft, fillR, dc)) * colourKeep;
      const tc = tone3(Lc, M, K, clamp((y0 + bsy) / Math.max(H, 1) * .8 + .1 + .08 * Math.sin(x0 * .013)));
      let cr = (Wh[0] + (tc[0] - Wh[0]) * fill) * bw, cg = (Wh[1] + (tc[1] - Wh[1]) * fill) * bw, cbb = (Wh[2] + (tc[2] - Wh[2]) * fill) * bw;
      let rad = Math.max(.2, P.gridDot * (1 + P.waveSize * Math.sin(ph))) * bw * sw, al = Math.min(1, alpha * sw) * bw;
      if (lw > 0) {
        const qq = k * 3, rl = st * .56 * Math.sqrt(Math.min(1, G.lc[k] * P.logoFill)) * (1 + P.pulse * Math.sin(t * P.pulseSpeed - dc * P.pulseRipple));
        rad += rl * lw; cr += G.lcol[qq] * lw; cg += G.lcol[qq + 1] * lw; cbb += G.lcol[qq + 2] * lw; al += lw;
      }
      if (pw > 0) { const qq = k * 3; rad += st * .58 * G.pr[k] * pw; cr += G.duo[qq] * pw; cg += G.duo[qq + 1] * pw; cbb += G.duo[qq + 2] * pw; al += pw; }
      if (rad < .2) continue;
      g.fillStyle = `rgba(${cr | 0},${cg | 0},${cbb | 0},${al.toFixed(3)})`;
      g.beginPath(); g.arc(x0 + dx * bw, y0 + dy * bw, rad, 0, 6.283); g.fill();
    }
  }

  // --- the card (takes over at the hand-over, same grid) ---
  if (t >= tH) drawCard(t, q * P.resSteps, clamp(q * 1.5), smooth(.7, 1, q), { x: cam.x, y: cam.y });
  else if (GLS?.loaded) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  if (!gl && t >= tH) img.style.opacity = 1;

  clouds(t, now, textsStarted ? ease.out(clamp((now - tReveal) / 1600)) : 0);
  stepSL(now);
  if (!introDone) { const h2 = document.querySelector('.intro h2'), r = h2.getBoundingClientRect(); if (r.top < innerHeight * .85 && textsStarted) { introDone = true; h2.style.opacity = 1; slotIn([...h2.querySelectorAll('span[class^=ln]')], now); } }
  requestAnimationFrame(frame);
}

// ---------- bottom sheets + tactile tiles ----------
const sheet = $('sheet'), scrim = $('scrim'), body = $('sheetBody');
const MENU = `<div class="eyebrow">Menu</div><h3>Mind &amp; Behaviour Clinic</h3><ul><li><a href="../index.html">Home</a></li><li><a href="../about.html">About</a></li><li><a href="../services.html">Services</a></li><li><a href="../contact.html">Contact</a></li></ul>`;
function openSheet(name) {
  body.innerHTML = name === 'menu' ? MENU : $('t-' + name).innerHTML;
  [...body.children].forEach((el, i) => { el.classList.add('in'); el.style.transitionDelay = (.12 + i * .05) + 's'; });
  sheet.style.transform = ''; sheet.scrollTop = 0; requestAnimationFrame(() => { sheet.classList.add('on'); scrim.classList.add('on'); });
}
function closeSheet() { sheet.classList.remove('on'); scrim.classList.remove('on'); sheet.style.transform = ''; }
document.querySelectorAll('.tile').forEach(b => {
  b.addEventListener('pointerdown', e => {
    const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    b.style.setProperty('--rx', (-y * 10).toFixed(1) + 'deg'); b.style.setProperty('--ry', (x * 12).toFixed(1) + 'deg'); b.classList.add('press');
  });
  const up = () => { b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); b.classList.remove('press'); };
  b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
  b.onclick = () => setTimeout(() => openSheet(b.dataset.sheet), 90);
});
document.querySelector('.menu').onclick = () => openSheet('menu');
scrim.onclick = closeSheet; addEventListener('keydown', e => e.key === 'Escape' && closeSheet());
let sdrag = null;
sheet.addEventListener('pointerdown', e => { if (sheet.scrollTop <= 0) sdrag = { y: e.clientY, dy: 0 }; });
addEventListener('pointermove', e => { if (!sdrag) return; sdrag.dy = Math.max(0, e.clientY - sdrag.y); sheet.style.transition = 'none'; sheet.style.transform = `translateY(${sdrag.dy}px)`; });
addEventListener('pointerup', () => { if (!sdrag) return; sheet.style.transition = ''; if (sdrag.dy > 90) closeSheet(); else sheet.style.transform = ''; sdrag = null; });

// ---------- boot ----------
function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; bg.width = W * dpr; bg.height = H * dpr; layout(); gridInit(); }
vars(); header(); glInit(); texts(); size();
addEventListener('resize', () => { size(); if (tm !== null) samplePhoto(); });
panel(S, DEF, {
  title: 'hero v2',
  actions: { replay: () => replay(), skip: () => { t0 = performance.now() - 1e5; } },
  onChange: k => {
    vars();
    if (['backText', 'frontText', 'subText', 'slotGlyphs'].includes(k)) { texts(); document.querySelectorAll('.hero .ln').forEach(el => { el.classList.add('done'); el.style.opacity = 1; }); }
    else if (k === 'photo') load().then(samplePhoto);
    else if (/Font|Fit|Top|img|front|back|orbitDy/.test(k)) setTimeout(layout, 80);
    if (['gridStep', 'logoH', 'light', 'mid', 'dark'].includes(k)) { gridInit(); if (tm !== null) samplePhoto(); }
  },
});
replay(); load();
requestAnimationFrame(frame);
