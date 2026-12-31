// Hero v3. Every motion value is taken from a measured reference:
//   daddyyankee.com   text rises out of a mask: 1.8s, power3.out, stagger .12 lines / .03 chars; swaps travel 140%; Lenis lerp .1
//   chandebootcamp.com images reveal bottom-up through a clip: 1.25s, ease (.625,.05,0,1); loading bar docks into the header;
//                      title dither fill (Bayer 8×8, 4px cells, bands 18% of the line, from 95% to 45% of the screen, follow .2)
// Ours: one dot field that ripples like water (a drop brings him in; taps drop more); palette = original logo navy + teal.
import Lenis from './vendor/lenis.mjs';
import { live, panel, clamp, mix, smooth, hex } from './lab.js';

const gsap = window.gsap; gsap.registerPlugin(window.CustomEase);
CustomEase.create('chande', 'M0,0 C0.625,0.05 0,1 1,1');

const S = {
  grid:      { v: 10, min: 5, max: 24, step: .5, g: 'ripple field', h: 'px between dots' },
  dot:       { v: 1.25, min: .3, max: 4, step: .05, g: 'ripple field', h: 'resting dot radius' },
  alpha:     { v: .34, min: .02, max: 1, g: 'ripple field', h: 'dot strength while loading' },
  restAlpha: { v: .2, min: 0, max: 1, g: 'ripple field', h: 'dot strength behind the hero' },
  speed:     { v: 210, min: 40, max: 800, step: 5, g: 'ripple field', h: 'px/s the rings travel' },
  wave:      { v: 64, min: 16, max: 240, step: 1, g: 'ripple field', h: 'px between rings' },
  width:     { v: 120, min: 20, max: 500, step: 5, g: 'ripple field', h: 'px: how many rings in one drop' },
  decay:     { v: 2.6, min: .3, max: 10, step: .1, g: 'ripple field', h: 's for a drop to calm' },
  noise:     { v: .22, min: 0, max: 1, g: 'ripple field', h: 'slow drifting noise on the surface' },
  swell:     { v: 1.5, min: 0, max: 4, g: 'ripple field', h: 'crests grow the dots' },
  lift:      { v: 3, min: 0, max: 12, step: .5, g: 'ripple field', h: 'px crests rise toward you' },
  idleEvery: { v: 4.5, min: 1, max: 20, step: .5, g: 'ripple field', h: 's between quiet drops at rest' },
  tapDrop:   { v: .9, min: 0, max: 2, g: 'ripple field', h: 'tap = a drop' },
  fieldPar:  { v: .3, min: 0, max: 1, g: 'ripple field', h: 'field scroll speed (parallax)' },

  minLoad:   { v: 2.2, min: .4, max: 6, step: .1, g: 'timing', h: 's' },
  textDur:   { v: 1.8, min: .3, max: 4, step: .05, g: 'timing', h: 's masked rise (daddyyankee 1.8)' },
  lineStag:  { v: .12, min: 0, max: .5, step: .01, g: 'timing', h: 's between lines (.12)' },
  charStag:  { v: .03, min: 0, max: .15, step: .005, g: 'timing', h: 's between letters (.03)' },
  imgDur:    { v: 1.25, min: .3, max: 4, step: .05, g: 'timing', h: 's clip reveal (chande 1.25)' },
  dockEnd:   { v: .55, min: .15, max: 1.2, g: 'timing', h: 'title reaches the navbar after this many screens of scroll' },

  backTop:   { v: 10, min: 0, max: 40, step: .5, g: 'layout', h: 'svh' },
  backFit:   { v: .92, min: .4, max: 1.2, g: 'layout' },
  navPx:     { v: 16, min: 10, max: 30, step: .5, g: 'layout', h: 'navbar title size' },
  imgH:      { v: 76, min: 40, max: 100, step: .5, g: 'layout', h: 'svh' },
  nameTop:   { v: 69, min: 30, max: 92, step: .5, g: 'layout', h: 'svh' },
  nameFit:   { v: .84, min: .3, max: 1.2, g: 'layout' },
  parFig:    { v: .16, min: -.5, max: .8, g: 'layout', h: 'doctor parallax (lags the scroll)' },
  parName:   { v: -.1, min: -.6, max: .5, g: 'layout', h: 'name parallax (leads the scroll)' },

  grade:     { v: .55, min: 0, max: 1, g: 'photo', h: 'pull toward navy / paper' },
  sat:       { v: .78, min: 0, max: 1.5, g: 'photo' },
  screen:    { v: .22, min: 0, max: 1, g: 'photo', h: 'print dot screen' },
  screenCell:{ v: 3, min: 1.5, max: 10, step: .25, g: 'photo', h: 'px' },
  grain:     { v: .045, min: 0, max: .3, step: .005, g: 'photo' },
};
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAVY = hex('#081339'), TEAL = hex('#0d758f'), BG = hex('#f1f0eb');
let W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);

