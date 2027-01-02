// The wavy logo lane (2027-01-02), shared: hero4's ending lane (the vault's s002 oneten sponsors marquee) as a module, same numbers.
//   100 px/s × a width factor; each logo rides a sine wave along the lane; scroll speeds it up (1 + .0075 × px/s) and turns it
//   with the scroll direction; a drag flings it (≤ 75×). Widths are the lane's own (hero4's is the screen).
// Logos: [file, name, width/height of the mask, size (evens out seals and wide lockups), name lines set beside a seal]
// hero4.js still has its own copy; move it onto this file once the home is final.
export const AFFIL = {
  ips: ['ips', 'Indian Psychiatric Society', 429 / 160, .9],
  pmch: ['pmch-patna', 'Patna Medical College and Hospital', 139 / 160, 1.1, ['Patna Medical', 'College & Hospital']],
  apa: ['apa', 'American Psychiatric Association', 503 / 160, .62],
  practo: ['practo', 'Practo', 696 / 160, .5],
  republic: ['republic-tv', 'Republic TV', 1, .95],
  cip: ['cip-ranchi', 'Central Institute of Psychiatry, Ranchi', 161 / 160, 1.1, ['Central Institute', 'of Psychiatry']],
  paras: ['paras-health', 'Paras Health', 624 / 160, .6],
  healthplix: ['healthplix', 'HealthPlix', 825 / 160, .5],
  dps: ['dps-patna', 'Delhi Public School, Patna', 130 / 160, 1.05, ['Delhi Public', 'School']],
  mirchi: ['radio-mirchi', 'Radio Mirchi', 373 / 160, .8],
};
export const MQ_S = {
  mqLogoH: { v: 36, min: 20, max: 80, step: 1, g: 'logos', h: 'px: logo height in the lane' },
  mqGap:   { v: 52, min: 16, max: 140, step: 1, g: 'logos', h: 'px between logos' },
};
const AMAX = .38;   // the wave's height stops growing here (scroll makes it taller), so a logo never reaches the lane's edge
const f2 = v => v.toFixed(2), wrap = (a, b, v) => { const r = b - a; return ((((v - a) % r) + r) % r) + a; };

// lane: the masked window · list: an empty <ul> in it · wave: optional <path> for a rule that rides the wave
export function createMarquee({ lane, list, wave = null, logos, P, base = '../assets/img/affiliations/' }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.innerHTML = logos.map(([f, n, ar, k, tx]) => { const u = `url(${base}${f}.png)`;
    return `<li class="ebItem" data-ar="${ar}" data-k="${k}"><i class="ebLogo" style="-webkit-mask-image:${u};mask-image:${u}"></i>` +
      (tx ? `<span class="ebTxt" aria-hidden="true">${tx.map(l => `<span>${l.replace('&', '&amp;')}</span>`).join('')}</span>` : '') + `<span class="ebName">${n}</span></li>`; }).join('');
  const MQ = { src: [...list.children], M: 0, x: 1, b: 1, A: -1, g: 0, y: 1, v: 1, z: .5, it: [], drag: null, W: 1 };
  function build() {
    const W = MQ.W = lane.clientWidth || innerWidth;
    const [, z, pw] = [[992, 1, 1], [768, .75, 1], [480, .6, .75], [0, .5, .75]].find(([e]) => innerWidth >= e); MQ.z = z;
    const h = P.mqLogoH;
    for (const li of MQ.src) { const k = +li.dataset.k, ar = +li.dataset.ar, lw = h * k * ar, lh = h * k, lg = li.firstChild;
      lg.style.width = lw + 'px'; lg.style.height = lh + 'px'; li.style.height = lh + 'px'; li.style.padding = `0 ${P.mqGap / 2}px`;
      const tx = li.querySelector('.ebTxt'); if (tx) { tx.style.fontSize = (h * .19) + 'px'; tx.style.marginLeft = (lh * .2) + 'px'; } }
    const add = hide => { const f = document.createDocumentFragment(); MQ.src.forEach(li => { const c = li.cloneNode(true); if (hide) c.setAttribute('aria-hidden', 'true'); f.append(c); }); list.append(f); };
    list.innerHTML = ''; add(false); add(true);
    const two = [...list.children], n = MQ.src.length; MQ.g = two[n].offsetLeft - two[0].offsetLeft;
    for (let t = 2; t < Math.max(2, Math.ceil(W / MQ.g) + 1); t++) add(true);
    MQ.v = two.slice(0, n).reduce((a, e) => a + e.offsetWidth, 0) / n; MQ.y = Math.max(W, 10 * MQ.v) * pw;
    MQ.it = [...list.children].map(e => ({ el: e, x: e.offsetLeft, w: e.offsetWidth, h: e.firstChild.offsetHeight, ly: 1e9 }));
    // headroom: the lane (it clips, and its fade mask ends at its box) is taller than the logos by more than the wave can lift them
    const lh = Math.round(h * 1.1 * 1.6), room = Math.round(h * 1.1 * AMAX + 6);
    list.style.height = lh + 'px'; list.style.marginTop = room + 'px'; lane.style.height = (lh + 2 * room) + 'px'; MQ.room = room;
  }
  // dt in s; vel: scroll px per frame (lenis.velocity), dir: 1 down / -1 up
  function tick(dt, vel = 0, dir = 1) {
    if (!MQ.g) return;
    if (!MQ.drag && vel) { MQ.A = dir === 1 ? 1 : -1; MQ.x = 1 + .0075 * Math.abs(vel * 60); }
    MQ.x += ((MQ.b !== 1 ? MQ.b : 1) - MQ.x) * .1; if (MQ.b !== 1) MQ.b += (1 - MQ.b) * .1;
    if (!reduced) MQ.M += 100 * MQ.z * MQ.x * MQ.A * dt;
    const W = MQ.W, tX = wrap(-MQ.g, 0, MQ.M), amp = Math.min(AMAX, .25 + (MQ.x - 1) * .01), ph = MQ.M / MQ.y * Math.PI * 2 * .25;
    list.style.transform = `translate3d(${f2(tX)}px,0,0)`;
    for (const it of MQ.it) { const r = it.x + tX; if (r + it.w < 0 || r > W) continue;
      const y = Math.sin(r / MQ.y * Math.PI * 2 + ph) * it.h * amp; if (Math.abs(y - it.ly) > .05) { it.ly = y; it.el.style.transform = `translate3d(0,${f2(y)}px,0)`; } }
    if (wave) { let d = ''; const wa = P.mqLogoH * .9 * amp;
      for (let x = -8; x <= W + 8; x += 8) d += (d ? 'L' : 'M') + x + ',' + f2(12 + Math.sin((x - MQ.v / 2) / MQ.y * Math.PI * 2 + ph) * wa);
      wave.setAttribute('d', d); }
  }
  lane.addEventListener('pointerdown', e => { MQ.drag = { id: e.pointerId, x: e.clientX }; lane.style.cursor = 'grabbing'; });
  addEventListener('pointermove', e => { const d = MQ.drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x; d.x = e.clientX;
    if (dx) { MQ.A = dx > 0 ? 1 : -1; MQ.b = Math.min(1 + Math.abs(dx) / MQ.v * 50, 75); } }, { passive: true });
  const up = () => { if (MQ.drag) { MQ.drag = null; lane.style.cursor = ''; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  return { build, tick };
}
