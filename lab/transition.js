// Page transitions (2027-01-02), shared by every page.
//
// OUT (the page you leave): everything on screen dither-dissolves, the preloader's logo dissolve made full-screen:
//   each cell of the field's grid is a dot that shrinks away in Bayer order (hero4: 1 − io3(out·1.5 − bayer·0.5)),
//   on the preloader's ease (power1.inOut). The open menu, the content, photos and the frosted navbar all go; only the
//   field stays, so the screen is empty like the preloader. The logo text and the menu button just fade.
//   How: one tiny 4×4-cell tile of those dots, redrawn each frame, used as a CSS mask on every top-level element
//   except the field and the chrome, aligned with the field's grid.
// IN (the next page): it reads the hand-off (sessionStorage) and opens empty; the page's own landing brings the hero in
//   through the dither, then the text; the chrome fades back in (fadeChromeIn).
// Every internal link (same site, .html) goes through this; the field's drift is keyed to the clock (field.js), so the
// two empty screens read as one.

export const TR_S = {
  trOut:    { v: .9, min: .2, max: 2.5, step: .05, g: 'transition', h: 'page-out dither dissolve, s (preloader ease power1.inOut)' },
  trAfter:  { v: .5, min: 0, max: 1, step: .05, g: 'transition', h: 'from the menu: the dissolve starts this far through the menu closing (0.5 = halfway)' },
  trChrome: { v: .35, min: .1, max: 1.5, step: .05, g: 'transition', h: 'logo + menu button fade, s' },
};

const KEY = 'mb-transition';
const BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const io3 = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// the dissolve's dots, shared: DSTEPS + 1 tiles of the 4×4 Bayer pattern on the field's grid (grid px cells, 4 cells a tile).
// tile 0 = every dot full (solid cover), tile DSTEPS = gone. Each cell: k = 1 − io3(out·1.5 − bayer·0.5), radius .75 cell · k.
export const DSTEPS = 48; const TILES = []; let tileGrid = 0;
export function ditherTiles(grid) {
  if (tileGrid === grid && TILES.length) return TILES;
  const st = grid, dpr = Math.min(2, devicePixelRatio || 1), n = Math.round(st * 4 * dpr), c = st * dpr;
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d');
  TILES.length = 0;
  for (let f = 0; f <= DSTEPS; f++) {
    const out = f / DSTEPS; x.clearRect(0, 0, n, n); x.fillStyle = '#000';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const k = 1 - io3(clamp(out * 1.5 - BAY4[j * 4 + i] * .5)); if (k <= 0) continue;
      x.beginPath(); x.arc((i + .5) * c, (j + .5) * c, c * .75 * k, 0, 6.2832); x.fill();   // .75 cell: full size = solid cover
    }
    const url = cv.toDataURL(); TILES.push(`url(${url})`);
    const im = new Image(); im.src = url; im.decode?.().catch(() => {});
  }
  tileGrid = st; return TILES;
}

// true once, on the page we arrived at through a transition (fresh hand-off only)
let ARRIVED = null;
export function arrived() {
  if (ARRIVED === null) {
    const v = +sessionStorage.getItem(KEY) || 0; sessionStorage.removeItem(KEY);
    ARRIVED = v > 0 && Date.now() - v < 6000;
  }
  return ARRIVED;
}

// the field between pages: N = 0 is the page's own field (its weights, zones, ripples, fold), N = 1 the neutral field
// (only the slow drift, not tied to scroll), the same on every page. Leaving, the field relaxes into it while the page
// dissolves; arriving, the page opens in it and settles into its own look as the hero lands (settleField).
export const TR = { N: arrived() ? 1 : 0 };
export const NEUTRAL = { alpha: .22, swell: .75 };
export function settleField(duration = 2.2, delay = 0) {
  if (TR.N > 0) window.gsap.to(TR, { N: 0, duration, delay, ease: 'power2.inOut', overwrite: true });
}