// ---------- smooth scroll (Lenis, lerp .1) on the GSAP ticker ----------
const lenis = new Lenis({ lerp: .1 });
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
lenis.stop();
const scrollPos = () => lenis.animatedScroll ?? scrollY;

// ---------- text: split the name into masked letters ----------
const nameEl = $('name');
nameEl.innerHTML = 'Manish Kumar'.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="cm"><span>${c}</span></span>`).join('')}</span>`).join(' ');
const titleEl = $('title'), titleLines = [...titleEl.querySelectorAll('.m > span')];
const nameChars = [...nameEl.querySelectorAll('.cm > span')];
const subLine = $('sub').querySelector('.m > span');
gsap.set([...titleLines, ...nameChars, subLine, ...document.querySelectorAll('#h2 .m > span')], { yPercent: 110 });
gsap.set(document.querySelectorAll('#pre .m > span'), { yPercent: 110 });
$('menuDots').innerHTML = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => `<circle cx="${2 + c * 8}" cy="${2 + r * 8}" r="1.9"/>`)).join('');
const menuDots = [...$('menuDots').children]; gsap.set(menuDots, { scale: 0 });

// ---------- layout ----------
let T = { F: 100, x0: 0, y0: 0, w: 0, s: 1, x1: 16, y1: 14 };
function layout() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  const r = document.documentElement.style;
  r.setProperty('--imgH', P.imgH); r.setProperty('--nameTop', P.nameTop);
  titleEl.style.fontSize = '100px'; const w100 = titleEl.offsetWidth;
  const F = 100 * W * P.backFit / w100; titleEl.style.fontSize = F + 'px';
  const safeTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
  T = { F, w: titleEl.offsetWidth, h: titleEl.offsetHeight, x0: (W - titleEl.offsetWidth) / 2, y0: P.backTop / 100 * H, s: P.navPx / F, x1: 16, y1: 12 + safeTop };
  nameEl.style.fontSize = '100px'; const nw = nameEl.scrollWidth || nameEl.getBoundingClientRect().width;
  const nf = 100 * W * P.nameFit / Math.max(1, [...nameEl.querySelectorAll('.w')].reduce((a, s) => a + s.offsetWidth, 0) + 30);
  nameEl.style.fontSize = nf + 'px';
  $('sub').style.top = `calc(${P.nameTop}svh + ${nf * 1.12}px)`;
  field.width = W * dpr; field.height = H * dpr;
  sizeCard(); buildFill();
}

