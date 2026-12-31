// Read the halftone logo PNG and write its dot grid as data: lab/logo-dots.json
// Usage (from the site root): node lab/tools/logo-dots.mjs [assets/img/logo/logo_dither.png]
// For every grid cell: size (0..1 of the largest dot), colour, and tone t (0 = lightest mint … 1 = darkest teal),
// so the logo can be redrawn at any spacing, dot shape and palette (lab/logo.html).
import fs from 'node:fs';
import zlib from 'node:zlib';

const file = process.argv[2] || 'assets/img/logo/logo_dither.png';
const buf = fs.readFileSync(file);

// ---- minimal PNG decoder (8-bit RGB/RGBA, non-interlaced) ----
let pos = 8, W = 0, H = 0, ctype = 0, idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { W = data.readUInt32BE(0); H = data.readUInt32BE(4); ctype = data[9]; if (data[8] !== 8 || data[12]) throw 'need 8-bit non-interlaced'; }
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const bpp = ctype === 6 ? 4 : ctype === 2 ? 3 : (() => { throw 'need RGB or RGBA'; })();
const raw = zlib.inflateSync(Buffer.concat(idat)), stride = W * bpp, px = Buffer.alloc(H * stride);
for (let y = 0; y < H; y++) {
  const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o - stride + x] : 0, c = y && x >= bpp ? px[o - stride + x - bpp] : 0;
    let v = src[x];
    if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
    else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
    px[o + x] = v;
  }
}
const lum = (i) => .2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2];
const ink = new Float32Array(W * H);             // 0 paper … 1 full ink
for (let i = 0; i < W * H; i++) ink[i] = Math.max(0, Math.min(1, (235 - lum(i * bpp)) / 150));

// ---- grid period + phase from projections ----
function period(proj) {
  let best = 0, bp = 0;
  for (let p = 18; p <= 70; p++) {
    let s = 0; for (let i = 0; i + p < proj.length; i++) s += proj[i] * proj[i + p];
    s /= proj.length - p; if (s > best) { best = s; bp = p; }
  }
  // refine to sub-pixel with the average of the strongest multiples
  return bp;
}
const colP = new Float64Array(W), rowP = new Float64Array(H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = ink[y * W + x]; colP[x] += v; rowP[y] += v; }
const mean = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return a.map(v => v - m); };
const P = (period(mean(colP)) + period(mean(rowP))) / 2;
// sub-pixel refine: test spacings near P by how well a comb lines up with column ink peaks
function fit(proj, p0) {
  let best = -1, bp = p0, bph = 0;
  for (let p = p0 - 1; p <= p0 + 1; p += .02) for (let ph = 0; ph < p; ph += .5) {
    let s = 0; for (let x = ph; x < proj.length; x += p) s += proj[Math.round(x)] || 0;
    s /= proj.length / p; if (s > best) { best = s; bp = p; bph = ph; }
  }
  return [bp, bph];
}
const [px_, phx] = fit(colP, P), [py_, phy] = fit(rowP, P);
const S = (px_ + py_) / 2;

// ---- sample each cell ----
const cols = Math.floor((W - phx) / S) + 1, rows = Math.floor((H - phy) / S) + 1, cells = [];
const half = S / 2;
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const cx = phx + c * S, cy = phy + r * S;
  let cov = 0, R = 0, G = 0, B = 0, wsum = 0;
  for (let y = Math.max(0, Math.round(cy - half)); y < Math.min(H, Math.round(cy + half)); y++)
    for (let x = Math.max(0, Math.round(cx - half)); x < Math.min(W, Math.round(cx + half)); x++) {
      const v = ink[y * W + x]; cov += v;
      if (v > .6) { const i = (y * W + x) * bpp; R += px[i] * v; G += px[i + 1] * v; B += px[i + 2] * v; wsum += v; }
    }
  cov /= S * S;
  if (cov < .004 || !wsum) continue;
  cells.push({ c, r, cov, rgb: [R / wsum, G / wsum, B / wsum] });
}
// size: dot radius relative to the largest (area ∝ coverage)
const maxR = Math.max(...cells.map(k => Math.sqrt(k.cov)));
const L = cells.map(k => .2126 * k.rgb[0] + .7152 * k.rgb[1] + .0722 * k.rgb[2]);
const lmin = Math.min(...L), lmax = Math.max(...L);
const hex = v => v.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const minC = Math.min(...cells.map(k => k.c)), minR = Math.min(...cells.map(k => k.r));
const out = {
  source: file, built: new Date().toISOString().slice(0, 10), spacingPx: +S.toFixed(2),
  cols: Math.max(...cells.map(k => k.c)) - minC + 1, rows: Math.max(...cells.map(k => k.r)) - minR + 1,
  // each dot: [col, row, size 0..1, tone 0 (light) .. 1 (dark), original colour]
  dots: cells.map((k, i) => [k.c - minC, k.r - minR, +(Math.sqrt(k.cov) / maxR).toFixed(3), +((lmax - L[i]) / (lmax - lmin)).toFixed(3), '#' + hex(k.rgb)]),
};
// palette anchors: average colour of the lightest and darkest 10%
const byT = [...out.dots].sort((a, b) => a[3] - b[3]), n = Math.max(1, Math.floor(byT.length * .1));
const avg = arr => '#' + hex([0, 1, 2].map(j => arr.reduce((s, d) => s + parseInt(d[4].slice(1 + j * 2, 3 + j * 2), 16), 0) / arr.length));
out.palette = { light: avg(byT.slice(0, n)), mid: avg(byT.slice(Math.floor(byT.length / 2 - n / 2), Math.floor(byT.length / 2 + n / 2))), dark: avg(byT.slice(-n)) };
fs.mkdirSync('lab', { recursive: true });
fs.writeFileSync('lab/logo-dots.json', JSON.stringify(out));
console.log(`image ${W}×${H} · spacing ${S.toFixed(2)}px · grid ${out.cols}×${out.rows} · ${out.dots.length} dots · palette`, out.palette);

// ---- static SVG at default settings (circles, 3-stop palette by tone) → assets/img/logo/logo-dither.svg ----
{
  const s = 10, hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const L = hx(out.palette.light), M = hx(out.palette.mid), K = hx(out.palette.dark);
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const col = t => '#' + hex(t < .5 ? mixc(L, M, t * 2) : mixc(M, K, (t - .5) * 2));
  const circles = out.dots.filter(d => d[2] >= .06).map(([c, r, size, t]) => `<circle cx="${c * s}" cy="${r * s}" r="${(size * s / 2).toFixed(2)}" fill="${col(t)}"/>`).join('');
  fs.writeFileSync('assets/img/logo/logo-dither.svg', `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-s} ${-s} ${(out.cols + 1) * s} ${(out.rows + 1) * s}">${circles}</svg>\n`);
  console.log('wrote assets/img/logo/logo-dither.svg');
}
