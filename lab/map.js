// The clinic map (bench: map.html), v2 after the curators' notes: a round frame; clean smooth lines and clean type in the
// site palette; the map turns slowly around the clinic, which sits a little off the centre; only the clinic's pulse is dither
// (fine round dots, 4×4 Bayer, rings travelling out).
// Data: data/visit-map.json (OpenStreetMap, tools/visit-map.mjs): metres from the clinic, x east, y south; roads with
// names where known, the landmark park, nearby places.
import { clamp } from './lab.js';

// approved on the bench 2027-01-02 (span 340, offY -.02, tilt 24, minorW 1.75, majorW 4, minorA .33, pulseGrid 2.9, pinR 107)
export const MAP_S = {
  span:     { v: 340, min: 120, max: 420, step: 5, g: 'map', h: 'metres from the clinic to the frame edge (zoom)' },
  rot:      { v: 1.2, min: 0, max: 10, step: .1, g: 'map', h: 'deg per second the map turns' },
  offX:     { v: -.14, min: -.5, max: .5, step: .01, g: 'map', h: 'clinic left/right of the centre, share of the radius' },
  offY:     { v: -.02, min: -.5, max: .5, step: .01, g: 'map', h: 'clinic up/down of the centre, share of the radius' },
  tilt:     { v: 24, min: 0, max: 60, step: 1, g: 'map', h: 'deg: lay the map back in perspective (0 = flat)' },
  minorW:   { v: 1.75, min: .3, max: 4, step: .05, g: 'lines', h: 'px: lanes' },
  majorW:   { v: 4, min: .5, max: 8, step: .1, g: 'lines', h: 'px: main roads' },
  minorA:   { v: .33, min: 0, max: 1, step: .01, g: 'lines', h: 'lane strength' },
  majorA:   { v: .7, min: 0, max: 1, step: .01, g: 'lines', h: 'main road strength' },
  labelPx:  { v: 10, min: 7, max: 16, step: .5, g: 'type', h: 'px: street names' },
  placePx:  { v: 11, min: 7, max: 16, step: .5, g: 'type', h: 'px: places' },
  pulseGrid:{ v: 2.9, min: 1.5, max: 6, step: .1, g: 'pulse', h: 'px between the pulse\'s dots (fine)' },
  pinR:     { v: 107, min: 20, max: 200, step: 1, g: 'pulse', h: 'px a ring travels before it is gone' },
  pinT:     { v: 2.6, min: .6, max: 6, step: .05, g: 'pulse', h: 's per ring' },
  rings:    { v: 2, min: 1, max: 4, step: 1, g: 'pulse', h: 'rings at a time' },
  core:     { v: 9, min: 0, max: 30, step: .5, g: 'pulse', h: 'px: solid core at the clinic' },
};
// createMap(canvas, P): draws into the canvas (square, its parent's width); call draw(t) each frame it is on screen
export function createMap(cv, P, { src = 'data/visit-map.json', disc = false } = {}) {   // disc: fill the round frame with paper (a light lens on a dark card)
const c = cv.getContext('2d');
const C = { navy: '8,19,57', deep: '15,45,79', teal: '13,117,143', teal2: '14,149,173', bg: '241,240,235' };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
let D = null, SZ = 0, dpr = 1, LABELS = [], PARKC = null;
const ready = fetch(src).then(r => r.json()).then(d => { D = d; build(); });

function build() {
  if (!D) return;
  SZ = cv.parentElement.clientWidth; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.height = Math.round(SZ * dpr); cv.style.height = SZ + 'px';
  cv.style.transform = P.tilt ? `rotateX(${P.tilt}deg)` : '';
  // one label per street name: on its longest stretch, at the middle of that stretch
  const by = {};
  for (const r of D.roads) { if (!r.n) continue; let L = 0; for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    if (!by[r.n] || L > by[r.n].L) by[r.n] = { r, L }; }
  LABELS = Object.entries(by).map(([n, { r, L }]) => {
    let acc = 0; for (let i = 1; i < r.pts.length; i++) { const [ax, ay] = r.pts[i - 1], [bx, by_] = r.pts[i], s = Math.hypot(bx - ax, by_ - ay);
      if (acc + s >= L / 2) { const f = (L / 2 - acc) / (s || 1); return { n, x: ax + (bx - ax) * f, y: ay + (by_ - ay) * f, a: Math.atan2(by_ - ay, bx - ax) }; } acc += s; }
    return null; }).filter(Boolean);
  PARKC = D.park ? D.park.reduce((a, p) => [a[0] + p[0] / D.park.length, a[1] + p[1] / D.park.length], [0, 0]) : null;
}

function draw(t) {
  if (!D || !SZ) return;
  const R = SZ / 2 - 1, k = R / P.span, th = (t * P.rot) * Math.PI / 180;
  const px = SZ / 2 + P.offX * R, py = SZ / 2 + P.offY * R;              // the clinic on screen (the map turns around it)
  const cs = Math.cos(th), sn = Math.sin(th), toS = (x, y) => [px + (x * cs - y * sn) * k, py + (x * sn + y * cs) * k];
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, SZ, SZ);
  c.save(); c.beginPath(); c.arc(SZ / 2, SZ / 2, R, 0, 6.2832); c.clip();
  if (disc) { c.fillStyle = `rgb(${C.bg})`; c.fillRect(0, 0, SZ, SZ); }
  // the park: a soft teal patch
  if (D.park) { c.beginPath(); D.park.forEach((p, i) => { const [a, b] = toS(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.closePath();
    c.fillStyle = `rgba(${C.teal},.13)`; c.fill(); c.strokeStyle = `rgba(${C.teal},.45)`; c.lineWidth = 1; c.stroke(); }
  // streets: smooth lines, lanes light, main roads stronger
  c.lineCap = c.lineJoin = 'round';
  for (const kind of ['minor', 'major']) {
    c.beginPath();
    for (const r of D.roads) { if (r.k !== kind) continue; r.pts.forEach((p, i) => { const [a, b] = toS(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b); }); }
    c.strokeStyle = `rgba(${C.navy},${kind === 'major' ? P.majorA : P.minorA})`; c.lineWidth = kind === 'major' ? P.majorW : P.minorW; c.stroke();
  }
  // street names along their streets, always upright; a paper halo keeps them clear of the lines
  const text = (s, x, y, a, font, col, align = 'center') => { c.save(); c.translate(x, y); c.rotate(a); c.font = font; c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = `rgba(${C.bg},.92)`; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
  c.letterSpacing = '0.06em';
  for (const L of LABELS) { const [x, y] = toS(L.x, L.y); let a = L.a + th; a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
    text(L.n.toUpperCase(), x, y - 7 * Math.cos(a), a, `500 ${P.labelPx}px Satoshi`, `rgba(${C.deep},.62)`); }
  c.letterSpacing = '0px';
  if (PARKC) { const [x, y] = toS(PARKC[0], PARKC[1]); text('Manju Sinha Smriti Park', x, y, 0, `500 ${P.placePx}px Satoshi`, `rgba(${C.teal},.95)`); }
  // nearby places: a small dot and the name, upright
  for (const p of D.places || []) { const [x, y] = toS(p.x, p.y);
    c.beginPath(); c.arc(x, y, 2.6, 0, 6.2832); c.fillStyle = `rgb(${C.navy})`; c.fill();
    text(p.n, x + 7, y, 0, `500 ${P.placePx}px Satoshi`, `rgb(${C.navy})`, 'left'); }
  // the clinic: the only dither on the map. Fine round dots on a screen grid, in Bayer order: a solid core and rings going out
  const g = P.pulseGrid, reach = P.pinR + 8, n = P.rings;
  const paths = [new Path2D(), new Path2D()];   // [core teal, ring teal2]
  const gx0 = Math.floor((px - reach) / g), gx1 = Math.ceil((px + reach) / g), gy0 = Math.floor((py - reach) / g), gy1 = Math.ceil((py + reach) / g);
  for (let j = gy0; j <= gy1; j++) for (let i = gx0; i <= gx1; i++) {
    const x = i * g, y = j * g, d = Math.hypot(x - px, y - py); if (d > reach) continue;
    const core = P.core > 0 ? clamp(1.25 - d / P.core) : 0;
    let wave = 0; for (let q = 0; q < n; q++) { const ph = ((t / P.pinT + q / n) % 1), rr = ph * P.pinR; wave = Math.max(wave, Math.exp(-(((d - rr) / 6) ** 2)) * (1 - ph) ** 1.4); }
    const v = Math.max(core, wave * .95), tb = BAY[(((i % 4) + 4) % 4) + (((j % 4) + 4) % 4) * 4];
    if (v > tb) { const pth = core >= wave ? paths[0] : paths[1]; pth.moveTo(x + g * .42, y); pth.arc(x, y, g * .42, 0, 6.2832); }
  }
  c.fillStyle = `rgb(${C.teal})`; c.fill(paths[0]); c.fillStyle = `rgb(${C.teal2})`; c.fill(paths[1]);
  text('Mind & Behaviour Clinic', px + P.core + 8, py, 0, `700 ${P.placePx + 1}px Satoshi`, `rgb(${C.teal})`, 'left');
  c.restore();
  // the frame: a thin ring, and a small N that turns with the map
  c.beginPath(); c.arc(SZ / 2, SZ / 2, R, 0, 6.2832); c.strokeStyle = `rgba(${C.navy},.35)`; c.lineWidth = .75; c.stroke();
  const na = th - Math.PI / 2, nx = SZ / 2 + Math.cos(na) * (R - 12), ny = SZ / 2 + Math.sin(na) * (R - 12);
  text('N', nx, ny, th, `700 10px Satoshi`, `rgba(${C.navy},.6)`);
}

return { build, draw, ready };
}