// ---------- the ripple field ----------
const field = $('field'), fx = field.getContext('2d');
const drops = [];
function drop(x, y, A, t = performance.now() / 1000) { drops.push({ x, y: y + scrollPos() * P.fieldPar, A, t }); if (drops.length > 10) drops.shift(); }
let loadP = 0, rest = 0, t0 = performance.now() / 1000;
function drawField(t) {
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
  const st = P.grid, fs = scrollPos() * P.fieldPar, oy = -(fs % st), ox = (W % st) / 2, k = 2 * Math.PI / P.wave, w2 = P.width * P.width;
  const cx = W / 2, cy = H / 2, maxR = Math.hypot(cx, cy), showR = smooth(0, 1, loadP) * (maxR + 160);
  const baseA = mix(P.alpha, P.restAlpha, rest), live = drops.filter(d => t - d.t < P.decay * 3.5);
  for (let y = oy - st; y < H + st; y += st) for (let x = ox; x < W; x += st) {
    const gy = y + fs; let h = 0;
    for (const d of live) {
      const a = t - d.t; if (a < 0) continue;
      const r = Math.hypot(x - d.x, gy - d.y), dr = r - a * P.speed;
      h += d.A * Math.exp(-a / P.decay) * Math.exp(-dr * dr / w2) * Math.sin(dr * k) / (1 + r / 500);
    }
    const n = Math.sin(x * .011 + t * .33 + 1.7 * Math.sin(gy * .008 - t * .21)) * Math.sin(gy * .012 - t * .26 + 1.3 * Math.sin(x * .007 + t * .17));
    const z = h + P.noise * n * .6;
    const vis = 1 - smooth(showR - 160, showR, Math.hypot(x - cx, y - cy));
    if (vis <= 0) continue;
    const rad = Math.max(.15, P.dot * (1 + P.swell * z));
    const c = smooth(0, .9, z), a = clamp(baseA * (1 + .9 * z)) * vis;
    if (a < .01) continue;
    fx.fillStyle = `rgba(${NAVY[0] + (TEAL[0] - NAVY[0]) * c | 0},${NAVY[1] + (TEAL[1] - NAVY[1]) * c | 0},${NAVY[2] + (TEAL[2] - NAVY[2]) * c | 0},${a.toFixed(3)})`;
    fx.beginPath(); fx.arc(x, y - z * P.lift, rad, 0, 6.283); fx.fill();
  }
}

