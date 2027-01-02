// Glass menu: the site's navbar + full-screen menu, shared by every page (hero4, the page scaffolds, the menu.html bench).
//
// - The navbar is a full-width strip of colourless frost: invisible on the empty background, hazy wherever something
//   passes under it. Everything on the page is one layer beneath it. The logo is the "Mind & Behaviour" title text
//   (each page places it; hero4 docks it top-left), sharp, above the frost. The menu button is top-right.
// - Open: the frost comes down, and the ice tint (with faint round tiles) fills in from the menu button on the site's
//   `land` ease. Close is the same in reverse.
// - The bottom edge is the dither motif in UI: a row of big overlapping circles (never a straight line) with a stream of
//   circles sliding slowly out of them in step, holding their size, then shrinking away. Pane, edge and stream are one
//   frosted element (no seam). The circles grow out as the pane comes down and shrink away as it goes up.
//
// THEIRS, ported as measured (quynh.moe, IdeaVault sites/s007-quynh, Home-*.js):
//   icon 3×3 → ✕: the four edge-middle dots slide 5px to the corners, 0.46s cubic-bezier(.65,0,.35,1), 45ms apart (CSS)
//   open:  pane comes down 0.72s power4.out · lines yPercent 110 → 0, 1s expo.out, stagger 0.075, at 0.28
//          small print y 10 → 0 + fade, 0.7s expo.out, at 0.48 · rule scaleX 0 → 1, 0.5s power3.inOut, at 0.45
//          current page: slides right 24px at 0.55 (0.5s, cubic-bezier(.22,1,.36,1)), its square scales in at 0.65
// OURS: the close (theirs was jagged): lines sink back over 0.6s power3.inOut, the current page eases back with them.
//
// Usage: Object.assign(S, MENU_S) before live(S); then glassMenu({ P, button, onOpen, onClose }).

import { hex, css, rnd } from './lab.js';

export const MENU_S = {
  mBlur:    { v: 10, min: 0, max: 30, step: .5, g: 'menu', h: 'backdrop blur, px (theirs: 8)' },
  mSat:     { v: 1.4, min: .5, max: 2, step: .05, g: 'menu', h: 'backdrop saturation' },
  mTint:    { v: '#cbf4f9', type: 'color', g: 'menu' },
  mTintA:   { v: .42, min: 0, max: 1, g: 'menu', h: 'how much tint over the frost, once filled in' },
  mTile:    { v: 16, min: 6, max: 40, step: 1, g: 'menu', h: 'round tiles in the tint: pitch, px' },
  mTileA:   { v: .16, min: 0, max: .6, g: 'menu', h: 'how visible the tiles are' },
  mTileR:   { v: .8, min: .3, max: 1, g: 'menu', h: 'tile radius, share of the pitch' },
  mNavH:    { v: 60, min: 44, max: 90, step: 1, g: 'menu', h: 'navbar strip height, px (plus the safe area)' },
  mReach:   { v: .78, min: .5, max: 1, g: 'menu', h: 'where the solid glass ends, share of the screen' },
  mTintT:   { v: 1.1, min: .2, max: 3, step: .05, g: 'menu', h: 'tint fills in from the button, s (land ease)' },
  mTintOutT:{ v: .6, min: .2, max: 3, step: .05, g: 'menu', h: 'tint draws back into the button, s (land ease)' },
  mSize:    { v: 36, min: 10, max: 80, step: 1, g: 'menu', h: 'stream: circle size at the edge, px' },
  mGap:     { v: .8, min: .5, max: 1.5, step: .01, g: 'menu', h: 'stream: column pitch ÷ size (<1 = edge circles overlap)' },
  mPeriod:  { v: 1.6, min: .3, max: 5, step: .05, g: 'menu', h: 'stream: a new circle per column every … s' },
  mLife:    { v: 7, min: 1, max: 15, step: .1, g: 'menu', h: 'stream: seconds from leaving the edge to gone' },
  mTravel:  { v: 150, min: 20, max: 400, step: 1, g: 'menu', h: 'stream: how far a circle moves before it is gone, px' },
  mAccel:   { v: 1.7, min: 1, max: 3, step: .05, g: 'menu', h: 'stream: starts slow, speeds up (spacing grows outward)' },
  mHold:    { v: 1.6, min: .5, max: 4, step: .05, g: 'menu', h: 'stream: how long a circle keeps its size (>1 = longer)' },
  mJitter:  { v: 0, min: 0, max: 1, step: .01, g: 'menu', h: 'stream: column offsets (0 = all in step: the dither motif)' },
  mSoft:    { v: 1.2, min: .3, max: 4, step: .1, g: 'menu', h: 'stream: circle rim softness, px' },
  mOpenT:   { v: .72, min: .2, max: 2, step: .01, g: 'menu', h: 'pane comes down, s (theirs: 0.72 power4.out)' },
  mCloseT:  { v: .55, min: .2, max: 2, step: .01, g: 'menu', h: 'pane goes back up, s (power3.inOut)' },
};