// chrome: the logo + menu button (fade, not dissolve). keep: never masked (field, panel, HUD).
// before(): called when a link is taken; returns seconds to wait before the dissolve starts (the pages use it to
// close the open menu first and start the dissolve partway through its exit). onLeave(): e.g. stop the smooth scroll.
export function initTransitions({ P, chrome = ['.brand', '#titleX', '.menu'], keep = ['#field', '.lp', '.lp-btn', '.hud', '.lp-toast', 'script', 'style'],
  scroll = () => scrollY, before = () => 0, onLeave = () => {} } = {}) {
  const gsap = window.gsap;
  let leaving = false;

  // the dissolve, pre-drawn once: STEPS tiles of the 4×4 Bayer dots, decoded ahead, so a frame only swaps which one the
  // mask shows (drawing and decoding a new image every frame, over every layer, is what made the first pass jerky)
  const STEPS = DSTEPS, tiles = TILES, buildTiles = () => ditherTiles(P.grid);
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(buildTiles);
  const targets = () => [...document.body.children].filter(el => !keep.some(q => el.matches(q)) && !chrome.some(q => el.matches(q)));

  function dissolve(href) {
    buildTiles();
    onLeave();
    const els = targets(), chromeEls = chrome.flatMap(q => [...document.querySelectorAll(q)]);
    const g = P.grid, T = g * 4, md = (v, m) => ((v % m) + m) % m;
    const gx = (innerWidth % g) / 2 - g / 2, gy = -((scroll() * (P.fieldPar ?? 0)) % g) - g / 2;   // tile dots sit on the field cells
    for (const el of els) {   // positions once (scroll is held), then only the tile changes
      const r = el.getBoundingClientRect(), st = el.style;
      st.maskImage = st.webkitMaskImage = tiles[0]; st.maskSize = st.webkitMaskSize = `${T}px ${T}px`; st.maskRepeat = st.webkitMaskRepeat = 'repeat';
      st.maskPosition = st.webkitMaskPosition = `${md(gx - r.left, T).toFixed(2)}px ${md(gy - r.top, T).toFixed(2)}px`;
    }
    gsap.to(chromeEls, { autoAlpha: 0, duration: P.trChrome, ease: 'power2.out' });
    gsap.to(TR, { N: 1, duration: P.trOut, ease: 'power1.inOut', overwrite: true });   // the field relaxes into the neutral one
    const S = { out: 0 }; let last = 0;
    gsap.to(S, { out: 1, duration: P.trOut, ease: 'power1.inOut',
      onUpdate() { const f = Math.round(S.out * STEPS); if (f === last) return; last = f; for (const el of els) el.style.maskImage = el.style.webkitMaskImage = tiles[f]; },
      onComplete() { for (const el of els) el.style.visibility = 'hidden'; sessionStorage.setItem(KEY, String(Date.now())); location.href = href; } });
  }
  function leave(href) {
    if (leaving) return; leaving = true;
    const wait = Math.max(0, +before() || 0);
    if (wait) gsap.delayedCall(wait, () => dissolve(href)); else dissolve(href);
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.target === '_blank' || /^(tel|mailto|https?):/.test(href) && new URL(a.href).origin !== location.origin) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/\.html?$/.test(u.pathname)) return;
    if (u.pathname === location.pathname) return;   // the current page: the menu just closes
    e.preventDefault(); leave(u.href);
  }, true);

  // back/forward cache: a page restored after leaving must not stay dissolved
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  return { leave };
}

// the chrome comes back on the new page (or on a first visit, with the landing)
export function fadeChromeIn(chrome = ['.brand', '.menu'], delay = 0, duration = .6) {
  const els = chrome.flatMap(s => [...document.querySelectorAll(s)]);
  window.gsap.fromTo(els, { autoAlpha: 0 }, { autoAlpha: 1, duration, delay, ease: 'power2.out' });
}