// ---------- the photo: palette grade + print screen + grain (no holographic anything) ----------
const fig = $('fig'), img = $('doctor'), card = $('card'), gl = card.getContext('webgl2', { premultipliedAlpha: true });
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 R; uniform float t, grade, sat, scr, scrCell, grain; uniform vec3 cK, cP;
in vec2 v; out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 s = texture(T, v); if (s.a < .002) { o = vec4(0.); return; }
  vec3 c = s.rgb / s.a; float l = lum(c);
  c = mix(vec3(l), c, sat);
  vec3 split = mix(cK, cP, smoothstep(.04, .96, l));
  c = mix(c, split * (.62 + .38 * c / max(l, .05)), grade * .6);
  vec2 p = v * R, rc = fract(mat2(.7071, -.7071, .7071, .7071) * p / scrCell) - .5;
  float dm = 1. - smoothstep(-.08, .08, length(rc) - sqrt(max(0., 1. - lum(c))) * .6);
  c = c * (1. - scr * .38 * dm) + scr * .05 * (1. - dm);
  c += (hash(floor(p) + floor(t * 9.) * 17.) - .5) * grain;
  o = vec4(clamp(c, 0., 1.) * s.a, s.a);
}`;
let G = null;
function glInit() {
  if (!gl) { fig.classList.add('noGL'); return; }
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of 'T R t grade sat scr scrCell grain cK cP'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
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
function drawCard(t) {
  if (!G?.ok || !card.width) return;
  const U = G.U; gl.viewport(0, 0, card.width, card.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1i(U.T, 0); gl.uniform2f(U.R, card.width, card.height); gl.uniform1f(U.t, t);
  gl.uniform1f(U.grade, P.grade); gl.uniform1f(U.sat, P.sat); gl.uniform1f(U.scr, P.screen); gl.uniform1f(U.scrCell, P.screenCell * dpr); gl.uniform1f(U.grain, P.grain);
  gl.uniform3f(U.cK, 15 / 255, 45 / 255, 79 / 255); gl.uniform3f(U.cP, 246 / 255, 239 / 255, 228 / 255);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------- dither fill text (chande titlefx, in our colours) ----------
const fillEl = $('fill'), FILL_TXT = fillEl.textContent.trim(), FL = [];
const BAY8 = (() => { const m = [[0]]; let M = m; for (let n = 1; n < 8; n *= 2) { const N = []; for (let y = 0; y < n * 2; y++) { N[y] = []; for (let x = 0; x < n * 2; x++) N[y][x] = 4 * M[y % n][x % n] + [0, 2, 3, 1][(y >= n) * 2 + (x >= n)]; } M = N; } return M.map(r => r.map(v => (v + .5) / 64)); })();
function buildFill() {
  fillEl.innerHTML = FILL_TXT.split(' ').map(w => `<span class="fw">${w}</span>`).join(' ');
  const groups = []; let top = null;
  for (const s of fillEl.querySelectorAll('.fw')) { if (s.offsetTop !== top) { groups.push([]); top = s.offsetTop; } groups.at(-1).push(s.textContent); }
  const L = fillEl.clientWidth, B = Math.round(L * .18), cell = 4, base = BG.map((b, i) => b + (NAVY[i] - b) * .12);
  const c = document.createElement('canvas'); c.width = 2 * L + 2 * B; c.height = 32; const x = c.getContext('2d');
  const put = (col, x0, w) => { x.fillStyle = `rgb(${col.map(v => v | 0)})`; x.fillRect(x0, 0, w, 32); };
  put(NAVY, 0, L); put(base, L + 2 * B, L);
  for (let px = 0; px < 2 * B; px += cell) for (let py = 0; py < 32; py += cell) {
    const inA = px < B, f = (inA ? px : px - B) / B, th = BAY8[(py / cell) % 8][(px / cell) % 8];
    const col = inA ? (f > th ? TEAL : NAVY) : (f > th ? base : TEAL);
    x.fillStyle = `rgb(${col.map(v => v | 0)})`; x.fillRect(L + px, py, cell, cell);
  }
  const url = c.toDataURL();
  fillEl.innerHTML = groups.map(g => `<span class="ln">${g.join(' ')}<i><b style="width:${2 * L + 2 * B}px;background:url(${url}) 0 0/${2 * L + 2 * B}px 32px repeat-y"></b></i></span>`).join('');
  FL.length = 0; fillEl.querySelectorAll('.ln').forEach(ln => FL.push({ ln, b: ln.querySelector('b'), p: 0, L, B }));
}
function stepFill() {
  for (const o of FL) {
    const top = o.ln.getBoundingClientRect().top, target = clamp((.95 * H - top) / ((.95 - .45) * H));
    o.p += (target - o.p) * .2;
    o.b.style.transform = `translate3d(${(-(o.L + 2 * o.B) * (1 - o.p)).toFixed(1)}px,0,0)`;
  }
}

// ---------- load + entrance ----------
let ready = false, entered = false;
async function load() {
  img.src = '../assets/img/hero/doctor_front_ai_nobg.webp';
  try { await Promise.all([img.decode(), document.fonts.ready]); } catch {}
  layout(); glTex(); ready = true;
}
const tPre = gsap.timeline({ delay: .2 }).to(document.querySelectorAll('#pre .m > span'), { yPercent: 0, duration: P.textDur * .7, ease: 'power3.out', stagger: P.lineStag });
function enter() {
  entered = true;
  const tl = gsap.timeline();
  tl.to(document.querySelectorAll('#pre .m > span'), { yPercent: -140, duration: .6, ease: 'power3.inOut', stagger: .05 })
    .add(() => drop(W / 2, H * .66, 1.35), .25)
    .to(fig, { clipPath: 'inset(0% 0 0 0)', duration: P.imgDur, ease: 'chande' }, .3)
    .fromTo(card, { scale: 1.14, transformOrigin: '50% 100%' }, { scale: 1, duration: P.textDur, ease: 'power3.out' }, .3)
    .to(titleLines, { yPercent: 0, duration: P.textDur, ease: 'power3.out', stagger: P.lineStag }, .55)
    .to(nameChars, { yPercent: 0, duration: P.textDur, ease: 'power3.out', stagger: P.charStag }, .85)
    .to(subLine, { yPercent: 0, duration: P.textDur * .8, ease: 'power3.out' }, 1.15)
    .to(menuDots, { scale: 1, duration: .9, ease: 'chande', stagger: .04 }, 1.0)
    .to('#cue', { opacity: 1, duration: 1.2, ease: 'power2.out' }, 1.6)
    .to({}, { duration: 1.4, onUpdate() { rest = this.progress(); } }, .6)
    .add(() => { document.body.classList.remove('loading'); lenis.start(); }, 1.2);
  if (reduced) tl.progress(1);
}

// ---------- every frame ----------
let nextIdle = 0, readyAt = null;
gsap.ticker.add(() => {
  const now = performance.now() / 1000, t = now - t0;
  if (!entered) {
    // time-based (not per-frame) so it is equally smooth on every phone: power2.inOut over minLoad, holds at 90% until ready
    const tp = clamp(t / P.minLoad), ep = tp < .5 ? 2 * tp * tp : 1 - Math.pow(-2 * tp + 2, 2) / 2;
    if (ready && readyAt === null) readyAt = now;
    const tail = readyAt === null ? 0 : clamp((now - readyAt) / .45);
    loadP = ready ? Math.min(ep, mix(Math.min(ep, .9), 1, tail)) : Math.min(ep, .9);
    $('num').textContent = String(Math.round(loadP * 100)).padStart(3, '0');
    if (loadP >= 1) enter();
  }
  if (t > .35 && !drops.length) drop(W / 2, H / 2, 1);
  if (entered && now > nextIdle) { nextIdle = now + P.idleEvery * (.7 + Math.random() * .6); if (rest > .9) drop(W * (.15 + Math.random() * .7), H * (.15 + Math.random() * .7), .35); }

  const s = scrollPos();
  // title: big behind him → docks into the navbar as you scroll (difference blend keeps it readable over anything)
  const p = clamp(s / (H * P.dockEnd)), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const sc = mix(1, T.s, e);
  titleEl.style.transform = `translate3d(${mix(T.x0, T.x1, e).toFixed(2)}px,${mix(T.y0, T.y1, e).toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
  titleEl.classList.toggle('docked', e > .55);
  // parallax rides on the smooth scroll
  $('layFig').style.transform = `translate3d(0,${(s * P.parFig).toFixed(1)}px,0)`;
  $('layName').style.transform = `translate3d(0,${(s * P.parName).toFixed(1)}px,0)`;
  $('cue').style.translate = `-50% ${(s * .3).toFixed(1)}px`;

  drawField(now); drawCard(t); stepFill();
});