export const PAGES = [['Home', 'hero4.html'], ['About', 'about.html'], ['Visit & Consult', 'visit.html']];   // Treatments stays hidden until it is built

const CSS = `
.gm-pane{position:fixed;z-index:42;left:0;top:0;width:100%;height:calc(var(--gm-nh) + env(safe-area-inset-top));
  -webkit-backdrop-filter:blur(calc(var(--gm-blur) * var(--gm-k,1))) saturate(calc(1 + (var(--gm-sat) - 1) * var(--gm-k,1)));backdrop-filter:blur(calc(var(--gm-blur) * var(--gm-k,1))) saturate(calc(1 + (var(--gm-sat) - 1) * var(--gm-k,1)))}
.gm-tint{position:absolute;inset:0;pointer-events:none;clip-path:circle(0px at 100% 0);
  background:radial-gradient(circle closest-side,rgba(255,255,255,var(--gm-tileA)) 0,rgba(255,255,255,calc(var(--gm-tileA) * .55)) var(--gm-tileR),transparent calc(var(--gm-tileR) + 6%)) 0 0/var(--gm-tile) var(--gm-tile),var(--gm-tint)}
.gm-dot{transform-box:fill-box;transform-origin:center;transition:transform .46s cubic-bezier(.65,0,.35,1)}
.is-open .gm-d2{transform:translate(5px);transition-delay:0ms}
.is-open .gm-d6{transform:translateY(5px);transition-delay:45ms}
.is-open .gm-d8{transform:translate(-5px);transition-delay:90ms}
.is-open .gm-d4{transform:translateY(-5px);transition-delay:135ms}
:not(.is-open) > svg > .gm-d4{transition-delay:0ms}
:not(.is-open) > svg > .gm-d8{transition-delay:45ms}
:not(.is-open) > svg > .gm-d6{transition-delay:90ms}
:not(.is-open) > svg > .gm-d2{transition-delay:135ms}
.gm-content{position:fixed;inset:0;z-index:43;visibility:hidden;pointer-events:none}
.gm-content.on{pointer-events:auto}
.gm-list{position:absolute;top:calc(108px + env(safe-area-inset-top));left:24px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.gm-mask{overflow:hidden;padding-bottom:.12em;margin-bottom:-.12em}
.gm-item{position:relative;display:block;padding:0;border:0;background:none;font:400 44px/1.05 'Anton';text-transform:uppercase;color:rgba(8,19,57,.3);text-decoration:none;white-space:nowrap;cursor:pointer;transition:color .2s ease}
.gm-item[aria-current=page],.gm-item:hover,.gm-item:focus-visible{color:#081339}
.gm-item::before{content:"";position:absolute;left:0;top:50%;width:10px;height:10px;margin-top:-5px;background:#0d758f;transform:scale(var(--mk,0))}
.gm-small{position:absolute;left:24px;right:24px;top:calc(360px + env(safe-area-inset-top))}
.gm-small .talk{font:500 12px/1.3 ui-monospace,Menlo,Consolas,monospace;text-transform:uppercase;color:#0f2d4f;margin:0 0 8px}
.gm-small a{display:block;font:500 17px/1.5 'Satoshi',system-ui,sans-serif;color:#081339;text-decoration:none}
.gm-small .hp{margin-top:14px;font:500 12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#0f2d4f}
.gm-small .hp b{font:400 28px/1 'Anton';color:#081339;letter-spacing:.02em;margin-left:6px}
.gm-rule{position:absolute;left:24px;right:24px;top:calc(336px + env(safe-area-inset-top));height:.5px;background:#081339;opacity:.35;transform:scaleX(0);transform-origin:left center}`;

const ICON = [4, 9, 14].flatMap((y, r) => [4, 9, 14].map((x, c) => `<g class="gm-dot gm-d${r * 3 + c + 1}"><rect x="${x}" y="${y}" width="2" height="2"/></g>`)).join('');

