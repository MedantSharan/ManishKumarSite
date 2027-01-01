// Lab helpers: a tuning panel (folded behind a ⚙ button), live params, colour + easing utils.
// Schema item: { v, min, max, step, opts: [...], type: 'color' | 'text', g: group, h: hint }

export function live(S) {
  const DEF = Object.fromEntries(Object.entries(S).map(([k, d]) => [k, d.v]));
  try { const q = new URLSearchParams(location.search).get('p'); if (q) for (const [k, v] of Object.entries(JSON.parse(q))) if (S[k]) S[k].v = v; } catch {}
  const P = new Proxy({}, { get: (_, k) => S[k]?.v, set: (_, k, v) => (S[k].v = v, true) });
  return { P, DEF };
}

const CSS = `
.lp-btn{position:fixed;right:12px;bottom:12px;z-index:9000;width:40px;height:40px;border-radius:50%;border:1px solid #0002;background:#ffffffe6;font:16px system-ui;cursor:pointer;box-shadow:0 4px 14px #0002}
.lp{position:fixed;z-index:9001;right:0;bottom:0;width:min(100vw,340px);max-height:72dvh;overflow:auto;background:#fffffff5;backdrop-filter:blur(8px);
  border:1px solid #0001;border-radius:14px 14px 0 0;padding:10px 14px 18px;font:11.5px ui-monospace,Menlo,Consolas,monospace;color:#1d2a2a;transform:translateY(105%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}
@media (min-width:900px){.lp{top:0;bottom:0;max-height:none;border-radius:0;transform:translateX(105%)}}
.lp.on{transform:none}
.lp h4{margin:2px 0 8px;font:600 13px system-ui,sans-serif;display:flex;justify-content:space-between;align-items:center}
.lp h4 button{border:0;background:none;font-size:18px;cursor:pointer}
.lp .grp{margin:12px 0 4px;color:#7a8580;text-transform:uppercase;letter-spacing:.08em;font-size:10px}
.lp label{display:grid;grid-template-columns:100px 1fr 46px;gap:8px;align-items:center;margin:5px 0}
.lp input[type=range]{width:100%;accent-color:#1f7a80}
.lp output{text-align:right;color:#5d6a66}
.lp select,.lp input[type=color],.lp input[type=text]{width:100%;font:inherit;border:1px solid #0002;border-radius:4px;background:#fff;height:26px;grid-column:span 2}
.lp .acts{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
.lp .acts button{font:inherit;border:1px solid #0003;background:#fff;border-radius:5px;padding:6px 9px;cursor:pointer}
.lp-toast{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9002;background:#0a4f59;color:#fff;padding:6px 12px;border-radius:5px;font:12px ui-monospace,monospace;opacity:0;transition:.2s;pointer-events:none}
.lp-toast.on{opacity:1}`;

// groups: optional list of group names to show; the rest are decided and stay fixed in code (still settable by ?p=)
export function panel(S, DEF, { title = 'tune', actions = {}, onChange = () => {}, groups = null } = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const btn = document.createElement('button'); btn.className = 'lp-btn'; btn.textContent = '⚙'; btn.title = 'tune';
  const box = document.createElement('div'); box.className = 'lp';
  box.innerHTML = `<h4>${title}<button aria-label="close">×</button></h4><div class="acts"></div><div class="ctrls"></div>`;
  const toast = m => { let t = document.querySelector('.lp-toast'); if (!t) { t = document.createElement('div'); t.className = 'lp-toast'; document.body.append(t); } t.textContent = m; t.classList.add('on'); clearTimeout(t.h); t.h = setTimeout(() => t.classList.remove('on'), 1300); };
  const all = {
    ...actions,
    'copy link': () => { const c = Object.fromEntries(Object.entries(S).filter(([k, d]) => d.v !== DEF[k]).map(([k, d]) => [k, d.v])); navigator.clipboard?.writeText(location.origin + location.pathname + (Object.keys(c).length ? '?p=' + encodeURIComponent(JSON.stringify(c)) : '')); toast('link with settings copied'); },
    reset: () => { location.search = ''; },
  };
  for (const [k, fn] of Object.entries(all)) { const b = document.createElement('button'); b.textContent = k; b.onclick = fn; box.querySelector('.acts').append(b); }
  const ctrls = box.querySelector('.ctrls'); let lastG = '';
  for (const [k, d] of Object.entries(S)) {
    if (groups && !groups.includes(d.g)) continue;
    if (d.g !== lastG) { ctrls.insertAdjacentHTML('beforeend', `<div class="grp">${d.g}</div>`); lastG = d.g; }
    const l = document.createElement('label'); l.title = d.h || ''; l.innerHTML = `<span>${k}</span>`;
    let inp; const isNum = !d.opts && !d.type;
    if (d.opts) { inp = document.createElement('select'); d.opts.forEach(o => inp.add(new Option(o, o))); }
    else if (d.type) { inp = document.createElement('input'); inp.type = d.type; }
    else { inp = document.createElement('input'); inp.type = 'range'; Object.assign(inp, { min: d.min, max: d.max, step: d.step ?? .01 }); }
    inp.value = d.v; l.append(inp);
    let out; if (isNum) { out = document.createElement('output'); out.textContent = d.v; l.append(out); }
    inp.oninput = () => { d.v = isNum ? +inp.value : inp.value; if (out) out.textContent = d.v; onChange(k); };
    ctrls.append(l);
  }
  btn.onclick = () => box.classList.add('on');
  box.querySelector('h4 button').onclick = () => box.classList.remove('on');
  document.body.append(btn, box);
  return { toast };
}

// ---- utils ----
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); };
export const ease = {
  out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  outExpo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t), in: t => t * t * t,
};
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixRgb = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
// 3-stop palette by tone 0..1
export const tone3 = (L, M, K, t) => t < .5 ? mixRgb(L, M, t * 2) : mixRgb(M, K, (t - .5) * 2);
export const rnd = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// Logo dots from lab/logo-dots.json, re-binned to a coarser grid (bin × bin cells → one dot; area-preserving)
export function binLogo(D, bin) {
  const cols = Math.ceil(D.cols / bin), rows = Math.ceil(D.rows / bin), acc = new Map();
  for (const [c, r, size, tone] of D.dots) {
    const k = ((r / bin) | 0) * cols + ((c / bin) | 0), a = acc.get(k) || { a: 0, t: 0, n: 0 };
    a.a += size * size; a.t += tone; a.n++; acc.set(k, a);
  }
  const dots = [];
  for (const [k, a] of acc) { const size = Math.sqrt(a.a / (bin * bin)); if (size > .08) dots.push({ c: k % cols, r: (k / cols) | 0, size: Math.min(1, size * 1.15), tone: a.t / a.n }); }
  return { cols, rows, dots };
}