// ---------- in-view reveals (start when the top reaches 75% of the screen, like daddyyankee) ----------
const io = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return; io.unobserve(en.target);
  if (en.target.id === 'h2') gsap.to(en.target.querySelectorAll('.m > span'), { yPercent: 0, duration: P.textDur, ease: 'power3.out', stagger: P.lineStag });
  else gsap.to(en.target, { opacity: 1, y: 0, duration: P.imgDur, ease: 'chande' });
}), { rootMargin: '0px 0px -25% 0px' });
[$('h2'), ...document.querySelectorAll('.rv')].forEach(el => io.observe(el));

// ---------- taps make drops; title takes you home ----------
addEventListener('pointerdown', e => { if (e.target.closest('.sheet,.tile,.menu,.lp,.lp-btn')) return; drop(e.clientX, e.clientY, P.tapDrop); }, { passive: true });
titleEl.onclick = () => lenis.scrollTo(0, { duration: 1.6, easing: x => 1 - Math.pow(1 - x, 4) });

// ---------- sheets ----------
const sheet = $('sheet'), scrim = $('scrim'), sb = $('sheetBody');
function openSheet(n) {
  sb.innerHTML = $('t-' + n).innerHTML;
  [...sb.children].forEach((el, i) => { el.classList.add('in'); el.style.transitionDelay = (.18 + i * .06) + 's'; });
  lenis.stop(); requestAnimationFrame(() => { sheet.classList.add('on'); scrim.classList.add('on'); });
}
function closeSheet() { sheet.classList.remove('on'); scrim.classList.remove('on'); sheet.style.transform = ''; lenis.start(); }
document.querySelectorAll('.tile').forEach(b => b.onclick = () => setTimeout(() => openSheet(b.dataset.sheet), 120));
$('menu').onclick = () => openSheet('menu');
scrim.onclick = closeSheet; addEventListener('keydown', e => e.key === 'Escape' && closeSheet());
let sd = null;
sheet.addEventListener('pointerdown', e => { if (sheet.scrollTop <= 0) sd = { y: e.clientY, dy: 0 }; });
addEventListener('pointermove', e => { if (!sd) return; sd.dy = Math.max(0, e.clientY - sd.y); sheet.style.transition = 'none'; sheet.style.transform = `translateY(${sd.dy}px)`; });
addEventListener('pointerup', () => { if (!sd) return; sheet.style.transition = ''; if (sd.dy > 90) closeSheet(); else sheet.style.transform = ''; sd = null; });

// ---------- boot ----------
glInit(); layout(); load();
addEventListener('resize', () => layout());
panel(S, DEF, { title: 'hero v3', actions: { replay: () => location.reload() }, onChange: () => layout() });
