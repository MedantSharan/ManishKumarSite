// Dot drawing for the field (2027-01-02). Shared by hero4.js and field.js.
// The field draws ~8k dots on a phone and ~30k on a laptop every frame.
// DOTS.mode (the ⚙ "performance" switch on hero4):
//   'grouped'  (default) dots are grouped by colour, so the colour is set once per group instead of a new colour string
//              for every dot; each dot is still its own circle (beginPath, arc, fill), which the browser draws on its
//              fast circle path. Colours are cached in steps of 4/255 per channel and alpha in 1/127 steps (invisible).
//   'original' exactly the drawing before 2027-01-02: every dot in order, a new rgba string each, one fill each.
// Tried and dropped the same day: all dots of a colour in ONE path with one fill(). Cheap in JavaScript, but the browser
// then rasterises a shape of thousands of circles without the circle fast path: ~4 fps headless, choppy scroll.
export const DOTS = { mode: 'grouped' };
const BK = new Map(), USED = [], ORD = [];
const q = v => Math.max(0, Math.min(63, (v + 2) >> 2));
export function dotPut(c, a, x, y, r) {
  if (DOTS.mode === 'original') { ORD.push(c[0], c[1], c[2], a, x, y, r); return; }
  const ai = Math.max(0, Math.min(127, (a * 127 + .5) | 0)), key = ((q(c[0]) * 64 + q(c[1])) * 64 + q(c[2])) * 128 + ai;
  let b = BK.get(key);
  if (!b) { b = { s: `rgba(${Math.min(255, q(c[0]) * 4)},${Math.min(255, q(c[1]) * 4)},${Math.min(255, q(c[2]) * 4)},${(ai / 127).toFixed(3)})`, d: [], n: 0 }; BK.set(key, b); }
  if (!b.n) USED.push(b);
  const d = b.d; d[b.n++] = x; d[b.n++] = y; d[b.n++] = r;
}
export function dotFlush(ctx) {
  if (ORD.length) {
    for (let i = 0; i < ORD.length; i += 7) {
      ctx.fillStyle = `rgba(${ORD[i] | 0},${ORD[i + 1] | 0},${ORD[i + 2] | 0},${ORD[i + 3].toFixed(3)})`;
      ctx.beginPath(); ctx.arc(ORD[i + 4], ORD[i + 5], ORD[i + 6], 0, 6.283); ctx.fill();
    }
    ORD.length = 0;
  }
  for (const b of USED) {
    const d = b.d; ctx.fillStyle = b.s;
    for (let i = 0; i < b.n; i += 3) { ctx.beginPath(); ctx.arc(d[i], d[i + 1], d[i + 2], 0, 6.283); ctx.fill(); }
    b.n = 0;
  }
  USED.length = 0;
  if (BK.size > 20000) BK.clear();   // a long session with many tints: start the cache over
}