export function glassMenu({ P, button, current = 'Home', onOpen = () => {}, onClose = () => {} }) {
  const gsap = window.gsap;
  window.CustomEase.create('land', 'M0,0 C0.19,1 0.22,1 1,1');                                 // the site's ease (same as hero4.js)
  const quint = window.CustomEase.create('gm-q', '0.22,1,0.36,1');                            // their cubic-bezier(.22,1,.36,1)

  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const pane = document.createElement('div'); pane.className = 'gm-pane'; pane.setAttribute('aria-hidden', 'true');
  pane.innerHTML = '<div class="gm-tint"></div>';
  const content = document.createElement('div'); content.className = 'gm-content'; content.id = 'gm-content';
  content.innerHTML = `<ul class="gm-list">${PAGES.map(([n, h]) => `<li class="gm-mask"><a class="gm-item gm-line" href="${h}"${n === current ? ' aria-current="page"' : ''}>${n.replace('&', '&amp;')}</a></li>`).join('')}</ul>
    <div class="gm-rule"></div>
    <div class="gm-small gm-reveal"><p class="talk">Book a visit</p><a href="tel:+918969669118">+91 89696 69118</a><a href="tel:+9106123555060">0612 355 5060</a>
    <div class="hp">Online on HealthPlix <b>HP1014</b></div></div>`;
  document.body.append(pane, content);
  const tintEl = pane.firstChild, rule = content.querySelector('.gm-rule');
  // the rule and the small print sit under however many pages the menu lists (44px Anton, 1.05 leading, 6px gaps)
  { const end = 108 + PAGES.length * 44 * 1.05 + (PAGES.length - 1) * 6;
    rule.style.top = `calc(${end + 25}px + env(safe-area-inset-top))`; content.querySelector('.gm-small').style.top = `calc(${end + 49}px + env(safe-area-inset-top))`; }
  const lines = [...content.querySelectorAll('.gm-line')], reveal = [...content.querySelectorAll('.gm-reveal')];
  const cur = content.querySelector('[aria-current=page]');

  // their icon: nine 2×2 squares. Each sits in a <g> so the CSS open/close move (on the g) and any page's own intro
  // animation (on the rect) don't fight over one transform.
  const svg = button.querySelector('svg') || button.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
  svg.setAttribute('viewBox', '0 0 20 20'); svg.innerHTML = ICON;
  button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', 'gm-content');

  function applyVars() {
    const r = document.documentElement.style;
    r.setProperty('--gm-blur', P.mBlur + 'px'); r.setProperty('--gm-sat', P.mSat); r.setProperty('--gm-tint', css(hex(P.mTint), P.mTintA));
    r.setProperty('--gm-tile', P.mTile + 'px'); r.setProperty('--gm-tileA', P.mTileA); r.setProperty('--gm-tileR', P.mTileR * 100 + '%');
    r.setProperty('--gm-nh', P.mNavH + 'px');
  }
  applyVars();

  const ST = { tintR: 0, E: 0, h0: 0, active: false, t0: 0, frost: 1, kOpen: 0 };   // frost: the strip's strength, set by the page (scroll); kOpen: 1 while the menu is open
  const btnC = () => { const r = button.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const fullR = () => { const [x, y] = btnC(); return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40; };
  const circ = (x, y, d) => {
    const e = Math.min(d / 2, P.mSoft);
    return `radial-gradient(circle closest-side,#000 calc(100% - ${e.toFixed(2)}px),transparent) ${(x - d / 2).toFixed(2)}px ${(y - d / 2).toFixed(2)}px/${d.toFixed(2)}px ${d.toFixed(2)}px no-repeat`;
  };

  function drawPane(now) {
    const E = ST.E, W = innerWidth;
    const amt = Math.min(1, Math.max(0, (E - ST.h0) / (innerHeight * P.mReach - ST.h0 || 1)));   // 0 at the strip, 1 fully down
    const s = P.mSize * amt, travel = P.mTravel * amt;
    pane.style.height = (E + travel + s) + 'px';
    const pitch = P.mSize * P.mGap, n = Math.ceil(W / pitch) + 2, x0 = (W - (n - 1) * pitch) / 2;
    const t = (now - ST.t0) / 1000, layers = [`linear-gradient(#000,#000) 0 0/100% ${E.toFixed(2)}px no-repeat`];
    for (let i = 0; i < n && s >= .8; i++) {
      const x = x0 + i * pitch;
      layers.push(circ(x, E, s));                                             // the parent: scallops the edge
      const ph = rnd(i, 7) * P.mJitter * P.mPeriod;
      const kMax = Math.floor((t - ph) / P.mPeriod), kMin = Math.ceil((t - ph - P.mLife) / P.mPeriod);
      for (let k = kMin; k <= kMax; k++) {
        const u = (t - ph - k * P.mPeriod) / P.mLife; if (u <= 0 || u >= 1) continue;
        const d = s * (1 - Math.pow(u, P.mHold)); if (d < .8) continue;
        layers.push(circ(x, E + travel * Math.pow(u, P.mAccel), d));         // starts on its parent, slides out slowly
      }
    }
    const m = layers.join(','); pane.style.mask = m; pane.style.webkitMask = m;
  }
  const clearPane = () => { pane.style.mask = pane.style.webkitMask = pane.style.height = ''; };

  let open = false, tl = null;
  gsap.set(lines, { autoAlpha: 0, yPercent: 110 }); gsap.set(reveal, { autoAlpha: 0 });

  function setOpen(v) {
    if (v === open) return; open = v;
    button.classList.toggle('is-open', v); button.setAttribute('aria-expanded', v);
    tl?.kill(); tl = gsap.timeline();
    if (v) {
      if (!ST.active) { ST.h0 = pane.offsetHeight; ST.E = ST.h0; ST.active = true; ST.t0 = performance.now() - P.mLife * 1000; }
      content.classList.add('on'); gsap.set(content, { autoAlpha: 1 }); gsap.set(rule, { scaleX: 0 });
      onOpen();
      tl.to(ST, { kOpen: 1, duration: P.mOpenT, ease: 'power4.out' }, 0)
        .to(ST, { E: innerHeight * P.mReach, duration: P.mOpenT, ease: 'power4.out' }, 0)
        .to(ST, { tintR: fullR(), duration: P.mTintT, ease: 'land' }, 0)
        .fromTo(lines, { autoAlpha: 1, yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .075 }, .28)
        .fromTo(reveal, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .7, ease: 'expo.out' }, .48)
        .to(rule, { scaleX: 1, duration: .5, ease: 'power3.inOut' }, .45);
      if (cur) tl.to(cur, { paddingLeft: 24, duration: .5, ease: quint }, .55).to(cur, { '--mk': 1, duration: .35, ease: quint }, .65);
    } else {
      content.classList.remove('on');
      tl.to(lines, { yPercent: 110, duration: .6, ease: 'power3.inOut', stagger: { each: .05, from: 'end' } }, 0)
        .to(reveal, { autoAlpha: 0, y: 10, duration: .45, ease: 'power2.inOut' }, 0)
        .to(rule, { scaleX: 0, duration: .45, ease: 'power3.inOut' }, 0)
        .to(ST, { tintR: 0, duration: P.mTintOutT, ease: 'land' }, .15)
        .to(ST, { E: () => ST.h0, duration: P.mCloseT, ease: 'power3.inOut' }, .45)
        .to(ST, { kOpen: 0, duration: P.mCloseT, ease: 'power3.inOut' }, .45)
        .add(() => { ST.active = false; clearPane(); gsap.set(content, { autoAlpha: 0 }); onClose(); });
      if (cur) tl.to(cur, { paddingLeft: 0, '--mk': 0, duration: .45, ease: 'power3.inOut' }, 0);
    }
  }
  button.addEventListener('click', () => setOpen(!open));
  addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  lines.forEach(a => a.addEventListener('click', e => { if (a.getAttribute('href') === '#' || a === cur) { e.preventDefault(); setOpen(false); } }));
  addEventListener('resize', () => { if (open) { ST.E = innerHeight * P.mReach; ST.tintR = fullR(); } });

  gsap.ticker.add(() => {
    const [bx, by] = btnC();
    tintEl.style.clipPath = `circle(${ST.tintR}px at ${bx}px ${by}px)`;
    const k = Math.max(ST.frost, ST.kOpen);
    if (k !== ST.kLast) { pane.style.setProperty('--gm-k', k.toFixed(3)); ST.kLast = k; }
    if (ST.active) drawPane(performance.now());
  });

  // setFrost(0..1): how frosted the closed strip is (hero4 ramps it with scroll so the title starts clean)
  // closeDur(): the whole exit (lines sink 0.6 s + stagger; the pane goes up from 0.45 s for closeT)
  const closeDur = () => Math.max(.6 + .05 * (lines.length - 1), .45 + P.mCloseT);
  return { closeDur, setOpen, isOpen: () => open, setFrost: f => { ST.frost = Math.min(1, Math.max(0, f)); }, applyVars, dots: [...svg.querySelectorAll('rect')], pane, content,
    onParam: k => { applyVars(); if (k === 'mReach' && open) ST.E = innerHeight * P.mReach; } };
}
