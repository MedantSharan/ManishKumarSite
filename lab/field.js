// The site's ripple field, for every page that is not the home page (2027-01-02).
// This is hero4.js drawField() taken as it is, with the same approved values, minus what only the home hero has
// (the dither-logo preloader, the lava zone round him, the card weighing on the ground).
//   - a 6.5 px grid of small dots, drifting noise, tap drops that ring out, a quiet drop every ~4.5 s
//   - `fold` 0 → 1 crossfades the drops into the noisy sine (hero4's About fold look)
//   - palette ramp deep → navy → teal → light teal → pale; crests grow and lift the dots; parallax with scroll
// If hero4's field changes, change it here too (or move hero4 onto this file once the home is final).

// the field's clock: wall time, so the drift carries on unbroken from one page to the next (transitions)
export const clock = () => (Date.now() % 1e7) / 1000;
import { TR, NEUTRAL } from './transition.js';
import { dotPut, dotFlush } from './dots.js';   // batched by colour   // TR.N: how far the field is in the shared neutral state (transitions)

export const FIELD_S = {
  grid:      { v: 6.5, min: 4, max: 24, step: .5, g: 'field', h: 'px between dots' },
  dot:       { v: 1.1, min: .3, max: 4, step: .05, g: 'field', h: 'resting dot radius' },
  restAlpha: { v: .22, min: 0, max: 1, g: 'field', h: 'dot strength' },
  speed:     { v: 315, min: 40, max: 800, step: 5, g: 'field', h: 'px/s the rings travel' },
  wave:      { v: 97, min: 16, max: 240, step: 1, g: 'field', h: 'px between rings' },
  width:     { v: 300, min: 20, max: 500, step: 5, g: 'field', h: 'px: how many rings in one drop' },
  decay:     { v: 7.2, min: .3, max: 10, step: .1, g: 'field', h: 's for a drop to calm' },
  noise:     { v: .22, min: 0, max: 1, g: 'field', h: 'slow drifting noise' },
  swell:     { v: 1.5, min: 0, max: 4, g: 'field', h: 'crests grow the dots' },
  lift:      { v: 3, min: 0, max: 12, step: .5, g: 'field', h: 'px crests rise' },
  idleEvery: { v: 4.5, min: 1, max: 20, step: .5, g: 'field', h: 's between quiet drops' },
  tapDrop:   { v: .9, min: 0, max: 2, g: 'field', h: 'tap = a drop' },
  fieldPar:  { v: .63, min: 0, max: 1, g: 'field', h: 'field scroll speed (parallax)' },
  sineAmp:   { v: .75, min: 0, max: 2, g: 'field', h: 'noisy sine swell height (fold)' },
  sineSpeed: { v: .55, min: .05, max: 2, g: 'field', h: 'noisy sine speed (fold)' },
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const RAMP = ['#0f2d4f', '#081339', '#0d758f', '#0e95ad', '#93c9d3'].map(hex);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const rampInto = (o, R, u) => { const n = R.length - 1, x = clamp(u) * n, i = Math.min(n - 1, x | 0), f = x - i, a = R[i], b = R[i + 1]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; };
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;

// canvas: a fixed full-screen canvas · P: live params (FIELD_S merged) · scroll(): current scroll in px
// ignore: selector of things a tap should not drop into (menu, panel)
export function createField(canvas, P, { scroll = () => scrollY, ignore = '.gm-content,.gm-pane,.menu,.lp,.lp-btn,a,button' } = {}) {
  const fx = canvas.getContext('2d'), drops = [], cA = [0, 0, 0];
  let W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), nextIdle = 0;
  const resize = () => { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); };
  resize(); addEventListener('resize', resize);
  const drop = (x, y, A, t = clock()) => { drops.push({ x, y: y + scroll() * P.fieldPar, A, t }); if (drops.length > 10) drops.shift(); };
  addEventListener('pointerdown', e => { if (!e.target.closest(ignore)) drop(e.clientX, e.clientY, P.tapDrop); }, { passive: true });

  function draw(t, fold = 0) {
    const p_idleEvery = P.idleEvery, p_grid = P.grid, p_fieldPar = P.fieldPar, p_wave = P.wave, p_width = P.width, p_decay = P.decay, p_speed = P.speed, p_noise = P.noise, p_sineAmp = P.sineAmp, p_sineSpeed = P.sineSpeed, p_restAlpha = P.restAlpha, p_dot = P.dot, p_swell = P.swell, p_lift = P.lift;
    const s = scroll();
    if (t > nextIdle) { if (nextIdle) drop(W * (.15 + Math.random() * .7), H * (.15 + Math.random() * .7), .35, t); nextIdle = t + p_idleEvery * (.7 + Math.random() * .6); }
    fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
    const N = TR.N, st = p_grid, fs = s * p_fieldPar, oy = mix(-(fs % st), 0, N), ox = (W % st) / 2, k = 2 * Math.PI / p_wave, w2 = p_width * p_width;
    const live = drops.filter(d => t - d.t < p_decay * 3.5);
    for (let y = oy - st; y < H + st; y += st) for (let x = ox; x < W; x += st) {
      const gy = y + fs; let h = 0;
      if (fold < 1) for (const d of live) {
        const a = t - d.t; if (a < 0) continue;
        const r = Math.hypot(x - d.x, gy - d.y), dr = r - a * p_speed;
        h += d.A * Math.exp(-a / p_decay) * Math.exp(-dr * dr / w2) * Math.sin(dr * k) / (1 + r / 500);
      }
      const n = Math.sin(x * .011 + t * .33 + 1.7 * Math.sin(gy * .008 - t * .21)) * Math.sin(gy * .012 - t * .26 + 1.3 * Math.sin(x * .007 + t * .17));
      let z = h + p_noise * n * .6;
      if (fold > 0) z = mix(z, p_sineAmp * (.6 * Math.sin(x * .016 + gy * .005 - t * p_sineSpeed + 1.3 * n) + .3 * n), fold);
      if (N > 0) { const nN = Math.sin(x * .011 + t * .33 + 1.7 * Math.sin(y * .008 - t * .21)) * Math.sin(y * .012 - t * .26 + 1.3 * Math.sin(x * .007 + t * .17)); z = mix(z, p_noise * nN * .6, N); }
      rampInto(cA, RAMP, .35 + z * .55);
      const a = clamp(mix(p_restAlpha, NEUTRAL.alpha, N) * (1 + .9 * z)); if (a < .01) continue;
      const rad = Math.max(.15, p_dot * (1 + mix(p_swell, NEUTRAL.swell, N) * z));
      dotPut(cA, a, x, y - z * p_lift, rad);
    }
    dotFlush(fx);
  }
  return { draw, drop, resize };
}
