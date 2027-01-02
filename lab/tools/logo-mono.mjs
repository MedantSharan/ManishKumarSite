// Turn the affiliation logos into one-colour masks for the ending's logo lane.
// Usage (from the site root): node lab/tools/logo-mono.mjs
// Reads assets/img/affiliations/src/*, writes assets/img/affiliations/<name>.png:
// white ink on transparent, cropped to the ink, 160 px tall. The page tints them (CSS mask), so any colour works.
// Ink = how far a pixel is from the logo's background: darkness, or colour (saturation), whichever is stronger.
// Paper-white and the background go transparent; tones stay tonal (e.g. the DPS crest keeps its layers).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/MS/Desktop/projects2026/IdeaVault/node_modules/playwright-core/index.mjs';

const DIR = 'assets/img/affiliations', SRC = DIR + '/src', OUT_H = 160;
// crop: [x0,y0,x1,y1] as fractions of the source (the two enhanced seals: the seal only, no soft text, no corner mark)
const LOGOS = [
  { name: 'ips', file: 'ips.png' },
  { name: 'apa', file: 'apa.png' },
  { name: 'pmch-patna', file: 'pmch-patna.png', crop: [0, 0, .455, 1] },
  { name: 'cip-ranchi', file: 'cip-ranchi.png', crop: [0, 0, .465, 1] },
  { name: 'dps-patna', file: 'dps-patna.webp' },
  { name: 'republic-tv', file: 'republic-tv.webp' },
  { name: 'radio-mirchi', file: 'radio-mirchi.png' },
  { name: 'paras-health', file: 'paras-health.webp' },
  { name: 'healthplix', file: 'healthplix.png' },
  { name: 'practo', file: 'practo.png' },
];

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
for (const L of LOGOS) {
  const buf = fs.readFileSync(path.join(SRC, L.file));
  const mime = L.file.endsWith('.webp') ? 'image/webp' : 'image/png';
  const out = await page.evaluate(async ({ url, crop, OUT_H }) => {
    const img = new Image(); img.src = url; await img.decode();
    const [x0, y0, x1, y1] = crop || [0, 0, 1, 1];
    const sx = Math.round(x0 * img.width), sy = Math.round(y0 * img.height);
    const w = Math.round((x1 - x0) * img.width), h = Math.round((y1 - y0) * img.height);
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d');
    g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data;
    // background = median luminance of the opaque border pixels (white paper, or the grey of the enhanced shots)
    const lum = i => (.2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2]) / 255, border = [];
    for (let x = 0; x < w; x += 4) for (const y of [0, h - 1]) { const i = (y * w + x) * 4; if (p[i + 3] > 200) border.push(lum(i)); }
    for (let y = 0; y < h; y += 4) for (const x of [0, w - 1]) { const i = (y * w + x) * 4; if (p[i + 3] > 200) border.push(lum(i)); }
    border.sort((a, b) => a - b);
    // a mostly transparent border (a cut-out logo) means the paper is "white": the few opaque edge pixels are the logo itself
    const bg = border.length > (w + h) / 8 ? border[border.length >> 1] : 1;
    const A = new Float32Array(w * h);
    let bx0 = w, by0 = h, bx1 = 0, by1 = 0;
    for (let k = 0, i = 0; k < w * h; k++, i += 4) {
      const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]);
      const dark = (bg - lum(i)) / Math.max(.2, bg) * 1.5, sat = mx ? (mx - mn) / mx * 1.25 : 0;
      let a = Math.max(0, Math.min(1, Math.max(dark, sat))) * p[i + 3] / 255;
      a = a < .1 ? 0 : a;
      A[k] = a;
      if (a > .2) { const x = k % w, y = (k / w) | 0; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    }
    const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1;
    const m = new OffscreenCanvas(cw, ch), mg = m.getContext('2d'), md = mg.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const o = (y * cw + x) * 4; md.data[o] = md.data[o + 1] = md.data[o + 2] = 255;
      md.data[o + 3] = Math.round(A[(y + by0) * w + x + bx0] * 255);
    }
    mg.putImageData(md, 0, 0);
    const ow = Math.round(cw * OUT_H / ch), f = new OffscreenCanvas(ow, OUT_H), fg = f.getContext('2d');
    fg.imageSmoothingQuality = 'high'; fg.drawImage(m, 0, 0, ow, OUT_H);
    const blob = await f.convertToBlob({ type: 'image/png' });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { b64: btoa(s), w: ow, bg };
  }, { url: `data:${mime};base64,${buf.toString('base64')}`, crop: L.crop, OUT_H });
  fs.writeFileSync(path.join(DIR, L.name + '.png'), Buffer.from(out.b64, 'base64'));
  console.log(L.name.padEnd(14), `${out.w}x${OUT_H}`, 'bg', out.bg.toFixed(2));
}
await browser.close();
