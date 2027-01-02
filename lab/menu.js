// Glass menu bench: a stand-in page + field to try lab/glassmenu.js on (the menu itself lives there, shared with hero4).
import { live, panel, hex, css } from './lab.js';
import { MENU_S, glassMenu } from './glassmenu.js';

const S = { ...MENU_S };
const { P, DEF } = live(S);
const $ = id => document.getElementById(id);
const DPR = Math.min(2, devicePixelRatio || 1);
const MENU = glassMenu({ P, button: $('menu'), current: 'Home',
  onOpen: () => { document.documentElement.style.overflow = 'hidden'; }, onClose: () => { document.documentElement.style.overflow = ''; } });

// stand-in field: a breathing dot grid, like the site's
const field = $('field'), fx = field.getContext('2d');
const COLS = ['#93c9d3', '#0d758f', '#0f2d4f'].map(h => css(hex(h)));
function fieldStep(T) {
  const W = innerWidth, H = innerHeight, p = 14;
  fx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.clearRect(0, 0, W, H);
  for (let b = 0; b < 3; b++) {
    fx.fillStyle = COLS[b]; fx.beginPath();
    for (let y = p / 2; y < H; y += p) for (let x = p / 2; x < W; x += p) {
      const w = .5 + .5 * Math.sin(x * .021 + T * .6) * Math.cos(y * .016 - T * .45);
      if (((w * 2.99) | 0) !== b) continue;
      const r = p * .12 + p * .22 * w; fx.moveTo(x + r, y); fx.arc(x, y, r, 0, 6.2832);
    }
    fx.fill();
  }
}
const resize = () => { field.width = innerWidth * DPR; field.height = innerHeight * DPR; };
addEventListener('resize', resize); resize();
window.gsap.ticker.add(() => fieldStep(performance.now() / 1000));
panel(S, DEF, { title: 'glass menu', actions: { 'open / close': () => MENU.setOpen(!MENU.isOpen()) }, onChange: k => MENU.onParam(k) });
