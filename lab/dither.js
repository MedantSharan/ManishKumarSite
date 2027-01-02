// A photo that arrives through the dither, for every page that is not the home page (2027-01-02).
// This is hero4.js's photo shader taken as it is, minus the ID-card sheen and tilt (only the home card has those):
//   dots appear in Bayer order on the field's grid (a touch top-first), the resolution refines 6.5 → 3.25 → 1.6 → .8 px
//   → the photo; the tint goes duo-tone (pale / teal / navy) → graded; a faint print screen and grain on the photo.
// REV.appear 0→1, REV.lvl 0→4, REV.tint 0→1 drive it (see build()); the landing timings are hero4's.

export const PHOTO_S = {
  grade:      { v: .55, min: 0, max: 1, g: 'photo' },
  sat:        { v: .78, min: 0, max: 1.5, g: 'photo' },
  screen:     { v: .22, min: 0, max: 1, g: 'photo' },
  screenCell: { v: 3, min: 1.5, max: 10, step: .25, g: 'photo', h: 'px' },
  grain:      { v: .045, min: 0, max: .3, step: .005, g: 'photo' },
  duoC:       { v: 1.4, min: .2, max: 3, g: 'photo', h: 'duo-tone contrast while pixelating' },
};

const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 R, off; uniform float t, cellBase, lvl, steps, appear, tintQ, duoC, texK, grade, sat, scr, scrCell, grain;
uniform vec3 cL, cM, cK, cS, cP;
in vec2 v; out vec4 o;
const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bay(vec2 q){ ivec2 i = ivec2(mod(q, 4.)); return (B[i.y * 4 + i.x] + .5) / 16.; }
vec3 tone3(float x){ return x < .5 ? mix(cL, cM, x * 2.) : mix(cM, cK, x * 2. - 1.); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 gradeC(vec3 c){
  float l = lum(c); c = mix(vec3(l), c, sat);
  vec3 split = mix(cS, cP, smoothstep(.04, .96, l));
  return clamp(mix(c, split * (.62 + .38 * c / max(l, .05)), grade * .6), 0., 1.);
}
vec4 dots(vec2 p){
  vec2 q0 = floor((p - off) / cellBase + .5);
  float th = bay(q0) * .72 + clamp(q0.y * cellBase / R.y, 0., 1.) * .28;
  float ap = smoothstep(th * .82, th * .82 + .18, appear);
  if (ap <= 0.) return vec4(0.);
  float L0 = floor(lvl), f = lvl - L0, cA = cellBase / exp2(L0);
  vec2 qA = floor((p - off) / cA + .5);
  float L = L0 + (bay(qA) < f ? 1. : 0.);
  if (L >= steps) return vec4(-1.);
  float c = cellBase / exp2(L);
  vec2 q = floor((p - off) / c + .5), cc = q * c + off;
  vec4 s = textureLod(T, cc / R, log2(max(1., c * texK)));
  vec3 col = s.a > .001 ? s.rgb / s.a : vec3(0.);
  float l = lum(col), r = c * .58 * (.35 + .65 * (1. - l)) * smoothstep(.02, .2, s.a) * ap;
  if (r < .35) return vec4(0.);
  float m = 1. - smoothstep(r - .75, r + .75, length(p - cc));
  float tq = smoothstep(0., 1., clamp(tintQ * 1.8 - bay(q) * .8, 0., 1.));
  vec3 fc = mix(tone3(clamp(.5 + (.5 - l) * duoC, 0., 1.)), gradeC(col), tq);
  return vec4(fc * m, m);
}
vec4 photo(vec2 p){
  vec4 s = texture(T, v); if (s.a < .002) return vec4(0.);
  vec3 c = gradeC(s.rgb / s.a);
  vec2 rc = fract(mat2(.7071, -.7071, .7071, .7071) * p / scrCell) - .5;
  float dm = 1. - smoothstep(-.08, .08, length(rc) - sqrt(max(0., 1. - lum(c))) * .6);
  c = c * (1. - scr * .38 * dm) + scr * .05 * (1. - dm);
  c += (hash(floor(p) + floor(t * 9.) * 17.) - .5) * grain;
  return vec4(clamp(c, 0., 1.) * s.a, s.a);
}
void main(){
  vec2 p = v * R; vec4 d = dots(p);
  o = d.a < 0. ? photo(p) : d;
}`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const C = { L: hex('#93c9d3'), M: hex('#0d758f'), K: hex('#081339'), S: hex('#0f2d4f'), P: hex('#f1f0eb') };

// canvas sits over img (same box); img is hidden once GL is up. P: live params (PHOTO_S + FIELD_S.grid, fieldPar)
export function createDitherImage(canvas, img, P, { scroll = () => scrollY } = {}) {
  const REV = { appear: 0, lvl: 0, tint: 0 }, STEPS = 4;
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { img.style.visibility = 'visible'; return { REV, STEPS, draw() {}, load: async () => {}, resize() {} }; }
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of 'T R off t cellBase lvl steps appear tintQ duoC texK grade sat scr scrCell grain cL cM cK cS cP'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
  const tex = gl.createTexture(); let ok = false, dpr = 1;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = canvas.getBoundingClientRect(); canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr)); };
  async function load() {
    try { await img.decode(); } catch {}
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    resize(); ok = true;
  }
  function draw(t) {
    if (!ok || !canvas.width || REV.appear <= 0) { if (ok) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } return; }
    // align the dots with the field's grid, as hero4 does (field cells sit at ox + i·grid, scrolled by the parallax)
    const st = P.grid, W = innerWidth, r = canvas.getBoundingClientRect(), md = (a, m) => ((a % m) + m) % m;
    const gx = (W % st) / 2, gy = -((scroll() * P.fieldPar) % st);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(U.T, 0); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.t, t);
    gl.uniform2f(U.off, md(gx - r.left, st) * dpr, md(gy - r.top, st) * dpr);
    gl.uniform1f(U.cellBase, st * dpr); gl.uniform1f(U.lvl, REV.lvl); gl.uniform1f(U.steps, STEPS); gl.uniform1f(U.appear, REV.appear);
    gl.uniform1f(U.tintQ, REV.tint); gl.uniform1f(U.duoC, P.duoC); gl.uniform1f(U.texK, img.naturalWidth / canvas.width);
    gl.uniform1f(U.grade, P.grade); gl.uniform1f(U.sat, P.sat); gl.uniform1f(U.scr, P.screen); gl.uniform1f(U.scrCell, P.screenCell * dpr); gl.uniform1f(U.grain, P.grain);
    gl.uniform3f(U.cL, ...C.L); gl.uniform3f(U.cM, ...C.M); gl.uniform3f(U.cK, ...C.K); gl.uniform3f(U.cS, ...C.S); gl.uniform3f(U.cP, ...C.P);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // hero4's morph, given a gsap timeline and its start: dots appear, resolution refines, tint grades
  function build(tl, m0, mL) {
    tl.to(REV, { appear: 1, duration: mL * .45, ease: 'power2.out' }, m0)
      .to(REV, { lvl: STEPS, duration: mL * .8, ease: 'power2.inOut' }, m0 + mL * .2)
      .to(REV, { tint: 1, duration: mL * .75, ease: 'power1.inOut' }, m0 + mL * .25);
  }
  addEventListener('resize', resize);
  return { REV, STEPS, draw, load, resize, build };
}
