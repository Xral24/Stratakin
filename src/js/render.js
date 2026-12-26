'use strict';
// Raw WebGL renderer: chunk meshing with baked AO + sky exposure, point lights (torches), fog, day/night, entity meshes, line overlays.
class MeshBuilder {
  // withNormals: entity meshes carry a smooth normal and a bone index per vertex (chunks do not; their shader derives normals)
  constructor(cap = 4096, withNormals = false, chunk = false) {
    this.pos = new Float32Array(cap * 3); this.col = new Uint8Array(cap * 4); this.idx = new Uint32Array(cap * 1.5 | 0);
    this.nv = 0; this.ni = 0; this.chunk = chunk;
    this.nrm = withNormals || chunk ? new Float32Array(cap * 3) : null; this.bone = withNormals && !chunk ? new Float32Array(cap) : null;
    this.mat = new Uint8Array(cap); this.curMat = 0; // material class per vertex (chunk meshes): what the fragment shader paints
    this.curBone = 0; this.M = null; this.stack = []; // transform stack for entity parts (column-major 4x4, applied in vert())
    this.ink = 1; // v217: how heavy the ink outline is on what comes next (stored as the normal's length; the entity shader reads it)
  }
  ensure(nv, ni) {
    if (this.nv + nv > this.pos.length / 3) {
      const cap = Math.max((this.pos.length / 3) * 2, this.nv + nv);
      const p = new Float32Array(cap * 3); p.set(this.pos); this.pos = p;
      const c = new Uint8Array(cap * 4); c.set(this.col); this.col = c;
      if (this.nrm) { const n = new Float32Array(cap * 3); n.set(this.nrm); this.nrm = n; } if (this.bone) { const bo = new Float32Array(cap); bo.set(this.bone); this.bone = bo; } if (this.bone2) { const b2 = new Float32Array(cap * 2); b2.set(this.bone2); this.bone2 = b2; }
      const mt = new Uint8Array(cap); mt.set(this.mat); this.mat = mt;
    }
    if (this.ni + ni > this.idx.length) {
      const cap = Math.max(this.idx.length * 2, this.ni + ni);
      const ix = new Uint32Array(cap); ix.set(this.idx); this.idx = ix;
    }
  }
  // one vertex through the current transform; returns its index
  vert(x, y, z, nx, ny, nz, r, g, b, sky, emissive) {
    this.ensure(1, 0); const i = this.nv; const M = this.M;
    if (M) { const X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], Z = M[2] * x + M[6] * y + M[10] * z + M[14]; x = X; y = Y; z = Z;
      const NX = M[0] * nx + M[4] * ny + M[8] * nz, NY = M[1] * nx + M[5] * ny + M[9] * nz, NZ = M[2] * nx + M[6] * ny + M[10] * nz; const l = Math.hypot(NX, NY, NZ) || 1; nx = NX / l; ny = NY / l; nz = NZ / l; }
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    const ci = i * 4; this.col[ci] = Math.min(255, r * 255) | 0; this.col[ci + 1] = Math.min(255, g * 255) | 0; this.col[ci + 2] = Math.min(255, b * 255) | 0; this.col[ci + 3] = emissive ? 255 : Math.min(250, sky * 250) | 0;
    if (this.nrm) { const ik = this.chunk ? 1 : this.ink; this.nrm[i * 3] = nx * ik; this.nrm[i * 3 + 1] = ny * ik; this.nrm[i * 3 + 2] = nz * ik; } if (this.bone) this.bone[i] = this.curBone; if (this.bone2) { this.bone2[i * 2] = this.curBone2 ? this.curBone2[0] : 0; this.bone2[i * 2 + 1] = this.curBone2 ? this.curBone2[1] : 0; }
    this.mat[i] = this.curMat;
    this.nv++; return i;
  }
  tri(a, b, c) { this.ensure(0, 3); const k = this.ni; this.idx[k] = a; this.idx[k + 1] = b; this.idx[k + 2] = c; this.ni += 3; }
  // quad: 4 corner positions [x,y,z], colours [r,g,b] per vertex (0..1), sky per vertex 0..1, emissive flag; nrm: optional per-vertex normals (else flat)
  quad(p, c, sky, emissive, nrm) {
    if (this.M || this.nrm) { // entity path: transformed, with normals
      let fn = null;
      if (!nrm) { const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; fn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(fn[0], fn[1], fn[2]) || 1; fn[0] /= l; fn[1] /= l; fn[2] /= l; }
      const b = this.nv; for (let i = 0; i < 4; i++) { const n = nrm ? nrm[i] : fn; this.vert(p[i][0], p[i][1], p[i][2], n[0], n[1], n[2], c[i][0], c[i][1], c[i][2], sky[i], emissive); }
      if (this.autoDiag && Math.abs(p[0][1] - p[2][1]) > Math.abs(p[1][1] - p[3][1])) { this.tri(b + 1, b + 2, b + 3); this.tri(b + 1, b + 3, b); } // sloping ground folds along the diagonal that lies flatter, so a rise meets the level in a curve and not a row of teeth
      else { this.tri(b, b + 1, b + 2); this.tri(b, b + 2, b + 3); } return;
    }
    this.ensure(4, 6);
    const b = this.nv;
    for (let i = 0; i < 4; i++) {
      this.pos[(b + i) * 3] = p[i][0]; this.pos[(b + i) * 3 + 1] = p[i][1]; this.pos[(b + i) * 3 + 2] = p[i][2];
      const ci = (b + i) * 4;
      this.col[ci] = Math.min(255, c[i][0] * 255) | 0; this.col[ci + 1] = Math.min(255, c[i][1] * 255) | 0; this.col[ci + 2] = Math.min(255, c[i][2] * 255) | 0;
      this.col[ci + 3] = emissive ? 255 : Math.min(250, sky[i] * 250) | 0;
      this.mat[b + i] = this.curMat;
    }
    const k = this.ni;
    this.idx[k] = b; this.idx[k + 1] = b + 1; this.idx[k + 2] = b + 2; this.idx[k + 3] = b; this.idx[k + 4] = b + 2; this.idx[k + 5] = b + 3;
    this.nv += 4; this.ni += 6;
  }
  // ---- transform stack (entity parts) ----
  push() { this.stack.push(this.M ? this.M.slice() : null); }
  pop() { this.M = this.stack.pop() || null; }
  mul(m) { this.M = this.M ? U.m4mul(this.M, m) : Float32Array.from(m); }
  translate(x, y, z) { const m = U.m4identity(); m[12] = x; m[13] = y; m[14] = z; this.mul(m); }
  // rotate about a pivot: rx, ry, rz in radians (applied z, then x, then y)
  rotate(rx, ry, rz, piv) {
    if (piv) this.translate(piv[0], piv[1], piv[2]);
    if (ry) { const c = Math.cos(ry), s = Math.sin(ry); const m = U.m4identity(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; this.mul(m); }
    if (rx) { const c = Math.cos(rx), s = Math.sin(rx); const m = U.m4identity(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; this.mul(m); }
    if (rz) { const c = Math.cos(rz), s = Math.sin(rz); const m = U.m4identity(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; this.mul(m); }
    if (piv) this.translate(-piv[0], -piv[1], -piv[2]);
  }
  scale(sx, sy, sz) { const m = U.m4identity(); m[0] = sx; m[5] = sy; m[10] = sz; this.mul(m); }
  setBone(i) { this.curBone = i; this.curBone2 = null; }
  /* a second bone this vertex half follows, with how much (the one skin over a Kin bends at its joints): starts the per-vertex second-bone list the first time it is used */
  setBone2(b, w) { if (!this.bone2) this.bone2 = new Float32Array((this.pos.length / 3) * 2); this.curBone2 = [b, w]; }
  // axis aligned box with flat shading per face
  box(x0, y0, z0, x1, y1, z1, color, sky = 1, emissive = false, shade = FACE_SHADE) {
    const c = (f) => { const s = shade[f]; return [[color[0] * s, color[1] * s, color[2] * s], [color[0] * s, color[1] * s, color[2] * s], [color[0] * s, color[1] * s, color[2] * s], [color[0] * s, color[1] * s, color[2] * s]]; };
    const sk = [sky, sky, sky, sky];
    this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c(0), sk, emissive);
    this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c(1), sk, emissive);
    this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c(2), sk, emissive);
    this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c(3), sk, emissive);
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c(4), sk, emissive);
    this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c(5), sk, emissive);
  }
  empty() { return this.ni === 0; }
}
const FACE_SHADE = [0.86, 0.78, 1.0, 0.55, 0.92, 0.72]; // +x -x +y -y +z -z

// Face tables: for each face, normal and the 4 corners (local 0/1) in draw order.
const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

// Face patterns: a face is split into sub-rectangles (u,v in 0..1 across the face) with their own shade, and small studs raised off it.
// This is what makes planks look sawn, iron walls riveted, ore speckled, glass framed: the mesher has no textures, only colour.
const strips = (t, mul, col) => [{ u0: 0, v0: 0, u1: 1, v1: t, mul, col }, { u0: 0, v0: 1 - t, u1: 1, v1: 1, mul, col }, { u0: 0, v0: t, u1: t, v1: 1 - t, mul, col }, { u0: 1 - t, v0: t, u1: 1, v1: 1 - t, mul, col }];
const bands = (n, along, muls, seam, seamMul) => { // n boards across the face with thin dark seams between them
  const out = []; const w = (1 - seam * (n - 1)) / n;
  for (let i = 0; i < n; i++) { const a = i * (w + seam), b = a + w; out.push(along === 'u' ? { u0: a, v0: 0, u1: b, v1: 1, mul: muls[i % muls.length] } : { u0: 0, v0: a, u1: 1, v1: b, mul: muls[i % muls.length] }); if (i < n - 1) out.push(along === 'u' ? { u0: b, v0: 0, u1: b + seam, v1: 1, mul: seamMul } : { u0: 0, v0: b, u1: 1, v1: b + seam, mul: seamMul }); }
  return out;
};
const PLATE = (fm, edge) => ({ rects: strips(0.1, fm).concat([{ u0: 0.1, v0: 0.1, u1: 0.9, v1: 0.9, mul: 1.04 }]), studs: [[0.17, 0.17], [0.83, 0.17], [0.17, 0.83], [0.83, 0.83]].map(([u, v]) => ({ u, v, s: 0.1, h: 0.035, mul: edge.mul, col: edge.col, emis: edge.emis })) });
const SPECK = (col, emis) => ({ base: 'stone', studs: (hash) => { const out = []; const n = 4 + Math.floor(hash(1) * 3); for (let i = 0; i < n; i++) { const s = 0.1 + hash(10 + i) * 0.12; out.push({ u: 0.08 + hash(20 + i) * (0.84 - s), v: 0.08 + hash(30 + i) * (0.84 - s), s, h: 0.02, col, emis, mul: 1 }); } return out; } });
const PATTERNS = {};
PATTERNS[B.PLANKS] = { side: { rects: bands(3, 'v', [1.0, 0.88, 0.95], 0.04, 0.42) }, top: { rects: bands(3, 'u', [1.0, 0.88, 0.95], 0.04, 0.42) } };
PATTERNS[B.LOG] = { side: { rects: bands(4, 'u', [1.0, 0.84, 0.94, 0.8], 0.02, 0.6) }, top: { rects: strips(0.14, 0.78).concat(strips(0.14, 0.95).map(r => ({ u0: 0.14 + r.u0 * 0.72, v0: 0.14 + r.v0 * 0.72, u1: 0.14 + r.u1 * 0.72, v1: 0.14 + r.v1 * 0.72, mul: 1.1, col: [0.78, 0.62, 0.38] })), [{ u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, mul: 0.86, col: [0.6, 0.45, 0.26] }]) } };
// the Kinmaster's works: dark dressed stone with mortar, barbed thorn, a dead machine gate with rivets and a cold lamp, a heap of rubble
PATTERNS[B.THORN] = { all: { rects: [{ u0: 0, v0: 0, u1: 1, v1: 1, mul: 1, col: null }, { u0: 0.1, v0: 0.2, u1: 0.9, v1: 0.3, mul: 0.7, col: null }, { u0: 0.2, v0: 0.6, u1: 1, v1: 0.7, mul: 0.7, col: null }, { u0: 0.3, v0: 0.1, u1: 0.36, v1: 0.2, mul: 1, col: [0.85, 0.82, 0.6] }, { u0: 0.6, v0: 0.3, u1: 0.66, v1: 0.4, mul: 1, col: [0.85, 0.82, 0.6] }, { u0: 0.4, v0: 0.7, u1: 0.46, v1: 0.8, mul: 1, col: [0.85, 0.82, 0.6] }, { u0: 0.8, v0: 0.5, u1: 0.86, v1: 0.6, mul: 1, col: [0.85, 0.82, 0.6] }] } };
PATTERNS[B.DEADGATE] = { all: { rects: [{ u0: 0.05, v0: 0.05, u1: 0.95, v1: 0.95, mul: 0.85, col: null }, { u0: 0.08, v0: 0.08, u1: 0.16, v1: 0.16, mul: 1.4, col: null }, { u0: 0.84, v0: 0.08, u1: 0.92, v1: 0.16, mul: 1.4, col: null }, { u0: 0.08, v0: 0.84, u1: 0.16, v1: 0.92, mul: 1.4, col: null }, { u0: 0.84, v0: 0.84, u1: 0.92, v1: 0.92, mul: 1.4, col: null }, { u0: 0.38, v0: 0.38, u1: 0.62, v1: 0.62, mul: 1, col: [0.25, 0.3, 0.38] }] } };
PATTERNS[B.RUBBLE] = { all: { rects: [{ u0: 0, v0: 0, u1: 1, v1: 1, mul: 1, col: null }, { u0: 0.05, v0: 0.1, u1: 0.45, v1: 0.45, mul: 1.15, col: null }, { u0: 0.5, v0: 0.05, u1: 0.95, v1: 0.4, mul: 0.85, col: null }, { u0: 0.1, v0: 0.55, u1: 0.55, v1: 0.95, mul: 0.9, col: null }, { u0: 0.6, v0: 0.5, u1: 0.95, v1: 0.92, mul: 1.1, col: null }] } };
// a bullseye: red rings on straw-white
PATTERNS[B.TARGET] = { all: { rects: [{ u0: 0.08, v0: 0.08, u1: 0.92, v1: 0.92, mul: 1, col: [0.85, 0.16, 0.18] }, { u0: 0.2, v0: 0.2, u1: 0.8, v1: 0.8, mul: 1, col: [0.95, 0.93, 0.88] }, { u0: 0.32, v0: 0.32, u1: 0.68, v1: 0.68, mul: 1, col: [0.85, 0.16, 0.18] }, { u0: 0.43, v0: 0.43, u1: 0.57, v1: 0.57, mul: 1, col: [0.98, 0.84, 0.2] }] } };
PATTERNS[B.BALLOON] = { all: { rects: [{ u0: 0.18, v0: 0.55, u1: 0.42, v1: 0.82, mul: 1.35, col: null }] } };
PATTERNS[B.IRONWALL] = { all: PLATE(0.74, { mul: 0.45, col: null }) };
PATTERNS[B.SLIT] = { side: { rects: [{ u0: 0, v0: 0, u1: 1, v1: 1, mul: 1 }, { u0: 0.42, v0: 0.14, u1: 0.58, v1: 0.86, mul: 1, col: [0.05, 0.05, 0.07] }] } }; // an arrow slit cut in the stone
PATTERNS[B.VOIDWALL] = { all: PLATE(0.62, { mul: 1, col: [0.8, 0.4, 1.0], emis: true }) };
PATTERNS[B.GLASS] = { all: { rects: strips(0.06, 0.55, [0.72, 0.76, 0.8]).concat([{ u0: 0.06, v0: 0.06, u1: 0.94, v1: 0.94, mul: 1, glass: true }]) } };
PATTERNS[B.COPPER] = { all: SPECK([0.86, 0.5, 0.22], false) };
PATTERNS[B.IRON] = { all: SPECK([0.9, 0.86, 0.8], false) };
PATTERNS[B.EMBER] = { all: SPECK([1.0, 0.45, 0.12], true) };
PATTERNS[B.VOID] = { all: SPECK([0.78, 0.38, 1.0], true) };
PATTERNS[B.BASALT] = { side: { rects: bands(3, 'u', [1.0, 0.88, 0.95], 0.03, 0.55) } };
PATTERNS[B.SELENITE] = { all: SPECK([0.85, 0.95, 1.0], true) };
PATTERNS[B.TYCHO] = { all: SPECK([0.62, 0.72, 0.86], false) };
PATTERNS[B.AMBER] = { all: SPECK([0.95, 0.7, 0.3], false) };
PATTERNS[B.GOLD] = { all: SPECK([1.0, 0.84, 0.3], false) };
PATTERNS[B.DIAMOND] = { all: SPECK([0.6, 1.0, 1.0], true) };
PATTERNS[B.SELGLASS] = { all: { rects: strips(0.05, 0.8, [0.85, 0.95, 1.0]).concat([{ u0: 0.05, v0: 0.05, u1: 0.95, v1: 0.95, mul: 1, glass: true }]) } };

const R = (() => {
  let dimK = 0; /* v338: how far the world is turned down so that a light in it stands out (R.setDim) */
  let gloomK = 0; /* how deep under the dark wood's canopy the player is: the light goes green and low */
  let seasonK = 1; /* 0 spring, 1 summer, 2 autumn, 3 winter: set by the game each frame, summer wherever the year does not turn */
  let gl, canvas, prog, lineProg, loc = {}, lloc = {};
  const meshes = new Map(); // chunk key -> gpu mesh
  const entityMeshes = new Map();
  let lineBuf, lineData = new Float32Array(6 * 600), lineCount = 0;
  let isMobile = false; let skyProg = null, skyBuf = null; const sloc = {}, NOSTORM = [0, 0, 1, 0];
  const RANGES = `float rnp(float x, float n){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(mod(i, n) * 127.1 + 3.7) * 43758.5453), b = fract(sin(mod(i + 1.0, n) * 127.1 + 3.7) * 43758.5453); return mix(a, b, f); }
  vec3 farRanges(vec3 d, vec3 c, vec3 hor, vec3 zen){ /* far mountains painted on the sky: two ranges, the back one paler and snow-capped */
    float el = d.y / max(length(d.xz), 0.001); if (el > 0.34 || el < -0.02) return c;
    float u = atan(d.z, d.x) / 6.2831853 + 0.5; float lum = max(hor.r, max(hor.g, hor.b));
    vec3 lil = mix(zen, vec3(0.60, 0.50, 0.86) * lum, 0.55);
    float h1 = 0.05 + 0.15 * rnp(u * 13.0, 13.0) * rnp(u * 5.0 + 0.4, 5.0) * 1.6 + 0.045 * rnp(u * 41.0, 41.0) + 0.012 * rnp(u * 127.0, 127.0);
    float snow = 1.0;
    if (RK > 2.5) { h1 = 0.035 + 0.13 * smoothstep(0.42, 0.5, rnp(u * 11.0, 11.0)) * (0.55 + 0.45 * rnp(u * 4.0, 4.0)) + 0.05 * smoothstep(0.5, 0.56, rnp(u * 31.0, 31.0)) + 0.004 * rnp(u * 150.0, 150.0); snow = 0.0; lil = mix(zen, vec3(0.75, 0.42, 0.3) * lum, 0.6); } // Halo: flat-topped mesas, red rock
    else if (RK > 1.5) { float q = rnp(u * 9.0, 9.0); h1 = 0.03 + 0.1 * (1.0 - abs(q - 0.5) * 2.0) * rnp(u * 3.0 + 0.3, 3.0) * 1.5 + 0.03 * abs(rnp(u * 37.0, 37.0) - 0.5) + 0.006 * rnp(u * 140.0, 140.0); snow = 0.0; lil = mix(zen, vec3(0.62, 0.64, 0.72) * max(lum, 0.25), 0.6); } // the Moon: crater rims, pale grey, lit even under a black sky
    float m1 = smoothstep(h1, h1 - 0.006, el); vec3 c1 = mix(hor, lil, 0.42); c1 = mix(c1, vec3(0.97, 0.97, 1.0) * lum, snow * smoothstep(0.15, 0.2, h1) * smoothstep(h1 - 0.05, h1 - 0.012, el) * 0.8);
    c = mix(c, c1, m1);
    float h2 = 0.02 + 0.07 * rnp(u * 19.0 + 0.5, 19.0) + 0.03 * rnp(u * 53.0, 53.0) + 0.008 * rnp(u * 151.0, 151.0);
    if (RK > 2.5) h2 = 0.015 + 0.06 * smoothstep(0.45, 0.52, rnp(u * 17.0 + 0.5, 17.0)) + 0.025 * smoothstep(0.5, 0.55, rnp(u * 47.0, 47.0)); else if (RK > 1.5) h2 = 0.012 + 0.05 * (1.0 - abs(rnp(u * 15.0 + 0.5, 15.0) - 0.5) * 2.0) + 0.012 * rnp(u * 61.0, 61.0);
    float m2 = smoothstep(h2, h2 - 0.005, el); c = mix(c, mix(hor, lil * 0.86, 0.66), m2);
    return mix(c, hor, smoothstep(0.05, -0.01, el) * 0.75); }
  `;
  const MIST0 = [0, 0, 1, 1];
  // mist on the floor of the Lost World: a layer that follows the land (how high the land stands comes from the little map of the ground near you, the one the grass is planted by),
  // and a deeper one lying level over the rivers and in the hollows. Thin close to you, so you see where you put your feet
  const MIST_GLSL = `uniform mediump sampler2D uHM; uniform vec3 uHMO;
  float mistAt(vec3 w, float dist){
    float mh = clamp((uMist.x - w.y) / uMist.z, 0.0, 1.0); mh *= mh * 0.8;
    vec2 hu = (w.xz - uHMO.xy) / 128.0; float ed = min(min(hu.x, hu.y), min(1.0 - hu.x, 1.0 - hu.y)); float gh = texture2D(uHM, hu).a * 255.0;
    if (uHMO.z > 0.5 && ed > 0.0 && gh > 1.0) { float mg = clamp(1.0 - (w.y - gh) / 2.1, 0.0, 1.0); mh = max(mh, mg * mg * smoothstep(0.0, 0.06, ed)); }
    return mh * smoothstep(3.0, 30.0, dist) * uMist.y; }`;
  const state = { viewDist: 64, dayLight: 1, fogColor: [0.6, 0.8, 1], skyColor: [0.6, 0.8, 1], ambient: 0.07, underwater: false, inCore: false, lights: [] };

  // ---- the look: sunlight with warm light and cool shade, painted block texture with a faint grid, haze, living water ----
  const VS = `
  attribute vec3 aPos; attribute vec4 aCol; attribute float aMat; attribute vec3 aNorm;
  uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; uniform mat4 uModel; uniform float uTime; uniform float uWave; uniform vec3 uFeet; uniform vec3 uEyeV; uniform float uZPush;
  varying vec4 vCol; varying vec3 vWorld; varying float vMat; varying vec3 vN;
  void main(){
    vMat = aMat; vN = mat3(uModel) * aNorm;
    vec4 w = uModel * vec4(aPos, 1.0);
    if (uWave > 1.5) { float k = fract(w.y + 0.0005); k = k * k * 3.0; float gust = sin(uTime * 0.7 + w.x * 0.05 + w.z * 0.03) * 0.5 + 0.5; w.x += (sin(uTime * 2.3 + w.x * 0.9 + w.z * 0.4) * 0.05 + gust * 0.07) * k; w.z += cos(uTime * 1.9 + w.z * 0.8 + w.x * 0.3) * 0.04 * k; }
    else if (uWave > 0.5) { w.y += sin(uTime * 1.3 + w.x * 0.55 + w.z * 0.35) * 0.045 + sin(uTime * 2.1 - w.x * 0.9 + w.z * 1.2) * 0.025 - 0.12; }
    else if ((aMat > 6.5 && aMat < 7.5) || (aMat > 28.5 && aMat < 29.5) || (aMat > 30.5 && aMat < 31.5)) { float gust = sin(uTime * 0.6 + w.x * 0.05 + w.z * 0.03) * 0.5 + 0.5; w.x += sin(uTime * 0.9 + w.x * 0.35 + w.z * 0.27 + w.y * 0.5) * (0.035 + 0.05 * gust); w.z += cos(uTime * 0.75 + w.z * 0.33 + w.x * 0.21) * 0.045; w.y += sin(uTime * 1.1 + w.x * 0.4 + w.z * 0.2) * 0.025; } // leaves stir in the wind
    if (aMat > 30.5 && aMat < 31.5) { /* the great soft leaves and fronds part round whoever walks into them: pushed aside and down, more the nearer the middle, and they spring back behind */ vec2 dd = w.xz - uFeet.xz; float dl = length(dd); float dy = w.y - uFeet.y; if (dl < 1.9 && dy > -0.7 && dy < 2.6) { float k = 1.0 - dl / 1.9; k = k * k; w.xz += (dl > 0.001 ? dd / dl : vec2(1.0, 0.0)) * k * 1.5; w.y -= k * 0.5; } }
    vWorld = w.xyz; vCol = aCol;
    /* v364 WORKED FROM THE CAMERA, NOT FROM THE WORLD'S CORNER (Dude, 26 Dec, in a frontier town: "the signs, depending on how I'm turned or positioned ... they kind of disappear. You only see certain parts. I think
       it's probably the same problem that we had before on the windows of the kind of huts on Halo"). It was, and it was never the windows or the signs. A game begins near the middle of its world, eight to sixteen
       thousand blocks from the corner the numbers are counted from, and a graphics card works in numbers with seven figures: at sixteen thousand that is two thousandths of a block, and this line used to multiply
       such numbers and take the difference. Depth is the difference of two of those results, so every corner of every wall and board came out up to a fifth of a block nearer or further than it was, differently
       each time the camera moved: a board six hundredths in front of a wall was behind it over a fifth of its face (worked through in docs/zprec.js; none at three hundred blocks out, a fifth at sixteen thousand).
       Now the camera's place is taken away first, exactly (it comes as the nearest seven-figure number and the little left over), and only then is anything multiplied. Every shader that places something does the same. */
    gl_Position = uPVR * vec4((w.xyz - uCamHi) - uCamLo, 1.0);
    /* v343 THE BACK OF A THING NEVER WINS (Dude, 24 Dec 2026, on the Halo domes and "literally everywhere": the squares "vibrating ... ones that appear, ones that disappear, like at a really high frequency").
       Nothing in this pass is culled, and a thin thing with two sides (a hut's clay skin, a pod's glass, a sail, an awning, a rug) is drawn as two faces in the very same place, the outside in its colour and the inside darker.
       Which of the two a pixel got was a toss of the depth buffer, a new toss every time the camera moved: stipple that crawls as you walk. The scan (t-zfight.js) found 8,000 square blocks of it round two Halo towns.
       The rule that ends it for all of them at once, the ones found and the ones not: a face whose own lit side is turned AWAY from the eye is set a hair further off in depth (never sideways, so nothing opens),
       and so wherever two faces share a place the one turned TOWARDS you is the one you see. A hair is sixteen steps of the depth buffer, whatever the card's buffer is: a millimetre at ten blocks, four centimetres at sixty */
    if (uZPush != 0.0 && dot(vN, uEyeV - w.xyz) < 0.0) gl_Position.z += uZPush * gl_Position.w;
  }`;
  const GRADED = []; /* programs whose shader carries the shared tonemap: each is given the frame's grade (see render) */
  const TONE = `uniform float uGrade; vec3 tonemap(vec3 c){ c = max(c, 0.0); vec3 s = min(c, 1.0); c += (s * s * (3.0 - 2.0 * s) - s) * 0.22; vec3 hi = 0.82 + (1.0 - exp(-(c - 0.82) * 2.6)) * 0.18; c = mix(c, hi, step(0.82, c)); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.1); /* the storybook light (art/style): shadows open and lean a little violet, the lights go warm, and the top end is held back, so a wall in shade is soft colour and not a dark hole. uGrade is how much of it: all of it by day on Earth, none on the airless Moon, none at night */ float lg = dot(c, vec3(0.3, 0.59, 0.11)); vec3 g = c + vec3(0.085, 0.068, 0.115) * (1.0 - smoothstep(0.0, 0.5, lg)); g *= mix(vec3(1.0), vec3(1.035, 0.985, 0.9), smoothstep(0.25, 0.85, lg)); g = mix(g, g * 0.93 + 0.025, smoothstep(0.6, 1.0, lg)); return clamp(mix(c, g, uGrade), 0.0, 1.0); }`; // a gentle S for contrast (on the 0..1 part only: above 1 the old smoothstep went negative and sun glitter on water came out black and magenta), a soft shoulder above 0.82 so bright things do not clip flat, a touch more colour
  const FS = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  ${TONE}
  /*SHADOW*/
  varying vec4 vCol; varying vec3 vWorld; varying float vMat; varying vec3 vN;
  /* the painted ground (art made on Higgsfield, assets/g_*.jpg): grass, sand, rock, earth and water, each a picture that repeats. uGT is 1 once all five are in; uGM0..4 are their average colours */
  uniform sampler2D uTG; uniform sampler2D uTS; uniform sampler2D uTR; uniform sampler2D uTE; uniform sampler2D uTW; uniform float uGT; uniform vec3 uGM0; uniform vec3 uGM1; uniform vec3 uGM2; uniform vec3 uGM3; uniform vec3 uGM4;
  vec3 gtex(sampler2D s, vec2 p){ vec3 a = texture2D(s, p).rgb, b = texture2D(s, p * 0.37 + vec2(0.31, 0.57)).rgb; float k = 0.5 + 0.5 * sin(p.x * 0.9 + sin(p.y * 0.7) * 1.7) * sin(p.y * 0.8 + 1.3); return mix(a, b, k * 0.6); } /* the same picture at two sizes, one fading into the other in drifts, so the eye finds no grid */
  vec3 gpaint(vec3 c, vec3 t, vec3 m, float own){ float lc = dot(c, vec3(0.3, 0.59, 0.11)), lm = max(dot(m, vec3(0.3, 0.59, 0.11)), 0.05); return mix(c * t / max(m, vec3(0.05)), t * (lc / lm), own); } /* the land keeps its own colour (a biome's tint, a season) and takes the brushwork of the picture; own is how much of the picture's own colour comes with it */
  uniform vec3 uCam; uniform float uDay; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform float uAmbient; uniform float uFogSky; uniform float uCoreGlow; uniform vec4 uMist;
  uniform vec3 uLights[8]; uniform float uLightR[8]; uniform float uAlpha; uniform vec3 uTint; uniform float uSkyMul; uniform float uSeason;
  uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uZenith; uniform float uGrid; uniform float uWave; uniform float uTime; uniform float uSunAmt; uniform float uQuality; uniform vec3 uPlayer; uniform vec4 uGlowPts[16]; uniform float uNight; uniform float uClue; uniform float uBladeShade; uniform float uTurf; /* 1 on Earth: the turf is a meadow and the wind goes over it. On the Moon and Halo the same material is dust and sand, and nothing rolls across it */
  ${MIST_GLSL}
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
  /* the turn of the year: what a leaf or a blade of grass looks like this season. The light on it is kept and only its colour moves. Spring is a fresher green, summer is as it was drawn, autumn turns each tree its own gold, orange or red, winter greys the grass and leaves the branches nearly bare */
  vec3 seasonCol(vec3 c, float sn, float leaf, vec2 wxz) { float L = dot(c, vec3(0.3, 0.6, 0.1)); vec3 t; float a;
    if (sn < 0.5) { t = leaf > 0.5 ? vec3(0.62, 0.92, 0.36) : vec3(0.56, 0.9, 0.34); a = 0.34;
      if (leaf > 0.5) { float h = fract(sin(dot(floor(wxz / 7.0), vec2(12.9898, 78.233))) * 43758.5453); if (h < 0.4 && fract(sin(dot(floor(wxz * 3.0), vec2(41.3, 17.9))) * 9731.7) > 0.5) return mix(c, (h < 0.2 ? vec3(1.0, 0.8, 0.88) : vec3(1.0, 0.97, 0.94)) * (L * 1.15 + 0.25), 0.9); } } /* blossom: two trees in five are in flower, pink or white, speckled through the crown */
    else if (sn < 1.5) return c;
    else if (sn < 2.5) { if (leaf > 0.5) { float h = fract(sin(dot(floor(wxz / 7.0), vec2(12.9898, 78.233))) * 43758.5453); t = h < 0.34 ? vec3(1.0, 0.78, 0.2) : h < 0.7 ? vec3(1.0, 0.5, 0.14) : vec3(0.86, 0.26, 0.14); a = 0.86; } else { t = vec3(0.86, 0.74, 0.3); a = 0.55; } }
    else { t = leaf > 0.5 ? vec3(0.5, 0.42, 0.34) : vec3(0.8, 0.82, 0.76); a = leaf > 0.5 ? 0.8 : 0.66;
      if (leaf < 0.5) { float sp = sin(wxz.x * 0.31 + sin(wxz.y * 0.23) * 1.7) * sin(wxz.y * 0.29 + sin(wxz.x * 0.19) * 1.9); float k = smoothstep(-0.35, -0.05, sp); return mix(mix(c, t * (L / 0.81), a), vec3(0.93, 0.95, 1.0) * (0.55 + L * 0.75), k * 0.92); } } /* snow lying: most of the ground white, the grey grass showing through in patches */
    float tl = dot(t, vec3(0.3, 0.6, 0.1)); return mix(c, t * (L / max(tl, 0.01)), a); }
  float hash3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  
#define RK uFogSky
  ${RANGES}vec3 skyFog(vec3 d){ float h = d.y; vec3 c = mix(uFog, uZenith, pow(clamp(h, 0.0, 1.0), 0.55)); if (h < 0.0) c = mix(uFog, uFog * 0.82, clamp(-h * 4.0, 0.0, 1.0)); c = farRanges(d, c, uFog, uZenith); return mix(uFog, c, min(uFogSky, 1.0)); } vec3 hazeOf(vec3 d, float f){ vec3 c = mix(uFog, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55)); return mix(c, skyFog(d), smoothstep(0.92, 1.0, f)); } /* what fogged ground fades to: plain sky colour, so thick fog never paints the far mountains or the horizon line onto a cliff right in front of you; only the very far edge takes on the sky behind it */
  void main(){
    vec3 toCam = uCam - vWorld; float dist = length(toCam); vec3 V = toCam / max(dist, 0.0001);
    vec3 n = dot(vN, vN) > 0.1 ? normalize(vN) : normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (dot(n, V) < -0.2) n = -n;
    float sky = vCol.a; float emis = step(0.999, sky);
    float skyL = sky * uSkyMul;
    float torch = 0.0, torchC = 0.0; /* v350: a lamp throws its own colour. A Moonglow bulb is lime, and it threw firelight: the white Glide stood salmon pink at its platform. A light whose reach is given below nought is a cold one */
    for (int i = 0; i < 8; i++) { float d = distance(vWorld, uLights[i]); float tq = clamp(1.0 - d / max(abs(uLightR[i]), 0.001), 0.0, 1.0); if (uLightR[i] < 0.0) torchC = max(torchC, tq); else torch = max(torch, tq); }
    torch = torch * torch * (3.0 - 2.0 * torch); torchC = torchC * torchC * (3.0 - 2.0 * torchC); float torchW = torch; torch = max(torch, torchC);
    vec3 col;
    float alpha = uAlpha;
    if (uWave > 1.5) { n = normalize(vec3(0.0, 1.0, 0.0) + V * 0.3); }
    if (uWave > 0.5 && uWave < 1.5) {
      // water: shallow turquoise to deep blue, a moving surface, the sky in it, the sun on it, foam at the edge
      float depth = vCol.r; bool brine = vCol.g > 0.5; bool top = n.y > 0.6;
      vec3 wn = vec3(0.0, 1.0, 0.0);
      if (top) { float t = uTime; vec2 q = vWorld.xz;
        wn.x = sin(q.x * 1.7 + t * 1.3) * 0.06 + sin(q.x * 3.9 - q.y * 2.3 + t * 2.2) * 0.035 + sin((q.x + q.y) * 7.1 + t * 3.1) * 0.015;
        wn.z = sin(q.y * 1.9 - t * 1.1) * 0.06 + sin(q.y * 4.3 + q.x * 1.7 - t * 2.6) * 0.035 + sin((q.y - q.x) * 6.7 - t * 2.8) * 0.015;
        wn = normalize(wn); } else wn = n;
      vec3 shallow = brine ? vec3(0.55, 0.62, 0.12) : vec3(0.16, 0.74, 0.74), deep = brine ? vec3(0.22, 0.26, 0.04) : vec3(0.03, 0.2, 0.42); shallow = mix(shallow, vec3(0.3, 0.66, 0.42), vCol.b); deep = mix(deep, vec3(0.05, 0.25, 0.2), vCol.b); // a jungle river is jade, not sea-blue
      vec3 base = mix(shallow, deep, smoothstep(0.0, 0.85, depth)) * (0.35 + 0.65 * uDay);
      if (uGT > 0.5 && top) { vec2 q2 = vWorld.xz; vec3 tm = (texture2D(uTW, q2 * 0.11 + vec2(uTime * 0.012, uTime * 0.007)).rgb + texture2D(uTW, q2 * 0.07 - vec2(uTime * 0.009, -uTime * 0.006) + 0.4).rgb) * 0.5; /* the painted water, two layers sliding over each other */
        float sh2 = 1.0 - smoothstep(0.0, 0.9, depth); base = mix(base, base * tm / max(uGM4, vec3(0.05)), 0.8); base += max(tm - uGM4, vec3(0.0)) * (0.25 + 0.3 * sh2) * uDay; }
      vec3 R = reflect(-V, wn); vec3 skyR = mix(uFog, uZenith, clamp(R.y * 1.6, 0.0, 1.0));
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(V, wn), 0.0), 4.0);
      col = mix(base, skyR, top ? fres * 0.85 : 0.1);
      float spec = pow(max(dot(R, uSun), 0.0), 160.0) * uSunAmt; col += uSunCol * spec * 2.5;
      float sparkle = step(0.985, hash3(floor(vec3(vWorld.xz * 6.0, floor(uTime * 3.0))).xzy)) * uSunAmt * 0.6; if (top) col += uSunCol * sparkle * fres;
      if (top && depth < 0.16) { float foam = smoothstep(0.16, 0.0, depth) * (0.5 + 0.5 * sin(uTime * 2.0 + vWorld.x * 3.0 + vWorld.z * 2.0)); col = mix(col, vec3(0.95), foam * 0.45); }
      col = max(col, base * torch * 0.9);
      alpha = top ? mix(0.5, 0.94, max(smoothstep(0.0, 0.7, depth), fres)) : 0.7;
      if (top) alpha *= smoothstep(0.0, 0.05, depth); // the water thins to nothing at its edge: wet sand, not a cut line
    } else {
      int mat0 = int(vMat + 0.5); if (mat0 == 32) mat0 = 3; /* 32: rock under the ground that the mesher drew whole. Painted as rock, never as blocks */
      if (mat0 == 28 && dot(normalize(vN), V) < 0.0) discard; // the sea beyond the dome of Atlantis is only there from inside
      float nearB = 1.0 - smoothstep(24.0, 48.0, dist);
      if (nearB > 0.01 && emis < 0.5 && (mat0 == 3 || mat0 == 4 || mat0 == 2 || mat0 == 5 || mat0 == 6)) { // relief: the normal leans with the bumps of the material
        vec2 uvb = abs(n.x) > 0.5 ? vWorld.zy : (abs(n.y) > 0.5 ? vWorld.xz : vWorld.xy);
        vec3 T = abs(n.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), Bt = abs(n.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
        float sc = mat0 == 3 ? 2.2 : mat0 == 4 ? 6.0 : mat0 == 2 ? 2.6 : mat0 == 5 ? 1.6 : 1.0; float amt = mat0 == 3 ? 0.22 : mat0 == 4 ? 0.09 : mat0 == 2 ? 0.045 : mat0 == 5 ? 0.06 : 0.03;
        float ee = 0.07; float h0 = vn(uvb * sc), hx = vn((uvb + vec2(ee, 0.0)) * sc), hy = vn((uvb + vec2(0.0, ee)) * sc);
        if (mat0 == 3) { float fd = 0.3 * (1.0 - smoothstep(8.0, 20.0, dist)); if (fd > 0.003) { float d0 = vn(uvb * 7.0 + 3.0), dx = vn((uvb + vec2(ee, 0.0)) * 7.0 + 3.0), dy = vn((uvb + vec2(0.0, ee)) * 7.0 + 3.0); h0 += d0 * fd; hx += dx * fd; hy += dy * fd; } } /* the fine pitting of rock is for close to: across a hillside it turned into a weave of light and dark dashes wherever the sun lay low along the slope */
        vec2 gr = vec2(hx - h0, hy - h0) / ee * amt * nearB;
        n = normalize(n - T * gr.x - Bt * gr.y);
      }
      float lam = max(dot(n, uSun), 0.0) * uSunAmt;
      float sh = lam > 0.001 ? shadowAt(vWorld, n) : 1.0;
      vec3 amb = vec3(0.78, 0.86, 1.05) * (0.4 + 0.3 * uDay) * (0.86 + 0.14 * n.y);
      amb += vec3(0.24, 0.18, 0.09) * uDay * uSunAmt * (1.0 - max(n.y, 0.0)) * (1.0 - 0.6 * lam * sh); // sunlight thrown back off the ground: walls in shade are warm, not grey-blue
      amb *= 1.0 + 0.32 * uGrade; /* storybook light: the sky fills the shade, the sun is a little gentler, so a shadow is cool colour and not a dark hole */
      vec3 light = skyL * (amb * (0.88 + 0.12 * sh) + uSunCol * lam * sh * (0.88 - 0.12 * uGrade) * uDay);
      light = max(light, vec3(uAmbient)); light = max(light, vec3(1.0, 0.78, 0.52) * torchW * 0.95); light = max(light, vec3(0.74, 1.0, 0.8) * torchC * 0.95);
      if (vWorld.y < 14.5 && uCoreGlow > 0.5) { // the Core: the lava sea lights everything from below, orange on the undersides, fading up toward the roof
        float up = clamp((vWorld.y - 3.5) / 9.0, 0.0, 1.0); float under = 0.55 - 0.45 * n.y;
        float flick = 0.9 + 0.1 * sin(uTime * 2.3 + vWorld.x * 0.7 + vWorld.z * 0.9);
        light = max(light, vec3(1.0, 0.42, 0.1) * (1.0 - up * 0.75) * under * 1.1 * flick + vec3(0.6, 0.16, 0.05) * 0.45);
      }
      light = mix(light, vec3(1.0), emis);
      vec3 vc = vCol.rgb; float lum = dot(vc, vec3(0.3, 0.59, 0.11)); vc = clamp(mix(vec3(lum), vc, 1.04), 0.0, 1.0); if (vc.g > vc.r * 1.1 && vc.g > vc.b * 1.2) vc *= vec3(1.04, 1.0, 0.86);
      /* the world is painted the way the Kin are: colours kept whole, and shade that leans cool and keeps its colour instead of going grey */
      float litW = clamp(lam * sh * 1.6, 0.0, 1.0) * uDay; vec3 shadeW = clamp(mix(vec3(lum), vc, 1.16), 0.0, 1.0) * vec3(0.9, 0.9, 1.04);
      col = mix(shadeW, vc, max(litW, emis)) * light;
      if (mat0 == 16) { // cloudstone: soft, bright, a little blue in the hollows
        float puff = vn(vWorld.xz * 0.5 + vWorld.y * 0.3) * 0.6 + vn(vWorld.xz * 1.7 + 4.0) * 0.4;
        col *= 0.93 + 0.12 * puff; col = mix(col, col * vec3(0.9, 0.94, 1.0), (1.0 - max(n.y, 0.0)) * 0.3 + (1.0 - puff) * 0.12);
      }
      if (mat0 == 15) { // basalt: columns packed side by side (a cell pattern on the sides), a cooled crust on top with ember cracks low down
        bool topF = n.y > 0.5; vec2 q = vWorld.xz * 1.3; vec2 ci = floor(q), cf = fract(q); float f1 = 9.0, f2 = 9.0, idc = 0.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash3(vec3(ci + g, 11.0)), hash3(vec3(ci + g, 12.0))) * 0.8 + 0.1; float d = length(g + o - cf); if (d < f1) { f2 = f1; f1 = d; idc = hash3(vec3(ci + g, 13.0)); } else if (d < f2) f2 = d; }
        float seam = smoothstep(0.0, 0.1, f2 - f1);
        if (topF) { col *= mix(0.55, 1.0, seam) * (0.85 + 0.3 * idc); float cr = smoothstep(0.03, 0.0, f2 - f1) * (1.0 - clamp((vWorld.y - 4.0) / 5.0, 0.0, 1.0)); col += vec3(1.0, 0.45, 0.1) * cr * (0.6 + 0.4 * sin(uTime * 1.7 + idc * 9.0)); }
        else { float seamV = smoothstep(0.0, 0.08, f2 - f1); col *= mix(0.5, 1.0, seamV) * (0.88 + 0.24 * idc) * (0.9 + 0.2 * vn(vec2(vWorld.y * 1.5, idc * 20.0))); }
      }
      if (mat0 == 8) { // lava: a dark crust drifting over a bright glow (emissive, so it skips the paint below)
        vec2 q = vWorld.xz * 0.6; float flow = vn(q + vec2(uTime * 0.05, uTime * 0.03)) * 0.6 + vn(q * 2.3 - vec2(uTime * 0.04, 0.0)) * 0.4;
        float crust = smoothstep(0.42, 0.62, flow); vec3 hot = vec3(1.0, 0.72, 0.18), cool = vec3(0.42, 0.1, 0.03);
        col = mix(hot * (1.05 + 0.25 * sin(uTime * 2.0 + flow * 12.0)), cool, crust) * (0.5 + 0.5 * step(0.5, n.y)) + cool * 0.5 * (1.0 - step(0.5, n.y));
      }
      if (mat0 == 26) { // light let into the stone of Atlantis: it runs along its lines in slow pulses
        float pulse = 0.8 + 0.2 * sin(uTime * 2.4 + vWorld.y * 1.3 + vWorld.x * 0.7 + vWorld.z * 0.6); col = vCol.rgb * pulse + vec3(0.3, 0.3, 0.26) * pow(pulse, 8.0);
      }
      if (mat0 == 28) { // the sea as you see it through the dome from inside: a wall of deep water, lighter toward the top, with light moving on it
        float hgt = vCol.r; float ca = vn(vWorld.xz * 0.3 + vec2(uTime * 0.11, uTime * 0.07)) * 0.6 + vn(vec2(vWorld.x + vWorld.z, vWorld.y * 1.4) * 0.35 - vec2(uTime * 0.08, 0.0)) * 0.4; float ray = smoothstep(0.5, 0.82, ca);
        col = mix(vec3(0.02, 0.13, 0.3), vec3(0.1, 0.5, 0.66), hgt * hgt) * (0.42 + 0.58 * uDay) + vec3(0.22, 0.46, 0.46) * ray * (0.12 + 0.5 * hgt) * (0.3 + 0.7 * uDay); alpha = 0.95;
      }
      if (uGrid > 0.5 && emis < 0.5) {
        vec2 uv = abs(n.x) > 0.5 ? vWorld.zy : (abs(n.y) > 0.5 ? vWorld.xz : vWorld.xy);
        vec3 bp = floor(vWorld - n * 0.5);
        float hb = hash3(bp); float speck = hash3(vec3(floor(uv * 8.0), bp.y)); float blot = hash3(vec3(floor(uv * 3.0), bp.x + bp.z));
        int matp = int(vMat + 0.5); bool hewn = matp == 32; if (hewn) matp = 3; float soil = (matp == 1 || matp == 2 || matp == 4 || matp == 5 || (matp >= 22 && matp <= 24)) ? 1.0 : 0.0; float blocky = (matp == 7 || matp == 0 || matp >= 9 || soil > 0.5) ? 0.0 : 1.0; if (matp == 3) { float open = smoothstep(0.3, 0.6, sky); blocky *= 1.0 - open; soil = open; } if (hewn) { blocky = 0.0; soil = 1.0; } /* rock under the open sky is land like the rest: no block's worth of paint on it */ // leaves, props, the ground and the town's materials are not blocks: no per-block paint on them
        col *= 1.0 + blocky * (-0.06 + 0.07 * hb + (speck - 0.5) * 0.05 * uQuality + (blot - 0.5) * 0.045); /* quieter: a hint of the block, not grit */
        col *= 1.0 + soil * ((vn(uv * 0.7 + 3.0) - 0.5) * 0.1 + (vn(uv * 2.3 + 8.0) - 0.5) * 0.05); // the ground: a soft drift of light and dark instead
        // broad painted drift: warm and cool patches across the land
        vec2 wp = vWorld.xz * 0.045; vec2 wi = floor(wp), wf = fract(wp); wf = wf * wf * (3.0 - 2.0 * wf);
        float d0 = hash3(vec3(wi, 7.0)), d1 = hash3(vec3(wi + vec2(1.0, 0.0), 7.0)), d2 = hash3(vec3(wi + vec2(0.0, 1.0), 7.0)), d3 = hash3(vec3(wi + vec2(1.0, 1.0), 7.0));
        float drift = mix(mix(d0, d1, wf.x), mix(d2, d3, wf.x), wf.y);
        col *= mix(vec3(1.0), mix(vec3(1.08, 1.03, 0.86), vec3(0.88, 0.98, 1.06), drift), matp == 3 ? 0.3 : 1.0); // rock keeps its own colour: it is not painted warm here and blue there
        vec2 f = fract(uv); float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
        float pd = length(vWorld.xz - uPlayer.xz) + abs(vWorld.y - uPlayer.y) * 0.5; float lw = 0.018; float g = 1.0 - smoothstep(lw, lw * 2.2, e); g *= 1.0 - smoothstep(2.5, 4.5, pd); g *= blocky * (1.0 - smoothstep(0.35, 0.7, sky)); // the lines between blocks show only on rock underground, where the world is cubes; never on the land, on leaves or on anything built
        col *= 1.0 - 0.28 * g;
        float near = 1.0 - smoothstep(30.0, 70.0, dist); int mat = int(vMat + 0.5); if (mat == 32) mat = 3;
        float gw = 0.0; vec3 cg = col; vec3 c0 = col; int mat0 = mat; // how much of the ground here is turf (the mesher sends it in the length of the normal): the land's materials run into one another, they never change along the edge of a block
        bool turf = mat == 1 || (mat >= 22 && mat <= 24); // 22, 23, 24: turf beside sand, earth, snow
        if ((mat >= 1 && mat <= 5) || turf) { float lt = clamp((1.0 - length(vN)) * 2.0, 0.0, 1.0); gw = turf ? 1.0 - lt : lt;
          if (gw > 0.002) { // grass: a carpet of fine blades, with wind rolling over it
            vec2 q = vWorld.xz; float fine = vn(q * 26.0) * 0.6 + vn(q * 61.0 + 3.1) * 0.4; float tuft = vn(q * 7.0 + 9.0);
            vec2 wd = normalize(vec2(0.8, 0.45)); float wave = sin(dot(q, wd) * 0.42 - uTime * 1.6 + vn(q * 0.15) * 4.0) * 0.5 + 0.5; wave *= wave * (0.5 + 0.5 * vn(q * 0.07 + uTime * 0.05));
            if (uGT > 0.5) cg = gpaint(cg, gtex(uTG, q * 0.19), uGM0, 0.45) * (0.95 + 0.1 * fine); else cg *= 0.78 + 0.34 * fine + 0.1 * (tuft - 0.5); /* the painted meadow, in place of the noise that stood for it */
            cg = mix(cg, cg * vec3(1.18, 1.16, 1.0) + vec3(0.035, 0.04, 0.0), wave * 0.42 * uTurf * (1.0 - smoothstep(60.0, 110.0, dist)));
            cg *= mix(mix(0.66, 1.0, smoothstep(12.0, 36.0, dist)), 1.0, 1.0 - uBladeShade); // the ground under standing blades is in their shade
          }
          if (turf) mat = mat == 22 ? 2 : mat == 23 ? 4 : mat == 24 ? 5 : 3; } // what shows through thin turf is whatever lies beside it: rock, or the sand, earth or snow it is running into, so the two sides of that line are painted alike
        if (mat == 2) { // sand: soft wind ripples wandering over it, a fine grain, a glint here and there
          vec2 q = vWorld.xz; float warp = vn(q * 0.3) * 4.0 + vn(q * 1.4 + 2.0) * 1.3;
          float rip = sin(dot(q, vec2(0.93, 0.37)) * 3.4 + warp) * 0.5 + 0.5; rip = smoothstep(0.2, 0.9, rip);
          float grain = vn(q * 40.0) * 0.5 + vn(q * 97.0 + 1.7) * 0.5;
          col *= 1.0 + ((rip - 0.5) * 0.08 + (grain - 0.5) * 0.045) * near;
          col *= 0.96 + 0.08 * vn(q * 0.12);
          { float shd = 1.0 - clamp(lam * sh * 1.6, 0.0, 1.0); col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(0.95, 0.98, 1.1), 0.6 * shd); } // shade on pale sand is cool and grey-blue: it used to come out as red stains
          col += uSunCol * step(0.996, hash3(vec3(floor(q * 20.0), 3.0))) * uSunAmt * 0.1 * near * (0.4 + 0.6 * rip);
        } else if (mat == 3 && gw < 0.998) { // rock: large blotches, thin cracks along a noise contour, a lighter dusting on the tops
          float open = smoothstep(0.3, 0.6, sky);
          float blot2 = vn(uv * 1.3 + 5.0); float c1 = vn(uv * 2.4 + 2.0); float crack = 1.0 - smoothstep(0.0, 0.012, abs(c1 - 0.5)); crack *= smoothstep(0.58, 0.72, vn(uv * 0.33 + 9.0));
          col *= 0.86 + 0.28 * blot2 * (1.0 - 0.65 * open); col *= 1.0 - 0.3 * crack * near * (1.0 - 0.5 * open); col *= 1.0 + 0.06 * n.y;
          float grit = vn(uv * 17.0) ; col *= 0.95 + 0.1 * grit;
          float strata = (1.0 - abs(n.y)) * (sin(vWorld.y * 2.6 + vn(vWorld.xz * 0.4) * 3.0) * 0.5 + 0.5); col *= 1.0 - 0.07 * strata;
          if (open > 0.01) { // rock under the open sky: warm grey, bedded in thin wavy layers that follow the lie of the land, pale lichen on its tops, pits and pebbles
            vec2 q = vWorld.xz; vec3 c2 = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(1.08, 1.0, 0.87), 0.5);
            float bed = sin(vWorld.y * 9.0 + vn(q * 0.45) * 5.0 + vn(q * 1.9) * 1.2) * 0.5 + 0.5; c2 *= 0.95 + 0.085 * bed;
            c2 *= 0.94 + 0.12 * vn(q * 0.55 + 4.0);
            float lich = smoothstep(0.6, 0.74, vn(q * 1.6 + 11.0)) * smoothstep(0.75, 0.95, n.y); c2 = mix(c2, c2 * vec3(1.1, 1.13, 1.02) + vec3(0.03, 0.035, 0.02), lich * 0.55);
            float pit = smoothstep(0.72, 0.8, vn(q * 11.0 + 3.0)); c2 *= 1.0 - 0.14 * pit * (1.0 - smoothstep(12.0, 30.0, dist)) * smoothstep(0.6, 0.85, n.y);
            float sw = smoothstep(0.6, 0.86, dot(vCol.rgb, vec3(0.3, 0.59, 0.11))); // how snowy the ground is here, from its own blended colour: rock running into snow is painted more and more like snow, so no line shows where the blocks change
            col = mix(col, c2, open * (1.0 - sw)); col += vec3(0.13, 0.16, 0.24) * skyL * uDay * (1.0 - lam * sh) * sw * open;
          }
        } else if (mat == 4) { // earth: clods and the odd pale pebble
          float clod = vn(uv * 5.0 + 1.0) * 0.6 + vn(uv * 13.0 + 4.0) * 0.4; col *= 0.82 + 0.34 * clod;
          float peb = step(0.965, hash3(vec3(floor(uv * 9.0), bp.y + 3.0))) * (1.0 - smoothstep(0.2, 0.34, length(fract(uv * 9.0) - 0.5))); col = mix(col, col * 1.5 + 0.08, peb * near); // round pebbles, not square ones
        } else if (mat == 5) { // snow: soft drifts and glitter; in shade it still holds the light of the sky, blue-white, never the grey of stone
          col *= 0.95 + 0.08 * vn(uv * 2.0); col += vec3(0.13, 0.16, 0.24) * skyL * uDay * (1.0 - lam * sh) * smoothstep(0.6, 0.86, dot(vCol.rgb, vec3(0.3, 0.59, 0.11)));
          col += uSunCol * step(0.988, hash3(vec3(floor(uv * 12.0), 5.0))) * (1.0 - smoothstep(0.1, 0.28, length(fract(uv * 12.0) - 0.5))) * uSunAmt * 0.3 * near;
        } else if (mat == 6) { // wood: grain lines running along the boards
          float grain = sin(uv.y * 38.0 + vn(uv * vec2(2.0, 0.4)) * 7.0) * 0.5 + 0.5; col *= 0.93 + 0.1 * smoothstep(0.3, 0.8, grain) * near;
          { float shd = 1.0 - clamp(lam * sh * 1.6, 0.0, 1.0); col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(0.94, 0.97, 1.08), 0.5 * shd); } // shade on boards is cool and quiet: it used to lie on a deck like red stains
        } else if (mat == 7) { // leaves: dapple, leaf-sized light and dark, and an outline broken into leaves instead of the smooth edge of a ball
          col *= 0.9 + 0.2 * vn(vWorld.xz * 2.2 + vWorld.y * 0.7); col *= 0.87 + 0.26 * vn(vec2(vWorld.x * 9.0 + vWorld.y * 5.3, vWorld.z * 9.0 - vWorld.y * 6.1));
          float rim = abs(dot(n, V)); if (rim < 0.45 && dist < 80.0) { float lf = vn(vec2(vWorld.x * 6.0 + vWorld.y * 3.1, vWorld.z * 6.0 - vWorld.y * 4.3)) * 0.6 + vn(vec2(vWorld.z * 11.0 + vWorld.y * 7.0, vWorld.x * 11.0 - vWorld.y * 5.0)) * 0.4; if (lf > 0.3 + rim * 1.4 + smoothstep(45.0, 80.0, dist) * 0.7) discard; }
        } else if (mat == 29) { // the crowns of the Lost World: leaves as long as your arm, each its own green with the dark between them, so the outline is whole leaves and not a hedge; and from underneath the sun comes through them
          vec2 q = vWorld.xz * 1.45 + vWorld.y * vec2(0.55, -0.43); vec2 ci = floor(q), cf = fract(q); float f1 = 9.0, f2 = 9.0, idc = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash3(vec3(ci + g, 21.0)), hash3(vec3(ci + g, 22.0))) * 0.8 + 0.1; float d = length(g + o - cf); if (d < f1) { f2 = f1; f1 = d; idc = hash3(vec3(ci + g, 23.0)); } else if (d < f2) f2 = d; }
          float gap = smoothstep(0.0, 0.2, f2 - f1);
          col *= (1.0 - 0.2 * (1.0 - gap) * (1.0 - smoothstep(14.0, 44.0, dist))) * (0.84 + 0.32 * idc); // the dark between the leaves is only seen close to col *= mix(vec3(1.06, 1.0, 0.8), vec3(0.92, 1.0, 1.1), hash3(vec3(ci, 24.0)) * 0.6 + idc * 0.4); // some leaves yellower, some bluer
          float thru = max(-n.y, 0.0) * uSunAmt * uDay; col += vc * vec3(1.0, 1.08, 0.36) * thru * (0.4 + 0.6 * gap) * (0.25 + 0.75 * idc) * 0.8 * skyL;
          float rim = abs(dot(n, V)); if (rim < 0.5 && dist < 130.0 && (1.0 - gap) * 0.55 + idc * 0.6 > 0.3 + rim * 1.25 + smoothstep(80.0, 130.0, dist) * 0.7) discard;
        } else if (mat == 30) { // the bark of the great trees: furrows running up the trunk, moss and lichen lying on it in patches
          vec2 bu = abs(n.x) > abs(n.z) ? vec2(vWorld.z, vWorld.y) : vec2(vWorld.x, vWorld.y);
          float fur = vn(vec2(bu.x * 6.5, bu.y * 0.5)) * 0.65 + vn(vec2(bu.x * 15.0 + 3.0, bu.y * 1.2)) * 0.35; col *= 0.76 + 0.4 * smoothstep(0.25, 0.75, fur);
          float ms = vn(vWorld.xz * 0.8 + vWorld.y * 0.31) * 0.6 + vn(vec2(bu.x * 2.6, bu.y * 1.9) + 7.0) * 0.4; col = mix(col, col * vec3(0.55, 1.12, 0.5) + vec3(0.0, 0.03, 0.0), smoothstep(0.52, 0.78, ms) * 0.6);
        } else if (mat == 31) { // one leaf as big as a door: a soft mottle on it, and the sun coming through it green from behind
          col *= 0.9 + 0.2 * vn(vec2(vWorld.x * 3.1 + vWorld.y * 1.3, vWorld.z * 3.1 - vWorld.y * 1.1));
          float back = max(dot(-n, uSun), 0.0) * uSunAmt * uDay; if (back > 0.01) col += vc * vec3(0.95, 1.0, 0.4) * back * 0.6 * skyL * shadowAt(vWorld, -n);
        } else if (mat == 9 || mat == 13) { // tiles and slates: rows up the slope, each row offset half a tile, every tile its own shade, a dark seam between
          float along = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x; float rows = mat == 9 ? 3.0 : 4.5, tw = mat == 9 ? 2.0 : 2.6;
          float row = floor(vWorld.y * rows + 0.5); float ry = fract(vWorld.y * rows + 0.5);
          float tc = along * tw + mod(row, 2.0) * 0.5; float ti = floor(tc), tf = fract(tc);
          float seam = smoothstep(0.0, 0.07, tf) * smoothstep(1.0, 0.93, tf) * smoothstep(0.0, 0.1, ry);
          float own = hash3(vec3(ti, row, 2.0));
          col *= (0.72 + 0.28 * seam) * (0.9 + 0.2 * own) * (1.0 + (mat == 9 ? 0.1 : 0.03) * sin(tf * 3.1416)) * (0.92 + 0.08 * smoothstep(0.0, 0.5, ry));
          col *= 0.94 + 0.12 * vn(vec2(along, vWorld.y) * 0.5 + 3.0); // weathering in patches
        } else if (mat == 12) { // thatch: bundles of straw combed down the slope, in ragged rows
          float along = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
          float straw = vn(vec2(along * 42.0, vWorld.y * 5.0)) * 0.6 + vn(vec2(along * 90.0 + 2.0, vWorld.y * 9.0)) * 0.4;
          straw = mix(0.5, straw, 1.0 - smoothstep(5.0, 16.0, dist)); // single straws are for close to: from down the street they are finer than the screen can draw, and the eaves flickered dark and light as you walked
          float row = fract(vWorld.y * 1.8 + vn(vec2(along * 1.5, 1.0)) * 0.3); float lip = smoothstep(0.0, 0.18, row) * (0.85 + 0.15 * smoothstep(0.7, 1.0, row));
          float clump = vn(vec2(along * 0.8, vWorld.y * 1.1) + 3.0); col = mix(col * vec3(0.8, 0.72, 0.62), col * vec3(1.05, 1.0, 0.88), smoothstep(0.25, 0.75, clump)); /* older straw gone brown beside newer gold, in patches big enough to see from the square */
          col *= (0.72 + 0.4 * straw) * (0.62 + 0.38 * lip) * (0.94 + 0.1 * vn(vec2(along, vWorld.y) * 0.4 + 7.0)); /* each row's butt end throws a real shadow on the row below: the roof reads as layers, not a yellow sheet */
        } else if (mat == 10) { // plaster: soft trowel marks, a little grime low down
          col *= 0.95 + 0.07 * vn(uv * 3.0 + 1.0) + 0.03 * vn(uv * 11.0);
        } else if (mat == 14) { // dressed stone: courses half a block tall, each offset half a stone, mortar between, every stone its own shade; flags on the tops
          bool flatTop = abs(n.y) > 0.5; float cy = flatTop ? vWorld.z : vWorld.y * 2.0; float row = floor(cy); float ry = fract(cy);
          float cx = (flatTop ? vWorld.x : (abs(n.x) > 0.5 ? vWorld.z : vWorld.x)) + mod(row, 2.0) * 0.5; float cc = floor(cx); float rx = fract(cx);
          float mortar = min(smoothstep(0.0, 0.06, ry) * smoothstep(1.0, 0.94, ry), smoothstep(0.0, 0.035, rx) * smoothstep(1.0, 0.965, rx));
          float own = hash3(vec3(cc, row, 4.0));
          float darkSt = 1.0 - smoothstep(0.2, 0.36, lum); /* dark stone is pointed with pale mortar, or its courses vanish and a fortress is one black lump */
          col *= mix(mix(0.6, 1.0, mortar), mix(1.7, 1.0, mortar), darkSt) * (0.86 + 0.28 * own) * (0.96 + 0.08 * vn(uv * 9.0)) * (0.95 + 0.1 * vn(uv * 0.6 + 2.0));
        } else if (mat == 25) { // pearlstone: nacre, a sheen that shifts from sea-green to rose as the surface turns away from you, faint growth lines
          float fr = pow(1.0 - max(dot(n, V), 0.0), 2.0); float grow = vn(vec2(vWorld.y * 1.6 + vWorld.x * 0.35, vWorld.z * 0.35 + vWorld.y * 0.2));
          col *= 0.95 + 0.09 * grow; col = mix(col, col * vec3(0.8, 1.02, 1.08) + vec3(0.0, 0.025, 0.045), fr * 0.6); col = mix(col, col * vec3(1.1, 0.93, 1.04), fr * grow * 0.4);
        } else if (mat == 27) { // the floor of Atlantis: six-sided pearl tiles with a thread of sea-green between them, and here and there one that glows and fades
          vec2 q = vWorld.xz * 0.62; vec2 hs = vec2(1.0, 1.7320508); vec2 ha = mod(q, hs) - hs * 0.5, hb = mod(q - hs * 0.5, hs) - hs * 0.5; vec2 hg = dot(ha, ha) < dot(hb, hb) ? ha : hb; vec2 hid = q - hg;
          float edge = 0.5 - max(abs(hg.x), abs(hg.x) * 0.5 + abs(hg.y) * 0.8660254); float seam = 1.0 - smoothstep(0.0, 0.04, edge); float own = hash3(vec3(floor(hid * 2.0 + 0.5), 9.0));
          col *= 0.94 + 0.1 * own; col = mix(col, vec3(0.2, 0.55, 0.62) * (0.5 + 0.5 * lum), seam * 0.55);
          float lit = step(0.9, own) * (0.5 + 0.5 * sin(uTime * 1.1 + own * 60.0)); col += vec3(0.1, 0.45, 0.55) * (seam * 0.22 + lit * 0.3 * smoothstep(0.02, 0.12, edge));
        } else if (mat == 21) { // chimney smoke: a pale plume eaten away by holes that drift up it and open wider toward the top (how far up comes in the vertex colour)
          float tt = vCol.r; float sn = vn(vec2(vWorld.x * 2.3 + vWorld.z * 1.9, vWorld.y * 1.5 - uTime * 0.8)) * 0.6 + vn(vec2(vWorld.x * 5.1 - vWorld.z * 4.3, vWorld.y * 3.0 - uTime * 1.4)) * 0.4;
          if (sn < 0.2 + tt * 0.62) discard; col = mix(vec3(0.7, 0.7, 0.74), vec3(0.96, 0.96, 0.98), sn);
        } else if (mat == 20) { // Halo's walls: dressed sandstone in long courses, a darker foot, and every fourth course a frieze of glazed tiles, teal diamonds on ochre
          if (abs(n.y) < 0.5) { float hu = abs(n.x) > 0.5 ? vWorld.z : vWorld.x; float cy = vWorld.y * 3.0; float row = floor(cy), ry = fract(cy); float cx = hu * 1.34 + mod(row, 2.0) * 0.5; float cc = floor(cx), rx = fract(cx);
            float mortar = min(smoothstep(0.0, 0.1, ry) * smoothstep(1.0, 0.9, ry), smoothstep(0.0, 0.035, rx) * smoothstep(1.0, 0.965, rx)); float own = hash3(vec3(cc, row, 5.0));
            vec3 st = col * (0.86 + 0.24 * own) * (0.95 + 0.1 * vn(vec2(hu, vWorld.y) * 7.0)); col = mix(col * 0.62, st, mortar);
            float by = floor(vWorld.y); if (mod(by, 4.0) > 2.5) { float v = fract(vWorld.y); if (v > 0.3 && v < 0.82) { float fu = fract(hu * 2.0), fv = (v - 0.3) / 0.52; float dm = abs(fu - 0.5) + abs(fv - 0.5) * 0.9; vec3 tile = dm < 0.34 ? vec3(0.12, 0.55, 0.58) : dm < 0.42 ? vec3(0.95, 0.9, 0.78) : vec3(0.78, 0.5, 0.2); float edge = smoothstep(0.0, 0.06, min(v - 0.3, 0.82 - v)); col = mix(col * 0.55, tile * (0.75 + 0.35 * lum), edge); } }
          }
        } else if (mat == 19) { // a timber frame over limewash: a post at every panel's edge, a rail every other course, and in the panels braces one way or the other, crosses, a stud, a little chevron, or nothing
          if (abs(n.y) < 0.5) { float hu = abs(n.x) > 0.5 ? vWorld.z : vWorld.x; float cu = floor(hu), cv = floor(vWorld.y); float u = fract(hu), v = fract(vWorld.y);
            float pk = hash3(vec3(cu, cv, abs(n.x) > 0.5 ? 3.0 : 8.0)); float w = 0.075; float beam = 0.0;
            beam = max(beam, step(u, w) + step(1.0 - w * 0.4, u)); if (mod(cv, 2.0) < 0.5) beam = max(beam, step(1.0 - w * 1.5, v)); else beam = max(beam, step(v, w * 0.5));
            float d1 = abs(u - v) * 0.7071, d2 = abs(u - (1.0 - v)) * 0.7071;
            if (pk < 0.2) beam = max(beam, step(d1, w * 0.62)); else if (pk < 0.4) beam = max(beam, step(d2, w * 0.62)); else if (pk < 0.52) beam = max(beam, step(min(d1, d2), w * 0.55));
            else if (pk < 0.66) beam = max(beam, step(abs(u - 0.53), w * 0.55)); else if (pk < 0.76) beam = max(beam, step(abs(v - 0.25 - abs(u - 0.53) * 0.9), w * 0.6));
            beam = clamp(beam, 0.0, 1.0);
            float grain = vn(vec2(hu * 2.0 + vWorld.y * 9.0, vWorld.y * 2.0 + hu * 9.0)); vec3 wood = vec3(0.2, 0.135, 0.09) * (0.8 + 0.5 * grain);
            vec3 lime = col * (0.95 + 0.08 * vn(vec2(hu, vWorld.y) * 4.0)) * (1.0 - 0.1 * smoothstep(0.0, 0.03, w + 0.03 - u)); // a little dirt in the lee of each post
            col = mix(lime, wood, beam);
          }
        } else if (mat == 18) { // falling water: white streaks running down a pale sheet
          float ax = vWorld.x * 3.1 + vWorld.z * 2.7; float st = vn(vec2(ax, vWorld.y * 0.7 + uTime * 2.6)) * 0.6 + vn(vec2(ax * 2.3, vWorld.y * 1.6 + uTime * 4.1)) * 0.4;
          col = mix(vec3(0.5, 0.74, 0.95), vec3(1.0), smoothstep(0.42, 0.74, st)) * (0.72 + 0.4 * lum);
        } else if (mat == 17) { // brick: four courses to the block, each brick half a block long, pale mortar, every brick fired a little differently
          bool flatTop = abs(n.y) > 0.5; float cy = (flatTop ? vWorld.z : vWorld.y) * 4.0; float row = floor(cy); float ry = fract(cy);
          float cx = (flatTop ? vWorld.x : (abs(n.x) > 0.5 ? vWorld.z : vWorld.x)) * 2.0 + mod(row, 2.0) * 0.5; float cc = floor(cx); float rx = fract(cx);
          float mortar = min(smoothstep(0.0, 0.14, ry) * smoothstep(1.0, 0.86, ry), smoothstep(0.0, 0.05, rx) * smoothstep(1.0, 0.95, rx));
          float own = hash3(vec3(cc, row, 7.0)); vec3 bc = col * (0.8 + 0.36 * own) * mix(vec3(1.0), vec3(1.12, 0.9, 0.8), step(0.8, own));
          col = mix(vec3(0.8, 0.74, 0.63) * (lum * 0.6 + 0.62), bc, mortar) * (0.95 + 0.1 * vn(uv * 9.0));
        } else if (mat == 11) { // cobbles: rounded stones packed in a bed of dark mortar
          vec2 q = uv * 3.2; vec2 ci = floor(q), cf = fract(q); float f1 = 9.0, f2 = 9.0, idc = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash3(vec3(ci + g, 1.0)), hash3(vec3(ci + g, 2.0))) * 0.7 + 0.15; float d = length(g + o - cf); if (d < f1) { f2 = f1; f1 = d; idc = hash3(vec3(ci + g, 3.0)); } else if (d < f2) f2 = d; }
          float mortar = smoothstep(0.0, 0.16, f2 - f1); float dome = 1.0 - f1 * 0.35;
          vec3 stone = col * mix(vec3(0.9, 0.86, 0.8), vec3(1.14, 1.05, 0.9), idc) * (0.88 + 0.24 * idc) * dome; /* sandstone and grey together, every stone its own */
          vec3 bed = mix(col * 0.66, vec3(0.3, 0.4, 0.17) * (0.8 + 0.4 * uDay), 0.6 * smoothstep(0.42, 0.7, vn(uv * 0.55 + 9.0)) * uGrade); /* grass and moss have taken the joints in patches */
          col = mix(bed, stone, mortar) * (0.94 + 0.1 * vn(uv * 0.3 + 5.0));
        }
        if (uGT > 0.5 && mat == mat0) { /* painted sand, rock and earth over the land's own colour (not where thin turf shows another material through: that is painted by the turf) */
          if (mat == 2) col = mix(col, gpaint(c0, gtex(uTS, vWorld.xz * 0.17), uGM1, 0.5), 0.85);
          else if (mat == 3) col = mix(col, gpaint(c0, gtex(uTR, uv * 0.21), uGM2, 0.55), 0.9);
          else if (mat == 4) col = mix(col, gpaint(c0, gtex(uTE, uv * 0.2), uGM3, 0.5), 0.85); }
        if (gw > 0.002) col = mix(col, cg, gw);
      }
    }
    if (uMist.y > 0.001) { float mn = 0.6 + 0.4 * vn(vWorld.xz * 0.05 + vec2(uTime * 0.025, uTime * 0.014)); col = mix(col, vec3(0.8, 0.89, 0.85) * uMist.w, mistAt(vWorld, dist) * mn); } // mist lying on the ground of the Lost World, drifting
    // haze: blue with distance, warm toward the sun
    float f = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
    float toward = pow(max(dot(-V, uSun), 0.0), 6.0) * uSunAmt;
    vec3 haze = mix(hazeOf(-V, f), uSunCol, toward * 0.45); // far things fade into the sky behind them, whatever its colour up there
    if (uFogSky > 0.5 && f > 0.9 && V.y < -0.012 && sky > 0.3) { /* something far off and above the horizon that the haze has all but taken: let the real sky show through it, speckle by speckle, instead of painting it the sky's colour. The painted colour knew nothing of clouds or dust, so a far bridge or cliff stood out as a pale stripe across the sky */ if (f > 0.9 + 0.1 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)) discard; }
    if (uFogSky > 0.5) haze *= 1.0 - 0.93 * (1.0 - smoothstep(0.02, 0.3, sky)) * (1.0 - emis); // but not what no daylight reaches: the mouth of a cave stays dark from far off. It used to pale into a window on the sky
    { int ms = int(vMat + 0.5); bool tf = ms == 1 || (ms >= 22 && ms <= 24); if (uSeason != 1.0 && (ms == 7 || tf)) { float lk = ms == 7 ? 1.0 - smoothstep(0.5, 0.62, vCol.b / max(vCol.g, 0.01)) : 0.0; /* needles keep their green the year round: they are told from leaves by the blue in them */
        if (ms == 7) { if (lk > 0.5) { if (uSeason > 2.5 && vn(vec2(vWorld.x * 7.0 + vWorld.y * 5.0, vWorld.z * 7.0 - vWorld.y * 4.0)) > 0.4) discard; col = seasonCol(col, uSeason, 1.0, vWorld.xz); } }
        else if (col.g > col.r && col.g > col.b) col = seasonCol(col, uSeason, 0.0, vWorld.xz); } } /* only where the turf is showing green, not its earth sides */
    if (uNight > 0.01 || uClue > 0.5) { /* v186, THE NIGHT GLOW (Dude, 13 Dec 2026, after the hidden world in the dragon film: the sea lights up where you move, and the sand where you walk). The Thread in the water
        and the sand: a ring of light runs out from anything that moves in the water, and every footprint in the sand lights and fades. Only by night. */
      bool wtr = uWave > 0.5 && uWave < 1.5; int mg = int(vMat + 0.5); float g = 0.0, gd = 0.0;
      if (wtr || mg == 2) { for (int i = 0; i < 16; i++) { vec4 P = uGlowPts[i]; if (P.w < -0.5) continue; float d = distance(vWorld.xz, P.xy);
        float clue = P.w > 1.5 ? 1.0 : 0.0; float kd = P.w - clue * 2.0; float gi = 0.0; /* kinds 2 and 3 are Veilwisp's: a ring or a print that shows a little even by day */
        if (wtr && kd < 0.5) { float r = P.z * 1.9; gi = exp(-pow((d - r) * 2.4, 2.0)) * max(0.0, 1.0 - P.z / 2.6) + exp(-d * d * 2.5) * max(0.0, 1.0 - P.z / 0.9) * 0.7; }
        if (!wtr && kd > 0.5) gi = exp(-d * d * 6.0) * max(0.0, 1.0 - P.z / 4.5) * (0.6 + 0.4 * step(0.4, hash3(floor(vec3(vWorld.xz * 9.0, 1.0)))));
        g += gi * (1.0 - clue); gd += gi * clue; } }
      if (wtr) g += step(0.994, hash3(floor(vec3(vWorld.xz * 4.0, floor(uTime * 1.5 + vWorld.x * 0.1))))) * 0.6; /* a few specks of plankton wink on their own */
      vec3 gcol = wtr ? vec3(0.12, 0.8, 1.0) : vec3(0.3, 1.0, 0.85); float gg = min(g, 1.6) * uNight + min(gd, 1.6) * max(uNight, 0.4); col = mix(col, gcol, min(gg * 0.6, 0.85)) + gcol * gg * 1.1; }
    col = mix(col * uTint, haze, f);
    gl_FragColor = vec4(tonemap(col), alpha);
  }`;
  // ---- entities: smooth normals, ten bones, a soft cel ramp with rim light; a second pass draws a thin dark outline (inverted hull) ----
  const EVS = `
  attribute vec3 aPos; attribute vec4 aCol; attribute vec3 aNorm; attribute float aBone; attribute vec2 aUV; attribute vec2 aBone2;
  uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; uniform mat4 uModel; uniform mat4 uBones[14]; uniform float uOutline; uniform vec4 uSway; uniform float uTime; uniform vec3 uCamV; uniform float uZPush;
  varying vec4 vCol; varying vec3 vWorld; varying vec3 vNorm; varying vec3 vLocal; varying vec2 vUV;
  void main(){
    int b = int(aBone + 0.5);
    mat4 B = uBones[b]; if (aBone2.y > 0.001) { int b2 = int(aBone2.x + 0.5); B = B * (1.0 - aBone2.y) + uBones[b2] * aBone2.y; } /* a model from a file: each vertex follows two bones, blended, so elbows and knees bend instead of folding */
    mat4 M = uModel * B; vUV = aUV;
    vec3 p = aPos;
    if (uSway.x > 0.0 && uSway.w < -50.0) { float y0 = -uSway.w - 100.0; float w = clamp((aPos.y - y0) / 0.7, 0.0, 1.0); p.x += sin(aPos.y * uSway.y - uSway.z) * uSway.x * w; } /* v276: a reared serpent sways up its neck (Dude: Basavex should slither) */
    else if (uSway.x > 0.0) { float w = clamp((uSway.w - aPos.z) / max(uSway.w * 1.6 + 0.6, 0.6), 0.0, 1.0); p.x += sin(aPos.z * uSway.y + uSway.z) * uSway.x * w * w; }
    vec3 n = normalize(mat3(M) * aNorm); float ink = clamp(length(aNorm), 0.25, 1.0); /* v217: the normal's length carries how heavy this part's ink is: a small hard piece (a beak, a claw, a tooth, a spear) gets a finer line than a body, the way a drawn sprite does (Dude, 13 Dec) */
    vec4 w = M * vec4(p, 1.0);
    if (uOutline > 0.0) { w.xyz += n * uOutline * ink; w.xyz += normalize(w.xyz - uCamV) * uOutline * 2.6; } /* v200: the ink line is pushed back from the eye, so it shows where one part stands in front of another or against the sky, but not where a part grows out of the body (Dude, 13 Dec: the sprites have no line where a tail or arm joins) */
    vWorld = w.xyz; vNorm = n; vCol = aCol; vLocal = aPos; if (aCol.a > 0.99) { /* anything that glows (embers, lamps, flames) breathes and flickers, each little part to its own beat */ float fk = dot(floor(aPos * 5.0), vec3(3.1, 5.7, 2.3)); vCol.rgb *= 0.84 + 0.13 * sin(uTime * 5.1 + fk) + 0.08 * sin(uTime * 12.7 + fk * 1.7 + aPos.y * 8.0); }
    gl_Position = uPVR * vec4((w.xyz - uCamHi) - uCamLo, 1.0); /* v364: worked from the camera (see VS) */
    if (uZPush != 0.0 && uOutline <= 0.0 && dot(n, uCamV - w.xyz) < 0.0) gl_Position.z += uZPush * gl_Position.w; /* v343: the same rule as the world's (see VS): of two faces in one place, a wing's two sides, a sail, a cloak, the one turned towards you is seen */
  }`;
  const EFS = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  ${TONE}
  /*SHADOW*/
  varying vec4 vCol; varying vec3 vWorld; varying vec3 vNorm; varying vec3 vLocal; varying vec2 vUV; uniform sampler2D uTex; uniform float uUseTex;
  uniform vec3 uCam; uniform float uDay; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform float uAmbient; uniform float uFogSky; uniform float uCoreGlow; uniform vec4 uMist;
  uniform vec3 uLights[8]; uniform float uLightR[8]; uniform float uAlpha; uniform vec3 uTint; uniform float uSkyMul;
  uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uZenith; uniform float uSunAmt; uniform float uOutline; uniform float uFlash; uniform vec2 uBond; uniform float uFairy; uniform vec4 uKinGlow; uniform float uNight; uniform float uMatte;
  ${MIST_GLSL}
  float hash3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  
#define RK uFogSky
  ${RANGES}vec3 skyFog(vec3 d){ float h = d.y; vec3 c = mix(uFog, uZenith, pow(clamp(h, 0.0, 1.0), 0.55)); if (h < 0.0) c = mix(uFog, uFog * 0.82, clamp(-h * 4.0, 0.0, 1.0)); c = farRanges(d, c, uFog, uZenith); return mix(uFog, c, min(uFogSky, 1.0)); } vec3 hazeOf(vec3 d, float f){ vec3 c = mix(uFog, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55)); return mix(c, skyFog(d), smoothstep(0.92, 1.0, f)); } /* what fogged ground fades to: plain sky colour, so thick fog never paints the far mountains or the horizon line onto a cliff right in front of you; only the very far edge takes on the sky behind it */
  void main(){
    vec3 toCam = uCam - vWorld; float dist = length(toCam); vec3 V = toCam / max(dist, 0.0001);
    float f = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
    vec3 base = vCol.rgb; if (uUseTex > 0.5 && vUV.x > -0.5) base *= texture2D(uTex, vUV).rgb; /* a model from a file carries its painted texture; the part with none keeps its own colour */
    if (uOutline > 0.0) { vec3 oc = base; float ol = dot(oc, vec3(0.3, 0.59, 0.11)); oc = clamp(mix(vec3(ol), oc, 1.5), 0.0, 1.0) * 0.26 + vec3(0.02, 0.015, 0.035); /* the line is the surface's own colour, deepened: ink, not black wire */ gl_FragColor = vec4(tonemap(mix(oc, skyFog(-V), f)), uAlpha); return; }
    vec3 n = normalize(vNorm); if (dot(n, V) < -0.15) n = -n;
    float sky = vCol.a; float emis = step(0.999, sky); float skyL = sky * uSkyMul;
    if (uFairy > 0.001 && emis > 0.5 && min(base.r, min(base.g, base.b)) < 0.85) { /* Frayling: every lit stitch is a bulb on a string of lights, each on its own beat, stepping through five colours and blinking as it changes */ vec3 cell = floor(vLocal * 15.0 / uFairy); /* uFairy is the model's scale, so a bulb is the same share of the body at any size */ float ph = hash3(cell + 7.0); float tt = uBond.y * 1.6 + ph * 5.0; float idx = mod(floor(tt) + floor(ph * 5.0), 5.0); vec3 lc = idx < 0.5 ? vec3(1.0, 0.14, 0.2) : idx < 1.5 ? vec3(0.15, 1.0, 0.35) : idx < 2.5 ? vec3(1.0, 0.8, 0.12) : idx < 3.5 ? vec3(0.15, 0.55, 1.0) : vec3(1.0, 0.25, 0.9); base = lc * (0.55 + 0.45 * step(0.18, fract(tt))); }
    float torch = 0.0, torchC = 0.0; /* v350: a lamp throws its own colour. A Moonglow bulb is lime, and it threw firelight: the white Glide stood salmon pink at its platform. A light whose reach is given below nought is a cold one */
    for (int i = 0; i < 8; i++) { float d = distance(vWorld, uLights[i]); float tq = clamp(1.0 - d / max(abs(uLightR[i]), 0.001), 0.0, 1.0); if (uLightR[i] < 0.0) torchC = max(torchC, tq); else torch = max(torch, tq); }
    torch = torch * torch * (3.0 - 2.0 * torch); torchC = torchC * torchC * (3.0 - 2.0 * torchC); float torchW = torch; torch = max(torch, torchC);
    float lam = max(dot(n, uSun), 0.0) * uSunAmt;
    float hl = (dot(n, uSun) * 0.5 + 0.5) * uSunAmt; // half-lambert: the shadow side still turns toward the light, the way toon shading does
    float ramp = smoothstep(0.4, 0.5, hl) * 0.8 + smoothstep(0.74, 0.92, hl) * 0.2; /* one clean shadow edge, then a soft lift toward the light */
    ramp = mix(ramp, smoothstep(0.08, 0.92, hl), uMatte); /* v209: a Kin is dry clay (Dude, 13 Dec): the light rolls off it softly instead of switching at one edge */
    float sh = shadowAt(vWorld, n); ramp *= mix(0.25, 1.0, sh);
    vec3 amb = vec3(0.94, 0.95, 1.0) * (0.42 + 0.24 * uDay) * (0.84 + 0.2 * n.y); /* was (0.86, 0.9, 1.02): with the cool shade below it turned every pale Kin lilac on its shadow side */
    amb *= 1.0 + 0.26 * uGrade;
    vec3 light = skyL * (amb * (0.88 + 0.12 * sh) + uSunCol * ramp * (0.78 - 0.08 * uGrade) * uDay);
    light = max(light, vec3(uAmbient)); light = max(light, vec3(1.0, 0.78, 0.52) * torchW * 0.95); light = max(light, vec3(0.74, 1.0, 0.8) * torchC * 0.95);
    if (vWorld.y < 14.5 && uCoreGlow > 0.5) { float up = clamp((vWorld.y - 3.5) / 9.0, 0.0, 1.0); light = max(light, vec3(1.0, 0.42, 0.1) * (1.0 - up * 0.75) * (0.55 - 0.45 * n.y) * 1.1 + vec3(0.6, 0.16, 0.05) * 0.45); }
    light = mix(light, vec3(1.0), emis);
    vec3 vc = base; float lum = dot(vc, vec3(0.3, 0.59, 0.11)); vc = clamp(mix(vec3(lum), vc, 1.14), 0.0, 1.0);
    float lit = clamp(ramp * (0.4 + 0.6 * sh), 0.0, 1.0);
    vec3 shadeC = clamp(mix(vec3(lum), vc, 1.1), 0.0, 1.0) * vec3(0.95, 0.93, 1.0); /* shadows keep their colour and lean cool, the way painted cels do */
    vec3 col = mix(shadeC, vc, max(lit, emis)) * light;
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.5) * (0.16 + 0.16 * (1.0 - lam)) * skyL * (0.35 + 0.65 * uDay) * (1.0 - emis) * (1.0 - 0.55 * uMatte);
    col += (uZenith * 0.5 + vc * 0.5 + vec3(0.1)) * rim;
    vec3 H = normalize(uSun + V); float spec = smoothstep(0.55, 0.75, pow(max(dot(n, H), 0.0), 48.0)) * uSunAmt * uDay * 0.1 * skyL * (1.0 - emis) * sh * (1.0 - uMatte); /* clay has no shine */ col += (vc * 0.5 + uSunCol * 0.5) * spec;
    if (uKinGlow.w > 0.5 && uNight > 0.01) { /* v186: every Kin carries the Thread, and by night it shows: markings you would never guess at by day, in its element's colour. Four kinds of
        pattern (stripes, spots, rings, veins), chosen by species; the egg's Kin wear veins that run through every colour */ vec3 q = vLocal; float k = uKinGlow.w, m = 0.0;
      if (k < 1.5) m = smoothstep(0.1, 0.02, abs(fract(q.z * 4.2 + sin(q.y * 9.0 + q.x * 4.0) * 0.28) - 0.5) - 0.34);
      else if (k < 2.5) { vec3 fp = fract(q * 7.0) - 0.5; m = step(0.6, hash3(floor(q * 7.0))) * smoothstep(0.34, 0.16, length(fp)); }
      else if (k < 3.5) m = smoothstep(0.1, 0.02, abs(fract(length(q.xz) * 6.5 - q.y * 2.5) - 0.5) - 0.36);
      else if (k < 5.5) m = smoothstep(0.16, 0.02, abs(sin(q.x * 11.0 + sin(q.z * 7.0 + q.y * 5.0) * 2.4)));
      else m = 0.55 + 0.45 * smoothstep(0.2, 0.02, abs(sin(q.x * 9.0 + sin(q.z * 6.0 + q.y * 4.0) * 2.0))); /* v187 Veilwisp: lit all over, brighter along its veins */
      vec3 gc = uKinGlow.rgb; if (k > 4.5 && k < 5.5) gc = 0.55 + 0.45 * cos(6.283 * (uBond.y * 0.12 + q.y * 0.7 + vec3(0.0, 0.33, 0.67)));
      float pulse = 0.72 + 0.28 * sin(uBond.y * 2.1 + dot(q, vec3(3.0, 2.0, 1.0)));
      float gm = m * uNight * pulse * (1.0 - emis); col = mix(col, gc * 1.2, gm * 0.75) + gc * gm * 0.9; }
    col = mix(col, vec3(1.0, 0.95, 0.9), uFlash);
    if (uBond.x > 0.5) { float bb = fract(dot(vLocal, vec3(0.45, 0.9, 0.3)) - uBond.y * 0.18); vec3 coat = mix(vec3(1.0, 0.8, 0.34), vec3(1.0, 0.56, 0.74), smoothstep(0.3, 0.6, bb)); coat = mix(coat, vec3(0.5, 0.92, 1.0), smoothstep(0.65, 0.92, bb)); float fr = pow(1.0 - max(dot(n, V), 0.0), 2.2); float band = smoothstep(0.06, 0.0, abs(fract(dot(vLocal, vec3(0.3, 1.0, 0.2)) - uBond.y * 0.4) - 0.5)); /* the bond shine: a coat of gold that runs to rose and sea-green, brightest at the edges, with a band of light climbing it */
      col = mix(col, coat * max(light, vec3(0.55)) * (0.85 + 0.7 * fr), 0.38 + 0.3 * fr) + vec3(1.0, 0.95, 0.8) * band * 0.35; }
    float toward = pow(max(dot(-V, uSun), 0.0), 6.0) * uSunAmt;
    if (uMist.y > 0.001) col = mix(col, vec3(0.8, 0.89, 0.85) * uMist.w, mistAt(vWorld, dist) * 0.8);
    if (uFogSky > 0.5 && f > 0.9 && V.y < -0.012 && uAlpha > 0.99) { /* something far off and above the horizon that the haze has all but taken: let the real sky show through it, speckle by speckle, instead of painting it the sky's colour. The painted colour knew nothing of clouds or dust, so a far bridge or cliff stood out as a pale stripe across the sky */ if (f > 0.9 + 0.1 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)) discard; }
    vec3 haze = mix(hazeOf(-V, f), uSunCol, toward * 0.45); // far things fade into the sky behind them, whatever its colour up there
    col = mix(col * uTint, haze, f);
    gl_FragColor = vec4(tonemap(col), uAlpha);
  }`;
  // ---- sun shadows (WebGL2): a depth map rendered from the sun over the ground round the player, sampled with hardware 2x2 PCF ----
  const SHADOW_GLSL = (on) => on ? `
  uniform highp sampler2DShadow uShadow; uniform mat4 uLightPV; uniform float uShadowOn; uniform vec2 uShadowTexel;
  float shadowAt(vec3 wp, vec3 n){
    if (uShadowOn < 0.5) return 1.0;
    vec4 lp = uLightPV * vec4(wp + n * 0.05, 1.0); vec3 sc = lp.xyz / lp.w * 0.5 + 0.5;
    if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
    float z = sc.z - 0.0009;
    vec2 o = uShadowTexel * 1.7; // five taps spread wide, each already blended over four texels by the sampler: a shadow's edge is a soft band, not a ruled line
    float s = texture(uShadow, vec3(sc.xy, z)) * 2.0 + texture(uShadow, vec3(sc.xy + vec2(o.x, o.y), z)) + texture(uShadow, vec3(sc.xy + vec2(-o.x, o.y), z)) + texture(uShadow, vec3(sc.xy + vec2(o.x, -o.y), z)) + texture(uShadow, vec3(sc.xy - o, z));
    s /= 6.0;
    vec2 e = abs(sc.xy - 0.5) * 2.0; float edge = 1.0 - smoothstep(0.78, 1.0, max(e.x, e.y));
    return mix(1.0, s, edge * uShadowOn);
  }` : `float shadowAt(vec3 wp, vec3 n){ return 1.0; }`;
  const SH_VS_C = `attribute vec3 aPos; attribute float aMat; uniform mat4 uLightPV; uniform mat4 uModel; void main(){ gl_Position = uLightPV * uModel * vec4(aPos, 1.0); if (aMat > 20.5 && aMat < 21.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`; // smoke casts no shadow
  const SH_VS_E = `attribute vec3 aPos; attribute float aBone; uniform mat4 uLightPV; uniform mat4 uModel; uniform mat4 uBones[14]; void main(){ int b = int(aBone + 0.5); gl_Position = uLightPV * uModel * uBones[b] * vec4(aPos, 1.0); }`;
  const SH_FS = `precision mediump float; void main(){ }`;
  let shProgC = null, shProgE = null, shFB = null, shTex = null, shSize = 0; const shlocC = {}, shlocE = {}; let lightPV = U.m4identity(); let shadowReady = false;
  function isGL2() { return typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext; }
  function initShadows() {
    if (!isGL2()) return;
    try {
      shProgC = compile(SH_VS_C, SH_FS); shlocC.aPos = gl.getAttribLocation(shProgC, 'aPos'); shlocC.aMat = gl.getAttribLocation(shProgC, 'aMat'); shlocC.uLightPV = gl.getUniformLocation(shProgC, 'uLightPV'); shlocC.uModel = gl.getUniformLocation(shProgC, 'uModel');
      shProgE = compile(SH_VS_E, SH_FS); shlocE.aPos = gl.getAttribLocation(shProgE, 'aPos'); shlocE.aBone = gl.getAttribLocation(shProgE, 'aBone'); shlocE.uLightPV = gl.getUniformLocation(shProgE, 'uLightPV'); shlocE.uModel = gl.getUniformLocation(shProgE, 'uModel'); shlocE.uBones = gl.getUniformLocation(shProgE, 'uBones');
      shSize = isMobile ? 1024 : 2048;
      shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shSize, shSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      shFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { console.warn('shadows off: framebuffer incomplete'); shProgC = null; return; }
      shadowReady = true; if (state.shadows == null) state.shadows = true;
    } catch (e) { console.warn('shadows off:', e.message); shProgC = null; }
  }
  const m4lookAt = (eye, c, up) => { let fx = c[0] - eye[0], fy = c[1] - eye[1], fz = c[2] - eye[2]; let l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; let rx = fy * up[2] - fz * up[1], ry = fz * up[0] - fx * up[2], rz = fx * up[1] - fy * up[0]; l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l; const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx; const m = new Float32Array(16); m[0] = rx; m[4] = ry; m[8] = rz; m[1] = ux; m[5] = uy; m[9] = uz; m[2] = -fx; m[6] = -fy; m[10] = -fz; m[12] = -(rx * eye[0] + ry * eye[1] + rz * eye[2]); m[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]); m[14] = (fx * eye[0] + fy * eye[1] + fz * eye[2]); m[15] = 1; return m; };
  const m4ortho = (l, r, b, t, n, f) => { const m = new Float32Array(16); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1; return m; };
  // the shadow pass: everything solid near the player, seen from the sun
  let shFrame = 1;
  function renderShadows(world, player, cam, entities, visible) {
    const on = shadowReady && state.shadows !== false && state.skyPass && state.sunAmt > 0.02 && state.sun[1] > 0.04;
    state.shadowOn = on ? Math.min(1, (state.sun[1] - 0.04) / 0.12) * state.sunAmt : 0;
    if (!on) return;
    // on a phone the sun's view is redrawn every third frame: the map keeps its own matrix, so a skipped frame only means shadows a frame old
    if (isMobile && lightPV && (shFrame = (shFrame + 1) % 3) !== 0) return; // every third frame: the sun moves slowly, and you hardly see a shadow two frames old
    const E = isMobile ? 30 : 44; const sun = state.sun;
    const f = U.forwardVec(cam.yaw, 0); let cx = player.x + f[0] * E * 0.3, cy = player.y, cz = player.z + f[2] * E * 0.3;
    const up = Math.abs(sun[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    // under the dome of Atlantis the sun's view starts just over the glass: a sky island a hundred blocks up, over forty of sea, throws no shadow on the city
    const AT = state.inAtl ? world.atlantis : null, D = AT ? Math.max(12, (AT.y + 26 - cy) / Math.max(0.3, sun[1])) : 120;
    let view = m4lookAt([cx + sun[0] * D, cy + sun[1] * D, cz + sun[2] * D], [cx, cy, cz], up);
    // snap the centre to the shadow texel grid so the shadows do not swim when the camera turns
    const texel = 2 * E / shSize; const vx = view[0] * cx + view[4] * cy + view[8] * cz + view[12], vy = view[1] * cx + view[5] * cy + view[9] * cz + view[13];
    const dx = Math.round(vx / texel) * texel - vx, dy = Math.round(vy / texel) * texel - vy;
    cx += view[0] * dx + view[1] * dy; cy += view[4] * dx + view[5] * dy; cz += view[8] * dx + view[9] * dy;
    view = m4lookAt([cx + sun[0] * D, cy + sun[1] * D, cz + sun[2] * D], [cx, cy, cz], up);
    lightPV = U.m4mul(m4ortho(-E, E, -E, E, 1, 260), view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.viewport(0, 0, shSize, shSize); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2.0);
    gl.useProgram(shProgC); gl.uniformMatrix4fv(shlocC.uLightPV, false, lightPV);
    const ident = U.m4identity(); const R2 = (E + 14) * (E + 14);
    for (const c of world.chunks.values()) { if (!c.mesh || !c.mesh.op) continue; const mx = c.cx * CH + 8, mz = c.cz * CH + 8; if ((mx - cx) ** 2 + (mz - cz) ** 2 > R2) continue; ident[12] = c.cx * CH; ident[14] = c.cz * CH; gl.uniformMatrix4fv(shlocC.uModel, false, ident); gl.bindBuffer(gl.ARRAY_BUFFER, c.mesh.op.vbo); gl.enableVertexAttribArray(shlocC.aPos); gl.vertexAttribPointer(shlocC.aPos, 3, gl.FLOAT, false, 0, 0); if (shlocC.aMat >= 0) { if (c.mesh.op.mbo) { gl.bindBuffer(gl.ARRAY_BUFFER, c.mesh.op.mbo); gl.enableVertexAttribArray(shlocC.aMat); gl.vertexAttribPointer(shlocC.aMat, 1, gl.UNSIGNED_BYTE, false, 0, 0); } else { gl.disableVertexAttribArray(shlocC.aMat); gl.vertexAttrib1f(shlocC.aMat, 0); } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.mesh.op.ibo); gl.drawElements(gl.TRIANGLES, c.mesh.op.count, gl.UNSIGNED_INT, 0); }
    if (shlocC.aMat >= 0) gl.disableVertexAttribArray(shlocC.aMat);
    gl.useProgram(shProgE); gl.uniformMatrix4fv(shlocE.uLightPV, false, lightPV); const now = animNow();
    for (const e of entities) { const em = meshOf(e); if (!em || !em.count || e.isFx || e.noShadow) continue; if ((e.x - cx) ** 2 + (e.z - cz) ** 2 > R2) continue;
      gl.uniformMatrix4fv(shlocE.uModel, false, e.M || U.m4model(e.x, e.y + (e.hover || 0), e.z, e.glb && e.glb.ry != null ? e.glb.ry : e.yaw, e.scale || 1)); /* a figure in a model from a file turns smoothly (glb.js keeps ry) */
      const pose = poseOf(e, now); gl.uniformMatrix4fv(shlocE.uBones, false, pose ? pose.mats : IDENT_BONES);
      gl.bindBuffer(gl.ARRAY_BUFFER, em.vbo); gl.enableVertexAttribArray(shlocE.aPos); gl.vertexAttribPointer(shlocE.aPos, 3, gl.FLOAT, false, 0, 0);
      if (em.bbo) { gl.bindBuffer(gl.ARRAY_BUFFER, em.bbo); gl.enableVertexAttribArray(shlocE.aBone); gl.vertexAttribPointer(shlocE.aBone, 1, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(shlocE.aBone); gl.vertexAttrib1f(shlocE.aBone, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, em.ibo); gl.drawElements(gl.TRIANGLES, em.count, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  }
  // bind the shadow map and its matrix for a program (its loc map must hold uShadow, uLightPV, uShadowOn, uShadowTexel)
  function bindShadow(L, unit) {
    if (!L.uLightPV) return;
    gl.uniform1f(L.uShadowOn, state.shadowOn || 0); if (!shadowReady) return;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(L.uShadow, unit); gl.uniformMatrix4fv(L.uLightPV, false, lightPV); gl.uniform2f(L.uShadowTexel, 1 / shSize, 1 / shSize);
  }
  const meshOf = (e) => e.glb && typeof GLB !== 'undefined' ? GLB.meshFor(e) : e.mesh; /* a figure dressed in a model from a file is drawn with that model; everything else about it stays its own */
  /* v338 slow motion: the clock every creature moves by. It is the real one unless a film asks for it to run slow (R.setTimeScale), and then their breathing, their tails and their wings all slow with it.
     It only ever runs behind the real clock, never jumps, and a pose that finds its last time ahead of this one just takes the smallest step (geo.js), so nothing snaps when it changes speed. */
  let aClock = 0, aReal = 0, aScale = 1; const animNow = () => { const t = performance.now(); if (!aReal) { aReal = t; aClock = t; } if (t > aReal) { aClock += Math.min(100, t - aReal) * aScale; aReal = t; } return aClock; };
  const poseOf = (e, now) => e.glb && typeof GLB !== 'undefined' ? GLB.pose(e, now) : (typeof Anim !== 'undefined' && e.model && e.model.bones) ? Anim.pose(e, now) : null;
  let eprog = null; const eloc = {}; const IDENT_BONES = new Float32Array(224); for (let i = 0; i < 14; i++) { IDENT_BONES[i * 16] = IDENT_BONES[i * 16 + 5] = IDENT_BONES[i * 16 + 10] = IDENT_BONES[i * 16 + 15] = 1; }
  function initEntityProg() {
    eprog = compile(EVS, EFS);
    for (const n of ['aPos', 'aCol', 'aNorm', 'aBone', 'aUV', 'aBone2']) eloc[n] = gl.getAttribLocation(eprog, n);
    for (const n of ['uZPush', 'uPV', 'uPVR', 'uCamHi', 'uCamLo', 'uModel', 'uBones', 'uOutline', 'uBond', 'uFairy', 'uSway', 'uTime', 'uCam', 'uDay', 'uFog', 'uFogNear', 'uFogFar', 'uAmbient', 'uLights', 'uLightR', 'uAlpha', 'uTint', 'uSkyMul', 'uSun', 'uSunCol', 'uZenith', 'uSunAmt', 'uFlash', 'uShadow', 'uLightPV', 'uShadowOn', 'uShadowTexel', 'uFogSky', 'uCoreGlow', 'uMist', 'uHM', 'uHMO', 'uTex', 'uUseTex', 'uKinGlow', 'uNight', 'uCamV', 'uMatte']) eloc[n] = gl.getUniformLocation(eprog, n);
  }
  // ---- the meadow: one blade shape drawn tens of thousands of times around you (WebGL2 instancing) ----
  const GVS = `#version 300 es
  in vec2 aBlade;
  uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; uniform vec3 uCam; uniform vec2 uOrigin; uniform float uSpacing; uniform int uSide; uniform float uRIn; uniform float uROut; uniform float uScale; uniform float uWidth;
  uniform highp sampler2D uHM; uniform vec2 uHMO; uniform float uTime; uniform float uKind; /* 0 the grass of Earth, 1 the Moon's glass, 2 Halo's rustwire */
  out vec3 vC; out vec3 vW; out float vH;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec4 hm(ivec2 t){ return texelFetch(uHM, clamp(t, ivec2(0), ivec2(127)), 0); }
  float soilH(vec4 t, float h0){ float h = t.a * 255.0; bool soil = (t.r + t.g > 0.004) || t.b > 0.998; return (soil && abs(h - h0) <= 16.5) ? h : h0; }
  void main(){
    int ix = gl_InstanceID % uSide, iz = gl_InstanceID / uSide;
    vec2 cell = uOrigin + vec2(float(ix), float(iz)) * uSpacing;
    float h1 = hash(cell), h2 = hash(cell + 17.31), h3 = hash(cell + 41.77);
    vec2 p = cell + (vec2(h1, h2) - 0.5) * uSpacing * 0.95;
    float d = distance(p, uCam.xz);
    float fade = 1.0 - smoothstep(uROut * 0.72, uROut, d);
    if (uRIn > 0.0) fade *= smoothstep(uRIn - 2.5, uRIn + 0.5, d);
    vec2 t = p - uHMO - 0.5; ivec2 i0 = ivec2(floor(t)); vec2 f = fract(t);
    vec4 own = hm(ivec2(floor(p - uHMO)));
    float h0 = own.a * 255.0;
    // the ground height, blended from the four soil texels around the blade; a wall, trunk or cliff among them counts as the blade's own ground
    vec4 a = hm(i0), b = hm(i0 + ivec2(1, 0)), c = hm(i0 + ivec2(0, 1)), e = hm(i0 + ivec2(1, 1));
    float ha = soilH(a, h0), hb = soilH(b, h0), hc = soilH(c, h0), he = soilH(e, h0);
    float grass = step(0.004, own.r + own.g); { float ga = step(0.004, a.r + a.g), gb = step(0.004, b.r + b.g), gc = step(0.004, c.r + c.g), ge = step(0.004, e.r + e.g); float cov = mix(mix(ga, gb, f.x), mix(gc, ge, f.x), f.y); grass *= step(0.12 + 0.7 * hash(cell * 1.37 + 3.1), cov); } /* where grass meets bare ground the blades thin out raggedly, not along the line of a block */ grass *= 1.0 - smoothstep(2.3, 3.3, max(max(ha, hb), max(hc, he)) - min(min(ha, hb), min(hc, he))); // no blades on a rock face; a hillside he can walk up keeps its grass
    float zone = own.b; float tall = smoothstep(0.6, 0.78, zone), lawn = 1.0 - smoothstep(0.22, 0.4, zone);
    float y = mix(mix(ha, hb, f.x), mix(hc, he, f.x), f.y);
    // clumps: thick patches and thinner ones, so the meadow is not a uniform brush
    vec2 cp = cell * 0.45; vec2 ci = floor(cp), cf = fract(cp); cf = cf * cf * (3.0 - 2.0 * cf);
    float clump = mix(mix(hash(ci), hash(ci + vec2(1.0, 0.0)), cf.x), mix(hash(ci + vec2(0.0, 1.0)), hash(ci + vec2(1.0, 1.0)), cf.x), cf.y);
    float sc = fade * grass * (0.6 + h3 * 0.7) * (0.62 + 0.76 * clump);
    if (uKind > 0.5) { /* v343 (Dude, 24 Dec 2026, from the Moon: "there should not be grass on the Moon, nor on Halo, there should be its own equivalent"). Not a meadow: stands of it here and there with bare ground between,
         each stand a cluster, and in a cluster only some of the places a blade could stand are taken */
      vec2 cc = (ci + 0.5) / 0.45; float cseed = hash(ci * 1.7 + 4.2), keep = hash(cell * 1.91 + 7.7);
      float stand = uKind < 1.5 ? smoothstep(0.44, 0.56, zone) : smoothstep(0.5, 0.62, zone), core = smoothstep(uKind < 1.5 ? 0.5 : 0.56, 0.82, clump);
      sc = fade * grass * stand * core * step(uKind < 1.5 ? 0.9 : 0.62, keep) * step(0.25, cseed);
      if (sc < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vW = vec3(0.0); vH = 0.0; return; }
      vec2 outw = p - cc; float ol = length(outw); outw = ol > 0.001 ? outw / ol : vec2(1.0, 0.0);
      if (uKind < 1.5) { /* the Moon: glass. Shards of crystal that grow in knots out of the dust, the colour of the lights on the needles: violet, ice or rose, each knot its own. Stiff, no wind to move them; they give their own light (the fragment shader) */
        vec2 toC = uCam.xz - p; float tl = length(toC); vec2 dirc = tl > 0.001 ? vec2(-toC.y, toC.x) / tl : vec2(1.0, 0.0); /* turned to face you: a shard has a body, it is not a ribbon seen edge on */
        float hgt = (0.22 + 0.5 * h2 * h2 + 0.22 * core) * fade * min(uScale, 1.25), wid = hgt * (0.2 + 0.1 * h3) * (aBlade.y < 0.25 ? 0.5 : 1.0); /* narrow at the foot, widest at the waist, a point */
        hgt *= 1.0 - (1.0 - smoothstep(0.4, 1.7, d)) * step(uCam.y, y + hgt + 0.3);
        vec2 lean = (outw * (0.25 + 0.3 * h1) + (vec2(h3, h1) - 0.5) * 0.3) * hgt;
        vec3 w = vec3(p.x + dirc.x * aBlade.x * wid + lean.x * aBlade.y, y - 0.03 + aBlade.y * hgt, p.y + dirc.y * aBlade.x * wid + lean.y * aBlade.y);
        vec3 hue = cseed < 0.62 ? vec3(0.62, 0.42, 1.0) : cseed < 0.9 ? vec3(0.42, 0.88, 1.0) : vec3(1.0, 0.56, 0.86);
        float k = aBlade.y; vC = mix(hue * vec3(0.3, 0.26, 0.42), mix(hue, vec3(0.92, 0.96, 1.0), 0.45), k) * (0.86 + 0.28 * h3);
        vW = w; vH = aBlade.y; gl_Position = uPVR * vec4((w - uCamHi) - uCamLo, 1.0); return; }
      /* Halo: rustwire. Hummocks of stiff wire the colour of rust and copper, each blade leaning out from the middle of its hummock, bone pale at the tip; here and there a dead one, all bone. It leans a little in the heavy air and does not ripple */
      float dead = step(0.86, cseed);
      float hgt = (0.3 + 0.55 * h2 + 0.3 * core) * fade * min(uScale, 1.3) * (1.0 - 0.3 * dead), wid = uWidth * 0.55 * (1.0 - aBlade.y * 0.85);
      hgt *= 1.0 - (1.0 - smoothstep(0.4, 1.7, d)) * step(uCam.y, y + hgt + 0.3);
      float sway = sin(uTime * 0.7 + cc.x * 0.6 + cc.y * 0.4) * 0.05 + 0.04;
      vec2 lean = (outw * (0.42 + 0.3 * h1) + vec2(0.85, 0.48) * sway) * hgt * aBlade.y * aBlade.y;
      float ang2 = h1 * 6.2831; vec2 dir2 = vec2(cos(ang2), sin(ang2));
      vec3 w = vec3(p.x + dir2.x * aBlade.x * wid + lean.x, y - 0.02 + aBlade.y * hgt * (1.0 - 0.18 * aBlade.y), p.y + dir2.y * aBlade.x * wid + lean.y);
      float k = pow(aBlade.y, 0.8); vec3 rust = mix(vec3(0.3, 0.12, 0.06), mix(vec3(0.74, 0.34, 0.13), vec3(0.98, 0.8, 0.5), smoothstep(0.55, 1.0, k)), k), bone = mix(vec3(0.45, 0.4, 0.32), vec3(0.9, 0.85, 0.72), k);
      vC = mix(rust, bone, dead) * (0.84 + 0.3 * h3) * vec3(1.0 + (h1 - 0.5) * 0.16, 1.0, 1.0);
      vW = w; vH = aBlade.y; gl_Position = uPVR * vec4((w - uCamHi) - uCamLo, 1.0); return; }
    if (sc < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vW = vec3(0.0); vH = 0.0; return; }
    float ang = h1 * 6.2831; vec2 dir = vec2(cos(ang), sin(ang));
    float carpet = 1.0 - smoothstep(0.03, 0.08, zone);
    float hm2 = mix(1.0, 0.38, lawn) * mix(1.0, 2.5, tall) * mix(1.0, 0.5, carpet) * (0.85 + 0.3 * clump);
    float flowerP = smoothstep(0.55, 0.8, sin(p.x * 0.11 + 1.3) * sin(p.y * 0.13 + 0.7) * 0.5 + 0.5 + h3 * 0.2) * (1.0 - tall); bool flower = carpet < 0.5 && hash(cell + 5.13) < 0.03 + flowerP * 0.09;
    if (flower) hm2 = max(hm2, 0.8);
    float hgt = 0.44 * sc * uScale * hm2 * (1.0 + (h2 - 0.5) * 0.5 * tall); float wid = uWidth * (1.0 - aBlade.y * 0.8) * mix(1.0, 0.8, tall) * (flower ? 0.6 : 1.0);
    hgt *= 1.0 - (1.0 - smoothstep(0.4, 1.7, d)) * step(uCam.y, y + hgt + 0.3); // blades that would cross the lens when the camera sits low in the grass bow out of its way
    float gust = sin(dot(p, vec2(0.37, 0.2)) - uTime * 1.6) * 0.5 + 0.5; gust = gust * gust;
    float bend = (sin(uTime * 2.6 + h2 * 6.2831 + p.x * 0.7) * 0.05 + gust * 0.2 + 0.06 + tall * (0.1 + gust * 0.25)) * aBlade.y * aBlade.y;
    vec3 w = vec3(p.x + dir.x * aBlade.x * wid, y + aBlade.y * hgt, p.y + dir.y * aBlade.x * wid);
    w.x += bend * 0.85 * (0.4 + hgt * 2.0); w.z += bend * 0.48 * (0.4 + hgt * 2.0); w.y -= bend * bend * 0.6;
    vec3 tint = vec3(own.r, own.g, own.g * 0.42);
    float k = pow(aBlade.y, 0.85);
    vC = mix(tint * vec3(0.3, 0.42, 0.62), tint * vec3(1.02, 1.1, 0.74) + vec3(0.05, 0.05, 0.0), k) * (0.84 + 0.3 * h3);
    vC *= 1.0 + gust * 0.22 * aBlade.y;
    vC *= vec3(1.0 + (h1 - 0.5) * 0.14, 1.0, 1.0 - (h1 - 0.5) * 0.1); // some blades warmer, some cooler
    float lum = dot(vC, vec3(0.3, 0.59, 0.11)); vC = mix(vec3(lum), vC, 1.0) * vec3(1.04, 1.0, 0.86);
    vC = mix(vC, vC * vec3(1.12, 1.08, 0.82) + vec3(0.06, 0.05, 0.0), tall * aBlade.y * 0.6); // tall grass goes pale and golden at the tips
    if (flower && aBlade.y > 0.6) { float fk = hash(cell + 9.1); vC = fk < 0.45 ? vec3(0.96, 0.96, 0.92) : fk < 0.7 ? vec3(0.55, 0.65, 1.0) : fk < 0.88 ? vec3(1.0, 0.86, 0.3) : vec3(0.95, 0.55, 0.7); }
    vW = w; vH = aBlade.y;
    gl_Position = uPVR * vec4((w - uCamHi) - uCamLo, 1.0);
  }`;
  const GFS = `#version 300 es
  precision highp float;
  ${TONE}
  /*SHADOW*/
  in vec3 vC; in vec3 vW; in float vH; out vec4 o; uniform vec4 uMist; uniform float uSeason; uniform sampler2D uTG; uniform float uGT; uniform vec3 uGM0; uniform float uKind; uniform float uTime;
  uniform vec3 uCam; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunAmt; uniform float uDay; uniform vec3 uTint; uniform vec3 uZenith; uniform float uFogSky;
  
#define RK uFogSky
  ${RANGES}vec3 skyFog(vec3 d){ float h = d.y; vec3 c = mix(uFog, uZenith, pow(clamp(h, 0.0, 1.0), 0.55)); if (h < 0.0) c = mix(uFog, uFog * 0.82, clamp(-h * 4.0, 0.0, 1.0)); c = farRanges(d, c, uFog, uZenith); return mix(uFog, c, min(uFogSky, 1.0)); } vec3 hazeOf(vec3 d, float f){ vec3 c = mix(uFog, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55)); return mix(c, skyFog(d), smoothstep(0.92, 1.0, f)); } /* what fogged ground fades to: plain sky colour, so thick fog never paints the far mountains or the horizon line onto a cliff right in front of you; only the very far edge takes on the sky behind it */
  void main(){
    float dist = distance(vW, uCam); vec3 V = (uCam - vW) / max(dist, 0.001);
    float sh = shadowAt(vW, vec3(0.0, 1.0, 0.0));
    vec3 light = vec3(0.78, 0.86, 1.05) * (0.42 + 0.26 * uDay) * (1.0 + 0.3 * uGrade) * (0.7 + 0.3 * vH) * (0.85 + 0.15 * sh) + uSunCol * uSunAmt * uDay * (0.4 + 0.45 * vH) * (1.0 - 0.12 * uGrade) * sh;
    float back = pow(max(dot(-V, uSun), 0.0), 3.0) * uSunAmt * vH * sh; // sun through the blades
    float sheen = pow(max(dot(-V, uSun), 0.0), 14.0) * uSunAmt * vH * vH * sh; // the field shines toward the sun
    vec3 vS = uSeason < 0.5 ? mix(vC, vec3(0.56, 0.9, 0.34) * dot(vC, vec3(0.3, 0.6, 0.1)) / 0.72, 0.34) : uSeason < 1.5 ? vC : uSeason < 2.5 ? mix(vC, vec3(0.86, 0.74, 0.3) * dot(vC, vec3(0.3, 0.6, 0.1)) / 0.73, 0.55) : mix(mix(vC, vec3(0.8, 0.82, 0.76) * dot(vC, vec3(0.3, 0.6, 0.1)) / 0.81, 0.66), vec3(0.93, 0.95, 1.0) * (0.55 + dot(vC, vec3(0.3, 0.6, 0.1)) * 0.75), 0.85 * smoothstep(-0.35, -0.05, sin(vW.x * 0.31 + sin(vW.z * 0.23) * 1.7) * sin(vW.z * 0.29 + sin(vW.x * 0.19) * 1.9))); /* the blades turn with the year as the turf under them does */
    if (uGT > 0.5) { vec3 tg = texture(uTG, vW.xz * 0.19).rgb; vS = mix(vS, tg * (dot(vS, vec3(0.3, 0.59, 0.11)) / max(dot(uGM0, vec3(0.3, 0.59, 0.11)), 0.05)), 0.72); } /* the blades take the painted meadow's colours where they stand (dark at the root, light at the tip as before), so field and blades are one picture */
    vec3 col = vS * light + vS * uSunCol * back * 0.5 + uSunCol * sheen * 0.35;
    if (uKind > 0.5) { vS = vC; col = vC * light + (uKind > 1.5 ? vC * uSunCol * back * 0.35 : vec3(0.0)); } /* not Earth: no seasons, no painted meadow, no sheen of wet green */
    if (uKind > 0.5 && uKind < 1.5) { /* the Moon's glass is lit from inside: a slow pulse goes over a stand of it, and a shard catches the eye now and then */
      float pulse = 0.66 + 0.34 * sin(dot(vW.xz, vec2(0.23, 0.15)) - uTime * 0.85), glint = pow(max(0.0, sin(vW.x * 3.1 + vW.z * 2.3 + uTime * 1.7)), 24.0);
      col = vC * light * 0.45 + vC * (0.5 + 0.9 * vH * vH) * pulse + vec3(0.9, 0.95, 1.0) * glint * vH * 0.5; }
    if (uMist.y > 0.001) { float mg = 1.0 - vH * 0.22; col = mix(col, vec3(0.8, 0.89, 0.85) * uMist.w, mg * mg * smoothstep(3.0, 30.0, dist) * 0.8 * uMist.y); } // a blade stands on the ground: it is in the mist to its tip
    float f = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
    if (uFogSky > 0.5 && f > 0.9 && V.y < -0.012 ) { /* something far off and above the horizon that the haze has all but taken: let the real sky show through it, speckle by speckle, instead of painting it the sky's colour. The painted colour knew nothing of clouds or dust, so a far bridge or cliff stood out as a pale stripe across the sky */ if (f > 0.9 + 0.1 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)) discard; }
    o = vec4(tonemap(mix(col * uTint, hazeOf(-V, f), f)), 1.0);
  }`;
  let grassProg = null, gloc = {}, grassBuf = null, hmTex = null, hmData = null, hmCenter = null, hmT = 0;
  // the little map of the ground near you. The grass is planted by it, and the mist of the Lost World lies on it, so it is made whether or not there is grass.
  // It lives on texture unit 2 for the land and the creatures (the grass reads it on unit 0); smoothed between columns for the mist, read texel by texel by the grass
  function ensureHM() { if (hmTex) return; hmTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hmTex); hmData = new Uint8Array(128 * 128 * 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, hmData); gl.activeTexture(gl.TEXTURE0); }
  function freshHM(world, player) { ensureHM(); const cx = Math.floor(player.x), cz = Math.floor(player.z), now = performance.now(); if (!hmCenter || Math.abs(cx - hmCenter.x) > 6 || Math.abs(cz - hmCenter.z) > 6 || now - hmT > 1500) { refreshHeightmap(world, cx, cz); hmT = now; } }
  function bindHM(L, on) { if (!L.uHM) return; ensureHM(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hmTex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(L.uHM, 2); if (on && hmCenter) gl.uniform3f(L.uHMO, hmCenter.ox, hmCenter.oz, 1); else gl.uniform3f(L.uHMO, 0, 0, 0); }
  function initGrass() {
    if (!(typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext)) return;
    try {
      const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, GVS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, GFS.replace('/*SHADOW*/', SHADOW_GLSL(true)))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); GRADED.push({ p, loc: gl.getUniformLocation(p, 'uGrade') });
      grassProg = p; gloc.aBlade = gl.getAttribLocation(p, 'aBlade');
      for (const n of ['uPV', 'uPVR', 'uCamHi', 'uCamLo', 'uCam', 'uOrigin', 'uSpacing', 'uSide', 'uRIn', 'uROut', 'uScale', 'uWidth', 'uHM', 'uHMO', 'uTime', 'uFog', 'uFogNear', 'uFogFar', 'uSun', 'uSunCol', 'uSunAmt', 'uDay', 'uTint', 'uShadow', 'uLightPV', 'uShadowOn', 'uShadowTexel', 'uZenith', 'uFogSky', 'uMist', 'uSeason']) gloc[n] = gl.getUniformLocation(p, n); for (const n of ['uTG', 'uGT', 'uGM0', 'uKind']) gloc[n] = gl.getUniformLocation(p, n); gl.useProgram(p); if (gloc.uTG) gl.uniform1i(gloc.uTG, GROUND.unit0);
      // a blade: two quads tapering to a point (5 vertices, a strip)
      grassBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.42, 0.5, 0.42, 0.5, 0, 1]), gl.STATIC_DRAW);
      ensureHM();
    } catch (e) { console.warn('grass off:', e.message); grassProg = null; }
  }
  // villages keep a short even carpet: refreshed with the heightmap
  let villCache = [], villT = 0;
  function nearVillages(cx, cz) {
    const now = performance.now(); if (now - villT < 3000 && villCache.cx !== undefined && Math.abs(villCache.cx - cx) < 24 && Math.abs(villCache.cz - cz) < 24) return villCache;
    villT = now; let list = [];
    try { if (typeof Village !== 'undefined' && Village.markers) list = Village.markers(cx, cz, 1).filter(m => m.kind === 'village'); } catch (e) { list = []; }
    if (typeof G !== 'undefined' && G && G.founded) for (const f of G.founded) if (f && f.x !== undefined && (!f.world || !G.worldId || f.world === G.worldId)) list.push({ x: f.x, z: f.z });
    list.cx = cx; list.cz = cz; villCache = list; return list;
  }
  function inVillage(x, z) { for (const v of villCache) { const dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz < 40 * 40) return true; } return false; }
  /* what grows on open ground is each world's own: grass on Earth, on the Moon a glass that grows in knots out of the dust of the highlands, on Halo rustwire in hummocks on the dunes.
     (The Moon's highland dust is the block GRASS wearing grey, and the blades of Earth were being planted on it in olive green.) */
  const coverKind = (world) => { const id = world && world.preset ? world.preset.id : 'earth'; return id === 'moon' ? 1 : id === 'halo' ? 2 : 0; };
  const coverBlock = (world) => coverKind(world) === 2 ? B.DUNE : B.GRASS;
  let worksCache = null, worksFor = null; /* the great built places of the Moon and Halo (the Starwell, the garrison, the Pit): nothing grows on their floors */
  const inWorks = (world, x, z) => { if (worksFor !== world) { worksFor = world; worksCache = []; try { for (const M of [typeof Arena !== 'undefined' ? Arena : null, typeof Hub !== 'undefined' ? Hub : null, typeof Garrison !== 'undefined' ? Garrison : null]) { const s0 = M && M.site ? M.site() : null; if (s0 && s0.x != null) worksCache.push([s0.x, s0.z, (M.R || s0.R || s0.r || 40) + 8]); } } catch (e) { worksFor = null; } } for (const q of worksCache) { const dx = x - q[0], dz = z - q[1]; if (dx * dx + dz * dz < q[2] * q[2]) return true; } return false; };
  function grassZone(world, x, z, biome) {
    if (villCache.length && inVillage(x, z)) return 0;
    if (coverKind(world) > 0 && inWorks(world, x, z)) return 0;
    let v = U.vnoise2(x, z, 46, WORLD_W, world.seed + 909) * 0.7 + U.vnoise2(x, z, 13, WORLD_W, world.seed + 913) * 0.3;
    if (biome === BIOME.PLAINS || biome === BIOME.SWAMP) v += 0.12; else if (biome === BIOME.FOREST) v -= 0.1; else if (biome === BIOME.MOUNTAIN || biome === BIOME.SNOW) v -= 0.25;
    return U.clamp(v, 0.1, 1);
  }
  // the ground near you, as a little map: grass colour where grass grows, the height of the top everywhere
  function refreshHeightmap(world, cx, cz) {
    const ox = cx - 64, oz = cz - 64; const d = hmData; nearVillages(cx, cz); const cover = coverBlock(world);
    for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) {
      const x = ox + i, z = oz + j; const ch = world.chunks.get(Math.floor(x / CH) + ',' + Math.floor(z / CH)); const k = (j * 128 + i) * 4;
      if (!ch) { d[k] = d[k + 1] = d[k + 2] = 0; d[k + 3] = 0; continue; }
      const lx = x - Math.floor(x / CH) * CH, lz = z - Math.floor(z / CH) * CH;
      // down through the canopy, bushes and flowers to the ground itself
      let y = ch.tops[lx * CH + lz]; let id = ch.blocks[(lx * CH + lz) * WH + y]; while (y > 0 && (id === B.AIR || isLeaf(id) || id === B.BERRY || id === B.JLOG || (BLOCKS[id].partial && !BLOCKS[id].solid))) { y--; id = ch.blocks[(lx * CH + lz) * WH + y]; }
      const above = ch.blocks[(lx * CH + lz) * WH + y + 1];
      const grass = id === cover && (above === B.AIR || (BLOCKS[above].partial && !BLOCKS[above].solid)); // blades grow through flowers and pebbles, not through a bush or a boulder
      const ti = (lx * CH + lz) * 3;
      // red, green: the grass colour (0 where no grass grows); blue: the kind of grass, or 255 for bare soil; alpha: the height of the top.
      // Blades read their height from the four texels around them, and only from soil ones: a wall or a trunk is not ground they should climb
      d[k] = grass ? Math.max(1, Math.min(255, ch.tint[ti] * 255)) : 0; d[k + 1] = grass ? Math.max(1, Math.min(255, ch.tint[ti + 1] * 255)) : 0; d[k + 2] = grass ? Math.max(1, Math.min(253, Math.round(grassZone(world, x, z, world.colInfo(x, z).biome) * (1 - 0.97 * (ch.wear ? ch.wear[ti / 3] / 255 : 0)) * 253))) : SOIL.has(id) ? 255 : 0; d[k + 3] = Math.min(255, y + 1);
    }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hmTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.activeTexture(gl.TEXTURE0);
    hmCenter = { x: cx, z: cz, ox, oz };
  }
  function drawGrass(world, player, pv, cam) {
    if (!grassProg || !state.skyPass) return;
    const now = performance.now(); freshHM(world, player);
    gl.useProgram(grassProg);
    gl.uniformMatrix4fv(gloc.uPV, false, pv); relSend(gloc); gl.uniform3f(gloc.uCam, cam.x, cam.y, cam.z); gl.uniform1f(gloc.uTime, (now / 1000) % 3600); const kind = coverKind(world); gl.uniform1f(gloc.uKind, kind);
    { const on = kind === 0 && GROUND.ready && GROUND.ok && state.groundArt !== false && state.groundHere; gl.uniform1f(gloc.uGT, on ? 1 : 0); if (on) { gl.activeTexture(gl.TEXTURE0 + GROUND.unit0); gl.bindTexture(gl.TEXTURE_2D, GROUND.tex[0]); gl.uniform3fv(gloc.uGM0, GROUND.mean[0]); gl.activeTexture(gl.TEXTURE0); } }
    gl.uniform4fv(gloc.uMist, state.mist || MIST0); gl.uniform3fv(gloc.uFog, state.fogColor); gl.uniform3fv(gloc.uZenith, state.zenith || state.fogColor); gl.uniform1f(gloc.uFogSky, state.fogSky ? (state.rangeKind || 1) : 0); gl.uniform1f(gloc.uFogNear, state.fogNear); gl.uniform1f(gloc.uFogFar, state.fogFar); gl.uniform3fv(gloc.uSun, state.sun); gl.uniform3fv(gloc.uSunCol, state.sunCol); gl.uniform1f(gloc.uSunAmt, state.sunAmt); gl.uniform1f(gloc.uDay, state.dayLight); gl.uniform3fv(gloc.uTint, state.tint); gl.uniform1f(gloc.uSeason, seasonK);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hmTex); gl.uniform1i(gloc.uHM, 0); gl.uniform2f(gloc.uHMO, hmCenter.ox, hmCenter.oz); bindShadow(gloc, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.enableVertexAttribArray(gloc.aBlade); gl.vertexAttribPointer(gloc.aBlade, 2, gl.FLOAT, false, 0, 0);
    const q = state.grassQuality || 1; // 1 full, 0.7 lighter
    const rings = isMobile ? [[0.125 / q, 0, 9, 1, 0.07], [0.24 / q, 9, 19, 1.3, 0.1], [0.5, 19, 34, 1.6, 0.17]] : [[0.1 / q, 0, 11, 1, 0.065], [0.2 / q, 11, 24, 1.3, 0.1], [0.45, 24, 44, 1.6, 0.16]];
    for (const [sp, rin, rout, scl, wid] of rings) {
      const side = Math.ceil(rout * 2 / sp); const ox = Math.floor((player.x - rout) / sp) * sp, oz = Math.floor((player.z - rout) / sp) * sp;
      gl.uniform2f(gloc.uOrigin, ox, oz); gl.uniform1f(gloc.uSpacing, sp); gl.uniform1i(gloc.uSide, side); gl.uniform1f(gloc.uRIn, rin); gl.uniform1f(gloc.uROut, rout); gl.uniform1f(gloc.uScale, scl); gl.uniform1f(gloc.uWidth, wid);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, side * side);
    }
    gl.disableVertexAttribArray(gloc.aBlade);
    gl.useProgram(prog);
  }
  // ---- small life: butterflies over the grass by day, fireflies over it by night, birds wheeling high up. One instanced quad each; where they are is worked out in the shader ----
  const LIFE_VS = `#version 300 es
  precision highp float;
  in vec2 aQ;
  uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; uniform vec3 uCam; uniform float uTime; uniform highp sampler2D uHM; uniform vec2 uHMO; uniform float uKind; uniform float uBox; uniform float uSize;
  out vec2 vUv; out vec3 vCol; out float vFade; out float vA;
  float hash(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  vec4 hm(ivec2 t){ return texelFetch(uHM, clamp(t, ivec2(0), ivec2(127)), 0); }
  void main(){
    float id = float(gl_InstanceID) + uKind * 131.0; float s1 = hash(id), s2 = hash(id + 0.37), s3 = hash(id + 0.71), s4 = hash(id + 0.13); float t = uTime;
    vec3 p; float flap = 1.0; float alive = 1.0; vec3 col = vec3(1.0); vA = 1.0; float squash = 1.0;
    if (uKind < 1.5) {
      vec2 w = vec2(s1, s2) * uBox; float sp = uKind < 0.5 ? 1.0 : 0.45;
      w += vec2(sin(t * 0.37 * sp + s3 * 6.283) * 2.2 + sin(t * 0.9 * sp + s4 * 9.0) * 0.7, cos(t * 0.31 * sp + s4 * 6.283) * 2.2 + cos(t * 0.8 * sp + s3 * 7.0) * 0.7);
      vec2 xz = mod(w - uCam.xz + uBox * 0.5, uBox) - uBox * 0.5 + uCam.xz; // each one keeps its place in the world and comes round again as you walk
      vec4 g = hm(ivec2(floor(xz - uHMO))); alive = step(0.004, g.r + g.g); // only over grass
      float y = g.a * 255.0 + (uKind < 0.5 ? 0.7 + s3 * 1.3 + sin(t * 2.3 + s1 * 6.283) * 0.25 : 0.9 + s3 * 1.9 + sin(t * 0.7 + s1 * 6.283) * 0.3);
      p = vec3(xz.x, y, xz.y);
      if (uKind < 0.5) { flap = abs(sin(t * (11.0 + s2 * 5.0) + s1 * 6.283)); squash = 0.8; col = s4 < 0.25 ? vec3(1.0, 0.96, 0.86) : s4 < 0.5 ? vec3(1.0, 0.8, 0.2) : s4 < 0.75 ? vec3(1.0, 0.5, 0.16) : vec3(0.45, 0.66, 1.0); }
      else { vA = smoothstep(0.25, 1.0, sin(t * (1.1 + s2) + s1 * 6.283) * 0.5 + 0.5); col = vec3(0.8, 1.0, 0.35); }
    } else {
      float a = t * (0.1 + s2 * 0.06) * (s4 < 0.5 ? 1.0 : -1.0) + s1 * 6.283; float r = 16.0 + s3 * 26.0;
      p = vec3(uCam.x + (s4 - 0.5) * 50.0 + cos(a) * r, 84.0 + s3 * 12.0 + sin(t * 0.3 + s1 * 6.0) * 1.5, uCam.z + (s1 - 0.5) * 50.0 + sin(a) * r);
      vA = sin(t * (5.0 + s2 * 2.0) + s1 * 6.283) * 0.5 + 0.5; col = vec3(0.13, 0.13, 0.16);
    }
    vec3 toCam = uCam - p; vec3 right = normalize(vec3(toCam.z, 0.0, -toCam.x) + vec3(1e-4, 0.0, 0.0)); float sz = uSize * (0.75 + s2 * 0.5);
    vec3 wp = p + right * aQ.x * sz * (0.2 + 0.8 * flap) + vec3(0.0, 1.0, 0.0) * aQ.y * sz * squash;
    gl_Position = uPVR * vec4((wp - uCamHi) - uCamLo, 1.0); if (alive < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vUv = aQ; vCol = col; vFade = uKind > 1.5 ? 1.0 : 1.0 - smoothstep(uBox * 0.36, uBox * 0.48, length(toCam));
  }`;
  const LIFE_FS = `#version 300 es
  precision mediump float;
  in vec2 vUv; in vec3 vCol; in float vFade; in float vA; uniform highp float uKind; uniform float uLight; out vec4 o;
  void main(){
    if (uKind < 0.5) { // a butterfly: two upper wings, two lower, a dark body between
      vec2 q = vec2(abs(vUv.x), vUv.y); float up = length((q - vec2(0.5, 0.15)) * vec2(1.0, 0.85)), lo = length((q - vec2(0.36, -0.45)) * vec2(1.25, 1.3)); bool body = q.x < 0.08 && abs(vUv.y) < 0.62;
      if ((up > 0.5 && lo > 0.36 && !body) || vFade < 0.35) discard;
      vec3 c = body ? vec3(0.16, 0.12, 0.1) : vCol * mix(1.0, 0.4, smoothstep(0.36, 0.5, min(up, lo * 1.39)));
      o = vec4(c * uLight, 1.0);
    } else if (uKind < 1.5) { float r = length(vUv); float g = (exp(-r * r * 9.0) * 0.7 + exp(-r * r * 60.0) * 1.3) * vA * vFade * (1.0 - smoothstep(0.8, 1.0, r)); o = vec4(vCol * g, g); } // a firefly: a soft point of light that comes and goes
    else { float w = abs(vUv.x); float line = mix(-0.25, 0.55, vA) * w - 0.05; if (abs(vUv.y - line) > 0.13 * (1.0 - w * 0.75) + 0.02 || w > 0.97) discard; o = vec4(vCol * uLight, 1.0); } // a bird: a bent line of wing, beating
  }`;
  let lifeProg = null, lfloc = {}, lifeBuf = null;
  function drawLife(world, player, pv, cam) {
    if (!grassProg || !hmCenter || !state.skyPass || lifeProg === false || world.preset.id !== 'earth' || state.underwater) return;
    if (!lifeProg) { try { const mk = (t, src) => { const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
        const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, LIFE_VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, LIFE_FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); GRADED.push({ p, loc: gl.getUniformLocation(p, 'uGrade') });
        lifeProg = p; lfloc.aQ = gl.getAttribLocation(p, 'aQ'); for (const n of ['uPV', 'uPVR', 'uCamHi', 'uCamLo', 'uCam', 'uTime', 'uHM', 'uHMO', 'uKind', 'uBox', 'uSize', 'uLight']) lfloc[n] = gl.getUniformLocation(p, n);
        lifeBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lifeBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      } catch (e) { console.warn('small life off:', e.message); lifeProg = false; return; } }
    const day = state.dayLight, night = state.night || 0; const rain = (typeof Weather !== 'undefined' && Weather.label && Weather.label() !== 'clear');
    gl.useProgram(lifeProg); gl.uniformMatrix4fv(lfloc.uPV, false, pv); relSend(lfloc); gl.uniform3f(lfloc.uCam, cam.x, cam.y, cam.z); gl.uniform1f(lfloc.uTime, (performance.now() / 1000) % 3600);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hmTex); gl.uniform1i(lfloc.uHM, 0); gl.uniform2f(lfloc.uHMO, hmCenter.ox, hmCenter.oz); gl.uniform1f(lfloc.uLight, (0.45 + 0.6 * day) * (1 - 0.68 * dimK)); /* the butterflies go dark with the rest of the world when a fight dims it, or one of them near the lens is the brightest thing in the shot */
    gl.bindBuffer(gl.ARRAY_BUFFER, lifeBuf); gl.enableVertexAttribArray(lfloc.aQ); gl.vertexAttribPointer(lfloc.aQ, 2, gl.FLOAT, false, 0, 0);
    const go = (kind, box, size, n) => { gl.uniform1f(lfloc.uKind, kind); gl.uniform1f(lfloc.uBox, box); gl.uniform1f(lfloc.uSize, size); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); };
    gl.disable(gl.CULL_FACE);
    if (day > 0.6 && !rain) { go(0, 34, 0.22, isMobile ? 20 : 30); go(2, 200, 0.95, 7); }
    if (night > 0.55 && !rain) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); go(1, 30, 0.55, isMobile ? 30 : 46); gl.depthMask(true); gl.disable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    gl.disableVertexAttribArray(lfloc.aQ);
  }
  // ---- the sky: gradient, the sun and its glow, drifting clouds ----
  const SVS = `attribute vec2 aPos; varying vec2 vP; void main(){ vP = aPos; gl_Position = vec4(aPos, 0.999, 1.0); }`;
  /* the other worlds in each sky: bearing, height, angular radius, colour, kind (1 the Moon, 2 Rust, 3 Halo with its ring, 4 Earth) */
  const SKYB = { earth: [[2.0, 0.55, 0.045, 0.86, 0.87, 0.92, 1], [4.3, 0.35, 0.024, 0.86, 0.43, 0.26, 2], [0.9, 0.48, 0.03, 0.95, 0.82, 0.55, 3]],
    moon: [[3.6, 0.5, 0.105, 0.3, 0.5, 0.85, 4], [5.2, 0.3, 0.021, 0.86, 0.43, 0.26, 2], [1.4, 0.6, 0.027, 0.95, 0.82, 0.55, 3]],
    halo: [[2.4, 0.42, 0.038, 0.3, 0.5, 0.85, 4], [2.55, 0.36, 0.011, 0.86, 0.87, 0.92, 1], [5.0, 0.5, 0.028, 0.86, 0.43, 0.26, 2]] };
  const SFS = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  ${TONE}
  varying vec2 vP;
  uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUp; uniform float uTan; uniform float uAspect;
  uniform vec3 uHorizon; uniform vec3 uZenith; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunAmt; uniform float uTime; uniform float uClouds; uniform float uNight;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
  uniform float uKind;
#define RK uKind
  uniform vec4 uPl[3]; uniform vec4 uPc[3]; uniform float uStar;
  /* v329 the stars and the other worlds are part of the sky itself now. They were a flat layer laid over the finished picture, so a planet showed through a castle wall and stars sat on top of trees.
     Drawn here they are behind the ranges, the clouds and everything that stands on the ground. A planet is a lit ball with its own markings; Halo carries its ring, the far half hidden behind it. */
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 planet(vec3 rd, vec3 col, vec4 pl, vec4 pc, float vis){
    if (pl.w <= 0.0 || vis <= 0.01 || dot(rd, pl.xyz) < 0.85) return col;
    vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), pl.xyz)); vec3 upv = cross(pl.xyz, rt); vec2 q = vec2(dot(rd, rt), dot(rd, upv)) / pl.w; float r = length(q);
    if (r < 1.0) { float z = sqrt(1.0 - r * r); float lit = 0.3 + 0.7 * clamp(dot(vec3(q, z), normalize(vec3(-0.55, 0.4, 0.7))), 0.0, 1.0); vec3 c = pc.rgb;
      if (pc.w < 1.5) c *= 0.9 + 0.1 * smoothstep(-0.2, 0.5, sin(q.x * 4.3 + 1.0) * sin(q.y * 3.7 + q.x * 1.9)); /* the Moon: a few soft grey seas */
      else if (pc.w < 2.5) c *= 0.84 + 0.16 * sin(q.y * 11.0 + q.x * 3.0);
      else if (pc.w < 3.5) c = mix(c, c * 0.76, 0.5 + 0.5 * sin(q.y * 15.0 + sin(q.x * 3.0)));
      else { float land = smoothstep(0.05, 0.3, sin(q.x * 5.0 + 1.0) * sin(q.y * 4.0 + q.x * 2.0)); c = mix(vec3(0.2, 0.45, 0.85), vec3(0.32, 0.62, 0.32), land); c = mix(c, vec3(1.0), 0.4 * smoothstep(0.45, 0.9, sin(q.y * 9.0 + q.x * 6.0))); }
      col = mix(col, c * lit, smoothstep(1.0, 0.93, r) * vis); }
    if (pc.w > 2.5 && pc.w < 3.5) { vec2 e = vec2(q.x * 0.94 + q.y * 0.34, (q.y * 0.94 - q.x * 0.34) * 3.6); float rr = length(e);
      float ring = smoothstep(1.4, 1.5, rr) * smoothstep(2.3, 2.2, rr) * (0.7 + 0.3 * sin(rr * 26.0)); float hid = step(0.0, e.y) * step(r, 1.0);
      col = mix(col, vec3(0.96, 0.88, 0.68), ring * (1.0 - hid) * 0.85 * vis); }
    return col; }
  /* v364 THE STORMSPIRE'S STORM, SEEN FROM FAR OFF (sky.js says where it lies, how wide it stands and what its lightning is doing this instant: uStorm = bearing x, bearing z, half-width, how much of it is there;
     uStormF = flicker in the cloud, where along it, the bolt on the spire, the arc thrown out: which of four plus how bright). Worked in the storm's own units: q.x is -1 to 1 across the keep's bank of cloud,
     q.y is 0 at its foot. Drawn last, over the painted ranges and the high cloud, which are further off than it is; the land, which is nearer, is drawn after the sky and so stands in front of it. */
  uniform vec4 uStorm; uniform vec4 uStormF;
  vec3 farStorm(vec3 rd, vec3 col){
    if (uStorm.w <= 0.01) return col;
    float L = max(length(rd.xz), 0.001); vec2 hd = rd.xz / L; if (dot(hd, uStorm.xy) < 0.5) return col;
    float W = uStorm.z; vec2 q = vec2((hd.x * uStorm.y - hd.y * uStorm.x) / W, (rd.y / L - 0.03) / W);
    if (abs(q.x) > 3.2 || q.y < -0.5 || q.y > 2.6) return col;
    float vis = uStorm.w, day = 1.0 - uNight, ax = abs(q.x);
    float ak = floor(uStormF.w + 0.001), aa = fract(uStormF.w) / 0.98; /* the arc that leaves it for the masts: out to one side, level for a while, then down over the edge of the world */
    if (aa > 0.02) { float sd = ak < 1.5 ? -1.0 : 1.0; float reach = (ak < 0.5 || ak > 2.5) ? 1.0 : 0.64; float x = q.x * sd;
      if (x > 0.0 && x < 3.0 * reach) { float u = x / (3.0 * reach), yy = 0.68 + 1.1 * reach * u * (1.0 - u) - 1.2 * u * u + 0.035 * sin(x * 23.0 + ak * 2.1) + 0.018 * sin(x * 57.0 + ak);
        float dl = abs(q.y - yy); col += (vec3(0.85, 0.93, 1.0) * smoothstep(0.02 + 0.02 * u, 0.0, dl) * 1.6 + vec3(0.45, 0.55, 0.95) * smoothstep(0.18, 0.0, dl) * 0.22) * aa * vis; } }
    float nb = fbm(q * vec2(2.6, 5.0) + vec2(7.3, 1.1)); /* the bank of cloud the keep stands on */
    float bank = smoothstep(1.0, 0.8, length(vec2(q.x / 1.35, (q.y - 0.02) / (0.13 + 0.09 * nb))));
    vec3 bankC = mix(mix(uHorizon, vec3(0.62, 0.66, 0.76), 0.6), vec3(0.93, 0.95, 1.0), smoothstep(-0.05, 0.16, q.y) * 0.8) * (0.35 + 0.65 * day);
    col = mix(col, bankC, bank * vis);
    float keep = step(ax, 0.3) * step(0.06, q.y) * step(q.y, 0.2 + 0.03 * step(0.5, fract(ax * 16.0))); /* the keep: a curtain wall with teeth, a tower at each end, the hall, and the spire up to the storm light */
    keep = max(keep, step(abs(ax - 0.27), 0.055) * step(0.06, q.y) * step(q.y, 0.34));
    keep = max(keep, step(ax, 0.1) * step(0.06, q.y) * step(q.y, 0.36));
    keep = max(keep, step(ax, 0.05 * (1.0 - smoothstep(0.34, 0.72, q.y))) * step(0.3, q.y) * step(q.y, 0.72));
    col = mix(col, vec3(0.07, 0.07, 0.11) * (0.5 + 0.5 * day), keep * vis);
    col += vec3(1.0, 0.55, 0.18) * smoothstep(0.06, 0.0, length(q - vec2(0.0, 0.73))) * (0.8 + 0.7 * uStormF.z) * vis;
    float n1 = fbm(q * 2.4 + vec2(1.3, 4.0)), n3 = fbm(q * 5.5 + vec2(8.0, 2.0)); /* the storm over it: a stem, and an anvil spread flat on top of the stem */
    float stem = length(vec2(q.x / (0.62 + 0.18 * n1), (q.y - 1.25) / 0.62)), anv = length(vec2(q.x / (1.5 + 0.2 * n1), (q.y - 1.8) / (0.34 + 0.12 * n3)));
    float cloud = smoothstep(1.02, 0.86, min(stem, anv) + (n3 - 0.5) * 0.28), up = smoothstep(0.75, 2.1, q.y);
    vec3 cc = mix(vec3(0.10, 0.10, 0.16), vec3(0.34, 0.33, 0.44), up * (0.4 + 0.6 * n1)) * (0.3 + 0.7 * day); cc = mix(cc, uSunCol * 0.6, 0.18 * up * uSunAmt);
    cc += vec3(0.75, 0.8, 1.0) * uStormF.x * smoothstep(0.75, 0.0, length(q - vec2(uStormF.y, 1.35))) * 1.1;
    float veil = smoothstep(0.75, 0.3, ax) * smoothstep(0.2, 0.5, q.y) * smoothstep(1.0, 0.7, q.y) * (0.55 + 0.45 * sin(q.x * 60.0 + q.y * 9.0)); /* rain hanging under it */
    col = mix(col, vec3(0.2, 0.2, 0.28) * (0.4 + 0.6 * day), veil * 0.33 * vis * (1.0 - keep));
    col = mix(col, cc, cloud * vis);
    if (uStormF.z > 0.01) { float jag = (0.05 * sin(q.y * 31.0) + 0.03 * sin(q.y * 77.0 + 1.0)) * smoothstep(0.74, 0.9, q.y); /* the bolt down on to the spire */
      col += vec3(0.9, 0.95, 1.0) * smoothstep(0.024, 0.0, abs(q.x - jag)) * step(0.74, q.y) * step(q.y, 1.08) * uStormF.z * 1.8 * vis; }
    return col; }
  ${RANGES}void main(){
    vec3 rd = normalize(uFwd + uRight * vP.x * uTan * uAspect + uUp * vP.y * uTan);
    float h = rd.y;
    vec3 col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55));
    if (h < 0.0) col = mix(uHorizon, uHorizon * 0.82, clamp(-h * 4.0, 0.0, 1.0));
    float s = max(dot(rd, uSun), 0.0);
    col += uSunCol * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.4 + pow(s, 6.0) * 0.18) * uSunAmt;
    if (uStar > 0.02 && h > 0.0) { vec2 sv = vec2(atan(rd.x, rd.z) * 38.0, asin(clamp(rd.y, -1.0, 1.0)) * 60.0); vec2 ci = floor(sv); float hh = h21(ci);
      if (hh > 0.93) { vec2 f = fract(sv) - 0.5 - (vec2(h21(ci + 7.1), h21(ci + 3.7)) - 0.5) * 0.6; float tw = 0.75 + 0.25 * sin(uTime * (1.0 + hh * 3.0) + hh * 40.0); float sz = 0.05 + (hh - 0.93) * 1.6;
        col += vec3(0.95, 0.96, 1.0) * smoothstep(sz, 0.0, length(f)) * tw * uStar * smoothstep(0.0, 0.12, h) * 0.9; } }
    for (int i = 0; i < 3; i++) col = planet(rd, col, uPl[i], uPc[i], uStar);
    if (RK > 2.5 && h > -0.03) { /* v322 Halo's ring, drawn in the sky itself and in true perspective (Dude: "the perspective is not what it should be at all"; it was a flat stripe laid over the picture). You stand on a world
         of radius 1 at about thirty degrees north; the ring lies in the plane of its equator from 1.5 to 2.5 radii out. Each sight line is carried to that plane: where it lands between the two edges there is ring.
         So it is a great bow from horizon to horizon, broad overhead and drawn thin toward the ends, behind the mesas and behind everything that stands on the ground. */
      vec3 N = vec3(0.0, 0.5, -0.866); float dn = dot(rd, N); float tt = -0.5 / min(dn, -0.0001);
      if (dn < 0.0) { vec3 P = rd * tt + vec3(0.0, 1.0, 0.0); float r = length(P);
        float a = smoothstep(1.48, 1.53, r) * smoothstep(2.5, 2.4, r);
        a *= 0.6 + 0.4 * sin(r * 41.0) * sin(r * 13.0 + 1.0); a *= 1.0 - 0.8 * smoothstep(1.93, 1.955, r) * smoothstep(2.02, 1.995, r); a *= 1.0 - 0.5 * smoothstep(2.2, 2.215, r) * smoothstep(2.25, 2.235, r);
        a *= smoothstep(-0.03, 0.12, h);
        vec3 rc = mix(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.86, 0.62), smoothstep(1.5, 2.5, r));
        col = mix(col, rc * (1.12 + 0.2 * uNight), a * (0.74 + 0.16 * uNight)); } }
    col = farRanges(rd, col, uHorizon, uZenith);
    if (uClouds > 0.01 && h > 0.0) {
      vec2 uv = rd.xz / (h + 0.12) * 1.4 + vec2(uTime * 0.012, uTime * 0.004);
      float c = fbm(uv); float cov = smoothstep(0.62 - 0.25 * uClouds, 0.95, c) * smoothstep(0.0, 0.18, h);
      vec3 lit = mix(vec3(0.92, 0.94, 1.0), uSunCol * 1.05, 0.25 + 0.5 * pow(s, 4.0)) * (0.4 + 0.6 * (1.0 - uNight));
      vec3 shade = mix(uHorizon, vec3(0.55, 0.6, 0.7), 0.5) * (0.45 + 0.55 * (1.0 - uNight));
      col = mix(col, mix(shade, lit, smoothstep(0.4, 0.95, c)), cov * 0.9);
    }
    col = farStorm(rd, col);
    gl_FragColor = vec4(tonemap(col), 1.0);
  }`;
  const LVS = `attribute vec3 aPos; uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; void main(){ gl_Position = uPVR * vec4((aPos - uCamHi) - uCamLo, 1.0); }`;
  const LFS = `precision mediump float; uniform vec4 uColor; void main(){ gl_FragColor = uColor; }`;

  /* ---- the painted ground: five pictures that repeat (grass, sand, rock, earth, water), fetched once, drawn by the terrain shader ----
     Each sits on a texture unit of its own (8 to 12), with a grey pixel there until its picture has come, so the shader always has something to read.
     A phone with fewer than 16 units keeps the old drawn ground. */
  const GROUND = { unit0: 8, files: ['assets/g_grass.jpg', 'assets/g_sand.jpg', 'assets/g_rock.jpg', 'assets/g_earth.jpg', 'assets/g_water.jpg'], tex: [], mean: [], got: 0, ready: false, ok: true };
  function loadGround() {
    if (GROUND.tex.length) return; GROUND.ok = (gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) || 8) >= 16;
    const where = (f) => (typeof window !== 'undefined' && window.STRATAKIN_ASSETS && window.STRATAKIN_ASSETS[f]) || f;
    GROUND.files.forEach((f, k) => { const t = gl.createTexture(); GROUND.tex[k] = t; GROUND.mean[k] = [0.5, 0.5, 0.5]; gl.activeTexture(gl.TEXTURE0 + (GROUND.ok ? GROUND.unit0 + k : 0)); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
      if (!GROUND.ok || typeof Image === 'undefined') return; const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; GROUND.mean[k] = [r / n, g / n, b / n];
          gl.activeTexture(gl.TEXTURE0 + GROUND.unit0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)); /* ground seen at a glancing angle stays crisp */
          gl.activeTexture(gl.TEXTURE0); if (++GROUND.got === GROUND.files.length) GROUND.ready = true; } catch (err) { console.warn('ground picture ' + f + ': ' + err.message); } };
      im.onerror = () => console.warn('ground picture not loaded: ' + f); im.src = where(f); });
    gl.activeTexture(gl.TEXTURE0); }
  function groundUniforms() { const on = GROUND.ready && GROUND.ok && state.groundArt !== false && state.groundHere; state.groundReady = GROUND.ready; state.groundGot = GROUND.got; gl.uniform1f(loc.uGT, on ? 1 : 0); if (!on) return;
    for (let k = 0; k < 5; k++) { gl.activeTexture(gl.TEXTURE0 + GROUND.unit0 + k); gl.bindTexture(gl.TEXTURE_2D, GROUND.tex[k]); gl.uniform3fv(loc['uGM' + k], GROUND.mean[k]); } gl.activeTexture(gl.TEXTURE0); }
  /* ---- painted effects (made on Higgsfield, assets/fx_*.jpg): a strip of frames on black, drawn on a square that faces the camera and ADDED to the scene, so black is nothing and flame is light ----
     spriteAtlas(name, file, cols, rows, frames) fetches one; render() draws extras.sprites = [{ name, x, y, z, size, frame, alpha }] after the world. */
  const SPR = { prog: null, loc: {}, buf: null, atlas: {} };
  function spriteAtlas(name, file, cols, rows, frames, solid) { if (SPR.atlas[name] || typeof Image === 'undefined') return; const a = SPR.atlas[name] = { tex: null, cols, rows, frames: frames || cols * rows, ready: false, solid: solid || 0 }; /* solid 0: pure light, added to the scene (fire, lightning). Above 0 the bright parts also cover what is behind them, so leaves, water and rock have body against a bright sky */
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { a.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 6); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); a.ready = true; } catch (err) { console.warn('effect ' + name + ': ' + err.message); } };
    im.onerror = () => console.warn('effect picture not loaded: ' + file); im.src = (typeof window !== 'undefined' && window.STRATAKIN_ASSETS && window.STRATAKIN_ASSETS[file]) || file; }
  const spriteReady = (name) => !!(SPR.atlas[name] && SPR.atlas[name].ready);
  function drawSprites(list, pv, cam) {
    if (!SPR.prog) { SPR.prog = compile(`attribute vec2 aQ; uniform mat4 uPV; uniform mat4 uPVR; uniform vec3 uCamHi; uniform vec3 uCamLo; uniform vec3 uC; uniform vec3 uR; uniform vec3 uU; uniform float uS; uniform vec4 uUV; varying vec2 vT;
        void main(){ vT = uUV.xy + vec2(aQ.x * 0.5 + 0.5, 0.5 - aQ.y * 0.5) * uUV.zw; gl_Position = uPVR * vec4(((uC - uCamHi) - uCamLo) + (uR * aQ.x + uU * aQ.y) * uS, 1.0); }`,
        `precision mediump float; uniform sampler2D uT; uniform float uA; uniform float uK; varying vec2 vT; void main(){ vec3 c = texture2D(uT, vT).rgb * uA; gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)) * uK, 0.0, 1.0)); }`);
      for (const n of ['uPV', 'uPVR', 'uCamHi', 'uCamLo', 'uC', 'uR', 'uU', 'uS', 'uUV', 'uT', 'uA', 'uK']) SPR.loc[n] = gl.getUniformLocation(SPR.prog, n); SPR.loc.aQ = gl.getAttribLocation(SPR.prog, 'aQ');
      SPR.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SPR.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); }
    const L = SPR.loc, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    gl.useProgram(SPR.prog); gl.uniformMatrix4fv(L.uPV, false, pv); relSend(L); gl.uniform3f(L.uR, cy, 0, -sy); gl.uniform3f(L.uU, sy * sp, cp, cy * sp); gl.uniform1i(L.uT, 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, SPR.buf); gl.enableVertexAttribArray(L.aQ); gl.vertexAttribPointer(L.aQ, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0 + 6);
    for (const q of list) { const a = SPR.atlas[q.name]; if (!a || !a.ready) continue; const f = Math.max(0, Math.min(a.frames - 1, Math.floor(q.frame))), cx = f % a.cols, cyy = Math.floor(f / a.cols);
      gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform4f(L.uUV, cx / a.cols, cyy / a.rows, 1 / a.cols, 1 / a.rows); gl.uniform3f(L.uC, q.x, q.y, q.z); gl.uniform1f(L.uS, q.size); gl.uniform1f(L.uA, q.alpha == null ? 1 : q.alpha); gl.uniform1f(L.uK, a.solid); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disableVertexAttribArray(L.aQ); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); }
  function compile(vs, fs) {
    const p = gl.createProgram(); const graded = fs.indexOf('uGrade') >= 0;
    const gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    fs = fs.replace('/*SHADOW*/', SHADOW_GLSL(gl2));
    if (gl2) { vs = '#version 300 es\n#define attribute in\n#define varying out\n' + vs; fs = '#version 300 es\n#define varying in\n#define texture2D texture\nout highp vec4 fragOut;\n#define gl_FragColor fragOut\n' + fs; }
    else { if (fs.indexOf('dFdx') >= 0) { gl.getExtension('OES_standard_derivatives'); fs = '#extension GL_OES_standard_derivatives : enable\n' + fs; } }
    const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    if (graded) GRADED.push({ p, loc: gl.getUniformLocation(p, 'uGrade') });
    return p;
  }

  function init(cv, mobile) {
    canvas = cv; isMobile = mobile;
    const opts = { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false };
    gl = cv.getContext('webgl2', opts);
    if (!gl) { gl = cv.getContext('webgl', opts) || cv.getContext('experimental-webgl', opts); if (!gl) throw new Error('WebGL is not available'); if (!gl.getExtension('OES_element_index_uint')) throw new Error('32-bit indices unsupported'); }
    try { zBits = gl.getParameter(gl.DEPTH_BITS) || 24; } catch (e) { zBits = 24; } if (zBits < 16) zBits = 16;
    prog = compile(VS, FS);
    for (const n of ['aPos', 'aCol', 'aMat', 'aNorm']) loc[n] = gl.getAttribLocation(prog, n);
    for (const n of ['uTG', 'uTS', 'uTR', 'uTE', 'uTW', 'uGT', 'uGM0', 'uGM1', 'uGM2', 'uGM3', 'uGM4']) loc[n] = gl.getUniformLocation(prog, n);
    gl.useProgram(prog); ['uTG', 'uTS', 'uTR', 'uTE', 'uTW'].forEach((n, k) => { if (loc[n]) gl.uniform1i(loc[n], GROUND.unit0 + k); }); loadGround();
    for (const n of ['uEyeV', 'uZPush', 'uFeet', 'uPV', 'uPVR', 'uCamHi', 'uCamLo', 'uModel', 'uTime', 'uWave', 'uCam', 'uDay', 'uFog', 'uFogNear', 'uFogFar', 'uAmbient', 'uLights', 'uLightR', 'uAlpha', 'uTint', 'uSkyMul', 'uSun', 'uSunCol', 'uZenith', 'uGrid', 'uSunAmt', 'uQuality', 'uPlayer', 'uBladeShade', 'uTurf', 'uShadow', 'uLightPV', 'uShadowOn', 'uShadowTexel', 'uFogSky', 'uCoreGlow', 'uMist', 'uHM', 'uHMO', 'uSeason', 'uGlowPts', 'uNight', 'uClue']) loc[n] = gl.getUniformLocation(prog, n);
    skyProg = compile(SVS, SFS); sloc.aPos = gl.getAttribLocation(skyProg, 'aPos'); for (const n of ['uKind', 'uFwd', 'uRight', 'uUp', 'uTan', 'uAspect', 'uHorizon', 'uZenith', 'uSun', 'uSunCol', 'uSunAmt', 'uTime', 'uClouds', 'uNight', 'uStar', 'uPl', 'uPc', 'uStorm', 'uStormF']) sloc[n] = gl.getUniformLocation(skyProg, n);
    initGrass(); initEntityProg(); initShadows();
    skyBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    lineProg = compile(LVS, LFS);
    lloc.aPos = gl.getAttribLocation(lineProg, 'aPos'); lloc.uPV = gl.getUniformLocation(lineProg, 'uPV'); for (const n of ['uPVR', 'uCamHi', 'uCamLo']) lloc[n] = gl.getUniformLocation(lineProg, n); lloc.uColor = gl.getUniformLocation(lineProg, 'uColor');
    lineBuf = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    state.viewDist = mobile ? 48 : 80; // as far as the land is built around you (3 chunks on a phone, 5 on a desktop)
    resize();
  }
  // graphics presets: what the phone can afford. full: everything; balanced: lighter grass, fewer pixels; light: no shadows, sparse grass, screen pixels
  const QUALITY = { full: { shadows: true, grassQuality: 1, dprCap: null, outlines: true, viewMul: 1 }, balanced: { shadows: true, grassQuality: 0.7, dprCap: 1.4, outlines: true, viewMul: 0.9 }, light: { shadows: false, grassQuality: 0.5, dprCap: 1.0, outlines: true, viewMul: 0.75 } };
  function setQuality(name) {
    const Q = QUALITY[name] || QUALITY.full; state.quality = QUALITY[name] ? name : 'full';
    state.shadows = Q.shadows; state.grassQuality = Q.grassQuality; state.dprCap = Q.dprCap; state.outlines = Q.outlines; state.viewDist = Math.round((isMobile ? 48 : 80) * Q.viewMul);
    try { localStorage.setItem('stratakin-gfx', state.quality); } catch (e) {}
    resize();
  }
  try { const g = localStorage.getItem('stratakin-gfx'); if (g && QUALITY[g]) state.pendingQuality = g; } catch (e) {}
  // frame rate, smoothed, for the HUD
  let fpsT = 0, fpsN = 0; state.fps = 0;
  function tickFps() { const now = performance.now(); if (fpsT === 0) { fpsT = now; return; } fpsN++; if (now - fpsT >= 1000) { state.fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; adapt(state.fps); } }
  // automatic resolution: a phone that cannot hold a smooth frame quietly draws fewer pixels (down to 60% of its normal sharpness), and goes back
  // up once there is headroom. Judged over a few seconds so a single hitch (a chunk building, a save) does not change anything
  state.dynScale = 1; let slowSecs = 0, fastSecs = 0;
  function adapt(fps) {
    if (!isMobile || document.hidden) return;
    if (fps < 42) { slowSecs++; fastSecs = 0; } else if (fps > 56) { fastSecs++; slowSecs = 0; } else { slowSecs = Math.max(0, slowSecs - 1); fastSecs = 0; }
    if (slowSecs >= 3 && state.dynScale > 0.6) { state.dynScale = Math.max(0.6, +(state.dynScale - 0.1).toFixed(2)); slowSecs = 0; resize(); }
    else if (slowSecs >= 5 && state.dynScale <= 0.6 && !window.__lowGeo) { window.__lowGeo = true; slowSecs = 0; } /* still slow at the lowest resolution: new Kin and new trees are built with fewer facets from here on */
    else if (slowSecs >= 5 && state.dynScale <= 0.6 && window.__lowGeo && !state.autoLean) { state.autoLean = 1; state.grassQuality = Math.min(state.grassQuality, 0.5); slowSecs = 0; } /* still slow: thinner grass */
    else if (slowSecs >= 5 && state.autoLean === 1) { state.autoLean = 2; state.shadowsWere = state.shadows; state.shadows = false; slowSecs = 0; } /* then no cast shadows, which halves what is drawn */
    else if (slowSecs >= 5 && state.autoLean === 2 && state.dynScale > 0.45) { state.dynScale = Math.max(0.45, +(state.dynScale - 0.05).toFixed(2)); slowSecs = 0; resize(); } /* and last, fewer pixels still: a soft picture that moves beats a sharp one that stutters */
    else if (fastSecs >= 12 && state.autoLean === 2 && state.dynScale >= 0.9) { state.shadows = state.shadowsWere; state.autoLean = 1; fastSecs = 0; } /* shadows come back once there is room for them */
    else if (fastSecs >= 8 && state.dynScale < 1) { state.dynScale = Math.min(1, +(state.dynScale + 0.1).toFixed(2)); fastSecs = 0; resize(); }
  }
  function resize() {
    const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, state.dprCap || (isMobile ? 2.25 : 2)) * (state.dynScale || 1));
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function upload(mb) {
    if (mb.empty()) return null;
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, mb.pos.subarray(0, mb.nv * 3), gl.STATIC_DRAW);
    const cbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cbo); gl.bufferData(gl.ARRAY_BUFFER, mb.col.subarray(0, mb.nv * 4), gl.STATIC_DRAW);
    const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mb.idx.subarray(0, mb.ni), gl.STATIC_DRAW);
    const out = { vbo, cbo, ibo, count: mb.ni, nbo: null, bbo: null, mbo: null, tris: mb.ni / 3, chunk: mb.chunk };
    if (mb.chunk) { let a = 1e9, b = -1e9; const P = mb.pos; for (let i = 1, n = mb.nv * 3; i < n; i += 3) { const y = P[i]; if (y < a) a = y; if (y > b) b = y; } out.y0 = a; out.y1 = b; } // how high the chunk's land actually reaches: culling uses it
    if (mb.chunk) { out.mbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.mbo); gl.bufferData(gl.ARRAY_BUFFER, mb.mat.subarray(0, mb.nv), gl.STATIC_DRAW);
      const n8 = new Int8Array(mb.nv * 3); const nr = mb.nrm; for (let i = 0; i < mb.nv * 3; i++) n8[i] = Math.max(-127, Math.min(127, Math.round(nr[i] * 127))); out.nbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.nbo); gl.bufferData(gl.ARRAY_BUFFER, n8, gl.STATIC_DRAW); }
    else if (mb.nrm) { out.nbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.nbo); gl.bufferData(gl.ARRAY_BUFFER, mb.nrm.subarray(0, mb.nv * 3), gl.STATIC_DRAW); out.bbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.bbo); gl.bufferData(gl.ARRAY_BUFFER, mb.bone.subarray(0, mb.nv), gl.STATIC_DRAW); if (mb.bone2) { out.b2bo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.b2bo); gl.bufferData(gl.ARRAY_BUFFER, mb.bone2.subarray(0, mb.nv * 2), gl.STATIC_DRAW); } }
    return out;
  }
  function freeMesh(m) { if (!m) return; gl.deleteBuffer(m.vbo); gl.deleteBuffer(m.cbo); gl.deleteBuffer(m.ibo); if (m.nbo) gl.deleteBuffer(m.nbo); if (m.bbo) gl.deleteBuffer(m.bbo); if (m.mbo) gl.deleteBuffer(m.mbo); if (m.uvbo) gl.deleteBuffer(m.uvbo); if (m.b2bo) gl.deleteBuffer(m.b2bo); if (m.tex) gl.deleteTexture(m.tex); }
  function drawMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.cbo); gl.enableVertexAttribArray(loc.aCol); gl.vertexAttribPointer(loc.aCol, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    if (m.mbo) { gl.bindBuffer(gl.ARRAY_BUFFER, m.mbo); gl.enableVertexAttribArray(loc.aMat); gl.vertexAttribPointer(loc.aMat, 1, gl.UNSIGNED_BYTE, false, 0, 0); } else { gl.disableVertexAttribArray(loc.aMat); gl.vertexAttrib1f(loc.aMat, 0); }
    if (m.nbo && m.chunk) { gl.bindBuffer(gl.ARRAY_BUFFER, m.nbo); gl.enableVertexAttribArray(loc.aNorm); gl.vertexAttribPointer(loc.aNorm, 3, gl.BYTE, true, 0, 0); } else { gl.disableVertexAttribArray(loc.aNorm); gl.vertexAttrib3f(loc.aNorm, 0, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
  }
  // an entity mesh through the entity program (normals, bones)
  function drawEntityMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.enableVertexAttribArray(eloc.aPos); gl.vertexAttribPointer(eloc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.cbo); gl.enableVertexAttribArray(eloc.aCol); gl.vertexAttribPointer(eloc.aCol, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    if (m.nbo) { gl.bindBuffer(gl.ARRAY_BUFFER, m.nbo); gl.enableVertexAttribArray(eloc.aNorm); gl.vertexAttribPointer(eloc.aNorm, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, m.bbo); gl.enableVertexAttribArray(eloc.aBone); gl.vertexAttribPointer(eloc.aBone, 1, gl.FLOAT, false, 0, 0); }
    else { gl.disableVertexAttribArray(eloc.aNorm); gl.vertexAttrib3f(eloc.aNorm, 0, 1, 0); gl.disableVertexAttribArray(eloc.aBone); gl.vertexAttrib1f(eloc.aBone, 0); }
    if (eloc.aUV >= 0) { if (m.uvbo) { gl.bindBuffer(gl.ARRAY_BUFFER, m.uvbo); gl.enableVertexAttribArray(eloc.aUV); gl.vertexAttribPointer(eloc.aUV, 2, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(eloc.aUV); gl.vertexAttrib2f(eloc.aUV, -1, -1); } }
    if (eloc.aBone2 >= 0) { if (m.b2bo) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b2bo); gl.enableVertexAttribArray(eloc.aBone2); gl.vertexAttribPointer(eloc.aBone2, 2, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(eloc.aBone2); gl.vertexAttrib2f(eloc.aBone2, 0, 0); } }
    if (m.tex && m.texReady) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(eloc.uTex, 3); gl.uniform1f(eloc.uUseTex, 1); gl.activeTexture(gl.TEXTURE0); } else gl.uniform1f(eloc.uUseTex, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
  }
  /* a flat painted board: a quad w wide and h tall standing on its bottom edge, facing +z, with a picture drawn on a canvas as its texture.
     Shop boards on the false fronts of a frontier town, wanted posters. Made once per key and kept */
  const canvasMeshes = new Map();
  function canvasMesh(key, w, h, cw, ch, draw) {
    if (canvasMeshes.has(key)) return canvasMeshes.get(key); if (!gl) return null;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const ctx = cv.getContext('2d'); try { draw(ctx, cw, ch); } catch (e) { console.warn('board: ' + e.message); }
    const hw = w / 2, P = new Float32Array([-hw, 0, 0, hw, 0, 0, hw, h, 0, -hw, h, 0]), N = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), C = new Uint8Array(16).fill(255);
    const T = new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), bone = new Float32Array(4), bone2 = new Float32Array(8), IX = new Uint32Array([0, 1, 2, 0, 2, 3]);
    const mk = (arr, el) => { const b = gl.createBuffer(); gl.bindBuffer(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b); gl.bufferData(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
    const m = { vbo: mk(P), cbo: mk(C), nbo: mk(N), bbo: mk(bone), b2bo: mk(bone2), uvbo: mk(T), ibo: mk(IX, true), count: 6, tris: 2, tex: null, texReady: false, board: true };
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    const pot = (cw & (cw - 1)) === 0 && (ch & (ch - 1)) === 0; if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); m.tex = t; m.texReady = true;
    canvasMeshes.set(key, m); return m;
  }
  /* a model read from a GLB file (see glb.js): its streams straight onto the card, and its texture decoded in the background, shrunk to fit a phone */
  function glbUpload(d) {
    if (!gl || !d || !d.IX || !d.IX.length) return null; const mk = (arr, el) => { const b = gl.createBuffer(); gl.bindBuffer(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b); gl.bufferData(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
    const m = { vbo: mk(d.P), cbo: mk(d.C), nbo: mk(d.N), bbo: mk(d.bone), b2bo: mk(d.bone2), uvbo: mk(d.T), ibo: mk(d.IX, true), count: d.IX.length, tris: d.IX.length / 3, tex: null, texReady: false, glb: true };
    m.texWait = !!(d.image && typeof createImageBitmap !== 'undefined'); /* a model with a picture is not shown until the picture is on the card: no white figure for a frame or two */
    if (m.texWait) {
      const blob = new Blob([d.image.bytes], { type: d.image.mime || 'image/png' }), cap = d.maxTex || 1024;
      createImageBitmap(blob).then(bmp => { const big = Math.max(bmp.width, bmp.height); if (big <= cap) return bmp; const k = cap / big; return createImageBitmap(bmp, { resizeWidth: Math.max(1, Math.round(bmp.width * k)), resizeHeight: Math.max(1, Math.round(bmp.height * k)), resizeQuality: 'high' }); })
        .then(bmp => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
          const pot = (bmp.width & (bmp.width - 1)) === 0 && (bmp.height & (bmp.height - 1)) === 0, gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
          if (pot || gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (!pot && !gl2) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
          gl.activeTexture(gl.TEXTURE0); m.tex = t; m.texReady = true; m.texW = bmp.width; m.texH = bmp.height; })
        .catch(err => { m.texFailed = true; console.warn('GLB texture: ' + err.message); });
    }
    return m;
  }

  // ---------- chunk meshing ----------
  // material classes for the fragment shader: 1 grass top, 2 sand, 3 rock, 4 earth, 5 snow, 6 wood, 7 leaves, 8 lava, 9 tiles, 10 plaster, 11 cobbles, 12 thatch, 13 slate, 14 dressed stone, 15 basalt, 16 cloud
  const MAT_OF = {}; for (const [ids, m] of [[[B.SAND, B.DUNE, B.SALTCRUST], 2], [[B.STONE, B.GRAVEL, B.MOSS, B.COPPER, B.IRON, B.EMBER, B.GOLD, B.DIAMOND, B.BEDROCK, B.RUBBLE, B.SELENITE, B.TYCHO, B.AMBER, B.REGOLITH, B.BOULDER], 3], [[B.DIRT], 4], [[B.SNOW], 5], [[B.PLANKS, B.LOG, B.BIRCHLOG, B.PALMLOG, B.BEAM, B.DOOR, B.DOOR_OPEN, B.LADDER, B.CHEST], 6], [[B.LEAVES, B.BERRYLEAF, B.NEEDLES, B.CACTUS], 7], [[B.LAVA], 8], [[B.TILES], 9], [[B.PLASTER, B.SALTROOF], 10], [[B.COBBLE], 11], [[B.THATCH, B.WEAVE, B.SAIL], 12], [[B.SLATE], 13], [[B.MASONRY, B.SLIT, B.FORTSTONE], 14], [[B.BASALT], 15], [[B.CLOUD], 16], [[B.BRICK], 17], [[B.HALFTIMBER, B.HALFTIMBER_O, B.HALFTIMBER_W], 19], [[B.HALOWALL], 20]]) for (const id of ids) MAT_OF[id] = m;
  const scratchOpaque = new MeshBuilder(16384, false, true), scratchWater = new MeshBuilder(2048, false, true), scratchGlass = new MeshBuilder(512, false, true), scratchGrass = new MeshBuilder(8192, false, true);
  const SLOPE_MAX = 6; // the land as the world makes it never steps more than two blocks between neighbours, so all of it is one smooth skin. A sharper drop than this was built or cut by somebody (a railway cutting, a tunnel mouth, the edge of a platform) and stays a square face
  const SOIL = new Set([B.GRASS, B.DIRT, B.SAND, B.SNOW, B.GRAVEL, B.STONE, B.MOSS, B.GLOWGRASS, B.REGOLITH, B.DUNE, B.SALTCRUST]);
  // things that stand on the ground without stopping it from sloping: air, leaves, trunks, bushes, flowers, pebbles, torches, chests...
  const DECOR = (b) => b === B.AIR || isLeaf(b) || isTrunk(b) || b === B.BERRY || BLOCKS[b].partial;
  // the exposed soil top of a column, and the water surface over it if any. Anything hanging overhead with air under it (a sky island,
  // a bridge, a gate lintel, a cloud city) is looked through: it is the ground below that is the land and gets smoothed. A solid block
  // sitting right on the soil covers it, and covered soil stays square so whatever stands on it has a flat footing.
  function soilScan(get, x, z) {
    let t = -1, wt = -1, cov = -1, rail = false;
    for (let y = WH - 1; y > 0; y--) {
      const b = get(x, y, z);
      if (b === B.RAIL || b === B.CART) { rail = true; continue; }
      if (DECOR(b)) continue;
      if (b === B.WATER || b === B.BRINE) { if (wt < 0) wt = y + 1; continue; }
      if (SOIL.has(b)) { if (rail) cov = y; else t = y; break; } // a track bed is built ground: dead level under the rails, never smoothed up over them or down away from them; the land beside it runs up to it
      if (y <= 1) break;
      if (SOIL.has(get(x, y - 1, z))) { cov = y; break; } // standing on the ground: it covers the soil, and counts as ground at its own level (paving, a floor slab under a wall; a wall set straight on the turf gets a little bank against its foot). Otherwise it floats over it: keep looking down
    }
    return [t, wt, cov]; // cov: where the land meets something built here, so the ground beside it can run up to it smoothly
  }
  const ROOFB = (b) => b === B.TILES || b === B.SLATE || b === B.THATCH || b === B.SAIL || b === B.SALTROOF;
  const ROUNDY = new Set([B.PLASTER, B.BEAM, B.MASONRY, B.BRICK, B.HALOWALL, B.HALFTIMBER, B.HALFTIMBER_O, B.HALFTIMBER_W]);
  const SIGNABLE = new Set([B.EMBER, B.BERRY, B.COPPER, B.VOID, B.IRON, B.GOLD, B.GLOWWORM, B.LOG, B.MOONGLOW, B.CLOUD, B.SELENITE, B.BERRYLEAF, B.AMBER]);
  const WALLY = (b) => b === B.PLANKS || b === B.PLASTER || b === B.BEAM || b === B.MASONRY || b === B.BRICK || b === B.HALOWALL || b === B.HALFTIMBER || b === B.HALFTIMBER_O || b === B.HALFTIMBER_W || b === B.IRONWALL || b === B.VOIDWALL || b === B.SELGLASS;
  const surfCov = new Int16Array(18 * 18), surfCut = new Uint8Array(18 * 18); const surfTop = new Int16Array(18 * 18), surfWet = new Int16Array(18 * 18), cornerH = new Float32Array(17 * 17); const cornerCol = new Float32Array(17 * 17 * 6); const cornerTurf = new Float32Array(17 * 17); const cornerSky = new Float32Array(17 * 17);
  const FLOWERS = [[0.95, 0.85, 0.25], [0.95, 0.95, 0.95], [0.85, 0.35, 0.55], [0.6, 0.5, 0.95], [0.95, 0.5, 0.25]];
  let chunkProbe = null;
  /* how far a face seen from behind is set back (see VS): sixteen steps of whatever depth buffer this card gave us, in the shader's own measure (-1 to 1). A test can set it (R._zPush) to prove the rule decides */
  let zBits = 0, zPushK = 16; const zPush = () => zPushK * 2 / Math.pow(2, zBits || 24); /* zBits is read once, in init, while the screen's own buffer is the one bound: asked later it can answer for the little 16-bit buffer the portraits are drawn into */
  function buildChunk(world, chunk) { /* v342: whatever the mesher says is solid while it builds this chunk belongs to the chunk (Solids, player.js), and is said afresh each time it is built */
    const own = typeof Solids !== 'undefined' && Solids.chunkBegin; if (own) Solids.chunkBegin(world, chunk.cx + ',' + chunk.cz); try { return buildChunk0(world, chunk); } finally { if (own) Solids.chunkEnd(); } }
  function buildChunk0(world, chunk) {
    const cx = chunk.cx, cz = chunk.cz, ox = cx * CH, oz = cz * CH;
    const lod = chunk.lod = chunk.wantLod || 0; // 1 = far: no surface studs, fewer facets on leaves and clouds
    const nb = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(world.chunks.get((cx + dx) + ',' + (cz + dz)) || null);
    const chunkAt = (x, z) => nb[((x < 0 ? 0 : x > 15 ? 2 : 1) * 3) + (z < 0 ? 0 : z > 15 ? 2 : 1)];
    const get = (x, y, z) => {
      if (y < 0) return B.BEDROCK; if (y >= WH) return B.AIR;
      const c = chunkAt(x, z); if (!c) return B.AIR;
      return c.blocks[(((x + 16) & 15) * CH + ((z + 16) & 15)) * WH + y];
    };
    let atl = null; { const AT = world.atlantis; if (AT && AT.halls) { const W = WORLD_W, ax = ((AT.x - ox) % W + W * 1.5) % W - W / 2 + 0.5, az = ((AT.z - oz) % W + W * 1.5) % W - W / 2 + 0.5; if (Math.abs(ax - 8) < AT.RH + 22 && Math.abs(az - 8) < AT.RH + 22) atl = { x: ax, z: az, y: AT.y, RH: AT.RH, RV: AT.RV, A: AT }; } }
    const atlRill = (x, z) => { const A = atl.A; if (!A.rills) return false; const dx = x + 0.5 - atl.x, dz = z + 0.5 - atl.z, r2 = dx * dx + dz * dz; if (r2 < 256 || r2 > 1090) return false; for (const q of A.rills) if (dx * q.c + dz * q.s > 0 && Math.abs(dz * q.c - dx * q.s) <= 1.05) return true; return false; };
    const atlIn = (x, y, z) => { const dx = x + 0.5 - atl.x, dz = z + 0.5 - atl.z, dy = y - atl.y, q = (dx * dx + dz * dz) / (atl.RH * atl.RH); if (dy < -4.5 || q > 1.03) return false; return dy <= 0 || q + dy * dy / (atl.RV * atl.RV) < 1.04; };
    const skyAt = (x, y, z) => {
      if (y >= WH) return 1;
      if (atl && atlIn(x, y, z)) return 0.92; // under the dome of Atlantis it is light, however much sea lies over it
      const c = chunkAt(x, z); if (!c) return 1;
      const top = c.topFor((x + 16) & 15, y, (z + 16) & 15);
      if (y >= top) return jc(x, y, z, 1);
      return jc(x, y, z, Math.max(0, 1 - (top - y) * 0.11));
    };
    // the Lost World: how each great tree of this chunk stands (the same numbers in every chunk that draws a part of it), and the shade the crowns throw on the forest floor
    const jGeom = (t) => { const T = t.t, size = T.size, giant = size === 'giant', big = size === 'big', off = giant ? 1 : 0.5, hs = (k) => U.hash3(ox + t.x, k, oz + t.z, 733), lean = size === 'fern' ? 1.2 : size === 'banana' ? 0.5 : giant ? 1.7 : big ? 1.3 : 1.0;
      return { T, size, giant, big, H: T.height, X: t.x + off, Z: t.z + off, gy: t.h + 1, hs, lx0: (hs(4) - 0.5) * lean, lz0: (hs(5) - 0.5) * lean, cr: giant ? 5.6 : big ? 4.3 : 3.2, reach: giant ? 7.4 : big ? 5.2 : 3.4, canopy: size !== 'fern' && size !== 'banana' }; };
    let jcov = null, jcovH = null;
    if (chunk.jtrees) { jcov = new Float32Array(324); jcovH = new Float32Array(324).fill(999);
      for (const t of chunk.jtrees) { const g = jGeom(t); if (!g.canopy) continue; const R = g.reach + g.cr * 0.8, px = g.X + g.lx0, pz = g.Z + g.lz0, yb = g.gy + g.H * 0.74;
        for (let x = Math.max(-1, Math.floor(px - R)); x <= Math.min(16, Math.ceil(px + R)); x++) for (let z = Math.max(-1, Math.floor(pz - R)); z <= Math.min(16, Math.ceil(pz + R)); z++) { const d = Math.hypot(x + 0.5 - px, z + 0.5 - pz); if (d >= R) continue; const i = (x + 1) * 18 + z + 1, v = Math.min(1, (R - d) / (R * 0.45)); if (v > jcov[i]) jcov[i] = v; if (yb < jcovH[i]) jcovH[i] = yb; } } }
    const jc = (x, y, z, s) => { if (!jcov || x < -1 || x > 16 || z < -1 || z > 16) return s; const i = (x + 1) * 18 + z + 1; return y < jcovH[i] ? s * (1 - 0.3 * jcov[i]) : s; };
    const lostC = !!(world.lost && Math.hypot(((ox + 8 - world.lost.x) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2, ((oz + 8 - world.lost.z) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2) < world.lost.inner + 14); // this chunk lies on the plateau
    const op = scratchOpaque, wa = scratchWater, gs = scratchGlass, gr = scratchGrass; op.nv = op.ni = 0; wa.nv = wa.ni = 0; gs.nv = gs.ni = 0; gr.nv = gr.ni = 0;
    const blades = grassProg || world.preset.id !== 'earth' ? 0 : (isMobile ? 10 : 16); /* (the stand-in tufts for a phone without instancing are Earth's grass too: none on the Moon or Halo) */
    // smooth land: every column's exposed soil top, then a height for each corner shared by four columns.
    // Steps of one or two blocks become slopes; anything steeper stays a sharp edge.
    for (let x = -1; x <= 16; x++) for (let z = -1; z <= 16; z++) {
      const [t, wt, cv] = soilScan(get, x, z);
      surfTop[(x + 1) * 18 + (z + 1)] = t; surfWet[(x + 1) * 18 + (z + 1)] = wt; surfCov[(x + 1) * 18 + (z + 1)] = cv; surfCut[(x + 1) * 18 + (z + 1)] = world.isCut(ox + x, oz + z) ? 1 : 0; // the seabed counts as land: shores slope in under the water
    }
    for (let cx = 0; cx <= 16; cx++) for (let cz = 0; cz <= 16; cz++) {
      let n = 0, dry = false, wl = -1; const ts = [], ws = [];
      let ncov = 0, cut = false;
      for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const i = (cx + a + 1) * 18 + (cz + b + 1); let t = surfTop[i]; if (t < 0) { t = surfCov[i]; if (t < 0) { n = 0; break; } ncov++; } n++; ts.push(t); const wt = surfWet[i]; ws.push(wt); if (wt < 0) dry = true; else wl = Math.max(wl, wt); if (surfCut[i]) cut = true; }
      let v = -1; if (ncov === 4) n = 0; // a corner wholly under a building is not land
      if (n) {
        // at the water's edge a wet column counts as ground at the surface, however deep the seabed really is: a bank up to two blocks above the water slopes down to it instead of standing as cubes over a drop
        const shore = dry && wl >= 0; let sum = 0, lo = 999, hi = -999;
        for (let i = 0; i < 4; i++) { const t = shore && ws[i] >= 0 ? Math.max(ts[i], ws[i] - 2) : ts[i]; sum += t; lo = Math.min(lo, t); hi = Math.max(hi, t); }
        if (hi - lo <= (cut ? 0 : SLOPE_MAX)) v = sum / 4 + 1; // ground the player has dug or piled up is square: no slope runs into or out of it
        if (v >= 0 && hi - lo >= 2) { let k = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { if (ts[k++] >= lo + 2 && !isOpaque(get(cx + a, lo + 1, cz + b))) { v = -1; break; } } } // the higher ground is hollow at the lower ground's level: a tunnel or cave mouth, an overhang. It stays open, with a square face over it, and no slope is drawn across the hole
        if (v >= 0 && shore) v = Math.max(v, wl - 0.45); // and comes up just clear of the waterline (the surface sits 0.12 down and waves 0.07): never a dry pit below the sea, never a seabed fighting the surface for the same pixels
      }
      cornerH[cx * 17 + cz] = v;
    }
    const ST = (x, z) => surfTop[(x + 1) * 18 + (z + 1)];
    const CHt = (x, z) => cornerH[x * 17 + z];
    // the colour of the land at each corner, blended from the four columns that share it, so grass, sand, snow and rock run into one another with no hard-edged squares; and the bare rock it turns to where it stands up steeply
    { const stoneP = world.preset.paletteRgb && world.preset.paletteRgb[B.STONE]; const rk0 = stoneP ? stoneP[1] : BLOCKS[B.STONE].side; const ROCK = stoneP ? rk0 : [rk0[0] * 1.1, rk0[1] * 1.02, rk0[2] * 0.9];
      // the dome the Lost World stands in is the same rock outside as in: beds a few blocks thick in four colours, lying a little off the level, dark streaks down it where the wet runs
      const LW = world.lost, lwx = LW ? ((ox + 8 - LW.x) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2 : 0, lwz = LW ? ((oz + 8 - LW.z) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2 : 0, onDome = !!LW && Math.abs(Math.hypot(lwx, lwz) - (LW.inner + LW.rim) / 2) < (LW.rim - LW.inner) / 2 + 13;
      const DBED = [[0.72, 0.55, 0.46], [0.83, 0.71, 0.56], [0.67, 0.53, 0.5], [0.87, 0.79, 0.65]];
      const domeCol = (x, z, y) => { const dx = x - 8 + lwx, dz = z - 8 + lwz, d = Math.hypot(dx, dz); if (d < LW.inner - 3 || d > LW.rim + 1) return null;
        const wv = (y + 6 * U.vnoise2(ox + x, oz + z, 15, WORLD_W, world.seed + 4421)) / 5.4, i = Math.floor(wv), f = wv - i, a = DBED[((i % 4) + 4) % 4], b = DBED[(((i + 1) % 4) + 4) % 4], t = f > 0.72 ? (f - 0.72) / 0.28 : 0;
        const stain = 0.8 + 0.2 * Math.min(1, U.vnoise2((Math.atan2(dz, dx) + 4) * 140, 3.3, 3, WORLD_W, world.seed + 4425) * 1.7), tone = (0.9 + 0.2 * U.hash3(i, 7, 3, 5521)) * stain;
        return [(a[0] + (b[0] - a[0]) * t) * tone, (a[1] + (b[1] - a[1]) * t) * tone, (a[2] + (b[2] - a[2]) * t) * tone]; };
      const colAt = (x, z) => { const t = ST(x, z); if (t < 0) return null; const id = get(x, t, z); if (onDome && id === B.STONE) { const c = domeCol(x + 0.5, z + 0.5, t); if (c) return [c[0], c[1], c[2], 0, 0]; } if (id === B.GRASS) { const c = chunkAt(x, z); if (c && c.tint) { const i = (((x + 16) & 15) * CH + ((z + 16) & 15)) * 3; return [c.tint[i], c.tint[i + 1], c.tint[i + 2], 0, 1]; } } const pal = world.preset.paletteRgb && world.preset.paletteRgb[id]; const c = pal ? pal[0] : BLOCKS[id].top; return [c[0], c[1], c[2], (id === B.SAND || id === B.DUNE || id === B.SALTCRUST) ? 1 : 0, 0]; };
      for (let cx = 0; cx <= 16; cx++) for (let cz = 0; cz <= 16; cz++) { let r = 0, g = 0, b = 0, n = 0, sandy = 0, turf = 0; for (const [a, bb] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const c = colAt(cx + a, cz + bb); if (c) { r += c[0]; g += c[1]; b += c[2]; sandy += c[3]; turf += c[4] || 0; n++; } } cornerTurf[cx * 17 + cz] = n ? turf / n : 0;
        const k = (cx * 17 + cz) * 6; if (!n) { cornerCol[k] = -1; continue; } r /= n; g /= n; b /= n; cornerCol[k] = r; cornerCol[k + 1] = g; cornerCol[k + 2] = b;
        if (sandy > 0) { cornerCol[k + 3] = r * 0.78; cornerCol[k + 4] = g * 0.72; cornerCol[k + 5] = b * 0.64; } else { let RK = ROCK; if (onDome) { const hC = cornerH[cx * 17 + cz], c = hC >= 0 ? domeCol(cx, cz, hC) : null; if (c) RK = [c[0] * 0.94, c[1] * 0.94, c[2] * 0.94]; } cornerCol[k + 3] = RK[0]; cornerCol[k + 4] = RK[1]; cornerCol[k + 5] = RK[2]; } } }
    // the waterline: land beside water dips a little under it at the edge, and the water is drawn over that land too, so the shore is the curve where the two surfaces cross and not the outline of the blocks
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) { const i0 = (lx + 1) * 18 + (lz + 1); if (surfWet[i0] >= 0 || surfTop[i0] < 0) continue; let wl = -1, wx0 = 0, wz0 = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const w = surfWet[(lx + a + 1) * 18 + (lz + b + 1)]; if (w > wl) { wl = w; wx0 = lx + a; wz0 = lz + b; } } if (wl < 0) continue;
      const hs = [CHt(lx, lz + 1), CHt(lx + 1, lz + 1), CHt(lx + 1, lz), CHt(lx, lz)]; { const lowest = Math.min(hs[0], hs[1], hs[2], hs[3]); if (hs.some((v) => v < 0) || lowest >= wl - 0.1 || lowest < wl - 1.6) continue; } // only a bank that dips just under the surface: where the land falls away below the water there is nothing for the water to lie on, and a sheet of it would hang in the air
      const br = get(wx0, wl - 1, wz0) === B.BRINE ? 1 : 0; const dC = (cx, cz) => { let sum = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const j = (cx + a + 1) * 18 + (cz + b + 1); if (surfWet[j] >= 0) sum += Math.min(10, Math.max(1, surfWet[j] - 1 - surfTop[j])); } return [Math.min(1, sum / 36), br, lostC && wl >= LOST_WATER - 2 ? 1 : 0]; };
      const sk = skyAt(lx, wl, lz); wa.quad([[lx, wl, lz + 1], [lx + 1, wl, lz + 1], [lx + 1, wl, lz], [lx, wl, lz]], [dC(lx, lz + 1), dC(lx + 1, lz + 1), dC(lx + 1, lz), dC(lx, lz)], [sk, sk, sk, sk], false); }
    // a block that does not fill its square: a log standing free (it is drawn round), or walling whose outside corner is turned. What is under it and over it must still be drawn
    const loose = (x, y, z, b) => { if (!ROUNDY.has(b) && !isTrunk(b) && b !== B.BASALT) return false; let p = false, first = false; for (let k = 0; k < 4; k++) { const q = get(x + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 0 : -1), y, z + (k === 0 ? 1 : k === 2 ? -1 : 0)), s = !isOpaque(q) && q !== B.GLASS && q !== B.SELGLASS && q !== B.DOOR; if (k === 0) first = s; if (s && p) return true; p = s; } return p && first; };
    // where smoothed land lies against something built at its own level (a platform's paving, the bed of a railway, the plinth of a house) the two tops do not always meet:
    // the land's edge is carried up or down by whatever lies past the corner, the built block's top is square at its own height, and neither draws the side between them
    // because each thinks the other covers it. That left a slot you could see the sky through. So the slot is closed here: below the built top with the built block's own side, above it with a bank of earth
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) { const y = ST(lx, lz); if (y < 0 || isOpaque(get(lx, y + 1, lz))) continue; const Y1 = y + 1;
      for (const [dx, dz, e0, e1] of [[1, 0, [lx + 1, lz], [lx + 1, lz + 1]], [-1, 0, [lx, lz + 1], [lx, lz]], [0, 1, [lx + 1, lz + 1], [lx, lz + 1]], [0, -1, [lx, lz], [lx + 1, lz]]]) { const nx = lx + dx, nz = lz + dz, nb = get(nx, y, nz); if (!isOpaque(nb) || ST(nx, nz) >= y) continue; /* only against something built. Land that simply stands higher next door shares this edge's corners and needs no closing: treating it as built left a brown tooth of earth standing up out of every steep, rounded slope */
        const c0 = CHt(e0[0], e0[1]), c1 = CHt(e1[0], e1[1]), h0 = c0 >= 0 ? c0 : Y1, h1 = c1 >= 0 ? c1 : Y1, lo = h0 < Y1 - 0.004 || h1 < Y1 - 0.004, hi = (h0 > Y1 + 0.004 || h1 > Y1 + 0.004) && !isOpaque(get(nx, y + 1, nz)); if (!lo && !hi) continue;
        const sk = skyAt(lx, y + 1, lz), sks = [sk, sk, sk, sk], pal = world.preset.paletteRgb && world.preset.paletteRgb[nb], sc = pal ? pal[1] : BLOCKS[nb].side, cb = [sc[0] * 0.82, sc[1] * 0.82, sc[2] * 0.82], dc = BLOCKS[B.DIRT].side, cd = [dc[0] * 0.86, dc[1] * 0.86, dc[2] * 0.86];
        const xk = (h0 - Y1) * (h1 - Y1) < 0 ? (Y1 - h0) / (h1 - h0) : -1, X = xk >= 0 ? [e0[0] + (e1[0] - e0[0]) * xk, Y1, e0[1] + (e1[1] - e0[1]) * xk] : null, A = [e0[0], h0, e0[1]], Bq = [e1[0], h1, e1[1]], A1 = [e0[0], Y1, e0[1]], B1 = [e1[0], Y1, e1[1]], nIn = [-dx, 0, -dz], nOut = [dx, 0, dz];
        if (lo) { op.curMat = MAT_OF[nb] || 0; const q = X ? (h0 < Y1 ? [A, X, X, A1] : [X, Bq, B1, X]) : [A, Bq, B1, A1]; op.quad(q, [cb, cb, cb, cb], sks, false, [nIn, nIn, nIn, nIn]); }
        if (hi) { op.curMat = 4; const q = X ? (h0 > Y1 ? [A1, X, X, A] : [X, B1, Bq, X]) : [A1, B1, Bq, A]; op.quad(q, [cd, cd, cd, cd], sks, false, [nOut, nOut, nOut, nOut]); }
        op.curMat = 0; } }
    // and the daylight reaching each corner, blended the same way, so shade under trees falls off softly and the column a trunk stands on is not a black square
    for (let cx = 0; cx <= 16; cx++) for (let cz = 0; cz <= 16; cz++) { let sum = 0, n = 0; for (const [a, bb] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = cx + a, z = cz + bb; const t = ST(x, z); if (t < 0 || isTrunk(get(x, t + 1, z))) continue; sum += skyAt(x, t + 1, z); n++; } cornerSky[cx * 17 + cz] = n ? sum / n : 0.6; }
    // where a prop standing at (lx, y, lz) meets the ground: the smoothed surface under it, or the block top when the ground there is not smoothed
    const gnd = (lx, y, lz) => {
      if (ST(lx, lz) !== y - 1) return y;
      const a = CHt(lx, lz), b = CHt(lx + 1, lz), c = CHt(lx, lz + 1), d = CHt(lx + 1, lz + 1);
      return ((a >= 0 ? a : y) + (b >= 0 ? b : y) + (c >= 0 ? c : y) + (d >= 0 ? d : y)) * 0.25;
    };
    // a normal per corner from the slope of the smoothed height field
    const cornerN = (x, z) => { const h = CHt(x, z); if (h < 0) return [0, 1, 0]; const g = (a, b) => { const v = (a >= 0 && a <= 16 && b >= 0 && b <= 16) ? CHt(a, b) : -1; return v >= 0 ? v : h; }; const dx = (g(x + 1, z) - g(x - 1, z)) * 0.5, dz = (g(x, z + 1) - g(x, z - 1)) * 0.5; const l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; };
    const moonPods = world.preset.id === 'moon'; let _crowns = null;
    const podCrowns = () => { if (_crowns) return _crowns; _crowns = []; for (let x = -5; x <= 20; x++) for (let z = -5; z <= 20; z++) for (let y = 3; y < WH - 2; y++) if (get(x, y, z) === B.BASALT && get(x, y + 1, z) === B.MOONGLOW && get(x + 1, y - 1, z) === B.SELGLASS && get(x - 1, y - 1, z) === B.SELGLASS) _crowns.push([x, y, z]); return _crowns; };
    /* v342: something drawn here that is not a block, said to the collision as the shape it was drawn as: the triangles written to op between i0 and i1, measured from (cx, cy, cz) in this chunk. See Solids in player.js */
    const solidOp = (id, i0, i1, cx, cy, cz, mb, lift, noStep) => { if (i1 <= i0 || typeof Solids === 'undefined' || !Solids.addTris) return; const P = (mb || op).pos, I = (mb || op).idx, out = new Float32Array((i1 - i0) * 3); let n = 0; for (let t = i0; t < i1; t++) { const v = I[t] * 3; out[n++] = P[v] - cx; out[n++] = P[v + 1] - cy; out[n++] = P[v + 2] - cz; } const sd = Solids.addTris(world, id, ox + cx, cy + (lift || 0), oz + cz, out); if (sd && noStep) sd.noStep = true; }; /* lift: stood that much higher than it is drawn (a deck's round edge is drawn a finger under the boards so they cover it; underfoot it is level with them) */
    /* the same, for something drawn in many pieces among other things: only the triangles between i0 and i1 whose material is one of mats (the rock of a cliff and the bark of a tree, not the leaves hung on them) */
    const solidMats = (id, i0, i1, mats) => { if (i1 <= i0 || typeof Solids === 'undefined' || !Solids.addTris) return; const P = op.pos, I = op.idx, M = op.mat, C = op.col, out = new Float32Array((i1 - i0) * 3); let n = 0;
      for (let t = i0; t < i1; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (mats.indexOf(M[a]) < 0 || (C[a * 4 + 3] === 255 && C[b * 4 + 3] === 255 && C[c * 4 + 3] === 255)) continue; for (const v of [a, b, c]) { out[n++] = P[v * 3] - 8; out[n++] = P[v * 3 + 1] - 64; out[n++] = P[v * 3 + 2] - 8; } }
      if (n) Solids.addTris(world, id, ox + 8, 64, oz + 8, out.subarray(0, n)); };
    const drawPod = (lx, cy, lz) => { const vy = cy - 4, X = lx + 0.5, Z = lz + 0.5, R = 3.8, SEG = 20, RING = 6, TAU = Math.PI * 2; const sk = skyAt(lx, cy + 1, lz);
      let door = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(lx + a * 3, vy, lz + b * 3) === B.AIR && get(lx + a * 3, vy + 1, lz + b * 3) === B.AIR && get(lx + a * 4, vy, lz + b * 4) === B.AIR) { door = Math.atan2(b, a); break; }
      const inDoor = (ang, w) => { if (door == null) return false; const d = ang - door; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < w; };
      const gc = BLOCKS[B.SELGLASS].top, bs = BLOCKS[B.BASALT].side; const gcol = [gc, gc, gc, gc], bcol = [bs, bs, bs, bs], sks = [sk, sk, sk, sk];
      const N = (th, ph) => [Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph)]; const P = (th, ph, r) => { const n = N(th, ph); return [X + n[0] * r, vy + n[1] * r, Z + n[2] * r]; }; const neg = (n) => [-n[0], -n[1], -n[2]];
      const iB = op.ni, iG = gs.ni, wx = ox + lx, wz = oz + lz; /* v342: the pod stops you as the dome it is drawn as (see the Halo hut below, and Solids in player.js): land on it from a Moon jump and you stand on the glass, not in it */
      for (let i = 0; i < SEG; i++) for (let j = 0; j < RING; j++) { const t0 = i / SEG * TAU, t1 = (i + 1) / SEG * TAU, p0 = j / RING * Math.PI / 2, p1 = (j + 1) / RING * Math.PI / 2;
        if (inDoor((t0 + t1) / 2, 0.3) && Math.sin((p0 + p1) / 2) * R < 2.35) continue; // the doorway
        const vo = [P(t1, p0, R), P(t0, p0, R), P(t0, p1, R), P(t1, p1, R)], no = [N(t1, p0), N(t0, p0), N(t0, p1), N(t1, p1)]; const vi = [vo[1], vo[0], vo[3], vo[2]], ni = [neg(no[1]), neg(no[0]), neg(no[3]), neg(no[2])];
        if (j === 0) { op.curMat = 15; op.quad(vo, bcol, sks, false, no); op.quad(vi, bcol, sks, false, ni); op.curMat = 0; } else { gs.quad(vo, gcol, sks, false, no); gs.quad(vi, gcol, sks, false, ni); } }
      solidOp('pod:' + wx + ',' + vy + ',' + wz + ':base', iB, op.ni, X, vy, Z); solidOp('pod:' + wx + ',' + vy + ',' + wz + ':glass', iG, gs.ni, X, vy, Z, gs, 0, true);
      const rib = (th, ph0, ph1, rad) => { const pts = []; for (let k = 0; k <= 6; k++) pts.push(P(th, ph0 + (ph1 - ph0) * k / 6, R + 0.02)); op.tube(pts, pts.map(() => rad), bs, { sky: sk, segs: 5, cap0: 'none', cap1: 'none' }); };
      for (let k = 0; k < 8; k++) { const th = (k + 0.5) / 8 * TAU; if (!inDoor(th, 0.34)) rib(th, Math.PI / 12, Math.PI / 2 - 0.12, 0.045); }
      if (door != null) { const pd = Math.asin(2.35 / R); for (const sd of [-1, 1]) rib(door + sd * 0.31, 0, pd, 0.1); const pts = []; for (let k = 0; k <= 6; k++) pts.push(P(door - 0.31 + 0.62 * k / 6, pd, R + 0.02)); op.tube(pts, pts.map(() => 0.1), bs, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); }
      op.blob(X - 0.5, cy - 0.25, Z - 0.5, X + 0.5, cy + 0.75, Z + 0.5, 0.85, bs, { sky: sk, n: 3 }); // the crown the lamp stands on
    };
    /* ---- Halo huts: a half-buried dome of sun-baked clay patched with scrap plate, sand banked up round it, a hooped doorway under a rag awning,
       tusks welded round the crown. Found by its crown (a scrap cap with a shard light on it) and drawn whole, the way a Moon pod is ---- */
    const haloHuts = world.preset.id === 'halo'; let _hcrowns = null;
    const hutCrowns = () => { if (_hcrowns) return _hcrowns; _hcrowns = []; for (let x = -5; x <= 20; x++) for (let z = -5; z <= 20; z++) for (let y = 3; y < WH - 2; y++) if (get(x, y, z) === B.IRONWALL && get(x, y + 1, z) === B.RINGSHARD && get(x + 1, y - 1, z) === B.HALOWALL && get(x - 1, y - 1, z) === B.HALOWALL) _hcrowns.push([x, y, z]); return _hcrowns; };
    const drawHut = (lx, cy, lz) => { const vy = cy - 4, X = lx + 0.5, Z = lz + 0.5, R = 3.85, SEG = 18, RING = 6, TAU = Math.PI * 2, sk = skyAt(lx, cy + 1, lz), sks = [sk, sk, sk, sk], wx = ox + lx, wz = oz + lz, hh = (n) => U.hash3(wx, n, wz, 733);
      let door = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(lx + a * 3, vy, lz + b * 3) === B.AIR && get(lx + a * 3, vy + 1, lz + b * 3) === B.AIR && get(lx + a * 4, vy, lz + b * 4) === B.AIR) { door = Math.atan2(b, a); break; }
      const inDoor = (ang, w) => { if (door == null) return false; const d = ang - door; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < w; };
      const clay = [[0.82, 0.63, 0.42], [0.78, 0.56, 0.38], [0.86, 0.7, 0.5]][Math.floor(hh(1) * 3)], rust = [0.5, 0.26, 0.15], steel = [0.4, 0.41, 0.44], bone = [0.9, 0.86, 0.74], sand = BLOCKS[B.DUNE].top, mul = (c, m) => [c[0] * m, c[1] * m, c[2] * m];
      const N = (th, ph) => [Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph)], SQ = 0.9, P = (th, ph, r) => { const n = N(th, ph); return [X + n[0] * r, vy + n[1] * r * SQ, Z + n[2] * r]; }, neg = (n) => [-n[0], -n[1], -n[2]];
      const iDome = op.ni; /* v342: the skin itself is said to the collision too (solidOp, after the door frame). The blocks under it are a stepped dome that sticks out past the clay low down and falls short of it higher up: you were stopped by steps you could not see, and could climb them and stand inside the roof */
      for (let i = 0; i < SEG; i++) for (let j = 0; j < RING; j++) { const t0 = i / SEG * TAU, t1 = (i + 1) / SEG * TAU, p0 = j / RING * Math.PI / 2, p1 = (j + 1) / RING * Math.PI / 2;
        if (inDoor((t0 + t1) / 2, 0.3) && Math.sin((p0 + p1) / 2) * R * SQ < 2.3) continue; /* the doorway */
        const vo = [P(t1, p0, R), P(t0, p0, R), P(t0, p1, R), P(t1, p1, R)], no = [N(t1, p0), N(t0, p0), N(t0, p1), N(t1, p1)], vi = [vo[1], vo[0], vo[3], vo[2]], ni = [neg(no[1]), neg(no[0]), neg(no[3]), neg(no[2])];
        const c = mul(clay, 0.9 + 0.18 * U.hash3(wx + i, j, wz, 734)), ci = mul(clay, 0.62); op.curMat = MAT_OF[B.PLASTER] || 0; op.quad(vo, [c, c, c, c], sks, false, no); op.quad(vi, [ci, ci, ci, ci], sks, false, ni); op.curMat = 0;
        const k = U.hash3(wx + i * 3, j * 7, wz, 735); if (k < 0.2 && j >= 1 && j <= 4) { const pc = mul(k < 0.11 ? rust : steel, 0.85 + 0.3 * U.hash3(i, j, wx, 736)), sh = 0.08, m = (a, b, f) => a + (b - a) * f, q = [P(m(t1, t0, sh), m(p0, p1, sh), R + 0.05), P(m(t0, t1, sh), m(p0, p1, sh), R + 0.05), P(m(t0, t1, sh), m(p1, p0, sh), R + 0.05), P(m(t1, t0, sh), m(p1, p0, sh), R + 0.05)]; op.quad(q, [pc, pc, pc, pc], sks, false, no); } } /* a welded patch of plate */
      solidOp('hut:' + wx + ',' + vy + ',' + wz + ':skin', iDome, op.ni, X, vy, Z, null, 0, true);
      /* the sand drifted up against it. v342 (Dude, on Halo: "these dome things ... I can walk through them"): the dome itself always stopped you at its skin; what you walked through was this drift, a slope drawn
         a block and more high with nothing under it, so you waded in to the chest before the wall stopped you. The drift is said to the collision as the slope it is drawn as (solidOp, below): you walk up it and stand on it.
         Its two cut ends either side of the doorway are closed, drawn and solid, so the way in has a bank each side and not a hollow one. */
      { const i0 = op.ni, rOf = (i) => 5.1 + 0.5 * U.hash3(wx + i % SEG, 9, wz, 737), hOf = (i) => 1.0 + 0.5 * U.hash3(wx + i % SEG, 8, wz, 738), cut = (i) => inDoor((i + 0.5) / SEG * TAU, 0.42), up = [0, 1, 0], c = mul(sand, 0.96), c2 = mul(sand, 0.8); op.curMat = MAT_OF[B.SAND] || 0;
        for (let i = 0; i < SEG; i++) { if (cut(i)) continue; const t0 = i / SEG * TAU, t1 = (i + 1) / SEG * TAU, r1 = rOf(i), r2 = rOf(i + 1), h1 = hOf(i), h2 = hOf(i + 1);
          op.quad([[X + Math.cos(t1) * r2, vy - 0.05, Z + Math.sin(t1) * r2], [X + Math.cos(t0) * r1, vy - 0.05, Z + Math.sin(t0) * r1], [X + Math.cos(t0) * 3.55, vy + h1, Z + Math.sin(t0) * 3.55], [X + Math.cos(t1) * 3.55, vy + h2, Z + Math.sin(t1) * 3.55]], [c, c, c, c], sks, false, [up, up, [Math.cos(t0) * 0.6, 0.8, Math.sin(t0) * 0.6], [Math.cos(t1) * 0.6, 0.8, Math.sin(t1) * 0.6]]);
          for (const [j, t, r, h, sg] of [[i - 1 + SEG, t0, r1, h1, 1], [i + 1, t1, r2, h2, -1]]) { if (!cut(j % SEG)) continue; const a = [X + Math.cos(t) * r, vy - 0.05, Z + Math.sin(t) * r], b = [X + Math.cos(t) * 3.55, vy - 0.05, Z + Math.sin(t) * 3.55], d = [X + Math.cos(t) * 3.55, vy + h, Z + Math.sin(t) * 3.55], n = [Math.sin(t) * sg, 0, -Math.cos(t) * sg], q = sg > 0 ? [a, b, d, d] : [b, a, d, d]; op.quad(q, [c2, c2, c2, c2], sks, false, [n, n, n, n]); } }
        op.curMat = 0; solidOp('hut:' + wx + ',' + vy + ',' + wz + ':drift', i0, op.ni, X, vy, Z); }
      const arc = (th, ph0, ph1, rad, col, out) => { const pts = []; for (let k = 0; k <= 6; k++) pts.push(P(th, ph0 + (ph1 - ph0) * k / 6, R + (out || 0.03))); op.tube(pts, pts.map(() => rad), col, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); };
      if (door != null) { const pd = Math.asin(2.3 / (R * SQ)), iFr = op.ni; for (const sd of [-1, 1]) arc(door + sd * 0.32, 0, pd, 0.14, rust); const pts = []; for (let k = 0; k <= 6; k++) pts.push(P(door - 0.32 + 0.64 * k / 6, pd, R + 0.03)); op.tube(pts, pts.map(() => 0.14), rust, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); solidOp('hut:' + wx + ',' + vy + ',' + wz + ':frame', iFr, op.ni, X, vy, Z);
        const dx = Math.cos(door), dz = Math.sin(door), px = -dz, pz = dx, cl = [[0.72, 0.24, 0.18], [0.86, 0.62, 0.22], [0.2, 0.5, 0.52], [0.8, 0.76, 0.66]][Math.floor(hh(2) * 4)], y0 = vy + 2.75, y1 = vy + 2.25, a0 = 3.3, a1 = 5.5, w = 1.5, dn = [0, -1, 0]; /* the awning: a rag of sailcloth out over the door on two poles */
        const A = [X + dx * a0 - px * w, y0, Z + dz * a0 - pz * w], Bq = [X + dx * a0 + px * w, y0, Z + dz * a0 + pz * w], C = [X + dx * a1 + px * w, y1, Z + dz * a1 + pz * w], D = [X + dx * a1 - px * w, y1, Z + dz * a1 - pz * w], M2 = [(C[0] + D[0]) / 2, y1 - 0.22, (C[2] + D[2]) / 2], c2 = mul(cl, 0.8);
        op.quad([A, Bq, C, D], [cl, cl, c2, c2], sks, false); op.quad([D, C, Bq, A], [c2, c2, c2, c2], sks, false, [dn, dn, dn, dn]); op.quad([D, C, M2, M2], [c2, c2, c2, c2], sks, false);
        { const i0 = op.ni; for (const q of [C, D]) op.tube([[q[0], vy - 0.1, q[2]], [q[0], y1 + 0.25, q[2]]], [0.07, 0.06], steel, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); solidOp('hut:' + wx + ',' + vy + ',' + wz + ':poles', i0, op.ni, X, vy, Z); } } /* (the two poles stop you; the cloth is over your head) */
      for (let k = 0; k < 5; k++) { const th = (k + 0.5) / 5 * TAU + hh(3) * 2; if (inDoor(th, 0.5)) continue; const a = P(th, 1.02, R - 0.1), n = N(th, 0.75), L = 1.25 + 0.5 * U.hash3(wx + k, 4, wz, 739); op.tube([a, [a[0] + n[0] * L * 0.55, a[1] + n[1] * L * 0.5 + 0.1, a[2] + n[2] * L * 0.55], [a[0] + n[0] * L * 0.8, a[1] + L, a[2] + n[2] * L * 0.8]], [0.17, 0.11, 0.02], bone, { sky: sk, segs: 6, cap0: 'none', cap1: 'round' }); } /* tusks round the crown */
      op.tube([[X, cy - 0.7, Z], [X, cy + 0.55, Z]], [0.62, 0.5], rust, { sky: sk, segs: 8, cap0: 'none', cap1: 'round' }); op.tube([[X, cy + 0.4, Z], [X, cy + 0.6, Z]], [0.7, 0.7], steel, { sky: sk, segs: 8, cap0: 'round', cap1: 'round' }); /* the vent stack the light stands on */
      if (hh(5) < 0.55) { const th = (door == null ? 0 : door) + 2.4 + hh(6), bx = X + Math.cos(th) * 3.2, bz = Z + Math.sin(th) * 3.2, top = vy + 6.6 + hh(7), fc = [[0.75, 0.2, 0.16], [0.9, 0.7, 0.2], [0.15, 0.15, 0.17]][Math.floor(hh(8) * 3)]; op.tube([[bx, vy + 1.6, bz], [bx + 0.1, top, bz]], [0.07, 0.04], steel, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' });
        const fx = Math.cos(th + 1.57), fz = Math.sin(th + 1.57), f0 = [bx + 0.1, top - 0.05, bz], f1 = [bx + 0.1, top - 0.85, bz], f2 = [bx + 0.1 + fx * 1.5, top - 0.55, bz + fz * 1.5]; op.quad([f0, f1, f2, f2], [fc, fc, mul(fc, 0.8), mul(fc, 0.8)], sks, false); op.quad([f1, f0, f2, f2], [fc, fc, mul(fc, 0.8), mul(fc, 0.8)], sks, false); } /* a mast with a rag pennant on about half of them */
    };
    // ---- reef villages: nothing of theirs is drawn as blocks. A sail tent is found by its peak; the chunk that holds the peak draws the whole roof as one swept shell
    // of sail on bent ribs, and under a house roof the woven wall as one round basket with an arched door, standing on a round deck with a rope rim ----
    let _tents = null, _reefHere = null;
    const reefHere = () => { if (_reefHere != null) return _reefHere; _reefHere = false; if (!world.preset.water) return false; for (let x = -1; x <= 16 && !_reefHere; x++) for (let z = -1; z <= 16 && !_reefHere; z++) for (let y = SEA + 1; y <= SEA + 13; y++) { const b = get(x, y, z); if (b === B.SAIL || b === B.WEAVE) { _reefHere = true; break; } } return _reefHere; };
    const reefTents = () => { if (_tents) return _tents; _tents = []; if (!reefHere()) return _tents;
      for (let x = -9; x <= 24; x++) for (let z = -9; z <= 24; z++) for (let y = SEA + 4; y <= SEA + 13; y++) {
        if (get(x, y, z) !== B.SAIL || get(x, y + 1, z) === B.SAIL || get(x + 1, y - 1, z + 1) !== B.SAIL || get(x - 1, y - 1, z - 1) !== B.SAIL) continue;
        if (get(x + 1, y, z) === B.SAIL || get(x - 1, y, z) === B.SAIL || get(x, y, z + 1) === B.SAIL || get(x, y, z - 1) === B.SAIL) continue;
        let rr = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let k = 0; while (k < 7 && get(x + a * (k + 1), y - k - 1, z + b * (k + 1)) === B.SAIL) k++; if (k > rr) rr = k; } if (rr < 2) continue; // its reach, measured down whichever side is whole (a walkway or the jetty cuts a gap in the lowest ring)
        const t = { x, y, z, rr, house: false, dx: 0, dz: 0 };
        if (get(x, y + 1, z) === B.BEAM) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(x + a, y + 2, z + b) === B.BEAM) { t.house = true; t.dx = -a; t.dz = -b; } // the spar runs back from the peak: the door faces the other way
        _tents.push(t); }
      return _tents; };
    let _decks = null; const reefDecks = () => { if (_decks) return _decks; _decks = reefTents().map((t) => t.house ? [t.x + t.dx + 0.5, t.z + t.dz + 0.5, 5.25] : [t.x + 0.5, t.z + 0.5, 3.05]); for (let x = -9; x <= 24; x++) for (let z = -9; z <= 24; z++) if (get(x, SEA + 1, z) === B.FUSION && get(x, SEA, z) === B.PLANKS) _decks.push([x + 0.5, z + 0.5, 6.65]); return _decks; }; // every round deck near this chunk: centre and radius
    const ring2 = (cx, cz, r0, r1, y, col, sk, mat) => { const N = 26; op.curMat = mat; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832; const v = [[cx + Math.cos(a0) * r0, y, cz + Math.sin(a0) * r0], [cx + Math.cos(a1) * r0, y, cz + Math.sin(a1) * r0], [cx + Math.cos(a1) * r1, y, cz + Math.sin(a1) * r1], [cx + Math.cos(a0) * r1, y, cz + Math.sin(a0) * r1]]; const m = 0.92 + 0.1 * ((i * 7) % 5) / 5, c = [col[0] * m, col[1] * m, col[2] * m], cs = [c, c, c, c], ss = [sk, sk, sk, sk], up = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]; op.quad(v, cs, ss, false, up); op.quad([v[1], v[0], v[3], v[2]], cs, ss, false, up); } op.curMat = 0; };
    const loop = (cx, cz, r, y, rad, col, sk, a0 = 0, a1 = 6.2832) => { const pts = [], N = 26; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); } op.tube(pts, pts.map(() => rad), col, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); };
    /* v343 (the flicker scan): every deck's boards lay at the one height, so where a tent's deck ran into the middle deck two sets of boards shared a place and took turns. Each kind sits a finger's nail above the next bigger: middle, pavilion, tent */
    const deckApron = (cx, cz, rOut, sk) => { const pc = BLOCKS[B.PLANKS].top, dy = rOut > 6 ? 0 : rOut > 5 ? 0.014 : 0.028; ring2(cx, cz, rOut - 2.6, rOut, SEA + 0.93 + dy, [pc[0] * 0.95, pc[1] * 0.95, pc[2] * 0.95], sk, 6); loop(cx, cz, rOut, SEA + 0.9, 0.16, [0.66, 0.54, 0.34], sk); loop(cx, cz, rOut - 0.05, SEA + 0.55, 0.1, [0.5, 0.4, 0.25], sk); }; // the deck runs out to a true round edge, bound with rope
    const WOODC = [0.33, 0.22, 0.13];
    const drawTent = (t) => {
      const X = t.x + 0.5, Z = t.z + 0.5, rr = t.rr, y0 = t.y - rr + 0.2, sk = skyAt(t.x, t.y + 1, t.z), sx = -t.dx, sz = -t.dz, fa = Math.atan2(t.dz, t.dx);
      const R0 = rr + 1.0, AX = X + sx * 0.9, AZ = Z + sz * 0.9, AY = t.y + (t.house ? 1.9 : 1.3), sc = BLOCKS[B.SAIL].top, N = 20, TS = [0, 0.15, 0.32, 0.52, 0.72, 0.89, 1];
      // the sail: a shell that flares at its rim, lifts like a brow over the door, sags a little between its ribs, and sweeps up and back to its peak
      const S = (tt, a) => { const lift = t.house ? Math.pow(Math.max(0, Math.cos(a - fa)), 2) * 1.1 : 0, rim = y0 + lift - 0.3 * Math.abs(Math.sin(a * 3 + t.x)), r = R0 * Math.pow(1 - tt, 0.92) * (1 + 0.05 * Math.cos(4 * a)), k = Math.pow(tt, 1.3); return [X + (AX - X) * k + Math.cos(a) * r, rim + (AY - rim) * Math.pow(tt, 1.55), Z + (AZ - Z) * k + Math.sin(a) * r]; };
      const P = (ti, ai) => S(TS[ti], (ai % N) / N * 6.2832);
      const iTent = op.ni, tid = 'tent:' + (ox + t.x) + ',' + t.y + ',' + (oz + t.z); /* v343: the sail, its ribs and spar, the basket of the house and its door posts, and the round deck with its rope are said to the collision as drawn (solidOp):
         the blocks under them are a stepped pyramid of sail and a square of weave, so you stood inside the sail on its roof and could not walk the round edge of the deck you could see. What hangs on the walls is not said: nobody is stopped by a picture */
      const Nv = (ti, ai) => { const a = P(Math.min(6, ti + 1), ai), b = P(Math.max(0, ti - 1), ai), c = P(ti, ai + 1), d = P(ti, ai + N - 1); const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } return ti === 6 ? [0, 1, 0] : [nx / l, ny / l, nz / l]; };
      op.curMat = 12;
      for (let ti = 0; ti < 6; ti++) for (let ai = 0; ai < N; ai++) { const m = (ai % 2 ? 1.0 : 0.95) * (0.84 + 0.2 * TS[ti + 1]), c = [sc[0] * m, sc[1] * m, sc[2] * m], u = [c[0] * 0.55, c[1] * 0.6, c[2] * 0.66];
        const v = [P(ti, ai + 1), P(ti, ai), P(ti + 1, ai), P(ti + 1, ai + 1)], n = [Nv(ti, ai + 1), Nv(ti, ai), Nv(ti + 1, ai), Nv(ti + 1, ai + 1)];
        op.quad(v, [c, c, c, c], [sk, sk, sk, sk], false, n); op.quad([v[1], v[0], v[3], v[2]], [u, u, u, u], [sk, sk, sk, sk], false, [n[1], n[0], n[3], n[2]].map((q) => [-q[0], -q[1], -q[2]])); }
      op.curMat = 0;
      for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * 6.2832, pts = [], e = S(0, a), o = [X + Math.cos(a) * (R0 + 0.55), e[1] - 0.12, Z + Math.sin(a) * (R0 + 0.55)]; pts.push(o); for (const tt of [0, 0.25, 0.5, 0.75, 0.97]) { const q = S(tt, a); pts.push([q[0], q[1] + 0.07, q[2]]); } op.tube(pts, [0.05, 0.075, 0.08, 0.08, 0.07, 0.06], WOODC, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); } // bent ribs, their tips standing out past the rim
      if (t.house) { // the spar: a great curved horn of wood rising behind the house and curling forward over its peak, a shell hung from its tip
        const sp = [[X + sx * (R0 + 0.45), y0 - 0.25, Z + sz * (R0 + 0.45)], [X + sx * (R0 + 0.1), y0 + 0.9, Z + sz * (R0 + 0.1)], [X + sx * (R0 * 0.72), y0 + rr * 0.58, Z + sz * (R0 * 0.72)], [AX + sx * 0.45, AY + 0.45, AZ + sz * 0.45], [AX - sx * 1.2, AY + 1.5, AZ - sz * 1.2], [AX - sx * 2.4, AY + 1.2, AZ - sz * 2.4]];
        op.tube(sp, [0.2, 0.18, 0.16, 0.14, 0.1, 0.045], WOODC, { sky: sk, segs: 6, cap0: 'flat', cap1: 'round' });
        const tip = sp[5]; op.tube([tip, [tip[0], tip[1] - 0.6, tip[2]]], [0.015, 0.015], [0.8, 0.75, 0.6], { sky: sk, segs: 3, cap0: 'none', cap1: 'none' }); op.ball(tip[0], tip[1] - 0.7, tip[2], 0.13, [0.96, 0.9, 0.82], { sky: sk, n: 2 });
        // the house: one round basket of weave, bellied a little, with an arched doorway and round windows, rope round its foot and its brim
        const HX = X + t.dx, HZ = Z + t.dz, wy = t.y - rr - 3, WR = 3.5, wc = BLOCKS[B.WEAVE].side, NS = 28, HB = [0, 0.75, 1.55, 2.35, 3.1];
        const Wp = (hi, ai) => { const a = (ai % NS) / NS * 6.2832, h = HB[hi], r = WR + 0.24 * Math.sin(h / 3.1 * Math.PI); return [HX + Math.cos(a) * r, wy + h, HZ + Math.sin(a) * r]; }, Wn = (ai) => { const a = (ai % NS) / NS * 6.2832; return [Math.cos(a), 0, Math.sin(a)]; };
        const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d)), wins = [fa + 1.3, fa - 1.3, fa + 2.45, fa - 2.45];
        op.curMat = 12;
        for (let hi = 0; hi < 4; hi++) for (let ai = 0; ai < NS; ai++) { const am = (ai + 0.5) / NS * 6.2832; if (hi < 3 && Math.abs(wrap(am - fa)) < 0.46) continue; if (hi === 1 && wins.some((w) => Math.abs(wrap(am - w)) < 0.2)) continue;
          const m = (0.94 + 0.08 * (hi % 2)) * (0.97 + 0.05 * U.hash3(ai, hi, t.x, 7)), c = [wc[0] * m, wc[1] * m, wc[2] * m], u = [c[0] * 0.7, c[1] * 0.68, c[2] * 0.66], v = [Wp(hi, ai + 1), Wp(hi, ai), Wp(hi + 1, ai), Wp(hi + 1, ai + 1)], n = [Wn(ai + 1), Wn(ai), Wn(ai), Wn(ai + 1)];
          op.quad(v, [c, c, c, c], [sk, sk, sk, sk], false, n); op.quad([v[1], v[0], v[3], v[2]], [u, u, u, u], [sk, sk, sk, sk], false, [n[1], n[0], n[3], n[2]].map((q) => [-q[0], 0, -q[2]])); }
        op.curMat = 0;
        loop(HX, HZ, WR + 0.03, wy + 0.08, 0.1, [0.5, 0.38, 0.22], sk, fa + 0.46, fa - 0.46 + 6.2832); loop(HX, HZ, WR + 0.03, wy + 3.1, 0.11, [0.5, 0.38, 0.22], sk);
        const dp = (sgn, h, out) => [HX + Math.cos(fa + sgn * 0.46) * (WR + out), wy + h, HZ + Math.sin(fa + sgn * 0.46) * (WR + out)];
        for (const sgn of [-1, 1]) op.tube([dp(sgn, -0.1, 0.05), dp(sgn, 1.3, 0.2), dp(sgn, 2.35, 0.1)], [0.13, 0.12, 0.11], WOODC, { sky: sk, segs: 5, cap0: 'flat', cap1: 'round' });
        const mid = [HX + Math.cos(fa) * (WR + 0.3), wy + 2.8, HZ + Math.sin(fa) * (WR + 0.3)]; op.tube([dp(-1, 2.3, 0.1), mid, dp(1, 2.3, 0.1)], [0.11, 0.12, 0.11], WOODC, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); // the door arch
        solidOp(tid + ':house', iTent, op.ni, X, t.y - rr, Z, null, 0, true);
        // what the people who live here have put on their walls: every house a little different
        { const hs = (k) => U.hash3(ox + t.x, k, oz + t.z, 311), onW = (a, h, out) => [HX + Math.cos(a) * (WR + out), wy + h, HZ + Math.sin(a) * (WR + out)], side = hs(2) < 0.5 ? 1 : -1;
          if (hs(1) < 0.62) { // a sailfish, mounted over the window: the catch somebody never stopped talking about
            const ac = fa + side * 1.28, sg = hs(3) < 0.5 ? 1 : -1, bl = [0.2, 0.36, 0.62], fin = [0.1, 0.2, 0.5], F = (u, dh, out) => onW(ac + sg * (u - 0.5) * 0.72, 2.42 + dh, 0.36 + (out || 0));
            op.tube([F(0.02, 0.02), F(0.2, 0), F(0.5, -0.02), F(0.78, 0), F(0.92, 0.02)], [0.035, 0.1, 0.16, 0.12, 0.05], bl, { sky: sk, segs: 6, cap0: 'round', cap1: 'round' });
            op.tube([F(0.9, 0.02), F(1.24, 0.07)], [0.035, 0.008], [0.75, 0.78, 0.8], { sky: sk, segs: 4, cap0: 'none', cap1: 'round' });
            op.plate([F(0.24, 0.08), F(0.34, 0.52), F(0.52, 0.6), F(0.7, 0.4), F(0.8, 0.08)], 0.03, fin, { sky: sk });
            op.plate([F(0.05, 0.02), F(-0.1, 0.34), F(0.0, 0.02), F(-0.1, -0.3)], 0.03, fin, { sky: sk });
            const e = F(0.84, 0.05, 0.11); op.ball(e[0], e[1], e[2], 0.035, [0.05, 0.05, 0.08], { sky: sk, n: 2 }); }
          if (hs(4) < 0.5) { // the jaws of a shark, teeth and all, on the other side of the door: a warning, or a boast
            const aj = fa - side * 1.28, c = onW(aj, 2.42, 0.22), tx = -Math.sin(aj), tz = Math.cos(aj), bone = [0.94, 0.91, 0.82], ring = [], R = (g) => [c[0] + tx * Math.cos(g) * 0.44, c[1] + Math.sin(g) * 0.34, c[2] + tz * Math.cos(g) * 0.44];
            for (let i = 0; i <= 14; i++) ring.push(R(i / 14 * 6.2832)); op.tube(ring, ring.map(() => 0.05), bone, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' });
            for (let i = 0; i < 14; i++) { const q = R((i + 0.5) / 14 * 6.2832); op.tube([q, [q[0] + (c[0] - q[0]) * 0.36, q[1] + (c[1] - q[1]) * 0.36, q[2] + (c[2] - q[2]) * 0.36]], [0.034, 0.004], [1, 0.99, 0.95], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); } }
          { // a painting on the far wall, facing the door: the sea at sunset, an island, or the moon on the water
            const ap = fa + 3.1416, c = onW(ap, 1.72, -0.44), tx = -Math.sin(ap), tz = Math.cos(ap), W2 = 0.64, H2 = 0.43, k = hs(5), top = k < 0.34 ? [0.98, 0.6, 0.34] : k < 0.67 ? [0.55, 0.8, 0.95] : [0.1, 0.12, 0.3], bot = k < 0.34 ? [0.14, 0.36, 0.58] : k < 0.67 ? [0.2, 0.6, 0.42] : [0.08, 0.2, 0.42], orb = k < 0.34 ? [1, 0.86, 0.4] : k < 0.67 ? [0.98, 0.95, 0.7] : [0.92, 0.94, 1.0];
            const v = [[c[0] - tx * W2, c[1] - H2, c[2] - tz * W2], [c[0] + tx * W2, c[1] - H2, c[2] + tz * W2], [c[0] + tx * W2, c[1] + H2, c[2] + tz * W2], [c[0] - tx * W2, c[1] + H2, c[2] - tz * W2]], cs = [bot, bot, top, top], ss = [sk, sk, sk, sk];
            op.quad(v, cs, ss, false); op.quad([v[1], v[0], v[3], v[2]], [bot, bot, top, top], ss, false);
            op.tube([v[0], v[1], v[2], v[3], v[0]], [0.05, 0.05, 0.05, 0.05, 0.05], WOODC, { sky: sk, segs: 4, cap0: 'round', cap1: 'round' });
            op.ball(c[0] - Math.cos(ap) * 0.05 + tx * 0.2, c[1] + 0.08, c[2] - Math.sin(ap) * 0.05 + tz * 0.2, 0.1, orb, { sky: sk, n: 2 }); }
          if (hs(6) < 0.65) { // glass floats in a net by the door
            const af = fa - side * 0.66, cols = [[0.3, 0.78, 0.72], [0.5, 0.78, 0.42], [0.92, 0.66, 0.26]], top = onW(af, 3.0, 0.3); op.tube([top, onW(af, 1.72, 0.34)], [0.02, 0.02], [0.66, 0.54, 0.34], { sky: sk, segs: 3, cap0: 'none', cap1: 'none' });
            for (let i = 0; i < 3; i++) { const q = onW(af + (i - 1) * 0.045, 2.36 - i * 0.27, 0.36 + (i % 2) * 0.06); op.ball(q[0], q[1], q[2], 0.15, cols[(i + Math.floor(hs(7) * 3)) % 3], { sky: sk, n: 2 }); } }
        }
        { const i0 = op.ni; deckApron(HX, HZ, 5.25, sk); solidOp(tid + ':deck', i0, op.ni, HX, SEA, HZ, null, 0.07); }
      } else { solidOp(tid + ':sail', iTent, op.ni, X, t.y - rr, Z, null, 0, true); const iAp = op.ni; deckApron(X, Z, 3.05, sk); solidOp(tid + ':deck', iAp, op.ni, X, SEA, Z, null, 0.07); const iPo = op.ni; for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.7854, cx2 = Math.cos(a), cz2 = Math.sin(a); op.tube([[X + cx2 * 2.1, SEA + 0.95, Z + cz2 * 2.1], [X + cx2 * 2.75, SEA + 2.4, Z + cz2 * 2.75], [X + cx2 * (R0 - 0.5), y0 + 0.12, Z + cz2 * (R0 - 0.5)]], [0.12, 0.1, 0.08], WOODC, { sky: sk, segs: 5, cap0: 'flat', cap1: 'round' }); } solidOp(tid + ':poles', iPo, op.ni, X, SEA, Z); } // a pavilion stands on four bowed poles
    };
    // ---- Atlantis: nothing of the city is drawn as blocks. Nearly all of it is turned on a lathe: a profile swept round an upright axis gives the dome,
    // the falls, the ring pool, every hall, home and spire. Each chunk draws only the pieces whose middle lies in it, so nothing is drawn twice and
    // nothing drops out at the edge of the screen. Glass goes in with the glass, the sea seen through it with the water, the rest is solid ----
    const drawAtlantis = () => {
      const A = atl.A, CX = atl.x, CZ = atl.z, F = atl.y, RH = atl.RH, RV = atl.RV, SK = 0.92, TAU = Math.PI * 2;
      const PEARL = [0.9, 0.93, 0.95], PEARL2 = [0.8, 0.86, 0.9], GLOW = [0.3, 0.86, 1.0], GOLD = [0.96, 0.8, 0.42], SEAGLASS = [0.3, 0.72, 0.76];
      const near = (x, z, r) => x + r > -0.5 && x - r < 16.5 && z + r > -0.5 && z - r < 16.5;
      const here = (x, z) => x >= 0 && x < 16 && z >= 0 && z < 16;
      // prof: [[r, y], ...] run so that the outside is on your right as you go (upward for an outer wall). o: N, a0, a1, mat, sky, emis, inv (normals inward),
      // skip(angle, y, r) to leave a piece out, cols(j) for a colour at each point of the profile
      const lathe = (buf, cx, cz, prof, col, o = {}) => {
        let R = 0; for (const p of prof) if (p[0] > R) R = p[0]; if (!near(cx, cz, R)) return;
        const N = o.N || 24, a0 = o.a0 || 0, a1 = o.a1 == null ? a0 + TAU : o.a1, sk = o.sky == null ? SK : o.sky, emis = !!o.emis, sg = o.inv ? -1 : 1, n = prof.length;
        const sn = []; for (let j = 0; j + 1 < n; j++) { let nr = prof[j + 1][1] - prof[j][1], ny = -(prof[j + 1][0] - prof[j][0]); const l = Math.hypot(nr, ny) || 1; sn.push([nr / l * sg, ny / l * sg]); }
        const vn = []; for (let j = 0; j < n; j++) { const a = sn[Math.max(0, j - 1)], b = sn[Math.min(n - 2, j)]; let nr = a[0] + b[0], ny = a[1] + b[1]; const l = Math.hypot(nr, ny) || 1; vn.push(o.flat ? null : [nr / l, ny / l]); }
        const pm = buf.curMat; buf.curMat = o.mat || 0;
        for (let i = 0; i < N; i++) { const t0 = a0 + (a1 - a0) * i / N, t1 = a0 + (a1 - a0) * (i + 1) / N, tm = (t0 + t1) / 2, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1), cm = Math.cos(tm), sm = Math.sin(tm);
          for (let j = 0; j + 1 < n; j++) { const r0 = prof[j][0], y0 = prof[j][1], r1 = prof[j + 1][0], y1 = prof[j + 1][1], rm = (r0 + r1) / 2;
            if (!o.whole && !here(cx + cm * rm, cz + sm * rm)) continue; if (o.skip && o.skip(tm, (y0 + y1) / 2, rm)) continue;
            const na = vn[j] || sn[j], nb = vn[j + 1] || sn[j], ca = o.cols ? o.cols(j) : col, cb = o.cols ? o.cols(j + 1) : col;
            buf.quad([[cx + c1 * r0, y0, cz + s1 * r0], [cx + c0 * r0, y0, cz + s0 * r0], [cx + c0 * r1, y1, cz + s0 * r1], [cx + c1 * r1, y1, cz + s1 * r1]], [ca, ca, cb, cb], [sk, sk, sk, sk], emis,
              [[c1 * na[0], na[1], s1 * na[0]], [c0 * na[0], na[1], s0 * na[0]], [c0 * nb[0], nb[1], s0 * nb[0]], [c1 * nb[0], nb[1], s1 * nb[0]]]); } }
        buf.curMat = pm; };
      const torus = (cx, cz, R, y, rad, col, o = {}) => { const pr = []; for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU - Math.PI / 2; pr.push([R + Math.cos(a) * rad, y + Math.sin(a) * rad]); } lathe(op, cx, cz, pr, col, Object.assign({ N: 40 }, o)); };
      const glowTube = (pts, rad, col) => { const m = pts[pts.length >> 1]; if (!here(m[0], m[2])) return; op.curMat = 26; op.tube(pts, pts.map(() => rad), col, { sky: 1, emis: true, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0; };
      const orb = (x, y, z, r, col) => { if (!here(x, z)) return; op.curMat = 26; op.ball(x, y, z, r, col, { sky: 1, emis: true, n: 2 }); op.curMat = 0; };
      const turn = (x, z, prof, col, o) => { if (here(x, z)) lathe(op, x, z, prof, col, Object.assign({ whole: true }, o || {})); }; // something small turned on the lathe: drawn whole by the chunk that holds its middle
      // sweep: a profile [[off, y], ...] carried along a straight line. off is to the left of the way you go; as with the lathe, the outside is on your right as you run along the profile
      const sweep = (ax, az, bx, bz, prof, col, o = {}) => { const L = Math.hypot(bx - ax, bz - az) || 1, px = -(bz - az) / L, pz = (bx - ax) / L, N = Math.max(1, Math.round(L / (o.step || 2))), sk = o.sky == null ? SK : o.sky, pm = op.curMat; op.curMat = o.mat || 0;
        for (let k = 0; k < N; k++) { const x0 = ax + (bx - ax) * k / N, z0 = az + (bz - az) * k / N, x1 = ax + (bx - ax) * (k + 1) / N, z1 = az + (bz - az) * (k + 1) / N; if (!here((x0 + x1) / 2, (z0 + z1) / 2)) continue;
          for (let j = 0; j + 1 < prof.length; j++) { const o0 = prof[j][0], y0 = prof[j][1], o1 = prof[j + 1][0], y1 = prof[j + 1][1], l = Math.hypot(y1 - y0, o1 - o0) || 1, nr = (y1 - y0) / l, n = [px * nr, -(o1 - o0) / l, pz * nr], ca = o.cols ? o.cols(j) : col, cb = o.cols ? o.cols(j + 1) : col;
            op.quad([[x0 + px * o0, y0, z0 + pz * o0], [x1 + px * o0, y0, z1 + pz * o0], [x1 + px * o1, y1, z1 + pz * o1], [x0 + px * o1, y1, z0 + pz * o1]], [ca, ca, cb, cb], [sk, sk, sk, sk], !!o.emis, [n, n, n, n]); } }
        op.curMat = pm; };
      const UP4 = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], SK4 = [SK, SK, SK, SK];
      // the corners of a four-sided piece, put in the order that makes n its front. The sun's own pass draws only backs, so a piece wound the wrong way would throw a shadow on itself
      const facing = (p, n) => { const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0 ? p : [p[1], p[0], p[3], p[2]]; };
      const flat = (pts, col, mat) => { const pm = op.curMat; op.curMat = mat || 0; op.quad(facing(pts, UP4[0]), [col, col, col, col], SK4, false, UP4); op.curMat = pm; }; // a level piece of floor
      const wall = (pts, col, n, mat) => { const pm = op.curMat; op.curMat = mat || 0; op.quad(facing(pts, n), [col, col, col, col], SK4, false, [n, n, n, n]); op.curMat = pm; }; // an upright piece, facing n
      const dCity = Math.hypot(8 - CX, 8 - CZ);
      // ---- the dome: glass, the sea beyond it as you see it from inside, and a lattice of light in the glass ----
      const phi1 = Math.asin(4 / RV), phiT = Math.acos(2.9 / RH), NR = 14, phis = [0, phi1]; for (let k = 1; k <= NR; k++) phis.push(phi1 + (phiT - phi1) * k / NR);
      const dome = (s) => phis.map((p) => [RH * Math.cos(p) * s, F + RV * Math.sin(p) * s]);
      const NS = 96, off = -Math.PI / NS; // a pane sits square on each of the four gates
      const gateGap = (t, y) => { if (y > F + 4) return false; const q = ((t / (Math.PI / 2)) % 1 + 1) % 1; return q < 0.5 / (NS / 4) || q > 1 - 0.5 / (NS / 4); };
      if (dCity < RH + 14) {
        lathe(gs, CX, CZ, dome(1.012), null, { N: NS, a0: off, skip: gateGap, inv: true, sky: 0.9, mat: 28, cols: (j) => [Math.sin(phis[j]), 0, 1] });
        lathe(gs, CX, CZ, dome(1), [0.72, 0.93, 0.98], { N: NS, a0: off, skip: gateGap, sky: SK });
        for (let k = 0; k < 24; k++) { const t = k / 24 * TAU + (k % 6 === 0 ? 0.052 : 0); const w = 0.0034; lathe(op, CX, CZ, dome(0.996).slice(k % 6 === 0 ? 1 : 0), GLOW, { N: 1, a0: t - w, a1: t + w, emis: true, mat: 26, sky: 1 }); if (k % 6 === 0) lathe(op, CX, CZ, dome(0.996).slice(1), GLOW, { N: 1, a0: t - 0.104 - w, a1: t - 0.104 + w, emis: true, mat: 26, sky: 1 }); }
        for (const j of [1, 5, 9, 13]) { const p = phis[j], e = 0.007; lathe(op, CX, CZ, [[RH * Math.cos(p - e) * 0.996, F + RV * Math.sin(p - e) * 0.996], [RH * Math.cos(p + e) * 0.996, F + RV * Math.sin(p + e) * 0.996]], GLOW, { N: NS, a0: off, emis: true, mat: 26, sky: 1 }); }
      }
      // ---- the eye of the dome and the falls: the sea comes down through a ring of pearl in one column, into the ring pool ----
      const topY = F + RV * Math.sin(phiT);
      if (near(CX, CZ, 12)) {
        torus(CX, CZ, 3.15, topY - 0.1, 0.42, PEARL, { mat: 25 }); torus(CX, CZ, 3.75, topY - 0.55, 0.1, GLOW, { emis: true, mat: 26, sky: 1 });
        lathe(op, CX, CZ, [[4.1, F - 0.25], [3.3, F + 0.5], [2.9, F + 1.6], [2.75, F + 3.5], [2.75, topY - 3.2], [2.95, topY - 1.4], [3.5, topY - 0.3], [4.3, topY + 0.5]], [0.62, 0.84, 0.97], { N: 20, mat: 18, sky: 0.98 });
        torus(CX, CZ, 4.7, F + 5.6, 0.085, GLOW, { emis: true, mat: 26, sky: 1 }); torus(CX, CZ, 5.6, F + 9.2, 0.085, GLOW, { emis: true, mat: 26, sky: 1 }); torus(CX, CZ, 4.4, F + 12.6, 0.085, GLOW, { emis: true, mat: 26, sky: 1 });
        // where the sea goes in: a whirlpool on the surface over the eye and a column of falling water from there down to the dome, so the city can be found from a boat and followed down
        { const SY = SEA + 0.8; lathe(op, CX, CZ, [[7.3, SY - 0.22], [6.6, SY + 0.14], [5.7, SY + 0.2], [5.1, SY + 0.02], [4.0, SY - 0.6], [3.2, SY - 1.8], [2.95, SY - 3.4], [2.95, topY + 0.5]], [0.62, 0.84, 0.97], { N: 32, mat: 18, sky: 0.98, cols: (j) => j < 4 ? [0.96, 0.98, 1.0] : [0.62, 0.84, 0.97] }); torus(CX, CZ, 6.05, SY + 0.24, 0.07, GLOW, { emis: true, mat: 26, sky: 1, N: 32 }); } // a lip of foam stands over the water all round, so the hole in the sea has no edge
        // the ring pool: a pearl kerb, a basin that glows under the water
        lathe(op, CX, CZ, [[11.2, F - 0.02], [11.1, F + 0.3], [10.6, F + 0.44], [10.1, F + 0.34], [9.85, F - 0.2]], PEARL, { N: 64, mat: 25 });
        lathe(op, CX, CZ, [[9.85, F - 0.2], [9.75, F - 2.2], [9.1, F - 2.95], [3.2, F - 3.0]], [0.42, 0.9, 0.95], { N: 64, cols: (j) => j < 1 ? [0.75, 0.93, 0.96] : [0.3, 0.82, 0.92], sky: 1 });
        torus(CX, CZ, 10.6, F + 0.47, 0.06, GLOW, { emis: true, mat: 26, sky: 1, N: 64 });
      }
      // ---- the floor: pearl tiles wherever you can walk, rings and lines of light let into it ----
      // squares that a rill or a footbridge is drawn over get no tile of their own, so no square edge ever shows beside the water
      const RILLS = A.rills || [], SPR = A.spring || 19.6, REND = A.rillEnd || 29.6, FOOT = (A.bridges || []).filter(b => !b.wide);
      const noTile = (dx, dz) => { const r2 = dx * dx + dz * dz; if (r2 < 256 || r2 > 1296) return false;
        if (r2 < 1076) { for (const q of RILLS) { const u = dx * q.c + dz * q.s; if (u >= SPR + 0.9 && u <= REND + 0.71 && Math.abs(dz * q.c - dx * q.s) <= 1.0) return true; } return false; }
        for (const b of FOOT) if (dx * b.c + dz * b.s > 0 && Math.abs(dz * b.c - dx * b.s) <= b.w + 0.71) return true; return false; };
      op.curMat = 27;
      for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) { if (get(lx, F - 1, lz) !== B.ATLAN) continue; const dx = lx + 0.5 - CX, dz = lz + 0.5 - CZ; if (dx * dx + dz * dz > (RH + 1.2) * (RH + 1.2) || noTile(dx, dz)) continue;
        op.quad([[lx, F, lz + 1], [lx + 1, F, lz + 1], [lx + 1, F, lz], [lx, F, lz]], [PEARL, PEARL, PEARL, PEARL], [SK, SK, SK, SK], false, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
      op.curMat = 0;
      // the floor in bands of colour, each one between two rings of light: shell in the market, sea-green among the gardens, rose round the homes. A runner of blue down every avenue
      lathe(op, CX, CZ, [[17.5, F + 0.012], [11.3, F + 0.012]], [0.99, 0.9, 0.8], { N: 96, mat: 27, flat: true });
      lathe(op, CX, CZ, [[48.1, F + 0.012], [37.3, F + 0.012]], [0.8, 0.95, 0.88], { N: 144, mat: 27, flat: true });
      lathe(op, CX, CZ, [[RH - 0.6, F + 0.012], [48.3, F + 0.012]], [0.98, 0.87, 0.89], { N: 144, mat: 27, flat: true });
      for (const g of A.gates) for (let k = 0; k < 16; k++) { const r0 = 12 + k * 3, r1 = Math.min(RH - 0.8, r0 + 3); if (r0 >= RH - 1) break; const e = (r, s) => [CX + g[0] * r - g[1] * s, F + 0.02, CZ + g[1] * r + g[0] * s], m = e((r0 + r1) / 2, 0); if (!here(m[0], m[2])) continue; flat([e(r0, -1.6), e(r1, -1.6), e(r1, 1.6), e(r0, 1.6)], [0.66, 0.84, 0.97], 27); }
      for (const [r, w] of [[11.75, 0.12], [17.6, 0.1], [31.7, 0.08], [37.2, 0.08], [48.2, 0.1]]) lathe(op, CX, CZ, [[r + w, F + 0.03], [r - w, F + 0.03]], GLOW, { N: 96, emis: true, mat: 26, sky: 1, flat: true });
      for (const g of A.gates) for (const sd of [-1.7, 1.7]) for (let k = 0; k < 16; k++) { const r0 = 12 + k * 3, r1 = Math.min(RH - 0.8, r0 + 3); if (r0 >= RH - 1) break; const px = -g[1] * sd, pz = g[0] * sd, mx = CX + g[0] * (r0 + r1) / 2 + px, mz = CZ + g[1] * (r0 + r1) / 2 + pz; if (!here(mx, mz)) continue;
        const w = 0.07, e = (r, s) => [CX + g[0] * r + px - g[1] * s, F + 0.03, CZ + g[1] * r + pz + g[0] * s]; op.curMat = 26; op.quad([e(r0, -w), e(r1, -w), e(r1, w), e(r0, w)], [GLOW, GLOW, GLOW, GLOW], [1, 1, 1, 1], true, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); op.curMat = 0; }
      // ---- the gates: a pearl post each side and an arch of light where the sea stands in the gap ----
      for (const g of A.gates) { const gx = CX + g[0] * (RH - 0.7), gz = CZ + g[1] * (RH - 0.7); if (!near(gx, gz, 3)) continue; const px = -g[1], pz = g[0];
        for (const sd of [-1, 1]) { const x = gx + px * sd * 1.75, z = gz + pz * sd * 1.75; if (here(x, z)) { op.curMat = 25; op.tube([[x, F, z], [x, F + 4.2, z]], [0.3, 0.24], PEARL, { sky: SK, segs: 8, cap0: 'flat', cap1: 'round' }); op.curMat = 0; } orb(x, F + 4.55, z, 0.2, GLOW); }
        const pts = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; pts.push([gx - px * Math.cos(a) * 1.75, F + 4.2 + Math.sin(a) * 0.75, gz - pz * Math.cos(a) * 1.75]); } glowTube(pts, 0.09, GLOW); }
      // ---- the halls: round, of pearl, each under a sea-glass roof drawn up to a gold point, a band of its own colour under the eaves ----
      const HALLC = { armoury: [0.25, 0.8, 1.0], trader: [1.0, 0.72, 0.86], bakery: [0.5, 0.95, 0.6], juice: [1.0, 0.75, 0.35], voodoo: [0.75, 0.55, 1.0], fusing: [0.75, 0.97, 1.0], elder: [1.0, 0.86, 0.45], station: [0.35, 1.0, 0.85] };
      for (const h of A.halls) { const hx = CX + h.x, hz = CZ + h.z; if (!near(hx, hz, 6.5)) continue; const band = HALLC[h.kind] || GLOW, da = Math.atan2(-Math.sin(h.a), -Math.cos(h.a)); // the door looks at the middle of the city
        const inDoor = (t, y) => { if (y > F + 3.95) return false; const d = Math.atan2(Math.sin(t - da), Math.cos(t - da)); return Math.abs(d) < 0.33; };
        lathe(op, hx, hz, [[5.3, F], [5.4, F + 0.45], [5.12, F + 0.95], [5.05, F + 2.5], [5.05, F + 3.95], [5.12, F + 4.3], [5.42, F + 4.62], [5.42, F + 4.95]], PEARL, { N: 28, mat: 25, skip: inDoor, a0: da + Math.PI / 28 });
        lathe(op, hx, hz, [[4.42, F + 4.5], [4.42, F + 3.95], [4.42, F + 2.5], [4.42, F]], PEARL2, { N: 28, mat: 25, skip: inDoor, a0: da + Math.PI / 28, inv: false });
        lathe(op, hx, hz, [[0.02, F + 4.98], [3.4, F + 4.9], [4.42, F + 4.5]], null, { N: 28, emis: true, cols: (j) => [[0.84, 0.94, 0.97], [0.64, 0.79, 0.86], [0.5, 0.66, 0.75]][j] }); // the ceiling, lit from the lamp in the middle of it
        lathe(op, hx, hz, [[5.42, F + 4.95], [5.2, F + 5.3], [4.5, F + 6.3], [3.3, F + 7.25], [1.9, F + 7.95], [0.8, F + 8.5], [0.34, F + 9.1]], SEAGLASS, { N: 28, mat: 25, cols: (j) => j < 2 ? [0.36, 0.78, 0.8] : j < 5 ? [0.27, 0.68, 0.74] : [0.22, 0.6, 0.7] });
        lathe(op, hx, hz, [[0.34, F + 9.1], [0.42, F + 9.45], [0.2, F + 9.9], [0.07, F + 10.9], [0.0, F + 11.2]], GOLD, { N: 10 });
        torus(hx, hz, 5.45, F + 4.78, 0.09, band, { emis: true, mat: 26, sky: 1, N: 28 }); torus(hx, hz, 3.3, F + 7.3, 0.06, band, { emis: true, mat: 26, sky: 1, N: 20 });
        for (let k = 0; k < 8; k++) { const t = da + (k + 0.5) / 8 * TAU, pts = []; for (const [r, y] of [[5.25, F + 5.25], [4.5, F + 6.36], [3.3, F + 7.32], [1.9, F + 8.02], [0.8, F + 8.56]]) pts.push([hx + Math.cos(t) * r, y, hz + Math.sin(t) * r]); if (here(pts[2][0], pts[2][2])) { op.curMat = 25; op.tube(pts, [0.1, 0.09, 0.08, 0.07, 0.05], PEARL, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0; } }
        for (const k of [-2.2, -1.25, 1.25, 2.2]) orb(hx + Math.cos(da + k) * 5.0, F + 2.5, hz + Math.sin(da + k) * 5.0, 0.4, band); // portholes
        orb(hx, F + 4.55, hz, 0.34, [0.85, 0.98, 1.0]);
        { const dx = Math.cos(da), dz = Math.sin(da), sx = -dz, sz = dx, jx = hx + dx * 4.74, jz = hz + dz * 4.74; // the doorway: its reveals, and a frame of light with the hall's sign over it
          for (const sd of [-1, 1]) { const ax = hx + Math.cos(da + sd * 0.33) * 5.05, az = hz + Math.sin(da + sd * 0.33) * 5.05, bx = hx + Math.cos(da + sd * 0.33) * 4.42, bz = hz + Math.sin(da + sd * 0.33) * 4.42; if (here((ax + bx) / 2, (az + bz) / 2)) { op.curMat = 25; op.quad([[ax, F, az], [bx, F, bz], [bx, F + 3.95, bz], [ax, F + 3.95, az]], [PEARL2, PEARL2, PEARL2, PEARL2], [SK, SK, SK, SK], false); op.curMat = 0; } }
          lathe(op, hx, hz, [[4.42, F + 3.95], [5.05, F + 3.95]], PEARL2, { N: 3, a0: da - 0.3366, a1: da + 0.3366, mat: 25, flat: true });
          const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12, a = da + (u - 0.5) * 0.66, yy = u < 0.12 ? F + u / 0.12 * 3.2 : u > 0.88 ? F + (1 - u) / 0.12 * 3.2 : F + 3.2 + Math.sin((u - 0.12) / 0.76 * Math.PI) * 0.75; pts.push([hx + Math.cos(a) * 5.14, yy, hz + Math.sin(a) * 5.14]); } glowTube(pts, 0.075, band);
          orb(hx + dx * 5.3, F + 4.45, hz + dz * 5.3, 0.3, band);
          if (h.kind !== 'fusing' && h.kind !== 'elder' && h.kind !== 'station') { const cx0 = hx + dx * 0.95, cz0 = hz + dz * 0.95; if (here(cx0, cz0)) { op.curMat = 25; op.tube([[cx0 - sx * 2.7, F + 0.48, cz0 - sz * 2.7], [cx0, F + 0.5, cz0], [cx0 + sx * 2.7, F + 0.48, cz0 + sz * 2.7]], [[0.5, 0.5], [0.52, 0.52], [0.5, 0.5]], PEARL, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' }); op.curMat = 0; glowTube([[cx0 - sx * 2.5, F + 1.02, cz0 - sz * 2.5], [cx0, F + 1.05, cz0], [cx0 + sx * 2.5, F + 1.02, cz0 + sz * 2.5]], 0.05, band); } } } }
      // ---- the canal: a ring of water all the way round the market, a pearl kerb each side of it, its bed alight; slabs carry the ways over it, each with a low rail of light ----
      { const c0 = A.canal[0], c1 = A.canal[1], AQ = [0.3, 0.82, 0.92], AQ2 = [0.75, 0.93, 0.96];
        if (dCity < c1 + 14) {
          // a kerb runs from one bridge to the next and is closed off at each end, so the cut never shows
          const BR = A.bridges.slice().sort((p, q) => p.a - q.a);
          const kerb = (prof) => { const rm = (prof[0][0] + prof[prof.length - 1][0]) / 2; for (let i = 0; i < BR.length; i++) { const b0 = BR[i], b1 = BR[(i + 1) % BR.length], t0 = b0.a + (b0.w + 0.1) / rm, t1 = b1.a + (i + 1 === BR.length ? TAU : 0) - (b1.w + 0.1) / rm;
              lathe(op, CX, CZ, prof, PEARL, { N: Math.max(2, Math.round((t1 - t0) / 0.044)), a0: t0, a1: t1, mat: 25 });
              lathe(op, CX, CZ, [[prof[2][0] + 0.06, F + 0.385], [prof[2][0] - 0.06, F + 0.385]], GLOW, { N: Math.max(2, Math.round((t1 - t0) / 0.044)), a0: t0 + 0.01, a1: t1 - 0.01, emis: true, mat: 26, sky: 1, flat: true });
              for (const [t, sg] of [[t0, -1], [t1, 1]]) { const c = Math.cos(t), s = Math.sin(t), pt = (p) => [CX + c * p[0], p[1], CZ + s * p[0]], m = pt(prof[2]); if (!here(m[0], m[2])) continue; const n = [-s * sg, 0, c * sg]; wall([pt(prof[0]), pt(prof[1]), pt(prof[3]), pt(prof[4])], PEARL2, n, 25); wall([pt(prof[1]), pt(prof[2]), pt(prof[3]), pt(prof[3])], PEARL2, n, 25); } } };
          kerb([[c0 + 0.6, F - 0.2], [c0 + 0.34, F + 0.27], [c0 - 0.2, F + 0.37], [c0 - 0.74, F + 0.26], [c0 - 0.85, F - 0.02]]);
          kerb([[c1 + 0.85, F - 0.02], [c1 + 0.74, F + 0.26], [c1 + 0.2, F + 0.37], [c1 - 0.34, F + 0.27], [c1 - 0.6, F - 0.2]]);
          lathe(op, CX, CZ, [[c1 - 0.6, F - 0.2], [c1 - 0.5, F - 1.86], [c1 - 0.9, F - 1.98], [c0 + 0.9, F - 1.98], [c0 + 0.5, F - 1.86], [c0 + 0.6, F - 0.2]], AQ, { N: 144, sky: 1, cols: (j) => j === 0 || j === 5 ? AQ2 : AQ });
          for (const b of A.bridges) { const P = (r, off, yy) => [CX + b.c * r - b.s * off, yy, CZ + b.s * r + b.c * off];
            if (!b.wide) { const m = P((c0 + c1) / 2, 0, 0); if (here(m[0], m[2])) { const w = b.w + 0.1, r0 = c0 - 0.95, r1 = c1 + 0.95, Y = F + 0.012; // a footbridge: one straight slab of the floor, with an edge to it
                flat([P(r0, w, Y), P(r1, w, Y), P(r1, -w, Y), P(r0, -w, Y)], PEARL, 27);
                for (const sd of [-1, 1]) wall([P(r0, sd * w, Y), P(r1, sd * w, Y), P(r1, sd * w, F - 0.42), P(r0, sd * w, F - 0.42)], PEARL2, [-b.s * sd, 0, b.c * sd], 25); } }
            for (const sd of [-1, 1]) { const off = (b.w + 0.3) * sd, pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(P(c0 - 1.0 + (c1 - c0 + 2.0) * u, off, F + 0.5 + Math.sin(u * Math.PI) * (b.wide ? 0.75 : 0.55))); }
              glowTube(pts, 0.07, GLOW); for (const r of [c0 - 1.0, c1 + 1.0]) { const q = P(r, off, F); if (!here(q[0], q[2])) continue; op.curMat = 25; op.tube([q, [q[0], F + (b.wide ? 1.5 : 0.62), q[2]]], [0.2, 0.14], PEARL, { sky: SK, segs: 7, cap0: 'flat', cap1: 'round' }); op.curMat = 0; if (b.wide) orb(q[0], F + 1.78, q[2], 0.24, GLOW); } } }
          // boats moored along the canal: a pearl hull drawn up to a curl at each end, a lamp on the stern
          const BOATC = [[0.93, 0.95, 0.97], [0.36, 0.74, 0.78], [0.98, 0.7, 0.72], [0.98, 0.84, 0.5]];
          for (const b of (A.boats || [])) { const rm = (c0 + c1) / 2, ca = Math.cos(b.a), sa = Math.sin(b.a), x = CX + ca * rm, z = CZ + sa * rm; if (!here(x, z)) continue; const T = (u, yy, off) => [x - sa * u + ca * (off || 0), yy, z + ca * u + sa * (off || 0)], col = BOATC[b.k % 4], WY = F - 0.14;
            op.tube([T(-1.55, WY + 0.34), T(-1.1, WY + 0.12), T(0, WY + 0.04), T(1.1, WY + 0.12), T(1.55, WY + 0.34)], [[0.07, 0.1], [0.36, 0.22], [0.46, 0.25], [0.36, 0.22], [0.07, 0.1]], col, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' });
            op.tube([T(-0.85, WY + 0.27), T(0, WY + 0.22), T(0.85, WY + 0.27)], [[0.2, 0.04], [0.3, 0.05], [0.2, 0.04]], [0.2, 0.4, 0.46], { sky: SK, segs: 6, cap0: 'round', cap1: 'round' }); // the well you sit in
            for (const e of [-1, 1]) op.tube([T(e * 1.5, WY + 0.34), T(e * 1.74, WY + 0.72), T(e * 1.62, WY + 1.06), T(e * 1.42, WY + 1.0)], [0.06, 0.05, 0.04, 0.03], GOLD, { sky: SK, segs: 5, cap0: 'none', cap1: 'round' });
            const l = T(-1.42, WY + 0.84); orb(l[0], l[1], l[2], 0.13, b.k % 2 ? [1.0, 0.85, 0.5] : GLOW);
            const st = T(0.3, WY + 0.34); op.blob(st[0] - 0.2, WY + 0.26, st[2] - 0.2, st[0] + 0.2, WY + 0.4, st[2] + 0.2, 0.8, PEARL2, { sky: SK, n: 2 }); }
        }
        // the rills: a spring in a pearl basin beside each spire, and a straight channel from it out to the walk along the canal, a broad kerb each side. The water is drawn here as one sheet, not as the tops of blocks
        for (const q of RILLS) { if (!near(CX + q.c * 25, CZ + q.s * 25, 9)) continue; const P = (u, off, yy) => [CX + q.c * u - q.s * off, yy, CZ + q.s * u + q.c * off], bx = CX + q.c * SPR, bz = CZ + q.s * SPR, V0 = SPR + 1.75, V1 = REND, KT = F + 0.26;
          lathe(op, bx, bz, [[1.98, F], [1.9, F + 0.42], [1.74, F + 0.58], [1.56, F + 0.54], [1.5, F + 0.36]], PEARL, { N: 20, mat: 25 });
          lathe(op, bx, bz, [[1.5, F + 0.44], [0.0, F + 0.44]], AQ, { N: 20, sky: 1, flat: true, cols: (j) => j ? [0.62, 0.95, 1.0] : AQ });
          torus(bx, bz, 1.74, F + 0.61, 0.05, GLOW, { emis: true, mat: 26, sky: 1, N: 20 });
          lathe(op, bx, bz, [[0.56, F + 0.44], [0.5, F + 0.66], [0.28, F + 0.8], [0.2, F + 0.76]], PEARL, { N: 10, mat: 25 }); lathe(op, bx, bz, [[0.2, F + 0.76], [0.17, F + 1.25], [0.08, F + 1.7], [0.0, F + 1.9]], [0.62, 0.84, 0.97], { N: 8, mat: 18, sky: 0.98 }); // the water wells up in the middle
          const a0 = P(V0, 0, 0), a1 = P(V1, 0, 0);
          sweep(a0[0], a0[2], a1[0], a1[2], [[1.62, F], [1.56, F + 0.18], [1.42, KT], [0.8, KT], [0.72, F + 0.2]], PEARL, { mat: 25 });
          sweep(a0[0], a0[2], a1[0], a1[2], [[0.72, F + 0.2], [0.72, F - 0.98], [-0.72, F - 0.98], [-0.72, F + 0.2]], AQ, { sky: 1, cols: (j) => j === 0 || j === 3 ? AQ2 : AQ });
          sweep(a0[0], a0[2], a1[0], a1[2], [[-0.72, F + 0.2], [-0.8, KT], [-1.42, KT], [-1.56, F + 0.18], [-1.62, F]], PEARL, { mat: 25 });
          for (const sd of [-1, 1]) sweep(a0[0], a0[2], a1[0], a1[2], [[sd * 1.04 + 0.05, KT + 0.012], [sd * 1.04 - 0.05, KT + 0.012]], GLOW, { emis: true, mat: 26, sky: 1 });
          { const N = Math.max(1, Math.round((V1 - V0) / 2)), wc = [0.12, 0, 0]; for (let k = 0; k < N; k++) { const u0 = V0 + (V1 - V0) * k / N, u1 = V0 + (V1 - V0) * (k + 1) / N, m = P((u0 + u1) / 2, 0, 0); if (!here(m[0], m[2])) continue; wa.quad([P(u0, 0.72, F - 0.14), P(u1, 0.72, F - 0.14), P(u1, -0.72, F - 0.14), P(u0, -0.72, F - 0.14)], [wc, wc, wc, wc], SK4, false, UP4); } }
          { const m = P(V1 + 0.7, 0, 0); if (here(m[0], m[2])) { flat([P(V1, 1.66, F + 0.012), P(V1 + 1.5, 1.66, F + 0.012), P(V1 + 1.5, -1.66, F + 0.012), P(V1, -1.66, F + 0.012)], PEARL, 27); // the walk along the canal goes over it on a slab
              const n = [-q.c, 0, -q.s], D0 = [0.08, 0.26, 0.34], D1 = [0.2, 0.5, 0.58]; op.quad([P(V1, 0.72, F - 0.98), P(V1, -0.72, F - 0.98), P(V1, -0.72, F + 0.012), P(V1, 0.72, F + 0.012)], [D0, D0, D1, D1], SK4, false, [n, n, n, n]); // the mouth it runs into, under the slab
              op.curMat = 25; for (const sd of [-1, 1]) { const e = P(V1 - 0.05, sd * 1.17, F); op.blob(e[0] - 0.56, F - 0.1, e[2] - 0.56, e[0] + 0.56, F + 0.4, e[2] + 0.56, 0.9, PEARL, { sky: SK, n: 3 }); } op.curMat = 0; } } }
      }
      // ---- the four great houses beyond the canal: wider and lower than a hall, a broad sea-glass roof with a lantern on it, and each fitted out for what goes on inside ----
      const CIVC = { school: [1.0, 0.82, 0.4], archive: [0.78, 0.62, 1.0], daycare: [1.0, 0.6, 0.72], games: [0.45, 0.95, 0.7] }, FLOORC = { school: [0.99, 0.93, 0.8], archive: [0.9, 0.88, 0.99], daycare: [0.99, 0.9, 0.93], games: [0.86, 0.97, 0.9] };
      for (const h of (A.civic || [])) { const hx = CX + h.x, hz = CZ + h.z, R = h.R; if (!near(hx, hz, R + 1.5)) continue; const band = CIVC[h.kind] || GLOW, da = Math.atan2(-Math.sin(h.a), -Math.cos(h.a)), dW = 1.62 / (R - 0.4); // the door looks at the middle of the city
        const inDoor = (t, y) => { if (y > F + 3.95) return false; const d = Math.atan2(Math.sin(t - da), Math.cos(t - da)); return Math.abs(d) < dW; }, N = 36, a0 = da + Math.PI / N;
        lathe(op, hx, hz, [[R - 0.12, F], [R, F + 0.5], [R - 0.3, F + 1.0], [R - 0.38, F + 3.0], [R - 0.38, F + 5.0], [R - 0.28, F + 5.4], [R + 0.05, F + 5.72], [R + 0.05, F + 6.02]], PEARL, { N, mat: 25, skip: inDoor, a0 });
        lathe(op, hx, hz, [[R - 1.03, F + 5.55], [R - 1.03, F + 3.95], [R - 1.03, F + 2.5], [R - 1.03, F]], PEARL2, { N, mat: 25, skip: inDoor, a0 });
        lathe(op, hx, hz, [[0.02, F + 6.0], [R - 2.2, F + 5.9], [R - 1.03, F + 5.55]], null, { N, emis: true, cols: (j) => [[0.84, 0.94, 0.97], [0.64, 0.79, 0.86], [0.5, 0.66, 0.75]][j] });
        lathe(op, hx, hz, [[R + 0.05, F + 6.02], [R - 0.25, F + 6.4], [R - 1.4, F + 7.3], [R - 3.2, F + 8.1], [R - 5.0, F + 8.6], [1.3, F + 8.9]], SEAGLASS, { N, mat: 25, cols: (j) => j < 2 ? [0.36, 0.78, 0.8] : j < 4 ? [0.27, 0.68, 0.74] : [0.22, 0.6, 0.7] });
        lathe(op, hx, hz, [[1.3, F + 8.9], [1.3, F + 9.5], [1.5, F + 9.62], [1.1, F + 10.1], [0.4, F + 10.5], [0.0, F + 10.62]], PEARL, { N: 14, mat: 25 });
        torus(hx, hz, 1.36, F + 9.22, 0.07, band, { emis: true, mat: 26, sky: 1, N: 14 }); torus(hx, hz, R + 0.08, F + 5.86, 0.1, band, { emis: true, mat: 26, sky: 1, N }); torus(hx, hz, R - 3.2, F + 8.14, 0.06, band, { emis: true, mat: 26, sky: 1, N: 24 });
        for (let k = 0; k < 12; k++) { const t = da + (k + 0.5) / 12 * TAU, pts = []; for (const [r, y] of [[R - 0.1, F + 6.3], [R - 1.4, F + 7.36], [R - 3.2, F + 8.16], [R - 5.0, F + 8.66], [1.4, F + 8.95]]) pts.push([hx + Math.cos(t) * r, y, hz + Math.sin(t) * r]); if (here(pts[2][0], pts[2][2])) { op.curMat = 25; op.tube(pts, [0.1, 0.09, 0.08, 0.07, 0.06], PEARL, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0; } }
        for (const k of [-2.5, -1.9, -1.3, -0.7, 0.7, 1.3, 1.9, 2.5]) orb(hx + Math.cos(da + k) * (R - 0.36), F + 3.0, hz + Math.sin(da + k) * (R - 0.36), 0.4, band); // portholes
        orb(hx, F + 5.6, hz, 0.4, [0.85, 0.98, 1.0]);
        const dx = Math.cos(da), dz = Math.sin(da), sx = -dz, sz = dx, Q = (f, s, yy) => [hx + dx * f + sx * s, yy, hz + dz * f + sz * s]; // f: towards the door; s: to the right as you look out of it
        for (const sd of [-1, 1]) { const ax = hx + Math.cos(da + sd * dW) * (R - 0.38), az = hz + Math.sin(da + sd * dW) * (R - 0.38), bx = hx + Math.cos(da + sd * dW) * (R - 1.03), bz = hz + Math.sin(da + sd * dW) * (R - 1.03); if (here((ax + bx) / 2, (az + bz) / 2)) { op.curMat = 25; op.quad([[ax, F, az], [bx, F, bz], [bx, F + 3.95, bz], [ax, F + 3.95, az]], [PEARL2, PEARL2, PEARL2, PEARL2], [SK, SK, SK, SK], false); op.curMat = 0; } }
        lathe(op, hx, hz, [[R - 1.03, F + 3.95], [R - 0.38, F + 3.95]], PEARL2, { N: 3, a0: da - dW * 1.02, a1: da + dW * 1.02, mat: 25, flat: true });
        { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12, a = da + (u - 0.5) * 2 * dW, yy = u < 0.12 ? F + u / 0.12 * 3.2 : u > 0.88 ? F + (1 - u) / 0.12 * 3.2 : F + 3.2 + Math.sin((u - 0.12) / 0.76 * Math.PI) * 0.75; pts.push([hx + Math.cos(a) * (R - 0.29), yy, hz + Math.sin(a) * (R - 0.29)]); } glowTube(pts, 0.085, band); orb(hx + dx * (R - 0.1), F + 4.6, hz + dz * (R - 0.1), 0.36, band); }
        lathe(op, hx, hz, [[R - 1.03, F + 0.04], [0.0, F + 0.04]], FLOORC[h.kind] || PEARL, { N, mat: 27, flat: true }); // a floor of its own, laid over the bands outside
        if (lod) continue; // from far off a great house is its shell: what is inside is drawn when you are near enough to see in
        const bench = (f0, s0, f1, s1) => { const m = Q((f0 + f1) / 2, (s0 + s1) / 2, F); if (!here(m[0], m[2])) return; op.curMat = 25; op.tube([Q(f0, s0, F + 0.4), Q(f1, s1, F + 0.4)], [[0.3, 0.12], [0.3, 0.12]], PEARL, { sky: SK, segs: 6, cap0: 'round', cap1: 'round' }); for (const [f, s] of [[f0, s0], [f1, s1]]) { const q = Q(f * 0.92 + (f0 + f1) * 0.04, s * 0.86, F); op.tube([q, [q[0], F + 0.36, q[2]]], [0.1, 0.1], PEARL2, { sky: SK, segs: 5, cap0: 'none', cap1: 'none' }); } op.curMat = 0; };
        if (h.kind === 'school') { // two rows of benches facing the back wall, the slate with today's lesson still on it, the teacher's desk, a globe of the world above, and along the left wall the shelf of books and somewhere to sit and read them
          bench(-0.2, -2.6, -0.2, -0.8); bench(-0.2, 0.9, -0.2, 3.1); bench(2.0, -2.4, 2.0, -0.7); bench(2.0, 0.7, 2.0, 2.6);
          { const bf = -(R - 1.32), w = Q(bf, 0, F); if (here(w[0], w[2])) { wall([Q(bf, -1.7, F + 1.25), Q(bf, 1.7, F + 1.25), Q(bf, 1.7, F + 3.35), Q(bf, -1.7, F + 3.35)], [0.1, 0.19, 0.18], [dx, 0, dz]);
              op.curMat = 25; for (const [s0, y0, s1, y1] of [[-1.78, 1.2, 1.78, 1.2], [-1.78, 3.4, 1.78, 3.4], [-1.78, 1.2, -1.78, 3.4], [1.78, 1.2, 1.78, 3.4]]) op.tube([Q(bf + 0.03, s0, F + y0), Q(bf + 0.03, s1, F + y1)], [0.07, 0.07], PEARL, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0;
              const CHK = [0.93, 0.96, 0.92], chalk = (pts) => op.tube(pts.map(([s, y]) => Q(bf + 0.05, s, F + y)), pts.map(() => 0.02), CHK, { sky: 1, emis: true, segs: 3, cap0: 'none', cap1: 'none' });
              { const d = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; d.push([-0.45 - Math.cos(a) * 0.85, 1.75 + Math.sin(a) * 0.72]); } chalk(d); } // the dome
              chalk([[-1.45, 1.75], [0.55, 1.75]]); chalk([[-0.45, 1.75], [-0.45, 2.22]]); // the floor of the city, and a spire
              { const d = []; for (let k = 0; k <= 12; k++) d.push([-1.45 + k * 0.167, 2.95 + Math.sin(k * 1.57) * 0.07]); chalk(d); } // the sea over it
              chalk([[0.85, 1.6], [1.1, 2.3], [1.35, 1.6]]); chalk([[0.95, 1.9], [1.25, 1.9]]); // A is for Air
              chalk([[1.3, 2.55], [1.3, 3.05]]); chalk([[1.3, 3.05], [0.95, 2.93], [1.3, 2.8], [0.9, 2.67], [1.3, 2.55]]); } }
          { const c = Q(-3.3, 0, F); if (here(c[0], c[2])) { op.curMat = 25; op.tube([Q(-3.3, -0.75, F + 0.8), Q(-3.3, 0.75, F + 0.8)], [[0.42, 0.07], [0.42, 0.07]], PEARL, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' }); op.curMat = 0;
              const b = Q(-3.3, 0.5, F); op.blob(b[0] - 0.17, F + 0.87, b[2] - 0.13, b[0] + 0.17, F + 0.95, b[2] + 0.13, 0.3, [0.54, 0.24, 0.24], { sky: SK, n: 2 }); const pl = Q(-3.3, -0.45, F); op.ball(pl[0], F + 0.96, pl[2], 0.09, [0.56, 0.2, 0.5], { sky: SK, n: 2 }); }
            for (const s of [-0.75, 0.75]) { const q = Q(-3.3, s, F); turn(q[0], q[2], [[0.2, F], [0.1, F + 0.2], [0.09, F + 0.74]], PEARL2, { N: 8, mat: 25 }); } }
          { const g = Q(-4.6, 2.9, F); if (here(g[0], g[2])) { turn(g[0], g[2], [[0.34, F], [0.12, F + 0.16], [0.07, F + 0.95], [0.16, F + 1.0]], PEARL2, { N: 8, mat: 25 }); op.ball(g[0], F + 1.42, g[2], 0.42, [0.24, 0.52, 0.86], { sky: SK, n: 4, shade: (p) => (U.hash3(Math.round(p[0] * 4), Math.round(p[1] * 4), Math.round(p[2] * 4), 7) > 0.6 ? [0.38, 0.7, 0.36] : null) }); torus(g[0], g[2], 0.5, F + 1.42, 0.025, GOLD, { N: 12, whole: true }); } }
          { const c = Q(1.2, -4.2, F); if (here(c[0], c[2])) { turn(c[0], c[2], [[1.15, F + 0.06], [0.0, F + 0.06]], [0.98, 0.76, 0.46], { N: 14, flat: true, cols: (j) => j ? [0.99, 0.9, 0.72] : [0.98, 0.76, 0.46] }); turn(c[0], c[2], [[1.26, F + 0.055], [1.15, F + 0.055]], [0.54, 0.24, 0.24], { N: 14, flat: true });
              for (const [f, s, cc] of [[0.85, -4.55, [0.85, 0.54, 0.17]], [1.65, -3.85, [0.42, 0.35, 0.8]]]) { const p = Q(f, s, F); op.blob(p[0] - 0.32, F + 0.06, p[2] - 0.32, p[0] + 0.32, F + 0.26, p[2] + 0.32, 1, cc, { sky: SK, n: 3 }); } } }
          // the shelf: three boards and a top, a panel at each end, the books standing along them
          { const BK = [[0.18, 0.56, 0.69], [0.85, 0.54, 0.17], [0.42, 0.35, 0.8], [0.54, 0.24, 0.24], [0.23, 0.65, 0.43], [0.79, 0.64, 0.15]], r0 = R - 1.97, r1 = R - 1.03, t0 = da - Math.PI / 2 - 0.44, t1 = da - Math.PI / 2 + 0.44;
            for (let lv = 0; lv < 4; lv++) { const yy = F + 0.22 + lv * 0.74; lathe(op, hx, hz, [[r1, yy + 0.07], [r0, yy + 0.07], [r0, yy], [r1, yy]], PEARL, { N: 6, a0: t0, a1: t1, mat: 25, flat: true }); if (lv === 3) break;
              for (let k = 0; k < 14; k++) { const t = t0 + (k + 0.5) / 14 * (t1 - t0), bh = 0.42 + ((k * 7 + lv * 3) % 5) * 0.05, x = hx + Math.cos(t) * (r0 + 0.3), z = hz + Math.sin(t) * (r0 + 0.3); if (!here(x, z) || (k + lv * 2) % 7 === 5) continue; op.blob(x - 0.14, yy + 0.07, z - 0.14, x + 0.14, yy + 0.07 + bh, z + 0.14, 0.3, BK[(k * 5 + lv * 2) % 6], { sky: SK, n: 2 }); } }
            for (const [t, sg] of [[t0, -1], [t1, 1]]) { const c = Math.cos(t), sn = Math.sin(t); if (here(hx + c * (r0 + 0.4), hz + sn * (r0 + 0.4))) wall([[hx + c * r0, F, hz + sn * r0], [hx + c * r1, F, hz + sn * r1], [hx + c * r1, F + 2.51, hz + sn * r1], [hx + c * r0, F + 2.51, hz + sn * r0]], PEARL2, [-sn * sg, 0, c * sg], 25); } }
        } else if (h.kind === 'archive') { // four plinths, and on each something from the city that fell, under a bell of glass; the map table in the middle; the rolls in their rack along the back wall
          [[4, 0], [0, -4], [0, 4], [-4, 0]].forEach(([ax, az], k) => { const x = hx + ax, z = hz + az; if (!near(x, z, 1.2)) return; lathe(op, x, z, [[0.62, F], [0.5, F + 0.2], [0.42, F + 0.95], [0.6, F + 1.08], [0.6, F + 1.2], [0.0, F + 1.2]], PEARL, { N: 12, mat: 25 }); lathe(gs, x, z, [[0.52, F + 1.2], [0.52, F + 1.9], [0.36, F + 2.2], [0.0, F + 2.32]], [0.72, 0.93, 0.98], { N: 12, sky: SK });
            if (!here(x, z)) return; torus(x, z, 0.6, F + 1.14, 0.04, band, { emis: true, mat: 26, sky: 1, N: 12, whole: true });
            if (k === 0) { op.curMat = 26; op.tube([[x, F + 1.34, z], [x, F + 1.62, z], [x, F + 2.0, z]], [0.02, 0.17, 0.02], [0.6, 1.0, 0.95], { sky: 1, emis: true, segs: 4, cap0: 'none', cap1: 'none' }); op.curMat = 0; } // a splinter of the Concord
            else if (k === 1) { for (const [ox2, oz2, r2] of [[0, 0, 0.2], [0.2, 0.1, 0.13], [-0.18, 0.14, 0.12], [0.02, -0.2, 0.11]]) op.blob(x + ox2 - r2, F + 1.2, z + oz2 - r2, x + ox2 + r2, F + 1.2 + r2 * 2.6, z + oz2 + r2, 0.5, GOLD, { sky: SK, n: 2, tap: [1, 0.35] }); } // the old city in gold, no bigger than your hand
            else if (k === 2) { op.blob(x - 0.26, F + 1.3, z - 0.16, x + 0.26, F + 1.52, z + 0.16, 0.9, [0.55, 0.3, 0.2], { sky: SK, n: 2 }); op.blob(x - 0.08, F + 1.46, z - 0.14, x + 0.06, F + 1.72, z + 0.14, 0.9, [0.62, 0.36, 0.24], { sky: SK, n: 2 }); } // a child's saddle
            else { op.curMat = 25; op.tube([[x, F + 1.22, z], [x, F + 1.5, z]], [0.1, 0.24], PEARL2, { sky: SK, segs: 8, cap0: 'none', cap1: 'flat' }); op.curMat = 0; orb(x, F + 1.58, z, 0.07, [0.75, 0.97, 1.0]); } }); // the first table, in small
          // the map table: the sea as the city knows it, in relief. The reef in rose, the Lost World green, the deep a dark cut, and one glass bead for the city itself
          lathe(op, hx, hz, [[0.5, F], [0.36, F + 0.24], [0.3, F + 0.7], [1.5, F + 0.86], [1.56, F + 0.98], [1.42, F + 1.0]], PEARL, { N: 20, mat: 25 }); lathe(op, hx, hz, [[1.42, F + 0.98], [0.0, F + 0.98]], [0.2, 0.5, 0.7], { N: 20, flat: true, cols: (j) => j ? [0.3, 0.66, 0.8] : [0.16, 0.42, 0.62] });
          if (here(hx, hz)) { const isle = (ox2, oz2, w, hgt, c) => op.blob(hx + ox2 - w, F + 0.97, hz + oz2 - w * 0.8, hx + ox2 + w, F + 0.97 + hgt, hz + oz2 + w * 0.8, 0.9, c, { sky: SK, n: 2 });
            isle(-0.7, 0.5, 0.42, 0.14, [0.86, 0.8, 0.56]); isle(-0.9, 0.3, 0.2, 0.2, [0.4, 0.66, 0.36]); isle(0.6, 0.7, 0.3, 0.1, [0.86, 0.8, 0.56]); isle(0.75, -0.5, 0.34, 0.16, [0.3, 0.6, 0.3]); isle(0.2, -0.9, 0.24, 0.07, [0.96, 0.6, 0.66]); isle(-0.3, -0.6, 0.3, 0.07, [0.96, 0.6, 0.66]); isle(-0.2, 0.0, 0.5, 0.03, [0.1, 0.24, 0.42]);
            orb(hx + 0.1, F + 1.06, hz + 0.25, 0.09, [0.8, 1.0, 1.0]); torus(hx, hz, 1.5, F + 1.02, 0.035, band, { emis: true, mat: 26, sky: 1, N: 20, whole: true }); }
          { const r0 = R - 1.9, r1 = R - 1.03, t0 = da + Math.PI - 0.8, t1 = da + Math.PI + 0.8, RC = [[0.85, 0.54, 0.17], [0.42, 0.35, 0.8], [0.54, 0.24, 0.24], [0.23, 0.65, 0.43], [0.9, 0.9, 0.86]];
            for (let lv = 0; lv < 5; lv++) { const yy = F + 0.2 + lv * 0.56; lathe(op, hx, hz, [[r1, yy + 0.06], [r0, yy + 0.06], [r0, yy], [r1, yy]], PEARL, { N: 10, a0: t0, a1: t1, mat: 25, flat: true }); if (lv === 4) break;
              for (let k = 0; k < 22; k++) { const hh = U.hash3(k, lv, 5, 0xA7C); if (hh < 0.2) continue; const t = t0 + (k + 0.5) / 22 * (t1 - t0), c = Math.cos(t), sn = Math.sin(t), x = hx + c * (r0 + 0.1), z = hz + sn * (r0 + 0.1); if (!here(x, z)) continue; op.tube([[x, yy + 0.2 + (k % 2) * 0.13, z], [hx + c * (r0 + 0.7), yy + 0.2 + (k % 2) * 0.13, hz + sn * (r0 + 0.7)]], [0.085, 0.085], [0.93, 0.9, 0.8], { sky: SK, segs: 6, cap0: 'flat', cap1: 'none' }); op.ball(x - c * 0.02, yy + 0.2 + (k % 2) * 0.13, z - sn * 0.02, 0.04, RC[Math.floor(hh * 25) % 5], { sky: SK, n: 1 }); } }
            for (const [t, sg] of [[t0, -1], [t1, 1]]) { const c = Math.cos(t), sn = Math.sin(t); if (here(hx + c * (r0 + 0.4), hz + sn * (r0 + 0.4))) wall([[hx + c * r0, F, hz + sn * r0], [hx + c * r1, F, hz + sn * r1], [hx + c * r1, F + 2.5, hz + sn * r1], [hx + c * r0, F + 2.5, hz + sn * r0]], PEARL2, [-sn * sg, 0, c * sg], 25); } }
        } else if (h.kind === 'daycare') { // the tank in the middle of the floor, clear all the way through: this spring's foals turning in it, weed growing up from the bottom, a nest or two by the walls
          lathe(op, hx, hz, [[2.5, F], [2.5, F + 0.5], [2.25, F + 0.62]], PEARL, { N: 20, mat: 25 }); lathe(op, hx, hz, [[2.25, F + 0.64], [0.0, F + 0.64]], [0.3, 0.8, 0.9], { N: 20, sky: 1, flat: true, cols: (j) => j ? [0.7, 0.97, 1.0] : [0.26, 0.7, 0.86] });
          lathe(gs, hx, hz, [[2.25, F + 0.62], [2.25, F + 3.2], [1.9, F + 3.5]], [0.5, 0.82, 0.97], { N: 20, sky: SK }); lathe(gs, hx, hz, [[2.12, F + 3.1], [0.0, F + 3.1]], [0.5, 0.82, 0.97], { N: 20, sky: SK, flat: true }); torus(hx, hz, 2.28, F + 3.26, 0.07, band, { emis: true, mat: 26, sky: 1, N: 20 });
          if (here(hx, hz)) { for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4, r = [1.5, 0.8, 1.3, 0.5, 1.6, 1.0][k], x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r, y0 = F + 1.2 + (k % 3) * 0.62, c = k % 2 ? [1.0, 0.7, 0.4] : [1.0, 0.55, 0.7], ux = Math.cos(a + 1.5), uz = Math.sin(a + 1.5);
              op.tube([[x + ux * 0.3, y0 + 0.62, z + uz * 0.3], [x + ux * 0.12, y0 + 0.66, z + uz * 0.12], [x, y0 + 0.5, z], [x + ux * 0.1, y0 + 0.2, z + uz * 0.1], [x, y0 - 0.05, z], [x - ux * 0.16, y0 - 0.16, z - uz * 0.16], [x - ux * 0.1, y0 - 0.02, z - uz * 0.1]], [0.04, 0.09, 0.1, 0.14, 0.1, 0.06, 0.03], c, { sky: 1, segs: 5, cap0: 'round', cap1: 'round' }); }
            op.curMat = 31; for (let k = 0; k < 5; k++) { const a = k * 1.3, x = hx + Math.cos(a) * 1.7, z = hz + Math.sin(a) * 1.7, H = 1.3 + (k % 3) * 0.4, c = (u) => [x - Math.cos(a) * 0.25 * u * u, F + 0.64 + H * u, z - Math.sin(a) * 0.25 * u * u]; op.ribbon([c(0), c(0.3), c(0.65), c(1)], [0.05, 0.13, 0.12, 0.02], k % 2 ? [0.16, 0.56, 0.4] : [0.24, 0.66, 0.36], { sky: SK, droop: 0.12, tip: [0.6, 0.9, 0.5] }); } op.curMat = 0;
            for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.3 + (k % 4) * 0.4; op.ball(hx + Math.cos(a) * r, F + 0.9 + k * 0.24, hz + Math.sin(a) * r, 0.035 + (k % 3) * 0.012, [0.9, 1.0, 1.0], { sky: 1, emis: true, n: 1 }); } }
          for (const [f, s2, n3] of [[1.7, -4.5, 3], [1.7, 4.5, 2], [-0.6, -5.1, 2], [-0.6, 5.1, 3]]) { const c = Q(f, s2, F); if (!here(c[0], c[2])) continue; turn(c[0], c[2], [[0.7, F], [0.82, F + 0.3], [0.68, F + 0.42], [0.56, F + 0.3], [0.0, F + 0.24]], PEARL, { N: 12, mat: 25 }); for (let k = 0; k < n3; k++) { const a = k * 2.1 + f, x = c[0] + Math.cos(a) * 0.24, z = c[2] + Math.sin(a) * 0.24; op.blob(x - 0.15, F + 0.24, z - 0.15, x + 0.15, F + 0.62, z + 0.15, 1, [0.96, 0.95, 0.9], { sky: SK, n: 3, tap: [1.1, 0.75], shade: (p) => (U.hash3(Math.round(p[0] * 9), Math.round(p[1] * 9), Math.round(p[2] * 9), k + 3) > 0.74 ? (k % 2 ? [1.0, 0.7, 0.4] : [1.0, 0.55, 0.7]) : null) }); } }
          { const c0 = Q(-3.4, 0, F); if (here(c0[0], c0[2])) { op.curMat = 25; op.tube([Q(-3.4, -2.9, F + 0.48), Q(-3.4, 0, F + 0.5), Q(-3.4, 2.9, F + 0.48)], [[0.5, 0.5], [0.52, 0.52], [0.5, 0.5]], PEARL, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' }); op.curMat = 0; glowTube([Q(-3.4, -2.7, F + 1.03), Q(-3.4, 2.7, F + 1.03)], 0.05, band); } } // the counter, behind the tank
        } else if (h.kind === 'games') { // tables with a board let into each, a stool each side, and the champion's counter at the back
          for (const [f, s] of [[1.6, -2.6], [1.6, 2.6], [3.6, 0]]) { const c = Q(f, s, F); if (!here(c[0], c[2])) continue; turn(c[0], c[2], [[0.3, F], [0.16, F + 0.2], [0.14, F + 0.7], [0.72, F + 0.82], [0.72, F + 0.9], [0.0, F + 0.9]], PEARL, { N: 12, mat: 25 });
            for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = (i - 1.5) * 0.24, w = (j - 1.5) * 0.24, cc = (i + j) % 2 ? [0.2, 0.42, 0.5] : [0.92, 0.95, 0.96]; op.quad([[c[0] + u - 0.12, F + 0.905, c[2] + w + 0.12], [c[0] + u + 0.12, F + 0.905, c[2] + w + 0.12], [c[0] + u + 0.12, F + 0.905, c[2] + w - 0.12], [c[0] + u - 0.12, F + 0.905, c[2] + w - 0.12]], [cc, cc, cc, cc], [SK, SK, SK, SK], false, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
            for (const sd of [-1, 1]) { const q = [c[0] + sx * sd * 1.15, F, c[2] + sz * sd * 1.15]; turn(q[0], q[2], [[0.2, F], [0.12, F + 0.34], [0.3, F + 0.44], [0.3, F + 0.5], [0.0, F + 0.5]], PEARL2, { N: 10, mat: 25 }); } }
          { const c0 = Q(-2.05, 0, F); if (here(c0[0], c0[2])) { op.curMat = 25; op.tube([Q(-2.05, -3.4, F + 0.48), Q(-2.05, 0, F + 0.5), Q(-2.05, 3.4, F + 0.48)], [[0.5, 0.5], [0.52, 0.52], [0.5, 0.5]], PEARL, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' }); op.curMat = 0; glowTube([Q(-2.05, -3.2, F + 1.03), Q(-2.05, 3.2, F + 1.03)], 0.05, band);
              const cp = Q(-2.05, 2.2, F); turn(cp[0], cp[2], [[0.16, F + 1.02], [0.05, F + 1.1], [0.05, F + 1.26], [0.2, F + 1.44], [0.24, F + 1.62], [0.19, F + 1.6], [0.0, F + 1.34]], GOLD, { N: 10 }); } } // the cup, where everybody can see it
          { const bf = -(R - 1.32), w = Q(bf, 0, F); if (here(w[0], w[2])) { wall([Q(bf, -1.5, F + 2.3), Q(bf, 1.5, F + 2.3), Q(bf, 1.5, F + 3.9), Q(bf, -1.5, F + 3.9)], [0.1, 0.16, 0.2], [dx, 0, dz]); // the roll of champions
              op.curMat = 25; for (const [s0, y0, s1, y1] of [[-1.58, 2.25, 1.58, 2.25], [-1.58, 3.95, 1.58, 3.95], [-1.58, 2.25, -1.58, 3.95], [1.58, 2.25, 1.58, 3.95]]) op.tube([Q(bf + 0.03, s0, F + y0), Q(bf + 0.03, s1, F + y1)], [0.06, 0.06], GOLD, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0;
              const line = (s0, s1, y, c) => op.tube([Q(bf + 0.05, s0, F + y), Q(bf + 0.05, s1, F + y)], [0.022, 0.022], c, { sky: 1, emis: true, segs: 3, cap0: 'none', cap1: 'none' });
              line(0.9, -0.9, 3.68, GOLD); for (let k = 0; k < 5; k++) { line(1.25, 0.35 - (k * 37 % 5) * 0.12, 3.38 - k * 0.22, [0.93, 0.96, 0.92]); for (let j = 0; j < 1 + (k * 3 % 4); j++) op.tube([Q(bf + 0.05, -0.6 - j * 0.14, F + 3.31 - k * 0.22), Q(bf + 0.05, -0.6 - j * 0.14, F + 3.45 - k * 0.22)], [0.02, 0.02], [0.93, 0.96, 0.92], { sky: 1, emis: true, segs: 3, cap0: 'none', cap1: 'none' }); } } } // a name, and a stroke for every time they held the title
          { const t = da + 2.35, c = Math.cos(t), sn = Math.sin(t), rw = R - 1.08, x = hx + c * rw, z = hz + sn * rw; if (here(x, z)) [[0.72, [0.95, 0.95, 0.9]], [0.54, [0.2, 0.5, 0.58]], [0.36, [0.95, 0.95, 0.9]], [0.17, GOLD]].forEach(([r, cc], k) => op.tube([[x - c * 0.02 * k, F + 2.5, z - sn * 0.02 * k], [x - c * (0.05 + 0.02 * k), F + 2.5, z - sn * (0.05 + 0.02 * k)]], [r, r], cc, { sky: SK, segs: 14, cap0: 'none', cap1: 'flat' })); }
        } }
      // ---- the gardens and the courts between the great houses ----
      for (const q of (A.courts || [])) { const hx = CX + q.x, hz = CZ + q.z; if (!near(hx, hz, 8)) continue; const da = Math.atan2(-Math.sin(q.a), -Math.cos(q.a));
        torus(hx, hz, 6.6, F + 0.03, 0.07, GLOW, { emis: true, mat: 26, sky: 1, N: 40 });
        if (q.kind === 'kelp') { // the kelp gardens that make the city's air: three beds in arcs, the kelp standing as high as the lamps, a light hung over each bed
          for (let b = 0; b < 3; b++) { const rr = 2.0 + b * 1.75; const SOIL = [0.2, 0.26, 0.22], bp = [[rr + 0.55, F], [rr + 0.5, F + 0.26], [rr + 0.36, F + 0.26], [rr + 0.34, F + 0.15], [rr - 0.34, F + 0.15], [rr - 0.36, F + 0.26], [rr - 0.5, F + 0.26], [rr - 0.55, F]]; lathe(op, hx, hz, bp, PEARL, { N: 30, a0: da + 0.5, a1: da + TAU - 0.5, mat: 25, cols: (j) => j === 3 || j === 4 ? SOIL : PEARL });
            for (const [t, sg] of [[da + 0.5, -1], [da + TAU - 0.5, 1]]) { const c = Math.cos(t), sn = Math.sin(t); if (here(hx + c * rr, hz + sn * rr)) wall([[hx + c * bp[0][0], F, hz + sn * bp[0][0]], [hx + c * bp[1][0], F + 0.26, hz + sn * bp[1][0]], [hx + c * bp[6][0], F + 0.26, hz + sn * bp[6][0]], [hx + c * bp[7][0], F, hz + sn * bp[7][0]]], PEARL2, [-sn * sg, 0, c * sg], 25); }
            const NK = 7 + b * 5; op.curMat = 31; for (let k = 0; k < NK; k++) { const t = da + 0.62 + (k + 0.5) / NK * (TAU - 1.24), hh = U.hash3(Math.round(hx * 3) + k, b, Math.round(hz * 3), 77), x = hx + Math.cos(t) * rr, z = hz + Math.sin(t) * rr; if (!here(x, z)) continue; const H = 2.2 + hh * 1.9, lean = (hh - 0.5) * 0.9, c = (u) => [x + Math.cos(t + 1.3) * lean * u * u + Math.sin(u * 5 + k) * 0.1, F + 0.2 + H * u, z + Math.sin(t + 1.3) * lean * u * u + Math.cos(u * 4 + k) * 0.1];
              op.ribbon([c(0), c(0.25), c(0.5), c(0.75), c(1)], [0.07, 0.17, 0.2, 0.16, 0.02], k % 2 ? [0.16, 0.56, 0.4] : [0.24, 0.66, 0.36], { sky: SK, droop: 0.12, rib: [0.5, 0.86, 0.5], tip: [0.6, 0.9, 0.5] }); } op.curMat = 0; }
          for (let k = 0; k < 4; k++) { const t = da + 0.9 + k * (TAU - 1.8) / 3, x = hx + Math.cos(t) * 3.7, z = hz + Math.sin(t) * 3.7; if (!here(x, z)) continue; op.curMat = 25; op.tube([[x, F, z], [x, F + 3.6, z], [hx + Math.cos(t) * 3.0, F + 4.3, hz + Math.sin(t) * 3.0]], [0.09, 0.07, 0.05], PEARL, { sky: SK, segs: 5, cap0: 'none', cap1: 'round' }); op.curMat = 0; orb(hx + Math.cos(t) * 2.9, F + 4.1, hz + Math.sin(t) * 2.9, 0.3, [0.75, 1.0, 0.7]); }
        } else if (q.kind === 'park') { // a pocket of quiet between the houses: three benches, and a lamp in the middle like a little tree with three lights on it
          if (here(hx, hz)) { op.curMat = 25; op.tube([[hx, F, hz], [hx, F + 2.2, hz], [hx + 0.1, F + 3.2, hz]], [0.2, 0.13, 0.09], PEARL, { sky: SK, segs: 7, cap0: 'none', cap1: 'round' }); for (let k = 0; k < 3; k++) { const t = k * 2.094 + q.a; op.tube([[hx, F + 2.3 + k * 0.3, hz], [hx + Math.cos(t) * 0.7, F + 2.9 + k * 0.3, hz + Math.sin(t) * 0.7], [hx + Math.cos(t) * 1.1, F + 2.8 + k * 0.3, hz + Math.sin(t) * 1.1]], [0.07, 0.05, 0.04], PEARL, { sky: SK, segs: 5, cap0: 'none', cap1: 'round' }); } op.curMat = 0; for (let k = 0; k < 3; k++) { const t = k * 2.094 + q.a; orb(hx + Math.cos(t) * 1.1, F + 2.62 + k * 0.3, hz + Math.sin(t) * 1.1, 0.24, k === 1 ? GOLD : GLOW); } }
          for (let k = 0; k < 3; k++) { const t = da + 1.2 + k * 1.95, x = hx + Math.cos(t) * 4.2, z = hz + Math.sin(t) * 4.2; if (!here(x, z)) continue; op.curMat = 25; op.tube([[x - Math.sin(t) * 1.1, F + 0.4, z + Math.cos(t) * 1.1], [x + Math.sin(t) * 1.1, F + 0.4, z - Math.cos(t) * 1.1]], [[0.3, 0.12], [0.3, 0.12]], PEARL, { sky: SK, segs: 6, cap0: 'round', cap1: 'round' }); op.curMat = 0; }
        } else if (q.kind === 'statue') { // Isla on Skerry, in pearl and gold, the way the city remembers them: side on to the way you come, the seahorse reared up with her tail curled under her, the girl leaning into her neck
          lathe(op, hx, hz, [[1.7, F], [1.6, F + 0.35], [1.2, F + 0.5], [1.08, F + 1.7], [1.3, F + 1.85], [1.3, F + 2.0], [0.0, F + 2.0]], PEARL, { N: 20, mat: 25 }); torus(hx, hz, 1.34, F + 1.92, 0.06, GOLD, { N: 20 });
          if (here(hx, hz)) { const dx = Math.cos(da), dz = Math.sin(da), tx = -dz, tz = dx, K = 1.3, S = (a, yy, w) => [hx + (tx * a + dx * (w || 0)) * K, F + 2.0 + yy * K, hz + (tz * a + dz * (w || 0)) * K], rr = (l) => l.map(v2 => v2 * K), GIRL = [0.98, 0.86, 0.64]; op.curMat = 25;
            op.tube([S(-0.2, 0.42), S(-0.42, 0.5), S(-0.6, 0.32), S(-0.5, 0.1), S(-0.25, 0.08), S(-0.08, 0.3), S(-0.02, 0.75), S(0.1, 1.25), S(0.04, 1.8), S(0.0, 2.3), S(0.12, 2.68), S(0.38, 2.82)], rr([0.045, 0.07, 0.09, 0.11, 0.14, 0.2, 0.3, 0.38, 0.31, 0.23, 0.21, 0.2]), PEARL, { sky: SK, segs: 9, cap0: 'round', cap1: 'round' });
            op.tube([S(0.38, 2.82), S(0.66, 2.7), S(0.92, 2.46), S(1.08, 2.26)], rr([0.2, 0.15, 0.09, 0.07]), PEARL, { sky: SK, segs: 8, cap0: 'none', cap1: 'round' }); // the long head, dipped
            for (const [a, yy] of [[0.18, 2.94], [0.34, 3.0], [0.5, 2.94]]) { const b = S(a, yy); op.cone(b[0], b[1], b[2], [tx * (a - 0.34), 1, tz * (a - 0.34)], 0.32 * K, 0.06 * K, GOLD, { sky: SK, segs: 5 }); } // her coronet
            for (const w of [-1, 1]) { const e = S(0.52, 2.8, w * 0.17); op.ball(e[0], e[1], e[2], 0.05 * K, GOLD, { sky: SK, n: 2 }); }
            for (let k = 0; k < 3; k++) { const y0 = 0.9 + k * 0.24; op.tube([S(-0.2 - k * 0.02, y0), S(-0.66, y0 + 0.14)], rr([0.05, 0.015]), GOLD, { sky: SK, segs: 4, cap0: 'none', cap1: 'none' }); } // the fin on her back
            op.tube([S(-0.44, 1.72), S(-0.4, 2.02), S(-0.34, 2.3)], rr([0.16, 0.15, 0.12]), GIRL, { sky: SK, segs: 7, cap0: 'round', cap1: 'round' }); { const hd = S(-0.3, 2.56); op.ball(hd[0], hd[1], hd[2], 0.15 * K, GIRL, { sky: SK, n: 3 }); } // Isla
            op.tube([S(-0.36, 2.66), S(-0.58, 2.56), S(-0.72, 2.34)], rr([0.1, 0.08, 0.03]), GOLD, { sky: SK, segs: 5, cap0: 'round', cap1: 'none' }); // her hair, blown back
            for (const w of [-1, 1]) { op.tube([S(-0.34, 2.2, w * 0.15), S(-0.16, 2.3, w * 0.24), S(0.0, 2.36, w * 0.2)], rr([0.055, 0.05, 0.045]), GIRL, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.tube([S(-0.42, 1.76, w * 0.16), S(-0.12, 1.56, w * 0.36), S(-0.16, 1.22, w * 0.38)], rr([0.08, 0.07, 0.05]), GIRL, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); }
            op.curMat = 0; }
          for (let k = 0; k < 3; k++) { const t = da + 1.2 + k * 1.95, x = hx + Math.cos(t) * 4.6, z = hz + Math.sin(t) * 4.6; if (!here(x, z)) continue; op.curMat = 25; op.tube([[x - Math.sin(t) * 1.1, F + 0.4, z + Math.cos(t) * 1.1], [x + Math.sin(t) * 1.1, F + 0.4, z - Math.cos(t) * 1.1]], [[0.3, 0.12], [0.3, 0.12]], PEARL, { sky: SK, segs: 6, cap0: 'round', cap1: 'round' }); op.curMat = 0; }
        } else { // the tide clock: a hoop of pearl standing on edge, a pearl of light that rides round it, twelve lamps in the floor
          lathe(op, hx, hz, [[1.3, F], [1.2, F + 0.3], [0.5, F + 0.5], [0.5, F + 2.0], [0.0, F + 2.0]], PEARL, { N: 16, mat: 25 });
          if (here(hx, hz)) { const sxx = -Math.sin(da), szz = Math.cos(da), pts = []; for (let k = 0; k <= 28; k++) { const a = k / 28 * TAU; pts.push([hx + sxx * Math.cos(a) * 2.6, F + 4.6 + Math.sin(a) * 2.6, hz + szz * Math.cos(a) * 2.6]); } op.curMat = 25; op.tube(pts, pts.map(() => 0.16), PEARL, { sky: SK, segs: 7, cap0: 'none', cap1: 'none' }); op.curMat = 0;
            const pts2 = pts.map((p2, k) => [hx + (p2[0] - hx) * 0.9, F + 4.6 + (p2[1] - F - 4.6) * 0.9, hz + (p2[2] - hz) * 0.9]); glowTube(pts2, 0.04, GLOW); orb(hx + sxx * 1.84, F + 4.6 + 1.84, hz + szz * 1.84, 0.36, [1.0, 0.9, 0.6]); orb(hx, F + 4.6, hz, 0.16, GOLD);
            for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, i0 = k % 3 === 0 ? 2.0 : 2.2; op.tube([[hx + sxx * Math.cos(a) * i0, F + 4.6 + Math.sin(a) * i0, hz + szz * Math.cos(a) * i0], [hx + sxx * Math.cos(a) * 2.46, F + 4.6 + Math.sin(a) * 2.46, hz + szz * Math.cos(a) * 2.46]], [0.05, 0.05], GOLD, { sky: SK, segs: 4, cap0: 'flat', cap1: 'none' }); }
            op.tube([[hx, F + 4.6, hz], [hx + sxx * 1.56, F + 4.6 + 1.56, hz + szz * 1.56]], [0.07, 0.03], GOLD, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 25; op.tube([[hx, F + 2.0, hz], [hx, F + 2.1, hz]], [0.5, 0.3], PEARL, { sky: SK, segs: 10, cap0: 'none', cap1: 'none' }); op.curMat = 0; }
          for (let k = 0; k < 12; k++) { const t = k / 12 * TAU; orb(hx + Math.cos(t) * 4.8, F + 0.08, hz + Math.sin(t) * 4.8, k % 3 === 0 ? 0.2 : 0.12, k % 3 === 0 ? GOLD : GLOW); } }
      }
      // ---- the homes: a round house of pearl under a cap of sea-glass, a lamp of its own colour over the door, and one room inside it: a bed, a table and two stools, a rug, a shelf, a chest, something green by the door ----
      const HOMEC = [[0.98, 0.62, 0.6], [0.55, 0.8, 0.98], [0.98, 0.84, 0.5], [0.6, 0.92, 0.72], [0.8, 0.66, 0.98], [0.98, 0.72, 0.86]];
      for (const q of A.pods) { const hx = CX + q.x, hz = CZ + q.z, R = q.R || 4; if (!near(hx, hz, R + 1)) continue; const da = Math.atan2(-Math.sin(q.a), -Math.cos(q.a)), hue = HOMEC[(q.i || 0) % HOMEC.length], pale = [hue[0] * 0.5 + 0.5, hue[1] * 0.5 + 0.5, hue[2] * 0.5 + 0.5], dW = 1.12 / R, N = 22, a0 = da + Math.PI / N, RI = R - 0.85;
        const inDoor = (t, y) => { if (y > F + 2.85) return false; const d = Math.atan2(Math.sin(t - da), Math.cos(t - da)); return Math.abs(d) < dW; };
        /* v343: the wall is cut at the door's own edges. It used to leave out whole facets of the round, and with twenty-two facets only ONE fell inside the doorway: the hole was half the width of the arch of light drawn round it
           (a hand to spare each side of you), and the reveals stood buried in the wall. Now the wall runs from one reveal round to the other, and over the door from reveal to reveal */
        const wallRound = (prof, col) => { lathe(op, hx, hz, prof, col, { N: N - 2, mat: 25, a0: da + dW, a1: da + TAU - dW }); lathe(op, hx, hz, prof, col, { N: 2, mat: 25, a0: da - dW, a1: da + dW, skip: (t, y) => y <= F + 2.85 }); };
        wallRound([[R - 0.05, F], [R + 0.06, F + 0.5], [R - 0.12, F + 1.1], [R - 0.2, F + 2.6], [R - 0.3, F + 3.3], [R - 0.6, F + 3.75]], PEARL);
        wallRound([[RI, F + 3.6], [RI, F + 2.6], [RI, F]], [pale[0] * 0.5 + 0.44, pale[1] * 0.5 + 0.45, pale[2] * 0.5 + 0.46]);
        lathe(op, hx, hz, [[R - 0.6, F + 3.75], [R - 1.3, F + 4.5], [R - 2.3, F + 5.1], [0.9, F + 5.5], [0.3, F + 5.9]], SEAGLASS, { N, mat: 25, cols: (j) => j < 1 ? [0.36, 0.78, 0.8] : j < 3 ? [0.27, 0.68, 0.74] : [0.22, 0.6, 0.7] });
        lathe(op, hx, hz, [[0.3, F + 5.9], [0.34, F + 6.15], [0.14, F + 6.5], [0.0, F + 7.0]], GOLD, { N: 8 });
        lathe(op, hx, hz, [[0.0, F + 5.3], [0.9, F + 5.2], [R - 2.3, F + 4.8], [R - 1.3, F + 4.25], [RI, F + 3.6]], null, { N, emis: true, cols: (j) => j < 2 ? [0.74, 0.94, 0.96] : j < 4 ? [0.46, 0.76, 0.82] : [0.36, 0.62, 0.7] }); // the cap from underneath: the light comes down through it
        torus(hx, hz, R - 0.56, F + 3.8, 0.07, hue, { emis: true, mat: 26, sky: 1, N });
        for (let k = 0; k < 6; k++) { const t = da + (k + 0.5) / 6 * TAU, pts = []; for (const [r, y] of [[R - 0.62, F + 3.8], [R - 1.3, F + 4.56], [R - 2.3, F + 5.16], [0.9, F + 5.56]]) pts.push([hx + Math.cos(t) * r, y, hz + Math.sin(t) * r]); if (here(pts[1][0], pts[1][2])) { op.curMat = 25; op.tube(pts, [0.08, 0.07, 0.06, 0.05], PEARL, { sky: SK, segs: 4, cap0: 'none', cap1: 'none' }); op.curMat = 0; } }
        for (const k of [-2.35, -1.25, 1.25, 2.35]) { orb(hx + Math.cos(da + k) * (R - 0.14), F + 1.95, hz + Math.sin(da + k) * (R - 0.14), 0.32, pale); if (!lod) orb(hx + Math.cos(da + k) * (RI + 0.04), F + 1.95, hz + Math.sin(da + k) * (RI + 0.04), 0.27, [0.8, 0.96, 1.0]); } // round windows
        const dx = Math.cos(da), dz = Math.sin(da), sx = -dz, sz = dx, Q = (f, s, yy) => [hx + dx * f + sx * s, yy, hz + dz * f + sz * s]; // f: towards the door; s: to the right as you look out of it
        for (const sd of [-1, 1]) { const ax = hx + Math.cos(da + sd * dW) * (R - 0.2), az = hz + Math.sin(da + sd * dW) * (R - 0.2), bx = hx + Math.cos(da + sd * dW) * RI, bz = hz + Math.sin(da + sd * dW) * RI; if (here((ax + bx) / 2, (az + bz) / 2)) wall([[ax, F, az], [bx, F, bz], [bx, F + 2.6, bz], [ax, F + 2.6, az]], PEARL2, [-Math.sin(da + sd * dW) * -sd, 0, Math.cos(da + sd * dW) * -sd], 25); }
        lathe(op, hx, hz, [[RI, F + 2.6], [R - 0.2, F + 2.6]], PEARL2, { N: 3, a0: da - dW * 1.02, a1: da + dW * 1.02, mat: 25, flat: true });
        { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12, a = da + (u - 0.5) * 2 * dW, yy = u < 0.14 ? F + u / 0.14 * 2.1 : u > 0.86 ? F + (1 - u) / 0.14 * 2.1 : F + 2.1 + Math.sin((u - 0.14) / 0.72 * Math.PI) * 0.5; pts.push([hx + Math.cos(a) * (R - 0.1), yy, hz + Math.sin(a) * (R - 0.1)]); } glowTube(pts, 0.06, hue); orb(hx + dx * (R + 0.02), F + 3.2, hz + dz * (R + 0.02), 0.26, hue); }
        if (lod) continue;
        // ---- inside ----
        lathe(op, hx, hz, [[1.55, F + 0.02], [0.0, F + 0.02]], hue, { N: 16, flat: true, cols: (j) => j ? pale : hue }); lathe(op, hx, hz, [[1.7, F + 0.016], [1.55, F + 0.016]], GOLD, { N: 16, flat: true }); // the rug
        { const b0 = Q(-1.75, -1.45, F), b1 = Q(-1.75, -0.25, F), m = Q(-1.75, -0.85, F); if (here(m[0], m[2])) { op.curMat = 25; op.tube([[b0[0], F + 0.22, b0[2]], [b1[0], F + 0.22, b1[2]]], [[0.6, 0.22], [0.6, 0.22]], PEARL, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' }); // the bed: a pearl frame, a blanket, a pillow, a shell for a headboard
            op.tube([Q(-2.3, -2.08, F + 0.3), Q(-2.1, -2.08, F + 0.86), Q(-1.75, -2.08, F + 1.02), Q(-1.4, -2.08, F + 0.86), Q(-1.2, -2.08, F + 0.3)], [0.1, 0.1, 0.1, 0.1, 0.1], PEARL2, { sky: SK, segs: 5, cap0: 'round', cap1: 'round' }); op.curMat = 0;
            const c0 = Q(-1.75, -0.9, F), c1 = Q(-1.75, -0.2, F); op.tube([[c0[0], F + 0.44, c0[2]], [c1[0], F + 0.44, c1[2]]], [[0.56, 0.12], [0.56, 0.12]], hue, { sky: SK, segs: 8, cap0: 'round', cap1: 'round' });
            const p0 = Q(-1.75, -1.64, F), p1 = Q(-1.75, -1.52, F); op.tube([[p0[0], F + 0.5, p0[2]], [p1[0], F + 0.5, p1[2]]], [[0.36, 0.1], [0.36, 0.1]], [0.97, 0.97, 0.95], { sky: SK, segs: 6, cap0: 'round', cap1: 'round' });
            const k0 = Q(-2.1, 0.86, F), k1 = Q(-1.4, 0.86, F); op.tube([[k0[0], F + 0.27, k0[2]], [k1[0], F + 0.27, k1[2]]], [[0.27, 0.25], [0.27, 0.25]], [0.46, 0.3, 0.28], { sky: SK, segs: 6, cap0: 'flat', cap1: 'flat' }); const km = Q(-1.75, 0.86, F); op.tube([[km[0] - dx * 0.05, F + 0.27, km[2] - dz * 0.05], [km[0] + dx * 0.05, F + 0.27, km[2] + dz * 0.05]], [[0.29, 0.27], [0.29, 0.27]], GOLD, { sky: SK, segs: 6, cap0: 'none', cap1: 'none' }); } } // the chest at the foot of it, a gold band round its middle
        { const t = Q(0.7, 1.5, F); if (here(t[0], t[2])) { turn(t[0], t[2], [[0.34, F], [0.14, F + 0.18], [0.12, F + 0.62], [0.64, F + 0.74], [0.64, F + 0.82], [0.0, F + 0.82]], PEARL, { N: 10, mat: 25 }); // the table, laid
            turn(t[0], t[2], [[0.12, F + 0.82], [0.26, F + 0.86], [0.3, F + 0.96], [0.24, F + 0.94], [0.0, F + 0.86]], GOLD, { N: 8 }); for (let k = 0; k < 3; k++) op.ball(t[0] + Math.cos(k * 2.1) * 0.1, F + 0.96, t[2] + Math.sin(k * 2.1) * 0.1, 0.08, k === 1 ? [0.9, 0.6, 0.2] : [0.56, 0.2, 0.5], { sky: SK, n: 2 });
            for (const [f, s] of [[-0.2, 1.75], [1.55, 1.2]]) { const st = Q(f, s, F); turn(st[0], st[2], [[0.2, F], [0.12, F + 0.34], [0.3, F + 0.44], [0.3, F + 0.5], [0.0, F + 0.5]], PEARL2, { N: 8, mat: 25 }); } } }
        { const t0 = da + 1.75, t1 = da + 2.6, rr = RI - 0.44; // the shelf: a cupboard against the wall with two boards over it, and what a family keeps on them
          lathe(op, hx, hz, [[RI, F + 0.9], [rr, F + 0.9], [rr, F]], PEARL, { N: 5, a0: t0, a1: t1, mat: 25, flat: true });
          for (const [t, sg] of [[t0, -1], [t1, 1]]) { const c = Math.cos(t), sn = Math.sin(t); if (here(hx + c * (rr + 0.2), hz + sn * (rr + 0.2))) wall([[hx + c * rr, F, hz + sn * rr], [hx + c * RI, F, hz + sn * RI], [hx + c * RI, F + 0.9, hz + sn * RI], [hx + c * rr, F + 0.9, hz + sn * rr]], PEARL2, [-sn * sg, 0, c * sg], 25); }
          for (const yy of [F + 1.5, F + 2.1]) lathe(op, hx, hz, [[RI, yy], [rr + 0.08, yy], [rr + 0.08, yy - 0.06], [RI, yy - 0.06]], PEARL2, { N: 5, a0: t0 + 0.04, a1: t1 - 0.04, mat: 25, flat: true });
          const JAR = [[0.3, 0.7, 0.75], [0.98, 0.8, 0.4], [0.85, 0.4, 0.5], [0.5, 0.45, 0.85], [0.95, 0.95, 0.9]];
          for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 5; k++) { const hh = U.hash3(q.x * 7 + k, lv, q.z * 5, 0x51); if (hh < 0.22) continue; const t = t0 + (k + 0.5) / 5 * (t1 - t0), x = hx + Math.cos(t) * (rr + 0.24), z = hz + Math.sin(t) * (rr + 0.24); if (!here(x, z)) continue; const y0 = F + [0.9, 1.5, 2.1][lv], w = 0.08 + hh * 0.06, h2 = 0.14 + ((k * 3 + lv) % 4) * 0.07; op.blob(x - w, y0, z - w, x + w, y0 + h2, z + w, hh > 0.7 ? 1 : 0.5, JAR[(k + lv * 2 + (q.i || 0)) % 5], { sky: SK, n: 2 }); } }
        { const p = Q(2.0, -1.95, F); if (here(p[0], p[2])) { turn(p[0], p[2], [[0.22, F], [0.3, F + 0.36], [0.24, F + 0.44], [0.0, F + 0.4]], pale, { N: 8, mat: 25 }); op.curMat = 31; for (let k = 0; k < 4; k++) { const a = k * 1.7 + (q.i || 0), c = (u) => [p[0] + Math.cos(a) * 0.22 * u * u, F + 0.4 + u * (0.9 + k * 0.16), p[2] + Math.sin(a) * 0.22 * u * u]; op.ribbon([c(0), c(0.35), c(0.7), c(1)], [0.04, 0.11, 0.1, 0.02], k % 2 ? [0.16, 0.56, 0.4] : [0.24, 0.66, 0.36], { sky: SK, droop: 0.12, tip: [0.6, 0.9, 0.5] }); } op.curMat = 0; } } // kelp in a pot by the door
        { const tm = da + Math.PI + 0.45, t0 = tm - 0.27, t1 = tm + 0.27, rw = RI - 0.03; // a woven hanging on the wall over the bed, in the colours of the house
          for (const [y0, y1, c] of [[2.72, 2.4, hue], [2.4, 2.22, GOLD], [2.22, 1.86, pale], [1.86, 1.68, GOLD], [1.68, 1.4, hue]]) lathe(op, hx, hz, [[rw, F + y0], [rw, F + y1]], c, { N: 3, a0: t0, a1: t1, flat: true });
          const pts = []; for (let k = 0; k <= 4; k++) { const t = t0 - 0.03 + (t1 - t0 + 0.06) * k / 4; pts.push([hx + Math.cos(t) * (rw - 0.02), F + 2.76, hz + Math.sin(t) * (rw - 0.02)]); } if (here(pts[2][0], pts[2][2])) { op.curMat = 25; op.tube(pts, pts.map(() => 0.035), PEARL, { sky: SK, segs: 4, cap0: 'round', cap1: 'round' }); op.curMat = 0; } }
        if (here(hx, hz)) { op.curMat = 25; op.tube([[hx, F + 5.2, hz], [hx, F + 4.3, hz]], [0.025, 0.025], PEARL2, { sky: SK, segs: 4, cap0: 'none', cap1: 'none' }); op.curMat = 0; op.ball(hx, F + 4.1, hz, 0.27, [1.0, 0.95, 0.78], { sky: 1, emis: true, n: 3 }); } }
      // ---- the spires: slim, tall, a light at the tip ----
      for (const s of A.spires) { const hx = CX + s.x + 0, hz = CZ + s.z + 0; if (!near(hx, hz, 2)) continue;
        const k = (s.h || 10) / 10; lathe(op, hx, hz, [[0.75, F], [0.62, F + 0.5], [0.42, F + 1.2], [0.34, F + 5 * k], [0.28, F + 8.6 * k], [0.5, F + 9.3 * k], [0.44, F + 9.9 * k], [0.2, F + 10.2 * k]], PEARL, { N: 10, mat: 25 });
        orb(hx, F + 10.75 * k, hz, 0.55, [0.8, 0.97, 1.0]); lathe(op, hx, hz, [[0.16, F + 11.2 * k], [0.05, F + 12.6 * k], [0.0, F + 13.0 * k]], GOLD, { N: 6 });
        torus(hx, hz, 0.62, F + 3.2 * k, 0.05, GLOW, { emis: true, mat: 26, sky: 1, N: 12 }); torus(hx, hz, 0.56, F + 6.4 * k, 0.05, GLOW, { emis: true, mat: 26, sky: 1, N: 12 }); torus(hx, hz, 1.45, F + 0.12, 0.22, PEARL, { mat: 25, N: 16 }); } // a lip of pearl round the foot, where the rill comes up
      // ---- the market stalls between the pool and the halls: a round counter under a shell of two colours, what is for sale laid out on it, a lamp hung from the stem ----
      const STALL = { stall_plums: [[0.72, 0.3, 0.62], [0.98, 0.86, 0.9]], stall_bait: [[0.3, 0.75, 0.6], [0.95, 0.98, 0.8]], stall_shells: [[0.98, 0.66, 0.72], [0.99, 0.95, 0.9]], stall_lamps: [[0.98, 0.8, 0.36], [0.99, 0.95, 0.8]], stall_rolls: [[0.42, 0.7, 0.4], [0.94, 0.96, 0.84]], stall_tonics: [[0.5, 0.48, 0.9], [0.9, 0.9, 0.99]], stall_nets: [[0.3, 0.62, 0.86], [0.92, 0.96, 0.99]], stall_curios: [[0.86, 0.5, 0.3], [0.98, 0.92, 0.84]] };
      for (const s of (A.stalls || [])) { const x = CX + s.x, z = CZ + s.z; if (!here(x, z)) continue; const [c1, c2] = STALL[s.kind] || STALL.stall_plums, ox = Math.cos(s.a), oz = Math.sin(s.a), T = (o, t, yy) => [x + ox * o - oz * t, yy, z + oz * o + ox * t], G0 = F + 0.9; // o: out from the middle of the city, where the keeper stands; t: along the counter
        turn(x, z, [[0.6, F], [0.66, F + 0.7], [0.76, F + 0.82], [0.76, F + 0.9], [0.0, F + 0.9]], PEARL, { N: 12, mat: 25 });
        op.curMat = 25; op.tube([T(0.2, 1.05, F), T(0.2, 1.12, F + 1.9), T(0.15, 0.8, F + 2.72), T(0.04, 0.1, F + 3.02)], [0.08, 0.07, 0.06, 0.05], PEARL, { sky: SK, segs: 5, cap0: 'none', cap1: 'round' }); op.curMat = 0;
        for (const par of [0, 1]) lathe(op, x, z, [[1.85, F + 2.42], [1.55, F + 2.72], [0.85, F + 2.96], [0.0, F + 3.06]], par ? c2 : c1, { N: 12, whole: true, skip: (t) => (Math.floor(t / TAU * 12 + 0.001) & 1) !== par });
        for (let k = 0; k < 12; k += 2) { const a = (k + 0.5) / 12 * TAU; op.ball(x + Math.cos(a) * 1.84, F + 2.36, z + Math.sin(a) * 1.84, 0.07, GOLD, { sky: SK, n: 1 }); }
        { const l = T(-0.5, 1.25, F + 2.05); op.curMat = 25; op.tube([[l[0], F + 2.5, l[2]], [l[0], F + 2.2, l[2]]], [0.02, 0.02], PEARL2, { sky: SK, segs: 3, cap0: 'none', cap1: 'none' }); op.curMat = 0; orb(l[0], l[1], l[2], 0.17, c1); }
        const put = (o, t, r, col, h, rd, y0) => { const p = T(o, t, 0), yb = G0 + (y0 || 0); op.blob(p[0] - r, yb, p[2] - r, p[0] + r, yb + (h || r * 2), p[2] + r, rd == null ? 1 : rd, col, { sky: SK, n: 2 }); };
        if (lod) continue;
        if (s.kind === 'stall_plums') { turn(x, z, [[0.2, G0], [0.44, G0 + 0.08], [0.5, G0 + 0.2], [0.42, G0 + 0.17], [0.0, G0 + 0.08]], GOLD, { N: 10 }); for (let k = 0; k < 7; k++) { const a = k * 0.9; put(k < 6 ? Math.cos(a) * 0.24 : 0, k < 6 ? Math.sin(a) * 0.24 : 0, 0.1, k % 3 === 1 ? [0.8, 0.3, 0.36] : [0.5, 0.2, 0.52], 0.2, 1, k < 6 ? 0.12 : 0.24); } }
        else if (s.kind === 'stall_bait') { [[0.26, 0.28, [0.8, 0.25, 0.3]], [0.26, -0.28, [0.85, 1.0, 0.45]], [-0.26, 0.28, [0.62, 0.3, 0.9]], [-0.26, -0.28, [0.3, 0.8, 0.7]]].forEach(([o, t, c]) => { put(o, t, 0.13, [0.82, 0.92, 0.95], 0.26, 0.45); put(o, t, 0.1, c, 0.1, 1, 0.24); }); const h = T(0, 0, 0); op.curMat = 25; op.tube([[h[0], G0, h[2]], [h[0], G0 + 0.5, h[2]], [h[0] + ox * 0.12, G0 + 0.62, h[2] + oz * 0.12], [h[0] + ox * 0.14, G0 + 0.52, h[2] + oz * 0.14]], [0.02, 0.02, 0.02, 0.015], GOLD, { sky: SK, segs: 4, cap0: 'none', cap1: 'none' }); op.curMat = 0; }
        else if (s.kind === 'stall_shells') { [[0.3, 0.2, [0.98, 0.78, 0.8]], [0.05, -0.36, [0.95, 0.92, 0.84]], [-0.3, 0.26, [0.72, 0.62, 0.9]], [-0.22, -0.2, [0.98, 0.86, 0.6]], [0.32, -0.2, [0.7, 0.9, 0.9]]].forEach(([o, t, c], k) => put(o, t, 0.13 + (k % 2) * 0.03, c, 0.1 + (k % 3) * 0.03, 1)); const p = T(0, 0.04, 0); op.curMat = 25; op.ball(p[0], G0 + 0.12, p[2], 0.11, [0.97, 0.97, 1.0], { sky: SK, n: 3 }); op.curMat = 0; }
        else if (s.kind === 'stall_lamps') { [[0.28, 0.2, 0.42, [1.0, 0.86, 0.5]], [-0.2, 0.3, 0.6, [0.5, 0.95, 1.0]], [0.0, -0.3, 0.8, [1.0, 0.6, 0.75]], [-0.32, -0.16, 0.34, [0.7, 1.0, 0.7]]].forEach(([o, t, h, c]) => { const p = T(o, t, 0); op.curMat = 25; op.tube([[p[0], G0, p[2]], [p[0], G0 + h, p[2]]], [0.05, 0.025], PEARL2, { sky: SK, segs: 4, cap0: 'none', cap1: 'none' }); op.curMat = 0; orb(p[0], G0 + h + 0.1, p[2], 0.13, c); }); }
        else if (s.kind === 'stall_rolls') { for (let k = 0; k < 6; k++) { const lv = k < 3 ? 0 : k < 5 ? 1 : 2, i = k < 3 ? k - 1 : k < 5 ? k - 3.5 : 0, a = T(-0.28, i * 0.2, G0 + 0.09 + lv * 0.15), b = T(0.28, i * 0.2, G0 + 0.09 + lv * 0.15); op.tube([a, b], [0.09, 0.09], k % 2 ? [0.5, 0.56, 0.3] : [0.72, 0.6, 0.34], { sky: SK, segs: 6, cap0: 'round', cap1: 'round' }); } }
        else if (s.kind === 'stall_tonics') { [[0.28, 0.26, [0.9, 0.3, 0.36]], [0.3, -0.2, [0.36, 0.8, 0.95]], [-0.08, 0.34, [0.98, 0.8, 0.3]], [-0.3, -0.06, [0.5, 0.9, 0.5]], [0.0, -0.36, [0.7, 0.5, 0.95]], [-0.02, 0.0, [0.95, 0.5, 0.8]]].forEach(([o, t, c], k) => { put(o, t, 0.075, c, 0.2 + (k % 2) * 0.06, 0.5); put(o, t, 0.035, [0.9, 0.93, 0.95], 0.1, 0.4, 0.2 + (k % 2) * 0.06); }); }
        else if (s.kind === 'stall_nets') { for (let lv = 0; lv < 3; lv++) torus(x - ox * 0.08, z - oz * 0.08, 0.34 - lv * 0.04, G0 + 0.06 + lv * 0.1, 0.055, lv % 2 ? [0.78, 0.7, 0.5] : [0.66, 0.58, 0.4], { N: 10, whole: true }); [[0.42, 0.3, [0.95, 0.4, 0.3]], [0.44, -0.24, [0.3, 0.7, 0.9]], [0.2, 0.5, [0.98, 0.84, 0.4]]].forEach(([o, t, c]) => put(o, t, 0.09, c, 0.18, 1)); }
        else { put(0.08, 0.02, 0.26, [0.46, 0.3, 0.2], 0.3, 0.35); put(0.08, 0.02, 0.27, GOLD, 0.05, 0.3, 0.13); put(-0.34, 0.3, 0.11, [0.5, 0.52, 0.56], 0.14, 0.6); put(-0.36, -0.22, 0.1, [0.8, 0.5, 0.3], 0.13, 0.6); put(0.44, -0.34, 0.07, GOLD, 0.03, 0.8); put(0.46, 0.36, 0.08, [0.3, 0.42, 0.46], 0.2, 0.5); } }
      // ---- coral standing in pearl tubs down both sides of every avenue: each one its own colour, the tips alight ----
      const CORAL = [[0.98, 0.5, 0.52], [1.0, 0.64, 0.32], [0.72, 0.56, 0.96], [0.98, 0.74, 0.84], [0.4, 0.86, 0.8]];
      for (const t of (A.trees || [])) { const x = CX + t.x, z = CZ + t.z; if (!here(x, z)) continue; const col = CORAL[t.k % 5], lite = [col[0] * 0.4 + 0.6, col[1] * 0.4 + 0.6, col[2] * 0.4 + 0.6], hh = (i) => U.hash3(t.x + 91, i, t.z + 17, 0xC0A);
        turn(x, z, [[0.5, F], [0.64, F + 0.44], [0.54, F + 0.58], [0.46, F + 0.52], [0.0, F + 0.5]], PEARL, { N: 10, mat: 25 });
        let n = 0; const grow = (p, d, len, r, depth) => { const i = n++, m = [p[0] + d[0] * len * 0.5 + (hh(i * 3) - 0.5) * 0.3 * len, p[1] + d[1] * len * 0.5, p[2] + d[2] * len * 0.5 + (hh(i * 3 + 1) - 0.5) * 0.3 * len], e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
          op.tube([p, m, e], [r, r * 0.86, r * 0.7], col, { sky: SK, segs: lod ? 4 : 5, cap0: 'none', cap1: depth ? 'none' : 'round', shade: depth ? null : (q, nx, ny, nz, k) => (k > 0.6 ? lite : null) });
          if (!depth) { if (!lod) orb(e[0], e[1] + r * 0.5, e[2], r * 1.3, lite); return; }
          const kids = depth === 2 ? 3 : 2, a0 = hh(i * 3 + 2) * TAU; for (let k = 0; k < kids; k++) { const a = a0 + k / kids * TAU + (hh(i * 7 + k) - 0.5) * 0.8, sp = 0.62 + hh(i * 5 + k) * 0.2, nd = [d[0] * 0.75 + Math.cos(a) * sp, d[1] * 0.75 + 0.5, d[2] * 0.75 + Math.sin(a) * sp], l = Math.hypot(nd[0], nd[1], nd[2]); grow(e, [nd[0] / l, nd[1] / l, nd[2] / l], len * (0.66 + hh(i * 11 + k) * 0.16), r * 0.7, depth - 1); } };
        grow([x, F + 0.5, z], [0, 1, 0], 1.25 + hh(0) * 0.35, 0.17, lod ? 1 : 2); }
    };
    // ---- the Lost World beyond its trees: the wall round it, the two gateways of its tunnel, and the tyrant's ground in the middle.
    // The wall is rock in four beds, each standing a little proud of the one above it, with a ledge between: turf on the ledges, creepers
    // hanging from them, a few falls coming down off the top. It is drawn a short step in front of the blocks, which lean in the same way ----
    const drawLost = () => {
      const L = world.lost, Ri = L.inner, LB = L.batter || 2.2, W = WORLD_W, CXl = ((L.x - ox) % W + W * 1.5) % W - W / 2 + 0.5, CZl = ((L.z - oz) % W + W * 1.5) % W - W / 2 + 0.5, dC = Math.hypot(8 - CXl, 8 - CZl), T = world.lostTunnel();
      const inC = (x, z) => x >= 0 && x < 16 && z >= 0 && z < 16, far = !!lod;
      const quadTo = (p, c, n, sk) => { const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0; // wound so that n is its front
        if (flip) op.quad([p[1], p[0], p[3], p[2]], [c[1], c[0], c[3], c[2]], [sk, sk, sk, sk], false, [n, n, n, n]); else op.quad(p, c, [sk, sk, sk, sk], false, [n, n, n, n]); };
      const thT = Math.atan2(T.bz - T.az, T.bx - T.ax) + Math.PI, wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // the bearing the tunnel lies on, seen from the middle
      if (Math.abs(dC - Ri) < 17) {
        const BED = [[0.72, 0.55, 0.46], [0.83, 0.71, 0.56], [0.67, 0.53, 0.5], [0.87, 0.79, 0.65]], MOSS = [0.3, 0.52, 0.22], NR = Math.round(6.283185307 * Ri), dth = 6.283185307 / NR, th0 = Math.atan2(8 - CZl, 8 - CXl), span = 15.5 / Ri, j0 = Math.floor((th0 - span) / dth), j1 = Math.ceil((th0 + span) / dth);
        // one upright line of the wall for every step round it: where its foot and its top stand, and the points up it. rows: [radius, height, colour, kind] with kind 0 face, 1 the nose of a bed, 2 the back of the ledge over it, 3 the turf on top
        const cols = new Map(), col = (j0n) => { const j = ((j0n % NR) + NR) % NR; let o = cols.get(j); if (o) return o; const th = j * dth, c = Math.cos(th), sn = Math.sin(th), wx = L.x + c * (Ri - LB - 1.6), wz = L.z + sn * (Ri - LB - 1.6);
          const yb = world.colInfo(Math.round(wx), Math.round(wz)).h + 0.3, yt = Math.max(world.colInfo(Math.round(L.x + c * (Ri + 0.8)), Math.round(L.z + sn * (Ri + 0.8))).h, world.colInfo(Math.round(L.x + c * (Ri + 2.6)), Math.round(L.z + sn * (Ri + 2.6))).h) + 1.03, H = yt - yb;
          const low = U.vnoise2(wx, wz, 11, W, world.seed + 4411), stain = 0.74 + 0.26 * Math.min(1, U.vnoise2(wx * 3.1, wz * 3.1, 5, W, world.seed + 4413) * 1.6), rows = [];
          for (let b = 0; b < 4; b++) for (let k = 0; k <= 6; k++) { const f = Math.min(1, k / 5), u = (b + f) / 4, hv = U.hash3(j, b * 8 + k, 3, 5501), y = b === 0 && k === 0 ? yb - 0.9 : yb + H * u;
            const e = k === 6 ? 0.98 + low * 0.5 + (hv - 0.5) * 0.16 : 0.98 + 0.5 * f + low * 0.5 + (hv - 0.5) * 0.3 + (k === 5 ? 0.1 : 0), tone = (0.86 + 0.26 * U.hash3(Math.floor(j / 3), b, 9, 5503)) * (k === 5 ? 1.08 : 1) * stain, bc = BED[b];
            rows.push([b > 0 && k === 0 ? rows[rows.length - 1][0] : Ri - LB * (1 - u) - e, y, k === 6 ? MOSS : [bc[0] * tone, bc[1] * tone, bc[2] * tone], k === 6 ? 2 : k === 5 ? 1 : 0]); } // a bed starts where the ledge under it ended
          rows.push([Ri + 1.7, yt + 0.05, MOSS, 3]); rows.push([Ri + 1.75, yt - 1.4, MOSS, 3]); /* the turf on top, and a short drop behind it where the land beyond stands lower */ o = { th, c, sn, yb, yt, rows, low }; cols.set(j, o); return o; };
        const P = (o, r) => [CXl + o.c * r[0], r[1], CZl + o.sn * r[0]], doorY = T.yb + 8.6;
        for (let j = j0; j < j1; j++) { const a = col(j), b = col(j + 1), mid = (a.rows[13][0] + b.rows[13][0]) / 2, mc = Math.cos(a.th + dth / 2), ms = Math.sin(a.th + dth / 2); if (!inC(CXl + mc * mid, CZl + ms * mid)) continue;
          const arc = wrapA(a.th + dth / 2 - thT) * Ri, door = Math.abs(arc) < 3.1;
          op.curMat = 3;
          for (let k = 0; k + 1 < a.rows.length; k++) { const r0 = a.rows[k], r1 = a.rows[k + 1], s0 = b.rows[k], s1 = b.rows[k + 1]; if (r0[3] === 2 && r1[3] === 0) continue; if (door && Math.max(r1[1], s1[1]) < doorY) continue; // the way in is left open
            const p = [P(a, r0), P(b, s0), P(b, s1), P(a, r1)], ledge = r1[3] >= 2 && k < a.rows.length - 2; let n;
            if (ledge) n = [0, 0.55, 0]; else { const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; if (n[0] * mc + n[2] * ms > 0) n = [-n[0], -n[1], -n[2]]; } // a face looks in at the plateau; a ledge looks up, and its short normal tells the paint it is turf
            quadTo(p, [r0[2], s0[2], s1[2], r1[2]], n, 0.96); }
          if (far) continue;
          // creepers hanging from the lip and from the nose of each bed
          for (const k of [5, 12, 19, 26]) { const r = a.rows[k], lip = k === 26, jn = ((j % NR) + NR) % NR, hv = U.hash3(jn, k, 11, 5507); if (hv > (lip ? 0.2 : 0.3) || (door && r[1] < doorY + 6)) continue;
            const len = Math.min(r[1] - a.yb - 0.4, lip ? 4 + hv * 60 : 1.6 + hv * 14), rr = r[0] - 0.12, pts = []; if (len < 1) continue; for (let i = 0; i <= 4; i++) { const t = i / 4, rw = rr - 0.25 * t - Math.sin(t * 3 + hv * 20) * 0.1; pts.push([CXl + a.c * rw, r[1] - len * t, CZl + a.sn * rw]); }
            op.curMat = 31; op.ribbon(pts, [0.1, 0.26, 0.3, 0.22, 0.03], (hv * 37) % 1 > 0.5 ? [0.16, 0.5, 0.22] : [0.24, 0.6, 0.24], { sky: 0.96, droop: 0.1, tip: [0.5, 0.78, 0.36] }); } }
        // the falls: five thin ones round the ring, coming off the top and down into a pool among the rocks at the foot
        for (let i = 0; i < 5; i++) { const thW = (i + 0.2 + U.hash3(i, 5, 7, world.seed % 9973) * 0.6) / 5 * 6.2832; if (Math.abs(wrapA(thW - thT)) < 0.16 || Math.abs(wrapA(thW - th0)) * Ri > 22) continue;
          const o = col(Math.round(thW / dth)), rF = (u) => Ri - LB * (1 - u) - 2.5, H = o.yt - o.yb, mxz = [CXl + o.c * (Ri - 4), CZl + o.sn * (Ri - 4)]; if (!inC(mxz[0], mxz[1])) continue; const WAT = [0.62, 0.84, 0.97];
          op.curMat = 18; const N = 8; for (let k = 0; k < N; k++) { const u0 = 1.04 - k / N * 1.06, u1 = 1.04 - (k + 1) / N * 1.06, wd0 = 0.75 + 0.35 * (k / N), wd1 = 0.75 + 0.35 * ((k + 1) / N), q = (u, w) => { const r = rF(Math.min(1, u)) + (u > 1 ? (u - 1) * 30 : 0), c2 = Math.cos(o.th + w / Ri), s2 = Math.sin(o.th + w / Ri); return [CXl + c2 * r, o.yb + H * u, CZl + s2 * r]; };
            quadTo([q(u0, -wd0), q(u0, wd0), q(u1, wd1), q(u1, -wd1)], [WAT, WAT, WAT, WAT], [-o.c, 0.2, -o.sn], 0.98); }
          op.curMat = 0; const fx = CXl + o.c * (rF(0) - 0.6), fz = CZl + o.sn * (rF(0) - 0.6), fy = o.yb + 0.88; // o.yb is 0.7 under the turf
          for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; op.ball(fx + Math.cos(a) * (0.5 + (k % 3) * 0.5), fy + 0.15 + (k % 2) * 0.25, fz + Math.sin(a) * (0.5 + (k % 3) * 0.5), 0.42 + (k % 3) * 0.14, [0.93, 0.97, 1.0], { sky: 0.98, n: 2 }); } // the white of it where it lands
          { const wc = [0.18, 0, 1], NP = 10, cv = wa.nv; wa.vert(fx, fy, fz, 0, 1, 0, wc[0], wc[1], wc[2], 0.96, false); for (let k = 0; k < NP; k++) { const a = k / NP * 6.2832, rr = 2.5 + 0.5 * Math.sin(a * 3 + i); wa.vert(fx + Math.cos(a) * rr, fy, fz + Math.sin(a) * rr, 0, 1, 0, wc[0], wc[1], wc[2], 0.96, false); } for (let k = 0; k < NP; k++) wa.tri(cv, cv + 1 + (k + 1) % NP, cv + 1 + k); }
          op.curMat = 3; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832 + 0.3 * i, rr = 2.7 + (k % 3) * 0.35, sz = 0.45 + ((k * 7) % 4) * 0.16, tone = 0.8 + (k % 4) * 0.08; if (Math.cos(a - o.th) > 0.55) continue; op.blob(fx + Math.cos(a) * rr - sz, fy - 0.5, fz + Math.sin(a) * rr - sz, fx + Math.cos(a) * rr + sz, fy + sz * 0.9, fz + Math.sin(a) * rr + sz, 0.8, [0.6 * tone, 0.56 * tone, 0.5 * tone], { sky: 0.96, n: 2 }); } op.curMat = 0; }
        // the jungle comes right to the edge and over it: thick low growth all along the top of the wall, and every so often a tree standing up out of it. From inside and from the sea alike there is a line of green against the sky
        for (let j = j0; j < j1; j++) { const jn = ((j % NR) + NR) % NR, hv = U.hash3(jn, 7, 13, 5541); if (hv > 0.3) continue; const o = col(j), rr = Ri + 2.3 + ((hv * 31) % 1) * 3.4, x = CXl + o.c * rr, z = CZl + o.sn * rr; if (!inC(x, z)) continue;
          const gy = world.colInfo(Math.floor(L.x + 0.5 + o.c * rr), Math.floor(L.z + 0.5 + o.sn * rr)).h + 1, gv = 0.86 + ((hv * 57) % 1) * 0.3, LEAF = [0.15 * gv, 0.41 * gv, 0.14 * gv], LEAFU = [LEAF[0] * 0.62, LEAF[1] * 0.7, LEAF[2] * 0.8], tall = (hv * 13) % 1 < 0.3, r = tall ? 2.9 + ((hv * 91) % 1) * 1.5 : 1.6 + ((hv * 91) % 1) * 1.3, lf = { sky: 1, n: far ? 2 : 3, under: LEAFU, split: -0.05, soft: 0.7 };
          if (tall) { const hT = 4.2 + ((hv * 71) % 1) * 3.6, lean = ((hv * 23) % 1 - 0.5) * 1.2; op.curMat = 30; op.tube([[x, gy - 0.6, z], [x + lean * 0.6, gy + hT * 0.5, z - lean * 0.4], [x + lean, gy + hT, z - lean * 0.7]], [0.52, 0.38, 0.26], [0.36, 0.29, 0.21], { sky: 1, segs: far ? 4 : 6, cap0: 'none', cap1: 'none' });
            op.curMat = 29; op.blob(x + lean - r, gy + hT - r * 0.18, z - lean * 0.7 - r, x + lean + r, gy + hT + r * 0.62, z - lean * 0.7 + r, 1, LEAF, lf); }
          else { op.curMat = 29; op.blob(x - r, gy - r * 0.35, z - r, x + r, gy + r * 0.8, z + r, 1, LEAF, lf); const a2 = hv * 97, r2 = r * 0.62; op.blob(x + Math.cos(a2) * r * 0.9 - r2, gy - r2 * 0.3, z + Math.sin(a2) * r * 0.9 - r2, x + Math.cos(a2) * r * 0.9 + r2, gy + r2 * 0.95, z + Math.sin(a2) * r * 0.9 + r2, 1, [LEAF[0] * 1.2, LEAF[1] * 1.16, LEAF[2]], lf); }
          op.curMat = 0; }
        op.curMat = 0;
      }
      // ---- the gateways: two standing stones leaning in on each other and a third laid across them, the skull of something horned set on top, creepers down the sides, a fire in a stone bowl each side ----
      const portal = (k, front) => { const px = ((T.ax + T.ix * k - ox) % W + W * 1.5) % W - W / 2, pz = ((T.az + T.iz * k - oz) % W + W * 1.5) % W - W / 2; if (!inC(px, pz)) return; const fy = Math.round(T.ya + (T.yb - T.ya) * (k / T.len)) + 1, ix = T.ix, iz = T.iz, sx = -iz, sz = ix, fx = ix * front, fz = iz * front; // (fx, fz): the way it looks, out at whoever is coming
        const ROCK = [0.6, 0.57, 0.52], BONE = [0.92, 0.88, 0.78], rk = (sd) => (p, nx, ny, nz) => { const q = 0.8 + 0.34 * U.hash3(Math.floor(p[1] * 1.1), Math.floor(Math.atan2(nx, nz) * 1.6 + 9), sd + 5, 77), m = ny > 0.6 ? 1 : 0; return m ? [0.36, 0.5, 0.26] : [ROCK[0] * q, ROCK[1] * q, ROCK[2] * q]; };
        op.curMat = 3;
        for (const sd of [-1, 1]) { const bx = px + sx * sd * 3.05, bz = pz + sz * sd * 3.05, ln = -sd * 0.5; op.tube([[bx, fy - 0.8, bz], [bx + sx * ln * 0.25, fy + 2.3, bz + sz * ln * 0.25], [bx + sx * ln * 0.65, fy + 5.0, bz + sz * ln * 0.65], [bx + sx * ln, fy + 7.3, bz + sz * ln]], [1.22, 1.1, 0.95, 0.74], ROCK, { sky: 0.96, segs: 7, cap0: 'none', cap1: 'round', shade: rk(sd) }); }
        for (const sd of [-1, 1]) { const bx = px + sx * sd * 4.8 - fx * 0.15, bz = pz + sz * sd * 4.8 - fz * 0.15, ln = -sd; // a shorter stone stood against the outside of each, and rock packed in at their feet on the tunnel's side, so nothing of the cut ground shows round them
          op.tube([[bx, fy - 1.3, bz], [bx + sx * ln * 0.12, fy + 2.0, bz + sz * ln * 0.12], [bx + sx * ln * 0.42, fy + 4.9, bz + sz * ln * 0.42]], [1.42, 1.22, 0.8], ROCK, { sky: 0.96, segs: 7, cap0: 'none', cap1: 'round', shade: rk(sd + 20) });
          const qx = px + sx * sd * 2.62 - fx * 1.0, qz = pz + sz * sd * 2.62 - fz * 1.0; op.blob(qx - 0.95, fy - 1.4, qz - 0.95, qx + 0.95, fy + 0.95, qz + 0.95, 0.85, [ROCK[0] * 0.86, ROCK[1] * 0.86, ROCK[2] * 0.86], { sky: 0.7, n: 3 }); }
        op.tube([[px - sx * 4.7, fy + 7.75, pz - sz * 4.7], [px - sx * 2, fy + 8.0, pz - sz * 2], [px + sx * 2, fy + 8.05, pz + sz * 2], [px + sx * 4.7, fy + 7.8, pz + sz * 4.7]], [[0.9, 0.72], [1.02, 0.84], [1.0, 0.82], [0.88, 0.7]], ROCK, { sky: 0.96, segs: 8, cap0: 'round', cap1: 'round', shade: rk(3) });
        op.curMat = 0;
        { const hx = px + fx * 0.75, hz = pz + fz * 0.75, hy = fy + 8.75; // the skull: a broad frill behind, two long horns forward and up, a short one on the nose, dark where the eyes were
          op.blob(hx - 0.62, hy, hz - 0.62, hx + 0.62, hy + 0.95, hz + 0.62, 0.85, BONE, { sky: 0.96, n: 3 });
          op.tube([[hx - fx * 0.5 - sx * 1.25, hy + 0.5, hz - fz * 0.5 - sz * 1.25], [hx - fx * 0.75, hy + 1.55, hz - fz * 0.75], [hx - fx * 0.5 + sx * 1.25, hy + 0.5, hz - fz * 0.5 + sz * 1.25]], [[0.2, 0.55], [0.24, 0.8], [0.2, 0.55]], [0.84, 0.79, 0.68], { sky: 0.96, segs: 6, cap0: 'round', cap1: 'round' });
          op.tube([[hx + fx * 0.45, hy + 0.3, hz + fz * 0.45], [hx + fx * 1.15, hy + 0.12, hz + fz * 1.15], [hx + fx * 1.5, hy - 0.2, hz + fz * 1.5]], [0.42, 0.3, 0.16], BONE, { sky: 0.96, segs: 6, cap0: 'none', cap1: 'round' });
          for (const sd of [-1, 1]) { op.cone(hx + sx * sd * 0.4 + fx * 0.2, hy + 0.75, hz + sz * sd * 0.4 + fz * 0.2, [fx * 0.75 + sx * sd * 0.35, 0.62, fz * 0.75 + sz * sd * 0.35], 1.9, 0.17, BONE, { sky: 0.96, segs: 6 }); op.ball(hx + sx * sd * 0.36 + fx * 0.5, hy + 0.5, hz + sz * sd * 0.36 + fz * 0.5, 0.17, [0.12, 0.1, 0.09], { sky: 0.9, n: 2 }); }
          op.cone(hx + fx * 1.2, hy + 0.2, hz + fz * 1.2, [fx * 0.5, 0.9, fz * 0.5], 0.6, 0.11, BONE, { sky: 0.96, segs: 5 }); }
        if (!far) { op.curMat = 31; for (let i = 0; i < 9; i++) { const hv = U.hash3(i, k, 3, 5511), s0 = (i - 4) * 1.02 + (hv - 0.5) * 0.5, len = 1.0 + hv * 3.4 + (Math.abs(s0) > 3 ? 2.2 : 0), y0 = fy + 7.35 + (Math.abs(s0) > 3.6 ? -0.4 : 0), pts = []; if (Math.abs(s0) < 2.3 && len > 2.3) continue; for (let q = 0; q <= 3; q++) { const t = q / 3; pts.push([px + sx * s0 + fx * (0.78 + 0.1 * t), y0 - len * t, pz + sz * s0 + fz * (0.78 + 0.1 * t)]); } op.ribbon(pts, [0.09, 0.22, 0.2, 0.03], i % 2 ? [0.16, 0.5, 0.22] : [0.24, 0.6, 0.24], { sky: 0.96, droop: 0.1, tip: [0.5, 0.78, 0.36] }); } op.curMat = 0; }
        for (const sd of [-1, 1]) { const bx = px + sx * sd * 3.3 + fx * 2.3, bz = pz + sz * sd * 3.3 + fz * 2.3; let gy = fy; for (let d = 4; d >= -5; d--) if (isOpaque(get(Math.floor(bx), fy - 1 + d, Math.floor(bz)))) { gy = fy + d; break; } // a bowl of fire on a stub of rock, each side of the way
          op.curMat = 3; op.tube([[bx, gy - 0.4, bz], [bx, gy + 1.0, bz]], [0.5, 0.36], ROCK, { sky: 0.96, segs: 6, cap0: 'none', cap1: 'flat', shade: rk(sd + 9) }); op.blob(bx - 0.62, gy + 0.9, bz - 0.62, bx + 0.62, gy + 1.4, bz + 0.62, 0.8, [0.42, 0.4, 0.38], { sky: 0.96, n: 2, tap: [0.6, 1.1] }); op.curMat = 0;
          for (const [o, r, c, h2] of [[0, 0.34, [1.0, 0.5, 0.12], 1.0], [0.12, 0.22, [1.0, 0.78, 0.25], 0.75], [-0.1, 0.13, [1.0, 0.95, 0.6], 0.5]]) op.cone(bx + o * 0.4, gy + 1.3, bz - o * 0.3, [o * 0.3, 1, 0.1 * o], h2, r, c, { sky: 1, emis: true, segs: 5 }); }
      };
      // ---- the way through, under the hill: one skin of rock from gateway to gateway. It stands a little outside the blocks it was cut from, which are still there to walk into and are never drawn. Each end of it is buried in the stones of a gateway, so no edge of it shows. Bowls of fire on brackets down the walls ----
      const bore = () => { const ix = T.ix, iz = T.iz, sx = -iz, sz = ix, hl = T.len / 2, mxl = ((T.ax + ix * hl - ox) % W + W * 1.5) % W - W / 2, mzl = ((T.az + iz * hl - oz) % W + W * 1.5) % W - W / 2; if (Math.hypot(mxl - 8, mzl - 8) > hl + 16) return;
        const ax0 = mxl - ix * hl, az0 = mzl - iz * hl, S = (k) => T.ya + (T.yb - T.ya) * (k / T.len), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ks = [T.pa - 1.5]; for (let k = T.pa - 0.5; k <= T.pb + 0.5; k++) ks.push(k); ks.push(T.pb + 1.5);
        const NS = 12, BEDS = [[0.6, 0.47, 0.4], [0.7, 0.6, 0.48], [0.56, 0.45, 0.43], [0.72, 0.65, 0.54]];
        const rings = ks.map((k, r) => { const end = r === 0 || r === ks.length - 1, f = S(k) + 1, w = ss(T.pa + 0.5, T.pa + 4.5, k) * (1 - ss(T.pb - 4.5, T.pb - 0.5, k)), crown = end ? Math.round(S(k)) + 8.45 : f + 4.4 + 1.4 * w, Wd = end ? 3.3 : 3.12, foot = f - 0.9;
          const day = Math.max(Math.exp(-(k - T.pa + 1.5) / 3.4), Math.exp(-(T.pb + 1.5 - k) / 3.4)), sky = 0.12 + 0.84 * day, pts = [], cols = [];
          for (let i = 0; i <= NS; i++) { const a = i / NS * Math.PI, ca = Math.cos(a), sa = Math.sin(a), rough = end ? 0 : (U.hash3(r, i, 5, 5531) - 0.5) * 0.44, lat = -Math.sign(ca) * Math.pow(Math.abs(ca), end ? 0.35 : 0.5) * (Wd + rough * Math.abs(ca)), y = foot + (crown - foot) * Math.pow(sa, 0.72) + rough * sa * 0.5, x = ax0 + ix * k + sx * lat, z = az0 + iz * k + sz * lat;
            const bi = Math.floor((y + 2.2 * U.vnoise2(x + ox, z + oz, 7, W, world.seed + 4431)) / 2.3), bc = BEDS[((bi % 4) + 4) % 4], tone = (0.84 + 0.3 * U.hash3(r, i, 7, 5535)) * (0.74 + 0.26 * Math.min(1, (y - f) / 1.6 + 0.5)); // darker and damper near the floor
            pts.push([x, y, z]); cols.push([bc[0] * tone, bc[1] * tone, bc[2] * tone]); }
          return { k, pts, cols, sky, f, crown, foot, w, Wd }; });
        op.curMat = 32;
        for (let r = 0; r + 1 < rings.length; r++) { const A = rings[r], Bn = rings[r + 1], km = (A.k + Bn.k) / 2, axc = [ax0 + ix * km, (A.f + Bn.f) / 2 + 2.2, az0 + iz * km];
          for (let i = 0; i < NS; i++) { const p = [A.pts[i], Bn.pts[i], Bn.pts[i + 1], A.pts[i + 1]], mx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, my = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4, mz = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4; if (!inC(mx, mz)) continue;
            const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
            if (n[0] * (axc[0] - mx) + n[1] * (axc[1] - my) + n[2] * (axc[2] - mz) < 0) n = [-n[0], -n[1], -n[2]]; // every face of it looks in at the way through
            const c = [A.cols[i], Bn.cols[i], Bn.cols[i + 1], A.cols[i + 1]], sk = [A.sky, Bn.sky, Bn.sky, A.sky], flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
            if (flip) op.quad([p[1], p[0], p[3], p[2]], [c[1], c[0], c[3], c[2]], [sk[1], sk[0], sk[3], sk[2]], false, [n, n, n, n]); else op.quad(p, c, sk, false, [n, n, n, n]); } }
        if (far) { op.curMat = 0; return; }
        // what hangs from the roof, and what has come down off the walls and lies along the foot of them
        for (let r = 3; r + 3 < rings.length; r++) { const A = rings[r], hv = U.hash3(r, 3, 9, 5533), bxk = ax0 + ix * A.k, bzk = az0 + iz * A.k;
          if (A.w > 0.6 && hv < 0.6) { const lat = (((hv * 41) % 1) - 0.5) * 3.4, cc = Math.min(0.999, Math.pow(Math.abs(lat) / A.Wd, 2)), yT = A.foot + (A.crown - A.foot) * Math.pow(Math.sqrt(1 - cc * cc), 0.72), len = 0.45 + ((hv * 17) % 1) * 1.0, x = bxk + sx * lat, z = bzk + sz * lat; if (inC(x, z)) op.cone(x, yT + 0.25, z, [0, -1, 0], len + 0.25, 0.13 + len * 0.13, [0.52, 0.45, 0.4], { sky: A.sky, segs: 5 }); }
          for (const sd of [-1, 1]) { const h2 = U.hash3(r, sd + 5, 11, 5537); if (h2 > 0.5) continue; const lat = sd * (2.92 + h2 * 0.3), x = bxk + sx * lat + ix * (h2 - 0.25), z = bzk + sz * lat + iz * (h2 - 0.25), sz2 = 0.3 + h2 * 0.5, fb = Math.round(S(A.k)) + 1; if (!inC(x, z)) continue;
            const tn = 0.8 + h2 * 0.5; op.blob(x - sz2, fb - 0.25, z - sz2, x + sz2, fb + sz2 * 1.25, z + sz2, 0.8, [0.5 * tn, 0.44 * tn, 0.39 * tn], { sky: A.sky, n: 2 }); } }
        // the lamps: a stub of rock out of the wall, a stone bowl on it, fire in the bowl
        for (const [wx, wy, wz, sd] of world.lostLamps()) { const lx2 = ((wx - ox) % W + W * 1.5) % W - W / 2, lz2 = ((wz - oz) % W + W * 1.5) % W - W / 2; if (!inC(lx2, lz2)) continue; const bx = lx2 - sx * sd * 0.5, bz = lz2 - sz * sd * 0.5, by = wy - 0.5;
          op.curMat = 32; op.tube([[lx2 + sx * sd * 0.35, by - 0.75, lz2 + sz * sd * 0.35], [lx2 - sx * sd * 0.1, by - 0.5, lz2 - sz * sd * 0.1], [bx, by - 0.3, bz]], [0.34, 0.3, 0.24], [0.46, 0.41, 0.37], { sky: 0.3, segs: 5, cap0: 'none', cap1: 'flat' });
          op.blob(bx - 0.42, by - 0.32, bz - 0.42, bx + 0.42, by + 0.06, bz + 0.42, 0.8, [0.3, 0.28, 0.26], { sky: 0.4, n: 2, tap: [0.6, 1.1] }); op.curMat = 0;
          for (const [o, r, c, h2] of [[0, 0.24, [1.0, 0.5, 0.12], 0.7], [0.12, 0.16, [1.0, 0.78, 0.25], 0.52], [-0.1, 0.09, [1.0, 0.95, 0.6], 0.36]]) op.cone(bx + o * 0.3, by, bz - o * 0.25, [o * 0.3, 1, 0.1 * o], h2, r, c, { sky: 1, emis: true, segs: 5 }); }
        op.curMat = 0; };
      if (T.pa != null) { portal(T.pa - 1.5, -1); portal(T.pb + 1.5, 1); bore(); }
      // ---- the tyrant's ground: bare trodden earth, the ribs and skull of something very large that lost, a ring of old bones, and to one side a nest of piled branches with three eggs in it ----
      if (dC < 34) { const BONE = [0.92, 0.88, 0.78], BONE2 = [0.8, 0.75, 0.64], gAt = (x, z) => world.colInfo(ox + Math.floor(x), oz + Math.floor(z)).h + 1;
        const ang = U.hash3(3, 1, 4, world.seed % 9973) * 6.2832, ax = Math.cos(ang), az = Math.sin(ang), kx = CXl + ax * 12.5, kz = CZl + az * 12.5; // the carcass lies off to one side, pointing round the clearing
        { const tx = -az, tz = ax, g0 = gAt(kx, kz);
          const sp = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1; sp.push([kx + tx * t * 5.2, g0 + 1.75 - t * t * 0.9, kz + tz * t * 5.2]); } if (inC(kx, kz)) op.tube(sp, sp.map((_, i) => 0.2 - Math.abs(i - 4) * 0.02), BONE, { sky: 0.96, segs: 6, cap0: 'round', cap1: 'round' });
          for (let i = 0; i < 7; i++) { const t = (i - 3) / 3.4, cx2 = kx + tx * t * 3.6, cz2 = kz + tz * t * 3.6, top = g0 + 1.75 - t * t * 0.7, wR = 2.0 - Math.abs(t) * 0.7; if (!inC(cx2, cz2)) continue; for (const sd of [-1, 1]) { const pts = []; for (let q = 0; q <= 5; q++) { const a = q / 5 * 2.2; pts.push([cx2 + ax * sd * Math.sin(a) * wR, top - (1 - Math.cos(a)) * (top - g0) * 0.62, cz2 + az * sd * Math.sin(a) * wR]); } op.tube(pts, [0.13, 0.12, 0.11, 0.1, 0.08, 0.04], i % 2 ? BONE : BONE2, { sky: 0.96, segs: 5, cap0: 'none', cap1: 'round' }); } }
          { const hx = kx + tx * 6.3, hz = kz + tz * 6.3; if (inC(hx, hz)) { const hy = gAt(hx, hz); op.blob(hx - 0.95, hy - 0.1, hz - 0.95, hx + 0.95, hy + 1.3, hz + 0.95, 0.8, BONE, { sky: 0.96, n: 3 }); op.tube([[hx + tx * 0.7, hy + 0.55, hz + tz * 0.7], [hx + tx * 1.9, hy + 0.4, hz + tz * 1.9], [hx + tx * 2.6, hy + 0.12, hz + tz * 2.6]], [0.6, 0.45, 0.24], BONE, { sky: 0.96, segs: 7, cap0: 'none', cap1: 'round' });
              for (const sd of [-1, 1]) { op.ball(hx + tx * 0.75 + ax * sd * 0.55, hy + 0.78, hz + tz * 0.75 + az * sd * 0.55, 0.24, [0.12, 0.1, 0.09], { sky: 0.9, n: 2 }); op.cone(hx + ax * sd * 0.6, hy + 1.1, hz + az * sd * 0.6, [ax * sd * 0.5 - tx * 0.4, 0.8, az * sd * 0.5 - tz * 0.4], 1.5, 0.2, BONE2, { sky: 0.96, segs: 6 }); }
              for (let q = 0; q < 6; q++) op.cone(hx + tx * (1.2 + q * 0.26) + ax * (q % 2 ? 0.3 : -0.3), hy + 0.12, hz + tz * (1.2 + q * 0.26) + az * (q % 2 ? 0.3 : -0.3), [0, -1, 0], 0.3, 0.07, [0.97, 0.95, 0.88], { sky: 0.96, segs: 4 }); } } }
        for (let i = 0; i < 14; i++) { const a = i * 2.39996 + 1.1, r = 5 + ((i * 7) % 11) * 1.25, x = CXl + Math.cos(a) * r, z = CZl + Math.sin(a) * r; if (!inC(x, z)) continue; const g = gAt(x, z), b = a * 3.1 + i, l = 0.55 + (i % 4) * 0.22; // old bones lying about
          op.tube([[x - Math.cos(b) * l, g + 0.1, z - Math.sin(b) * l], [x + Math.cos(b) * l, g + 0.1, z + Math.sin(b) * l]], [0.085, 0.085], i % 3 ? BONE2 : BONE, { sky: 0.96, segs: 5, cap0: 'round', cap1: 'round' }); for (const e of [-1, 1]) op.ball(x + Math.cos(b) * l * e, g + 0.12, z + Math.sin(b) * l * e, 0.13, i % 3 ? BONE2 : BONE, { sky: 0.96, n: 1 }); }
        { const nx0 = CXl - ax * 13 + az * 4, nz0 = CZl - az * 13 - ax * 4; if (inC(nx0, nz0)) { const g = gAt(nx0, nz0), WOOD = [0.42, 0.3, 0.2]; // the nest
            for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + lv * 0.37, rr = 2.5 - lv * 0.22, a2 = a + 0.9 + ((i * 5 + lv) % 3) * 0.2; op.tube([[nx0 + Math.cos(a) * rr, g + 0.16 + lv * 0.3, nz0 + Math.sin(a) * rr], [nx0 + Math.cos((a + a2) / 2) * (rr + 0.25), g + 0.3 + lv * 0.3, nz0 + Math.sin((a + a2) / 2) * (rr + 0.25)], [nx0 + Math.cos(a2) * rr, g + 0.2 + lv * 0.3, nz0 + Math.sin(a2) * rr]], [0.12, 0.15, 0.11], [WOOD[0] * (0.8 + (i % 3) * 0.14), WOOD[1] * (0.8 + (i % 3) * 0.14), WOOD[2] * (0.8 + (i % 3) * 0.14)], { sky: 0.96, segs: 5, cap0: 'round', cap1: 'round' }); }
            for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, x = nx0 + Math.cos(a) * 0.72, z = nz0 + Math.sin(a) * 0.72; op.blob(x - 0.48, g + 0.1, z - 0.48, x + 0.48, g + 1.3, z + 0.48, 1, [0.9, 0.86, 0.72], { sky: 0.96, n: 4, tap: [1.12, 0.72], shade: (p) => (U.hash3(Math.round(p[0] * 4.5), Math.round(p[1] * 4.5), Math.round(p[2] * 4.5), 31 + i) > 0.7 ? [0.56, 0.4, 0.3] : null) }); } } }
      }
    };
    // ---- the Lost World: every tree is drawn whole, from the chunk's own list of the trees that stand in it or lean over it. Only the trunk is blocks.
    // Four storeys: plants with leaves like paddles, tree ferns with fronds as long as a house is wide, the canopy on buttressed trunks,
    // and giants that stand clear of all of it, hung with lianas. Each chunk draws the pieces whose middle lies in it ----
    const drawJungle = (t) => {
      const g = jGeom(t), { T, size, giant, big, H, X, Z, gy, hs, lx0, lz0, cr, reach } = g, far = lod || window.__lowGeo, TAU = 6.2832;
      const inC = (x, z) => x >= 0 && x < 16 && z >= 0 && z < 16, mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      const USK = 0.8; // the daylight that reaches what grows under the crowns
      const floorAt = (x, z) => { const bx = Math.floor(x), bz = Math.floor(z); for (let d = 3; d >= -4; d--) if (SOIL.has(get(bx, gy - 1 + d, bz))) return gy + d; return gy; }; // where the ground really stands, a few steps from the trunk
      const gv = 0.86 + hs(2) * 0.3, hue = (hs(3) - 0.5) * 0.2, LEAF = [0.15 * gv * (1 + hue), 0.41 * gv, 0.14 * gv * (1 - hue)], LEAFU = [LEAF[0] * 0.62, LEAF[1] * 0.7, LEAF[2] * 0.8], BIGL = [0.3 * gv, 0.6 * gv, 0.2 * gv], RIB = [0.5 * gv, 0.74 * gv, 0.3 * gv];
      if (size === 'banana') { // a plant of soft leaves like paddles, each as long as you are tall, and now and then a hanging flower as red as a parrot
        { const ab = get(t.x, gy, t.z); if ((ab !== B.AIR && !(BLOCKS[ab].partial && !BLOCKS[ab].solid)) || !SOIL.has(get(t.x, t.h, t.z))) return; } // built over, or dug away
        const sk = USK, st = [X + lx0 * 0.5, gy + H * 0.5, Z + lz0 * 0.5];
        if (inC(X, Z)) op.tube([[X, gy - 0.25, Z], [X + lx0 * 0.25, gy + H * 0.26, Z + lz0 * 0.25], st], [0.27, 0.21, 0.13], [0.33, 0.47, 0.19], { sky: sk, segs: far ? 4 : 6, cap0: 'none', cap1: 'none' });
        const NB = far ? 4 : 6 + (hs(9) > 0.5 ? 1 : 0), a0 = hs(6) * TAU; op.curMat = 31;
        for (let k = 0; k < NB; k++) { const a = a0 + k / NB * TAU + (hs(10 + k) - 0.5) * 0.5, ux = Math.cos(a), uz = Math.sin(a), L = 2.3 + hs(20 + k) * 1.5 + H * 0.12, up = 0.75 + hs(30 + k) * 0.5, y0 = gy + H * (0.3 + 0.24 * hs(40 + k)), wd = 0.9 + hs(50 + k) * 0.35;
          const c = (tt) => [X + lx0 * 0.3 + ux * L * (0.3 * tt + 0.6 * tt * tt), y0 + L * up * (1.15 * tt - 0.98 * tt * tt), Z + lz0 * 0.3 + uz * L * (0.3 * tt + 0.6 * tt * tt)]; if (!inC(c(0.6)[0], c(0.6)[2])) continue;
          const tts = far ? [0, 0.3, 0.68, 1] : [0, 0.16, 0.36, 0.58, 0.8, 1], wws = far ? [0.05, 0.5, 0.5, 0.05] : [0.05, 0.3, 0.54, 0.58, 0.44, 0.05];
          op.ribbon(tts.map(c), wws.map(w => w * wd), k % 2 ? [0.3 * gv, 0.64 * gv, 0.2 * gv] : [0.36 * gv, 0.68 * gv, 0.24 * gv], { sky: sk, droop: 0.22, tip: [0.42 * gv, 0.66 * gv, 0.2 * gv], rib: [0.62 * gv, 0.8 * gv, 0.36 * gv] }); }
        op.curMat = 0;
        if (!far && hs(60) < 0.45 && inC(X, Z)) { const a = hs(61) * TAU, ux = Math.cos(a), uz = Math.sin(a), red = hs(62) < 0.6 ? [0.9, 0.16, 0.1] : [0.96, 0.42, 0.62], tipc = [1.0, 0.78, 0.2]; let p = [st[0] + ux * 0.5, st[1] + 0.45, st[2] + uz * 0.5];
          op.tube([st, p, [p[0] + ux * 0.25, p[1] - 0.5, p[2] + uz * 0.25]], [0.05, 0.045, 0.04], [0.4, 0.5, 0.2], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' });
          for (let i = 0; i < 4; i++) { const q = [p[0] + ux * 0.25, p[1] - 0.5 - i * 0.24, p[2] + uz * 0.25], sd = i % 2 ? 1 : -1, r = 0.2 - i * 0.025; op.blob(q[0] - uz * sd * 0.17 - r, q[1] - 0.11, q[2] + ux * sd * 0.17 - r, q[0] - uz * sd * 0.17 + r, q[1] + 0.11, q[2] + ux * sd * 0.17 + r, 0.9, red, { sky: sk, n: 2, under: tipc, split: 0.2, soft: 0.6 }); } }
        return; }
      if (get(t.x, t.h + 1, t.z) !== B.JLOG) return; // built over
      const BARK2 = [0.25, 0.2, 0.14];
      if (size === 'fern') { // a tree fern: a dark fibrous stem, and a crown of fronds that rise and then hang
        const top = [X + lx0, gy + H + 0.2, Z + lz0], sk = USK;
        if (inC(X, Z)) { op.curMat = 30; op.tube([[X, gy - 0.3, Z], [X + lx0 * 0.4, gy + H * 0.5, Z + lz0 * 0.4], top], [0.33, 0.25, 0.2], BARK2, { sky: sk, segs: far ? 5 : 7, cap0: 'none', cap1: 'round' }); op.curMat = 0; }
        const NF = far ? 6 : 10, a0 = hs(6) * TAU; op.curMat = 31;
        for (let k = 0; k < NF; k++) { const a = a0 + k / NF * TAU + (hs(10 + k) - 0.5) * 0.3, ux = Math.cos(a), uz = Math.sin(a), L = 3.0 + hs(20 + k) * 1.7, lift = 0.9 + hs(30 + k) * 0.8; if (!inC(top[0] + ux * L * 0.5, top[2] + uz * L * 0.5)) continue;
          const n = far ? 3 : 6, spine = [], ws = []; for (let i = 0; i <= n; i++) { const tt = i / n; spine.push([top[0] + ux * L * tt, top[1] + Math.sin(tt * 2.3) * lift - tt * tt * 1.7, top[2] + uz * L * tt]); ws.push((0.06 + 0.5 * Math.pow(Math.sin(Math.min(1, tt * 1.05) * Math.PI), 0.7)) * (far ? 1 : i % 2 ? 1.12 : 0.86)); }
          op.ribbon(spine, ws, k % 2 ? [LEAF[0] * 1.5, LEAF[1] * 1.45, LEAF[2] * 1.4] : BIGL, { sky: sk, droop: 0.3, tip: [LEAF[0] * 1.3, LEAF[1] * 1.25, LEAF[2] * 1.2], rib: RIB }); }
        op.curMat = 0; return; }
      // ---- a tree of the canopy ----
      const grey = hs(1), BARK = giant || grey > 0.7 ? [0.47 + grey * 0.06, 0.42 + grey * 0.05, 0.34] : [0.36 + grey * 0.08, 0.28 + grey * 0.05, 0.19], MOSS = [0.2, 0.34, 0.13], r0 = giant ? 1.12 : big ? 0.64 : 0.43, crownY = gy + H, topP = [X + lx0, crownY, Z + lz0];
      const trunkAt = (u) => [X + lx0 * u * u, gy - 0.3 + (H + 0.3) * u, Z + lz0 * u * u], mossH = 2.2 + hs(13) * 3.5 + (giant ? 2 : 0);
      const barkShade = (p) => { const k = U.clamp(1 - (p[1] - gy) / mossH, 0, 1); return k > 0 ? mix3(BARK, MOSS, k * (0.45 + 0.4 * U.hash3(Math.floor(p[0] * 2), Math.floor(p[1]), Math.floor(p[2] * 2), 91))) : null; };
      if (inC(X, Z)) { op.curMat = 30; const us = far ? [0, 0.12, 0.5, 1] : [0, 0.06, 0.2, 0.42, 0.66, 0.86, 1], fl = far ? [1.3, 1.04, 0.9, 0.64] : giant ? [1.32, 1.1, 1.0, 0.94, 0.86, 0.76, 0.64] : [1.5, 1.14, 1.02, 0.94, 0.84, 0.72, 0.6];
        op.tube(us.map(trunkAt), fl.map(f => r0 * f), BARK, { sky: 0.86, segs: far ? 6 : giant ? 12 : big ? 10 : 8, cap0: 'none', cap1: 'none', shade: barkShade });
        if (giant || (big && !far)) { const NB = giant ? 6 : 4, hb = giant ? 4.4 : 2.4, rb = giant ? 3.6 : 1.9, b0 = hs(7) * TAU; // buttresses: thin fins of root standing out from the foot of the trunk, as high as a door on the giants
          for (let k = 0; k < NB; k++) { const a = b0 + k / NB * TAU + (hs(40 + k) - 0.5) * 0.4, ux = Math.cos(a), uz = Math.sin(a), rr = rb * (0.75 + hs(46 + k) * 0.5), hk = hb * (0.8 + hs(52 + k) * 0.4), ge = floorAt(X + ux * (r0 + rr), Z + uz * (r0 + rr)) - gy; /* the root runs out to the ground where the ground is, up a bank or down one */
            { const pts = [], rad = [], NP = far ? 3 : 5; for (let i = 0; i <= NP; i++) { const f = i / NP, d = r0 * 0.5 + (rr + r0 * 0.5) * f, topY = gy + hk * Math.pow(1 - f, 2.3) + 0.12 + ge * f, botY = gy - 0.35 + ge * f; pts.push([X + ux * d, (topY + botY) / 2, Z + uz * d]); rad.push([0.2 - 0.1 * f, (topY - botY) / 2]); }
              op.tube(pts, rad, BARK, { sky: 0.86, segs: far ? 4 : 6, cap0: 'none', cap1: 'round', shade: barkShade }); } } }
        op.curMat = 0; }
      // limbs, and the crown they carry: one wide flat mass of leaf at the end of each, one over the top. From below it is a roof
      const NL = giant ? 7 : big ? 5 : 4, l0 = hs(8) * TAU, tm = cr * 1.08, masses = [[topP[0], crownY + cr * 0.36, topP[2], tm]], limbs = [];
      for (let k = 0; k < NL; k++) { const a = l0 + k / NL * TAU + (hs(50 + k) - 0.5) * 0.5, ux = Math.cos(a), uz = Math.sin(a), u = 0.74 + 0.2 * hs(56 + k), s = trunkAt(u), rl = reach * (0.75 + hs(62 + k) * 0.4), e = [s[0] + ux * rl, s[1] + rl * 0.4 + 0.8, s[2] + uz * rl];
        const m = [s[0] + ux * rl * 0.5, s[1] + rl * 0.1, s[2] + uz * rl * 0.5]; limbs.push({ s, m, e, ux, uz });
        if (inC(m[0], m[2])) { op.curMat = 30; op.tube([s, m, e], [r0 * 0.44, r0 * 0.32, r0 * 0.15], BARK, { sky: 0.9, segs: far ? 4 : 6, cap0: 'none', cap1: 'none' }); op.curMat = 0; }
        masses.push([e[0], e[1] + cr * 0.12, e[2], cr * (0.84 + hs(68 + k) * 0.3)]); }
      const bloom = (giant || big) && hs(14) < 0.09 ? (hs(15) < 0.4 ? [0.95, 0.52, 0.72] : hs(15) < 0.75 ? [0.98, 0.8, 0.26] : [0.72, 0.5, 0.92]) : null; // now and then a tree is in flower over the whole of its crown
      op.curMat = 29;
      masses.forEach((M, i) => { const [mx, my, mz, r] = M, ry = r * 0.43; if (inC(mx, mz)) { const lt = 0.9 + ((i * 37) % 7) / 7 * 0.26, c = [LEAF[0] * lt * 1.1, LEAF[1] * lt * 1.1, LEAF[2] * lt];
          op.blob(mx - r, my - ry, mz - r, mx + r, my + ry, mz + r, 1, c, { sky: 1, n: far ? (giant || big ? 3 : 2) : r > 4.4 ? 4 : 3, under: LEAFU, split: -0.05, soft: 0.7 }); }
        const NT = far ? (bloom ? 1 : 0) : 2; for (let k = 0; k < NT; k++) { const a = hs(80 + i * 4 + k) * TAU, tr = r * (0.3 + hs(120 + i * 4 + k) * 0.14), tx = mx + Math.cos(a) * r * 0.7, tz = mz + Math.sin(a) * r * 0.7, ty = my + ry * (0.45 + 0.3 * hs(160 + i * 4 + k)); if (!inC(tx, tz)) continue;
          op.blob(tx - tr, ty - tr * 0.6, tz - tr, tx + tr, ty + tr * 0.6, tz + tr, 1, bloom || [LEAF[0] * 1.3, LEAF[1] * 1.24, LEAF[2] * 1.05], { sky: 1, n: 2, under: bloom ? [bloom[0] * 0.7, bloom[1] * 0.6, bloom[2] * 0.7] : LEAFU, split: -0.1, soft: 0.8 }); } });
      op.curMat = 0;
      if (far) return;
      // great single leaves hang from the edge of every mass
      op.curMat = 31;
      masses.forEach((M, i) => { const [mx, my, mz, r] = M; for (let k = 0; k < 4; k++) { const a = hs(200 + i * 4 + k) * TAU, ux = Math.cos(a), uz = Math.sin(a), bx = mx + ux * r * 0.9, bz = mz + uz * r * 0.9, by = my - r * 0.2; if (!inC(bx, bz)) continue;
          const Ln = 1.7 + hs(240 + i * 4 + k) * 1.2, wd = Ln * 0.27, c = (tt) => [bx + ux * Ln * tt * 0.7, by - tt * tt * Ln * 0.85 + tt * 0.2, bz + uz * Ln * tt * 0.7];
          op.ribbon([c(0), c(0.3), c(0.66), c(1)], [0.05, wd, wd * 0.85, 0.04], k % 2 ? BIGL : [BIGL[0] * 0.8, BIGL[1] * 0.86, BIGL[2] * 0.8], { sky: 1, droop: 0.25, tip: [BIGL[0] * 1.1, BIGL[1], BIGL[2] * 0.7], rib: RIB }); } });
      op.curMat = 0;
      // lianas: some hang straight from the limbs, some are slung in a long loop from one limb to the next
      const VINE = [0.2, 0.31, 0.13];
      if (giant || big) { const NV = giant ? 7 : 3; for (let k = 0; k < NV; k++) { const Lb = limbs[k % NL], f = 0.35 + hs(300 + k) * 0.6, vx = Lb.s[0] + (Lb.e[0] - Lb.s[0]) * f, vz = Lb.s[2] + (Lb.e[2] - Lb.s[2]) * f, top = Lb.s[1] + (Lb.e[1] - Lb.s[1]) * f; if (!inC(vx, vz)) continue;
          const len = Math.min(top - gy - 0.8, 5 + hs(320 + k) * (giant ? 15 : 8)), sw = (hs(330 + k) - 0.5) * 1.6;
          op.tube([[vx, top, vz], [vx + sw * 0.5, top - len * 0.4, vz - sw * 0.3], [vx + sw, top - len * 0.8, vz + sw * 0.4], [vx + sw * 0.8, top - len, vz + sw * 0.2]], [0.06, 0.055, 0.05, 0.035], VINE, { sky: 0.9, segs: 4, cap0: 'none', cap1: 'round' }); }
        for (let k = 0; k < (giant ? 3 : 1); k++) { const A = limbs[(k * 2) % NL], Bq = limbs[(k * 2 + 1) % NL], p0 = [A.s[0] + (A.e[0] - A.s[0]) * 0.8, A.s[1] + (A.e[1] - A.s[1]) * 0.8, A.s[2] + (A.e[2] - A.s[2]) * 0.8], p1 = [Bq.s[0] + (Bq.e[0] - Bq.s[0]) * 0.75, Bq.s[1] + (Bq.e[1] - Bq.s[1]) * 0.75, Bq.s[2] + (Bq.e[2] - Bq.s[2]) * 0.75]; if (!inC((p0[0] + p1[0]) / 2, (p0[2] + p1[2]) / 2)) continue;
          const sag = 2.5 + hs(340 + k) * (giant ? 5 : 2.5), pts = []; for (let i = 0; i <= 6; i++) { const tt = i / 6; pts.push([p0[0] + (p1[0] - p0[0]) * tt, p0[1] + (p1[1] - p0[1]) * tt - sag * 4 * tt * (1 - tt), p0[2] + (p1[2] - p0[2]) * tt]); }
          op.tube(pts, pts.map(() => 0.06), VINE, { sky: 0.9, segs: 4, cap0: 'none', cap1: 'none' }); } }
      // and in the forks of the limbs sit plants that never touch the ground: a rosette of stiff leaves, with a red heart
      if (giant || big) for (let k = 0; k < (giant ? 3 : 2); k++) { const Lb = limbs[(k * 3 + 1) % NL], f = 0.12 + hs(350 + k) * 0.3, ex = Lb.s[0] + (Lb.m[0] - Lb.s[0]) * f * 2, ey = Lb.s[1] + (Lb.m[1] - Lb.s[1]) * f * 2 + r0 * 0.4, ez = Lb.s[2] + (Lb.m[2] - Lb.s[2]) * f * 2; if (!inC(ex, ez)) continue;
        const rs = 0.75 + hs(360 + k) * 0.5, a0 = hs(370 + k) * TAU, hot = hs(380 + k) < 0.6; op.curMat = 31;
        for (let q = 0; q < 7; q++) { const a = a0 + q / 7 * TAU, ux = Math.cos(a), uz = Math.sin(a), c = (tt) => [ex + ux * rs * tt, ey + rs * (0.75 * tt - 0.62 * tt * tt), ez + uz * rs * tt];
          op.ribbon([c(0.05), c(0.5), c(1)], [0.11, 0.14, 0.02], hot && q % 2 ? [0.62, 0.3, 0.2] : [0.34 * gv, 0.62 * gv, 0.26 * gv], { sky: 0.95, droop: 0.2, tip: hot ? [0.9, 0.25, 0.15] : [0.5, 0.7, 0.3] }); }
        op.curMat = 0; if (hot) op.blob(ex - 0.13, ey + 0.05, ez - 0.13, ex + 0.13, ey + 0.5, ez + 0.13, 1, [0.95, 0.2, 0.14], { sky: 0.95, n: 2, under: [1.0, 0.7, 0.2], split: 0.2, soft: 0.6 }); }
    };
    if (atl) { const iA = op.ni; drawAtlantis(); /* v343: Atlantis stops you where it is drawn. The city is turned on a lathe and its blocks are a stand-in that only roughly follow it: a hall's wall, a roof, a kerb, a bench,
         a stall, a coral in its tub all stopped you somewhere other than where you saw them, or not at all. Everything drawn here that is a thing (not the light let into the stone, not the tiles and the bands of the floor,
         not falling water, not kelp) is said to the collision as its own triangles, one lot for each chunk; the blocks stay underneath for whoever still asks them (the people's paths, the light) */
      if (typeof Solids !== 'undefined' && Solids.addTris && op.ni > iA) { const P = op.pos, I = op.idx, M = op.mat, C = op.col, F = atl.y, out = new Float32Array((op.ni - iA) * 3), lim = F + 0.1; let n = 0;
        for (let t = iA; t < op.ni; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], m = M[a]; if (m === 18 || m === 26 || m === 27 || m === 31) continue; if (C[a * 4 + 3] === 255 && C[b * 4 + 3] === 255 && C[c * 4 + 3] === 255) continue;
          if (P[a * 3 + 1] < lim && P[b * 3 + 1] < lim && P[c * 3 + 1] < lim) continue; /* what lies in the floor or under the water: a rug, a basin, the bed of the canal */
          for (const v of [a, b, c]) { out[n++] = P[v * 3] - 8; out[n++] = P[v * 3 + 1] - F; out[n++] = P[v * 3 + 2] - 8; } }
        if (n) Solids.addTris(world, 'atl:' + chunk.cx + ',' + chunk.cz, ox + 8, F, oz + 8, out.subarray(0, n)); } }
    const iLost = op.ni; /* v343: the Lost World stops you where it is drawn. The wall of the caldera is drawn leaning in, a block or two in front of the blocks that stand for it, and a great tree's trunk is drawn far fatter than the column of blocks inside it:
       you walked into the rock face and into the bark until the blocks stopped you. The rock and the bark are said to the collision as drawn. The leaves, the crowns and the hanging creepers are not: they part round you, as he asked (9 Dec) */
    if (chunk.jtrees) for (const t of chunk.jtrees) drawJungle(t);
    if (world.lost && Math.hypot(((ox + 8 - world.lost.x) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2, ((oz + 8 - world.lost.z) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2) < world.lost.rim + 34) drawLost();
    solidMats('lostw:' + chunk.cx + ',' + chunk.cz, iLost, op.ni, [3, 30]);
    if (lostC) for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) { // on the still reaches of the rivers float round leaves as wide as a table, their rims turned up like trays, lying in drifts; here and there a flower on the water
      const wx = ox + lx, wz = oz + lz; if (U.hash3(wx, 61, wz, 977) > 0.012 + 0.13 * Math.pow(U.vnoise2(wx, wz, 9, WORLD_W, world.seed + 613), 2.4) || get(lx, LOST_WATER, lz) !== B.WATER || get(lx, LOST_WATER + 1, lz) !== B.AIR) continue;
      let open = true; for (let a = -1; a <= 1 && open; a++) for (let b = -1; b <= 1; b++) if (get(lx + a, LOST_WATER, lz + b) !== B.WATER) { open = false; break; } if (!open) continue;
      const R = 0.48 + U.hash3(wx, 62, wz, 977) * 0.5, px = lx + 0.5 + (U.hash3(wx, 63, wz, 977) - 0.5) * 0.5, pz = lz + 0.5 + (U.hash3(wx, 64, wz, 977) - 0.5) * 0.5, py = LOST_WATER + 0.965, a0 = U.hash3(wx, 65, wz, 977) * 6.283, N = lod ? 7 : 12, sk = skyAt(lx, LOST_WATER + 1, lz), gv = 0.88 + U.hash3(wx, 66, wz, 977) * 0.24;
      const c0 = op.nv; op.vert(px, py, pz, 0, 1, 0, 0.34 * gv, 0.64 * gv, 0.26 * gv, sk, false);
      for (let i = 0; i <= N; i++) { const a = a0 + 0.2 + i / N * 5.883, ca = Math.cos(a), sa = Math.sin(a); op.vert(px + ca * R, py, pz + sa * R, 0, 1, 0, 0.24 * gv, 0.52 * gv, 0.22 * gv, sk, false); op.vert(px + ca * R, py, pz + sa * R, ca * 0.8, 0.6, sa * 0.8, 0.3 * gv, 0.5 * gv, 0.22 * gv, sk, false); op.vert(px + ca * R * 1.05, py + 0.1, pz + sa * R * 1.05, ca * 0.8, 0.6, sa * 0.8, 0.56, 0.36, 0.3, sk, false); }
      for (let i = 0; i < N; i++) { const q = c0 + 1 + i * 3; op.tri(c0, q, q + 3); op.tri(q + 1, q + 2, q + 5); op.tri(q + 1, q + 5, q + 4); }
      if (!lod && U.hash3(wx, 67, wz, 977) < 0.2) { const fx = px + Math.cos(a0 + 3.3) * R * 0.5, fz = pz + Math.sin(a0 + 3.3) * R * 0.5, pink = U.hash3(wx, 68, wz, 977) < 0.5; // a flower: a cup of petals, a gold heart
        for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283, ux = Math.cos(a), uz = Math.sin(a), c = (tt) => [fx + ux * 0.3 * tt, py + 0.03 + 0.26 * (1.3 * tt - 0.8 * tt * tt), fz + uz * 0.3 * tt]; op.ribbon([c(0.05), c(0.55), c(1)], [0.06, 0.1, 0.01], pink ? [0.98, 0.72, 0.84] : [0.98, 0.97, 0.94], { sky: sk, droop: 0.3, tip: pink ? [0.95, 0.45, 0.68] : [1, 0.9, 0.95] }); }
        op.blob(fx - 0.08, py + 0.04, fz - 0.08, fx + 0.08, py + 0.2, fz + 0.08, 1, [1.0, 0.8, 0.2], { sky: sk, n: 2 }); } }
    const blocks = chunk.blocks; let skyHide = (typeof Sky !== 'undefined' && Sky.hideFor) ? Sky.hideFor(ox, oz) : null; /* and the other great works that are drawn whole over blocks you never see */ { const more = []; if (typeof Arena !== 'undefined' && Arena.hideFor) more.push(Arena.hideFor(ox, oz)); if (typeof Hub !== 'undefined' && Hub.hideFor) more.push(Hub.hideFor(ox, oz)); for (const f of more) if (f) { const prev = skyHide; skyHide = prev ? (x, y, z, id) => prev(x, y, z, id) || f(x, y, z, id) : f; } }
    const col0 = [0, 0, 0];
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const base = (lx * CH + lz) * WH;
      const tint = [chunk.tint[(lx * CH + lz) * 3], chunk.tint[(lx * CH + lz) * 3 + 1], chunk.tint[(lx * CH + lz) * 3 + 2]];
      for (let y = 0; y < WH; y++) {
        const id = blocks[base + y];
        if (id === B.AIR) continue;
        const info = BLOCKS[id];
        const wx = ox + lx, wz = oz + lz; if (skyHide && skyHide(wx, y, wz, id)) continue;
        const vr = SOIL.has(id) ? 0.98 + U.hash3(wx, y, wz, 5) * 0.03 : 0.92 + U.hash3(wx, y, wz, 5) * 0.12; // per-block variation (the ground keeps almost none: its shader paints it smoothly)
        if (id === B.STATUE) continue; // drawn as an entity
        if (id === B.ATLAN || id === B.AGLASS || id === B.ALIGHT || id === B.JLOG || id === B.BOOKS || id === B.MEGA || id === B.CACTUS) continue; // Atlantis is never blocks, nor is a trunk in the Lost World: drawn whole, above
        if ((id === B.SAIL || id === B.WEAVE || id === B.BEAM) && reefHere()) { let mine = null, skip = false; // part of a reef house or its sail: drawn whole, by the peak
          for (const t of reefTents()) { const ax = Math.abs(lx - t.x), az = Math.abs(lz - t.z);
            if (id === B.SAIL) { if (ax <= t.rr && az <= t.rr && y <= t.y && y >= t.y - t.rr) { skip = true; if (ax === 0 && az === 0 && y === t.y) mine = t; } }
            else if (!t.house) { if (id === B.BEAM && ax <= 2 && az <= 2 && y < t.y - t.rr && y >= t.y - t.rr - 3) skip = true; }
            else { const wy = t.y - t.rr - 3; if ((Math.abs(lx - t.x - t.dx) <= 3 && Math.abs(lz - t.z - t.dz) <= 3 && y >= wy && y <= wy + 2) || (id === B.BEAM && ax <= 2 && az <= 2 && y > t.y && y <= t.y + 3)) skip = true; } }
          if (mine) drawTent(mine); if (skip) continue; }
        if (id === B.PLANKS && y === SEA && reefHere() && !reefDecks().some((d) => Math.hypot(lx + 0.5 - d[0], lz + 0.5 - d[1]) < d[2] - 0.2)) { const sk = skyAt(lx, y + 1, lz), rope = [0.66, 0.54, 0.34]; // a walkway or the jetty: rope along every open edge, so no board ends in a bare square corner
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (get(lx + a, y, lz + b) === B.PLANKS) continue; const ex = lx + 0.5 + a * 0.5, ez = lz + 0.5 + b * 0.5; op.tube([[ex - b * 0.5, y + 0.92, ez - a * 0.5], [ex + b * 0.5, y + 0.92, ez + a * 0.5]], [0.11, 0.11], rope, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); } }
        if (id === B.FUSION && y === SEA + 1 && world.preset.water && get(lx, SEA, lz) === B.PLANKS && get(lx + 4, SEA, lz - 4) === B.PLANKS && get(lx + 5, SEA, lz - 5) !== B.PLANKS && get(lx - 4, SEA, lz + 4) === B.PLANKS) { const i0 = op.ni; deckApron(lx + 0.5, lz + 0.5, 6.65, skyAt(lx, y + 1, lz)); solidOp('deck:' + wx + ',' + wz, i0, op.ni, lx + 0.5, SEA, lz + 0.5, null, 0.07); } // the village's middle deck
        // a shop's marker block over its doorway: drawn as the wall it sits in, with a sign hanging out over the street in the marker's colour
        if (SIGNABLE.has(id) && y >= 2 && get(lx, y - 1, lz) === B.AIR && get(lx, y - 2, lz) === B.AIR) {
          const axis = (WALLY(get(lx + 1, y, lz)) && WALLY(get(lx - 1, y, lz))) ? 'x' : (WALLY(get(lx, y, lz + 1)) && WALLY(get(lx, y, lz - 1))) ? 'z' : null;
          if (axis) {
            const wb = axis === 'x' ? get(lx + 1, y, lz) : get(lx, y, lz + 1); const wi = BLOCKS[wb]; const sk = skyAt(lx, y + 1, lz);
            op.curMat = MAT_OF[wb] || 0; const wpal = world.preset.paletteRgb && world.preset.paletteRgb[wb]; if (wb !== B.WEAVE) op.box(lx, y, lz, lx + 1, y + 1, lz + 1, wpal ? wpal[1] : wi.side, sk, false); /* a reef house is a round basket: its sign hangs from the door arch, with no block of wall behind it */
            op.curMat = 0;
            const out = axis === 'x' ? [0, skyAt(lx, y, lz + 1) >= skyAt(lx, y, lz - 1) ? 1 : -1] : [skyAt(lx + 1, y, lz) >= skyAt(lx - 1, y, lz) ? 1 : -1, 0];
            const bx = lx + 0.5, bz = lz + 0.5, ox = out[0], oz = out[1]; const iron = [0.2, 0.2, 0.23], wood = [0.42, 0.29, 0.15], edge = [0.3, 0.2, 0.1];
            op.tube([[bx + ox * 0.5, y + 0.86, bz + oz * 0.5], [bx + ox * 0.98, y + 0.86, bz + oz * 0.98]], [0.03, 0.03], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'round' }); // the bracket
            op.tube([[bx + ox * 0.5, y + 0.62, bz + oz * 0.5], [bx + ox * 0.86, y + 0.84, bz + oz * 0.86]], [0.022, 0.022], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); // its stay
            const px = ox ? 0 : 0.34, pz = oz ? 0 : 0.34; const sx = bx + ox * 0.78, sz = bz + oz * 0.78; // the board hangs under the bracket's end
            for (const sgn of [-1, 1]) op.tube([[sx + px * sgn * 0.8, y + 0.85, sz + pz * sgn * 0.8], [sx + px * sgn * 0.8, y + 0.7, sz + pz * sgn * 0.8]], [0.012, 0.012], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); // chains
            op.blob(sx - px - ox * 0.03, y + 0.22, sz - pz - oz * 0.03, sx + px + ox * 0.03, y + 0.7, sz + pz + oz * 0.03, 0.15, wood, { sky: sk, n: 2, under: edge, split: 0.0, soft: 0.5 });
            const em = info.emissive; const ec = (world.preset.paletteRgb && world.preset.paletteRgb[id]) ? world.preset.paletteRgb[id][0] : info.top;
            for (const sgn of [-1, 1]) op.blob(sx - px * 0.5 + ox * sgn * 0.035 - (oz ? 0.14 : 0.0), y + 0.32, sz - pz * 0.5 + oz * sgn * 0.035 - (ox ? 0.14 : 0.0), sx + px * 0.5 + ox * sgn * 0.035 + (oz ? 0.14 : 0.0), y + 0.6, sz + pz * 0.5 + oz * sgn * 0.035 + (ox ? 0.14 : 0.0), 0.9, ec, { sky: sk, n: 2, emis: em }); // the emblem, both faces
            continue;
          }
        }
        if (ROOFB(id)) { // a roof block is a wedge that leans toward the ridge: the slope faces the sky, the ridge block is a peak, the ends show a sawn rafter
          const sk = skyAt(lx, y + 1, lz); const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; const CX = [0, 1, 1, 0], CZ = [0, 0, 1, 1];
          const pal = world.preset.paletteRgb && world.preset.paletteRgb[id]; const topC = pal ? pal[0] : info.top; const sailB = id === B.SAIL; const rafter = sailB ? info.side : [0.4, 0.27, 0.15], under = sailB ? [info.side[0] * 0.8, info.side[1] * 0.8, info.side[2] * 0.8] : [0.36, 0.25, 0.15];
          const ups = D4.filter(([a, b]) => ROOFB(get(lx + a, y + 1, lz + b))), dns = D4.filter(([a, b]) => ROOFB(get(lx + a, y - 1, lz + b)));
          let H = null, ridge = null;
          if (ups.length >= 1 && ups.length <= 2 && !(ups.length === 2 && ups[0][0] === -ups[1][0] && ups[0][1] === -ups[1][1])) { H = [0, 0, 0, 0]; for (const [a, b] of ups) for (let i = 0; i < 4; i++) H[i] += a > 0 ? CX[i] : a < 0 ? 1 - CX[i] : b > 0 ? CZ[i] : 1 - CZ[i]; H = H.map(v => Math.min(1, v)); }
          else if (ups.length === 0) {
            const diag = [[1, 1], [-1, 1], [1, -1], [-1, -1]].find(([a, b]) => ROOFB(get(lx + a, y + 1, lz + b)) && ROOFB(get(lx + a, y, lz)) && ROOFB(get(lx, y, lz + b)));
            if (diag) H = CX.map((cx, i) => Math.max(0, (diag[0] > 0 ? cx : 1 - cx) + (diag[1] > 0 ? CZ[i] : 1 - CZ[i]) - 1)); // a hip corner
            else if (dns.length === 4) ridge = 'apex'; // slopes fall away on every side: the point of a pyramid
            else if (dns.some(([a, b]) => dns.some(([c, d]) => a === -c && b === -d))) ridge = dns.find(([a]) => a !== 0) ? 'x' : 'z'; // slopes fall away to both sides
            else if (dns.length === 1) { const [a, b] = dns[0]; H = CX.map((cx, i) => a > 0 ? 1 - cx : a < 0 ? cx : b > 0 ? 1 - CZ[i] : CZ[i]); }
          }
          const P = (i, h) => [lx + CX[i], y + h, lz + CZ[i]];
          const face = (verts, col, mat, nrm) => { op.curMat = mat; const n = nrm || (() => { const [a, b, c] = verts; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l]; })(); op.quad(verts, [col, col, col, col], [sk, sk, sk, sk], false, [n, n, n, n]); };
          if (ridge === 'apex') { const t = [lx + 0.5, y + 0.6, lz + 0.5]; const c4 = [[lx, y, lz], [lx + 1, y, lz], [lx + 1, y, lz + 1], [lx, y, lz + 1]]; for (let i = 0; i < 4; i++) { const a = c4[i], b = c4[(i + 1) % 4]; face([a, b, t, t], topC, MAT_OF[id], null); } continue; }
          if (ridge) { // a peak along the ridge axis, half a block high, the two slopes meeting on it
            const a0 = ridge === 'x' ? [lx + 0.5, y + 0.5, lz] : [lx, y + 0.5, lz + 0.5], a1 = ridge === 'x' ? [lx + 0.5, y + 0.5, lz + 1] : [lx + 1, y + 0.5, lz + 0.5];
            if (ridge === 'x') { face([[lx, y, lz], [lx, y, lz + 1], a1, a0], topC, MAT_OF[id], [-0.707, 0.707, 0]); face([[lx + 1, y, lz + 1], [lx + 1, y, lz], a0, a1], topC, MAT_OF[id], [0.707, 0.707, 0]); if (!ROOFB(get(lx, y, lz - 1))) face([[lx, y, lz], a0, a0, [lx + 1, y, lz]], rafter, 6, [0, 0, -1]); if (!ROOFB(get(lx, y, lz + 1))) face([[lx + 1, y, lz + 1], a1, a1, [lx, y, lz + 1]], rafter, 6, [0, 0, 1]); }
            else { face([[lx, y, lz], a0, a1, [lx + 1, y, lz]], topC, MAT_OF[id], [0, 0.707, -0.707]); face([[lx + 1, y, lz + 1], a1, a0, [lx, y, lz + 1]], topC, MAT_OF[id], [0, 0.707, 0.707]); if (!ROOFB(get(lx - 1, y, lz))) face([[lx, y, lz + 1], a0, a0, [lx, y, lz]], rafter, 6, [-1, 0, 0]); if (!ROOFB(get(lx + 1, y, lz))) face([[lx + 1, y, lz], a1, a1, [lx + 1, y, lz + 1]], rafter, 6, [1, 0, 0]); }
            if (id === B.THATCH) { const hr = U.hash3(wx, y, wz, 211); const rc = [topC[0] * (0.8 + hr * 0.12), topC[1] * (0.76 + hr * 0.12), topC[2] * 0.7]; op.curMat = 12; op.tube(ridge === 'x' ? [[lx + 0.5, y + 0.46, lz - 0.02], [lx + 0.5, y + 0.46, lz + 1.02]] : [[lx - 0.02, y + 0.46, lz + 0.5], [lx + 1.02, y + 0.46, lz + 0.5]], [0.17 + hr * 0.04, 0.17 + (1 - hr) * 0.04], rc, { sky: sk, segs: 7, cap0: 'round', cap1: 'round' }); op.curMat = 0; } // a thick roll of straw pegged along the ridge
            if (!isOpaque(get(lx, y - 1, lz))) face([[lx, y, lz], [lx + 1, y, lz], [lx + 1, y, lz + 1], [lx, y, lz + 1]], under, 6, [0, -1, 0]);
            continue;
          }
          if (!H) H = [1, 1, 1, 1]; // a lone roof block: a flat cap
          const flat = H.every(h => h === H[0]);
          // the slope: one quad through the four corner heights
          { const v = [P(0, H[0]), P(3, H[3]), P(2, H[2]), P(1, H[1])]; let nx = 0, ny = 0, nz = 0; for (let i = 0; i < 4; i++) { const a = v[i], b = v[(i + 1) % 4]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(nx, ny, nz) || 1; face(v, topC, MAT_OF[id], [nx / l, ny / l, nz / l]); }
          // the sides: trapezoids where the surface is above the block floor, skipped against a neighbour that covers them
          const sides = [[1, 0, [1, 2]], [-1, 0, [3, 0]], [0, 1, [2, 3]], [0, -1, [0, 1]]];
          for (const [a, b, [i, j]] of sides) {
            if (H[i] <= 0 && H[j] <= 0) continue; const nb = get(lx + a, y, lz + b); if (isOpaque(nb) || (ROOFB(nb) && !flat)) continue;
            face([P(i, 0), P(j, 0), P(j, H[j]), P(i, H[i])], H[i] >= 0.999 && H[j] >= 0.999 ? under : rafter, 6, [a, 0, b]);
          }
          if (ups.length === 1 && !sailB) { // nothing laid by hand ends in a ruled line: the bottom row of tiles hangs past the eave at uneven lengths, thatch spills over thick and shaggy, and both lap out over the gable
            const [ua, ub] = ups[0]; const dn = [-ua, -ub], ac = [-ub, ua]; const thatch = id === B.THATCH; const cxm = lx + 0.5, czm = lz + 0.5; const hq = (k) => U.hash3(wx * 7 + k, y, wz * 5 + k, 210);
            const shadeC = (k) => { const m = 0.84 + hq(k + 40) * 0.3; return [topC[0] * m, topC[1] * m, topC[2] * m]; };
            const dbl = (v, c) => { face(v, c, MAT_OF[id], null); const ex = v[1][0] - v[0][0], ey = v[1][1] - v[0][1], ez = v[1][2] - v[0][2], fx = v[2][0] - v[0][0], fy = v[2][1] - v[0][1], fz = v[2][2] - v[0][2]; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const nl = (Math.hypot(nx, ny, nz) || 1) / 0.02; nx /= nl; ny /= nl; nz /= nl; const bk = (q) => [[q[0] - nx, q[1] - ny, q[2] - nz], [q[0] + nx, q[1] + ny, q[2] + nz]]; /* the dark underside used to lie in exactly the same plane as the straw on top, and with both sides of everything drawn the two fought for every pixel: the eaves flickered dark and yellow as you walked. It now hangs a finger's width behind, whichever way that is */
              const B0 = [v[3], v[2], v[1], v[0]].map(q => bk(q)[0]), B1 = [v[3], v[2], v[1], v[0]].map(q => bk(q)[1]), cb = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]; face(B0, cb, 6, null); };
            if (!ROOFB(get(lx + dn[0], y - 1, lz + dn[1])) && !ROOFB(get(lx + dn[0], y, lz + dn[1]))) { const n = thatch ? 5 : 4; const ox = cxm + dn[0] * 0.5, oz = czm + dn[1] * 0.5;
              for (let k = 0; k < n; k++) { const u0 = k / n - 0.5, u1 = (k + 1) / n - 0.5; const L = thatch ? 0.2 + hq(k) * 0.26 : (hq(k) < 0.14 ? 0.3 : 0.07 + hq(k) * 0.13); const dr = thatch ? 0.95 : 0.85; const lift = thatch ? 0.05 : 0.02 + hq(k + 9) * 0.03; const c = shadeC(k);
                const p0 = [ox + ac[0] * u0 - dn[0] * 0.12, y + 0.12 + lift, oz + ac[1] * u0 - dn[1] * 0.12], p1 = [ox + ac[0] * u1 - dn[0] * 0.12, y + 0.12 + lift, oz + ac[1] * u1 - dn[1] * 0.12];
                const q0 = [ox + ac[0] * u0 + dn[0] * L, y - L * dr + lift, oz + ac[1] * u0 + dn[1] * L], q1 = [ox + ac[0] * u1 + dn[0] * L, y - L * dr + lift, oz + ac[1] * u1 + dn[1] * L];
                dbl([p0, p1, q1, q0], c);
                if (thatch) { const t = 0.16; dbl([q0, q1, [q1[0] - dn[0] * 0.05, q1[1] - t, q1[2] - dn[1] * 0.05], [q0[0] - dn[0] * 0.05, q0[1] - t, q0[2] - dn[1] * 0.05]], [c[0] * 0.7, c[1] * 0.66, c[2] * 0.56]); } } }
            for (const sg of [1, -1]) { const nb = get(lx + ac[0] * sg, y, lz + ac[1] * sg); if (ROOFB(nb) || isOpaque(nb)) continue; // the verge: the roof laps out over the gable, more here, less there
              for (let k = 0; k < 2; k++) { const t0 = k / 2, t1 = (k + 1) / 2; const w = thatch ? 0.1 + hq(k + 20 + sg) * 0.14 : 0.03 + hq(k + 20 + sg) * 0.09; const S = (t) => [cxm + ua * (0.5 - t) + ac[0] * sg * 0.5, y + 1 - t + (thatch ? 0.04 : 0.02), czm + ub * (0.5 - t) + ac[1] * sg * 0.5];
                const a0 = S(t0), a1 = S(t1); const b0 = [a0[0] + ac[0] * sg * w, a0[1] - 0.03, a0[2] + ac[1] * sg * w], b1 = [a1[0] + ac[0] * sg * w, a1[1] - 0.03, a1[2] + ac[1] * sg * w];
                dbl(sg > 0 ? [a0, a1, b1, b0] : [a1, a0, b0, b1], shadeC(k + 30)); } }
          }
          if (!isOpaque(get(lx, y - 1, lz))) face([[lx, y, lz], [lx + 1, y, lz], [lx + 1, y, lz + 1], [lx, y, lz + 1]], under, 6, [0, -1, 0]);
          continue;
        }
        if (id === B.BASIN || id === B.HIDE) continue; // drawn by its fountain or tipi
        const chestTent = id === B.CHEST && ((get(lx + 1, y, lz) === B.HIDE ? 1 : 0) + (get(lx - 1, y, lz) === B.HIDE ? 1 : 0) + (get(lx, y, lz + 1) === B.HIDE ? 1 : 0) + (get(lx, y, lz - 1) === B.HIDE ? 1 : 0)) >= 3; /* v351: the cloth tent and the weapon tent. Their chest stands where the block that draws a tipi would be, so no tent was drawn: a chest in the open inside walls nobody could see. A chest ringed by hide is the middle of a tipi, and is drawn as one, with the chest inside */
        if (id === B.TIPI || id === B.LODGE || chestTent) { // a tipi: a cone of painted hide round a ring of poles that cross above the smoke hole, the door flap toward the fire
          const big = id === B.LODGE; const sk = skyAt(lx, y + 2, lz); const cx = lx + 0.5, cz = lz + 0.5; const R0 = big ? 2.55 : 1.62, Hh = big ? 5.2 : 3.7;
          let door = null; const ringR = big ? 2 : 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (get(lx + a * ringR, y, lz + b * ringR) !== B.HIDE) { door = Math.atan2(b, a); break; } if (door == null) door = 0.4;
          const h0 = U.hash3(wx, y, wz, 170), h1 = U.hash3(wx, y, wz, 171); const hide = [0.88, 0.74, 0.52], paint = [[0.72, 0.2, 0.16], [0.16, 0.14, 0.12], [0.2, 0.36, 0.62], [0.9, 0.78, 0.3]][Math.floor(h0 * 4)], paint2 = h1 < 0.5 ? [0.16, 0.14, 0.12] : [0.72, 0.2, 0.16];
          const N = 14;
          const cpath = [], crad = []; for (let i = 0; i <= 10; i++) { const t = i / 10; cpath.push([cx, y - 0.05 + (Hh + 0.05) * t, cz]); crad.push(R0 + (0.3 - R0) * (t * 0.92 + t * t * 0.08)); } // the cone, in rings so the paint can follow it
          op.tube(cpath, crad, hide, { sky: sk, segs: N, cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz, t) => {
            const ang = Math.atan2(p[2] - cz, p[0] - cx); let da = Math.abs(ang - door); if (da > Math.PI) da = 2 * Math.PI - da;
            if (t < 0.4 && da < 0.3 * (1 - t / 0.4) + 0.06) return [0.12, 0.09, 0.06]; // the doorway, a dark triangle
            const seg = Math.floor((ang / 6.2832 + 1) * N * 2) % 2; const band = (t > 0.1 && t < 0.2) ? paint : (t > 0.26 && t < 0.3 && seg) ? paint2 : (t > 0.78) ? [0.3, 0.26, 0.22] : null; // a painted band low down, a zigzag over it, smoke-darkened top
            const weather = 0.92 + U.hash3(Math.floor(ang * 5), Math.floor(t * 9), wx + wz, 3) * 0.14; const c = band || hide; return [c[0] * weather, c[1] * weather, c[2] * weather]; } });
          for (let k = 0; k < (big ? 9 : 7); k++) { const a = k / (big ? 9 : 7) * 6.2832 + h1; const bx = cx + Math.cos(a) * R0 * 0.98, bz = cz + Math.sin(a) * R0 * 0.98; const tx = cx - Math.cos(a) * 0.32, tz = cz - Math.sin(a) * 0.32; // poles lean in and cross past the apex
            op.tube([[bx, y - 0.1, bz], [tx, y + Hh + 0.9 + U.hash3(k, wx, wz, 4) * 0.35, tz]], [0.05, 0.035], [0.46, 0.34, 0.2], { sky: sk, segs: 4, cap0: 'none', cap1: 'round' }); }
          { const a = door + Math.PI; const fx = Math.cos(a), fz = Math.sin(a); const ax = cx + fx * 0.2, az = cz + fz * 0.2; // the smoke flaps, two ears at the top, turned from the door
            for (const sgn of [-1, 1]) op.plate([[ax - fz * sgn * 0.1, y + Hh - 0.1, az + fx * sgn * 0.1], [ax - fz * sgn * 0.75 + fx * 0.2, y + Hh + 0.55, az + fx * sgn * 0.75 + fz * 0.2], [ax - fz * sgn * 0.35 + fx * 0.3, y + Hh - 0.45, az + fx * sgn * 0.35 + fz * 0.3]], 0.02, hide, { sky: sk, edge: [0.6, 0.48, 0.32] }); }
          if (chestTent) { /* something is kept in this one: two spears crossed over its doorway, a red tuft under each head. Without it the cloth tent and the weapon tent were two tipis among ten */
            for (const sgn of [-1, 1]) { const a0 = door + sgn * 0.55, a1 = door - sgn * 0.3, b0 = [cx + Math.cos(a0) * (R0 + 0.14), y - 0.05, cz + Math.sin(a0) * (R0 + 0.14)], b1 = [cx + Math.cos(a1) * 0.95, y + 2.45, cz + Math.sin(a1) * 0.95], ux = b1[0] - b0[0], uy = b1[1] - b0[1], uz = b1[2] - b0[2], ul = Math.hypot(ux, uy, uz) || 1, tip = [b1[0] + ux / ul * 0.42, b1[1] + uy / ul * 0.42, b1[2] + uz / ul * 0.42];
              op.tube([b0, b1], [0.045, 0.04], [0.46, 0.34, 0.2], { sky: sk, segs: 5, cap0: 'flat', cap1: 'none' }); op.tube([b1, [(b1[0] + tip[0]) / 2, (b1[1] + tip[1]) / 2, (b1[2] + tip[2]) / 2], tip], [0.05, 0.085, 0.006], [0.74, 0.75, 0.8], { sky: sk, segs: 4, cap0: 'flat', cap1: 'none' }); op.ball(b1[0] - ux / ul * 0.12, b1[1] - uy / ul * 0.12, b1[2] - uz / ul * 0.12, 0.1, [0.78, 0.2, 0.16], { sky: sk, n: 2 }); } }
          if (!chestTent) continue;
        }
        if (id === B.TRACK) { // the railway out in the country: it lies on the land and runs through this column as a curve, from the neighbour it came from to the one it goes on to
          const isT = (b) => b === B.TRACK || b === B.RAIL, nb = [];
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { for (const dy of [0, 1, -1, 2, -2]) if (isT(get(lx + a, y + dy, lz + b))) { nb.push([a, b]); break; } if (nb.length === 2) break; }
          const c00 = CHt(lx, lz), c10 = CHt(lx + 1, lz), c01 = CHt(lx, lz + 1), c11 = CHt(lx + 1, lz + 1), ok = ST(lx, lz) === y - 1 && c00 >= 0 && c10 >= 0 && c01 >= 0 && c11 >= 0;
          const hAt = (u, v) => ok ? (c00 * (1 - u) + c10 * u) * (1 - v) + (c01 * (1 - u) + c11 * u) * v : y, P = (a, b) => { const u = 0.5 + a * 0.5, v = 0.5 + b * 0.5; return [lx + u, hAt(u, v), lz + v]; };
          /* the line is drawn through the columns as one smooth run, not from the middle of each to the middle of the next: every column's point is the average of itself and the two it joins, so a line that climbs one in two no longer kinks at every step */
          const TA = (x, z) => !!(world.trackAt && world.trackAt(x, z)), other = (x, z, fx, fz) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (x + a === fx && z + b === fz) continue; if (TA(x + a, z + b)) return [a, b]; } return null; };
          const S = (a0, b0, a1, b1) => [(a0 + (a1 == null ? -a0 : a1)) / 3, (b0 + (b1 == null ? -b0 : b1)) / 3]; /* a column's smoothed point, as an offset from its own middle, given the offsets of its two neighbours */
          const wx0 = ox + lx, wz0 = oz + lz, Q = (a, b) => { const u = Math.min(1, Math.max(0, 0.5 + a)), v = Math.min(1, Math.max(0, 0.5 + b)); return [lx + 0.5 + a, hAt(u, v), lz + 0.5 + b]; };
          let ends, mid;
          if (nb.length === 2) { const sc = S(nb[0][0], nb[0][1], nb[1][0], nb[1][1]); mid = Q(sc[0], sc[1]); ends = nb.map(([a, b]) => { const o2 = other(wx0 + a, wz0 + b, wx0, wz0), sn = S(-a, -b, o2 ? o2[0] : null, o2 ? o2[1] : null); return Q((sc[0] + a + sn[0]) / 2, (sc[1] + b + sn[1]) / 2); }); }
          else { ends = nb.length === 1 ? [P(nb[0][0], nb[0][1]), P(-nb[0][0], -nb[0][1])] : [P(-1, 0), P(1, 0)]; mid = P(0, 0); }
          const sk = skyAt(lx, y, lz);
          for (const [A, Bp] of [[ends[0], mid], [mid, ends[1]]]) { const dx = Bp[0] - A[0], dz = Bp[2] - A[2], L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
            const wr_ = world.preset.id; /* the line is what suits its world: iron on Earth, rusted scrap on Halo, and on the Moon one bright beam held off the dust on stubs, for a thing that floats */
            if (wr_ === 'moon') { op.tube([[A[0], A[1] + 0.3, A[2]], [Bp[0], Bp[1] + 0.3, Bp[2]]], [0.08, 0.08], [0.5, 0.98, 1.0], { sky: 1, segs: 5, cap0: 'none', cap1: 'none', emis: true }); const mx = A[0] + dx * 0.5, my = A[1] + (Bp[1] - A[1]) * 0.5, mz = A[2] + dz * 0.5; op.tube([[mx, my - 0.05, mz], [mx, my + 0.26, mz]], [0.16, 0.1], [0.2, 0.22, 0.28], { sky: sk, segs: 5, cap0: 'flat', cap1: 'flat' }); continue; }
            if (wr_ === 'halo') { /* v353: Halo has NO TRACK (Dude, 25 Dec: "it shouldn't have a train track, of course"). The worm that carries the Rig swims in the sand, and where she always goes she leaves a furrow as wide as herself.
                 All that is drawn of it is the sand she has thrown up either side, in heaps, no two alike: nothing laid, nothing straight, nothing a wheel could use */
              const bank = [0.93, 0.81, 0.54], mx = A[0] + dx * 0.5, my = A[1] + (Bp[1] - A[1]) * 0.5, mz = A[2] + dz * 0.5, hk = Math.round(mx * 3) * 7 + Math.round(mz * 3) * 13;
              for (const sd of [-1, 1]) { const h1 = U.hash3(hk, sd + 3, 1, 941), h2 = U.hash3(hk, sd + 3, 2, 942), h3 = U.hash3(hk, sd + 3, 3, 943); if (h3 < 0.2) continue; const off = sd * (1.18 + h1 * 0.3), cx = mx + px * off + (dx / L) * (h2 - 0.5) * 0.3, cz = mz + pz * off + (dz / L) * (h2 - 0.5) * 0.3, r = 0.26 + h1 * 0.2, hh = 0.1 + h2 * 0.11; op.blob(cx - r, my - hh, cz - r, cx + r, my + hh, cz + r, 1, bank, { sky: sk, n: 2 }); }
              continue; }
            for (const sd of [-0.36, 0.36]) op.tube([[A[0] + px * sd, A[1] + 0.13, A[2] + pz * sd], [Bp[0] + px * sd, Bp[1] + 0.13, Bp[2] + pz * sd]], [0.045, 0.045], wr_ === 'halo' ? [0.46, 0.25, 0.15] : [0.42, 0.42, 0.46], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' });
            for (const t of [0.25, 0.75]) { const mx = A[0] + dx * t, my = A[1] + (Bp[1] - A[1]) * t + 0.05, mz = A[2] + dz * t; op.tube([[mx - px * 0.58, my, mz - pz * 0.58], [mx + px * 0.58, my, mz + pz * 0.58]], [0.085, 0.085], wr_ === 'halo' ? [0.3, 0.3, 0.33] : [0.36, 0.25, 0.15], { sky: sk, segs: 4, cap0: 'flat', cap1: 'flat' }); } }
          continue;
        }
        if (id === B.RAIL) { // mine rails: two iron rails on plank sleepers, running the way the line goes
          const sk = skyAt(lx, y + 1, lz); const wr_ = world.preset.id, iron = wr_ === 'halo' ? [0.46, 0.25, 0.15] : [0.42, 0.42, 0.46], sleeper = wr_ === 'halo' ? [0.3, 0.3, 0.33] : [0.4, 0.28, 0.14]; const gy = gnd(lx, y, lz);
          const alongX = get(lx + 1, y, lz) === B.RAIL || get(lx - 1, y, lz) === B.RAIL || get(lx + 1, y, lz) === B.CART || get(lx - 1, y, lz) === B.CART;
          if (wr_ === 'moon') { const dk = !!(world.railDark && world.railDark(wx, wz)), bc = dk ? [0.13, 0.17, 0.22] : [0.5, 0.98, 1.0]; /* v356: the beam of a dock that is not open yet is dark glass: it lights when the mirrors have walked the light to it */ if (alongX) { op.box(lx, gy + 0.24, lz + 0.42, lx + 1, gy + 0.38, lz + 0.58, bc, dk ? sk : 1, !dk); op.box(lx + 0.4, gy, lz + 0.36, lx + 0.6, gy + 0.24, lz + 0.64, [0.2, 0.22, 0.28], sk, false); } else { op.box(lx + 0.42, gy + 0.24, lz, lx + 0.58, gy + 0.38, lz + 1, bc, dk ? sk : 1, !dk); op.box(lx + 0.36, gy, lz + 0.4, lx + 0.64, gy + 0.24, lz + 0.6, [0.2, 0.22, 0.28], sk, false); } continue; }
          if (wr_ === 'halo' && !(ST(lx, lz) > y + 6)) { /* v353: no track in a Halo yard either: heaps of thrown sand along both sides of where the worm lies (a mine's rails, deep under the land, stay rails) */
            const bank = [0.93, 0.81, 0.54];
            for (const sd of [-1, 1]) for (const t of [0.25, 0.75]) { const h1 = U.hash3(wx, sd + 3 + t * 8, wz, 941), h2 = U.hash3(wx, sd + 3 + t * 8, wz, 942), h3 = U.hash3(wx, sd + 3 + t * 8, wz, 943); if (h3 < 0.2) continue; const al = t + (h2 - 0.5) * 0.3, pp = sd * (1.18 + h1 * 0.3), cx = alongX ? lx + al : lx + 0.5 + pp, cz = alongX ? lz + 0.5 + pp : lz + al, r = 0.26 + h1 * 0.2, hh = 0.1 + h2 * 0.11; op.blob(cx - r, gy - hh, cz - r, cx + r, gy + hh, cz + r, 1, bank, { sky: sk, n: 2 }); }
            continue; }
          for (const t of [0.2, 0.55, 0.9]) { if (alongX) op.box(lx + t - 0.09, gy, lz - 0.06, lx + t + 0.09, gy + 0.07, lz + 1.06, sleeper, sk, false); else op.box(lx - 0.06, gy, lz + t - 0.09, lx + 1.06, gy + 0.07, lz + t + 0.09, sleeper, sk, false); }
          for (const r of [0.14, 0.86]) { if (alongX) op.box(lx, gy + 0.06, lz + r - 0.04, lx + 1, gy + 0.16, lz + r + 0.04, iron, sk, false); else op.box(lx + r - 0.04, gy + 0.06, lz, lx + r + 0.04, gy + 0.16, lz + 1, iron, sk, false); } /* v336: the gauge is as wide as the bigger train's wheels */
          continue;
        }
        if (id === B.CART) { // a mine cart left on the rails: an iron tub on four wheels, a few rocks in it
          const sk = skyAt(lx, y + 1, lz); const iron = [0.36, 0.37, 0.42], dark = [0.2, 0.2, 0.24]; const gy = gnd(lx, y, lz);
          const alongX = get(lx + 1, y, lz) === B.RAIL || get(lx - 1, y, lz) === B.RAIL; const cx = lx + 0.5, cz = lz + 0.5;
          op.push(); if (!alongX) op.rotate(0, Math.PI / 2, 0, [cx, gy, cz]);
          op.blob(cx - 0.46, gy + 0.22, cz - 0.34, cx + 0.46, gy + 0.72, cz + 0.34, 0.12, iron, { sky: sk, n: 2, tap: [0.8, 1] });
          op.box(cx - 0.42, gy + 0.68, cz - 0.3, cx + 0.42, gy + 0.72, cz + 0.3, dark, sk, false);
          for (const ex of [-0.28, 0.28]) for (const ez of [-0.36, 0.36]) op.tube([[cx + ex, gy + 0.14, cz + ez - 0.02 * Math.sign(ez)], [cx + ex, gy + 0.14, cz + ez + 0.04 * Math.sign(ez)]], [0.14, 0.14], dark, { sky: sk, segs: 8, cap0: 'flat', cap1: 'flat' });
          for (let k = 0; k < 4; k++) { const hx = U.hash3(wx, y, wz, 180 + k), hz = U.hash3(wx, y, wz, 184 + k); op.blob(cx - 0.3 + hx * 0.5, gy + 0.6, cz - 0.2 + hz * 0.3, cx - 0.14 + hx * 0.5, gy + 0.82, cz - 0.04 + hz * 0.3, 0.7, [0.5, 0.5, 0.54], { sky: sk, n: 1 }); }
          op.pop();
          continue;
        }
        if (id === B.FENCE) { // a rail fence: a post, and two rails to each neighbouring fence or wall
          const sk = skyAt(lx, y + 1, lz); const wood = [0.5, 0.36, 0.2], rail = [0.56, 0.42, 0.24]; const gy = gnd(lx, y, lz);
          /* v344 (the flicker scan): a railing two fences high is two posts, and each ran a hand past its own block, the lower one up and the upper one down, so for that hand's height two posts of one wood shared a place under two lights. Where a fence stands on a fence the posts now meet at the joint, and only the top one wears the cap */
          { const fB = get(lx, y - 1, lz) === B.FENCE, fA = get(lx, y + 1, lz) === B.FENCE; op.box(lx + 0.4, fB ? y : gy - 0.1, lz + 0.4, lx + 0.6, fA ? y + 1 : gy + 1.05, lz + 0.6, wood, sk, false); if (!fA) op.blob(lx + 0.38, gy + 1.05, lz + 0.38, lx + 0.62, gy + 1.19, lz + 0.62, 0.4, wood, { sky: sk, n: 1 }); /* the cap sits ON the post's top now: it began a finger below it, and its sides and the post's shared that finger's height */ }
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nb = get(lx + a, y, lz + b); if (!(nb === B.FENCE || isOpaque(nb))) continue;
            for (const ry of [0.38, 0.8]) { if (a) op.box(lx + 0.5 + Math.min(0, a * 0.5), gy + ry, lz + 0.44, lx + 0.5 + Math.max(0, a * 0.5), gy + ry + 0.1, lz + 0.56, rail, sk, false); else op.box(lx + 0.44, gy + ry, lz + 0.5 + Math.min(0, b * 0.5), lx + 0.56, gy + ry + 0.1, lz + 0.5 + Math.max(0, b * 0.5), rail, sk, false); } }
          continue;
        }
        if (id === B.TOTEM) { // a carved pole: stacked faces in paint, a pair of wings near the top, feathers
          const sk = skyAt(lx, y + 2, lz); const cx = lx + 0.5, cz = lz + 0.5; const wood = [0.48, 0.33, 0.18]; const h0 = U.hash3(wx, y, wz, 172);
          const pal = [[0.72, 0.2, 0.16], [0.16, 0.14, 0.12], [0.2, 0.36, 0.62], [0.9, 0.78, 0.3], [0.92, 0.9, 0.84]];
          op.tube([[cx, y - 0.1, cz], [cx, y + 2.6, cz]], [0.3, 0.26], wood, { sky: sk, segs: 10, cap0: 'none', cap1: 'flat', shade: (p, nx, ny, nz, t) => { const band = Math.floor(t * 7); const c = (band % 2) ? pal[(Math.floor(h0 * 5) + band) % 5] : wood; const k = 0.9 + U.hash3(band, Math.floor(Math.atan2(nz, nx) * 2), wx, 6) * 0.2; return [c[0] * k, c[1] * k, c[2] * k]; } });
          let fd = [0, 1]; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { if (skyAt(lx + a, y + 1, lz + b) > 0.9 && !isOpaque(get(lx + a, y, lz + b))) { fd = [a, b]; break; } }
          for (let f = 0; f < 3; f++) { const fy = y + 0.5 + f * 0.75; const fx = cx + fd[0] * 0.26, fz = cz + fd[1] * 0.26; const px = fd[1], pz = fd[0]; // faces turned to the open side: a brow, two eyes, a beak
            op.blob(fx - px * 0.2 - fd[0] * 0.05, fy + 0.3, fz - pz * 0.2 - fd[1] * 0.05, fx + px * 0.2 + fd[0] * 0.08, fy + 0.4, fz + pz * 0.2 + fd[1] * 0.08, 0.5, pal[(f + 1) % 5], { sky: sk, n: 1 });
            for (const sgn of [-1, 1]) op.ball(fx + px * sgn * 0.12, fy + 0.18, fz + pz * sgn * 0.12, 0.06, [0.95, 0.93, 0.88], { sky: sk, n: 1 });
            op.tube([[fx, fy + 0.05, fz], [fx + fd[0] * 0.2, fy - 0.08, fz + fd[1] * 0.2]], [0.08, 0.02], pal[(f + 3) % 5], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); }
          for (const sgn of [-1, 1]) { const px = fd[1] * sgn, pz = fd[0] * sgn; op.plate([[cx + px * 0.25, y + 2.1, cz + pz * 0.25], [cx + px * 1.0, y + 2.55, cz + pz * 1.0], [cx + px * 0.95, y + 2.2, cz + pz * 0.95], [cx + px * 0.3, y + 1.85, cz + pz * 0.3]], 0.04, pal[2], { sky: sk, edge: [0.16, 0.14, 0.12] }); } // the wings
          continue;
        }
        if (id === B.FIREPIT) { // the Indians' fire: a ring of stones, logs, orange flames and embers
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz);
          for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.2; const r = 0.46; const st = 0.1 + U.hash3(wx, y, wz, 30 + k) * 0.06; op.blob(lx + 0.5 + Math.cos(a) * r - st, gy - 0.02, lz + 0.5 + Math.sin(a) * r - st, lx + 0.5 + Math.cos(a) * r + st, gy + st * 1.5, lz + 0.5 + Math.sin(a) * r + st, 0.6, [0.42, 0.4, 0.42], { sky: sk, n: 2 }); }
          for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + 0.5; op.tube([[lx + 0.5 + Math.cos(a) * 0.36, gy + 0.08, lz + 0.5 + Math.sin(a) * 0.36], [lx + 0.5 - Math.cos(a) * 0.1, gy + 0.3, lz + 0.5 - Math.sin(a) * 0.1]], [0.07, 0.05], [0.25, 0.16, 0.08], { sky: sk, segs: 5, cap0: 'flat', cap1: 'round' }); }
          op.blob(lx + 0.3, gy + 0.05, lz + 0.3, lx + 0.7, gy + 0.3, lz + 0.7, 0.9, [1.0, 0.45, 0.1], { emis: true, n: 2 }); // the embers
          op.blob(lx + 0.3, gy + 0.2, lz + 0.3, lx + 0.7, gy + 0.95, lz + 0.7, 1, [1.0, 0.6, 0.15], { emis: true, n: 3, tap: [1, 0.2] });
          op.blob(lx + 0.4, gy + 0.3, lz + 0.4, lx + 0.6, gy + 1.15, lz + 0.6, 1, [1.0, 0.9, 0.5], { emis: true, n: 2, tap: [1, 0.15] });
          continue;
        }
        if (id === B.FOUNTAIN) { // a city fountain: a round basin of dressed stone, water in it, a column with an upper bowl, a jet, and the water falling back
          /* v344 (Dude: "Moon: glow, nothing Earth-like"): a Moon city's square had Earth's fountain in it, pale dressed stone with water jumping in the vacuum. On the Moon it is a fountain of LIGHT: the same basin, column and bowl in basalt,
             and what rises from the spout and spills from the bowl is moonglow, into a pool of light. No water is drawn there at all */
          /* v350 (Dude: "nor on Halo, there should be its own equivalent"): a Halo city's square had Earth's fountain too, pale stone and jumping water on a world with no water and no air. On Halo it is a SANDFALL:
             the kerb and basin in the town's dressed sandstone, the column and bowl in rusted iron, a ring shard held in an iron claw over the spout for its light, and what pours from the bowl is sand, into a basin
             full of sand with a heap under each fall. Nothing in it shines but the shard, and no water is drawn */
          const sk = skyAt(lx, y + 1, lz); const cx = lx + 0.5, cz = lz + 0.5; const haloF = haloHuts, stone = moonPods ? [0.25, 0.23, 0.28] : haloF ? [0.84, 0.69, 0.45] : [0.6, 0.62, 0.66], dark = moonPods ? [0.16, 0.15, 0.19] : haloF ? [0.63, 0.5, 0.32] : [0.46, 0.48, 0.52], jet = moonPods ? [0.78, 1.0, 0.5] : [0.78, 0.9, 0.98], spill = moonPods ? [0.7, 1.0, 0.48] : [0.74, 0.88, 0.98];
          const metal = haloF ? [0.45, 0.31, 0.24] : stone, metal2 = haloF ? [0.33, 0.24, 0.2] : stone, sand = [0.92, 0.79, 0.55], sand2 = [0.84, 0.7, 0.47];
          const ring = (r, segs) => { const pts = []; for (let i = 0; i <= segs; i++) { const a = i / segs * 6.2832; pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); } return pts; };
          op.curMat = 14; const iF = op.ni;
          const rim = ring(2.3, 28); op.tube(rim.map(p => [p[0], y + 0.42, p[2]]), rim.map(() => [0.28, 0.3]), stone, { sky: sk, segs: 8, cap0: 'none', cap1: 'none' }); // the kerb
          op.tube([[cx, y - 0.02, cz], [cx, y + 0.2, cz]], [2.35, 2.35], dark, { sky: sk, segs: 28, cap0: 'none', cap1: 'none' }); // the basin wall below the kerb
          op.tube(haloF ? [[cx, y + 0.95, cz], [cx, y + 1.08, cz], [cx, y + 1.6, cz], [cx, y + 1.75, cz]] : [[cx, y + 0.7, cz], [cx, y + 1.6, cz], [cx, y + 1.75, cz]], haloF ? [0.46, 0.33, 0.26, 0.5] : [0.34, 0.26, 0.5], metal, { sky: sk, segs: 12, cap0: 'none', cap1: 'none' }); // the column, flaring into the bowl (on Halo it stands in the sand, so it is drawn down into it)
          op.tube([[cx, y + 1.75, cz], [cx, y + 1.95, cz], [cx, y + 2.0, cz]], [0.8, 0.85, 0.7], metal, { sky: sk, segs: 16, cap0: 'none', cap1: 'none' }); // the upper bowl
          if (haloF) for (const hy of [1.2, 1.45]) op.tube([[cx, y + hy, cz], [cx, y + hy + 0.07, cz]], [0.345 - (hy - 1.2) * 0.14, 0.345 - (hy - 1.2) * 0.14], metal2, { sky: sk, segs: 12, cap0: 'none', cap1: 'none' }); // two riveted bands round the iron column
          op.tube([[cx, y + 2.0, cz], [cx, y + 2.1, cz], [cx, y + 2.5, cz]], [0.2, 0.14, 0.09], metal, { sky: sk, segs: 8, cap0: 'none', cap1: 'none' }); // the spout
          op.curMat = 0; solidOp('fountain:' + wx + ',' + y + ',' + wz, iF, op.ni, cx, y, cz); /* v342: the round kerb, the column and the bowl stop you where they are drawn (the square of blocks under the basin did, and still does) */
          if (haloF) { /* the ring shard in its claw; six falls of sand from the bowl, a heap under each; the basin and the bowl full of sand */
            for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + 0.5; op.tube([[cx + Math.cos(a) * 0.08, y + 2.46, cz + Math.sin(a) * 0.08], [cx + Math.cos(a) * 0.3, y + 2.7, cz + Math.sin(a) * 0.3], [cx + Math.cos(a) * 0.2, y + 3.0, cz + Math.sin(a) * 0.2]], [0.045, 0.04, 0.02], metal2, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); }
            op.tube([[cx, y + 2.52, cz], [cx, y + 2.98, cz]], [0.02, 0.2], [1, 0.94, 0.75], { sky: 1, segs: 5, cap0: 'none', cap1: 'none', emis: true }); op.tube([[cx, y + 2.98, cz], [cx, y + 3.55, cz]], [0.2, 0.015], [1, 0.9, 0.62], { sky: 1, segs: 5, cap0: 'none', cap1: 'none', emis: true });
            for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.3, r0 = 0.76, r1 = 1.3; const path = []; for (let i = 0; i <= 5; i++) { const t = i / 5; path.push([cx + Math.cos(a) * (r0 + (r1 - r0) * t), y + 1.99 - t * t * 0.95, cz + Math.sin(a) * (r0 + (r1 - r0) * t)]); } op.tube(path, [0.075, 0.07, 0.065, 0.06, 0.06, 0.07], sand, { sky: sk, segs: 6, cap0: 'none', cap1: 'none' });
              const hx = cx + Math.cos(a) * r1, hz = cz + Math.sin(a) * r1; op.tube([[hx, y + 0.94, hz], [hx, y + 1.06, hz], [hx, y + 1.3, hz]], [0.5, 0.3, 0.03], sand, { sky: sk, segs: 8, cap0: 'none', cap1: 'none' }); }
            /* THE SAND IN THE BASIN IS HEAPED TO THE TOP OF ITS BLOCKS. The basin's blocks are a whole block high and he can step up onto them (he always could: on Earth that leaves him standing half a block over the water).
               Here what he stands on is drawn: a heap level at the block tops out to a block and a half from the middle, falling to the kerb at the edge. The upper bowl has its own small heap */
            { const c0 = op.nv, nn = 24, rings = [[0, 1.0], [1.5, 1.0], [2.2, 0.64]]; op.vert(cx, y + 1.0, cz, 0, 1, 0, sand2[0], sand2[1], sand2[2], sk, false); for (let ri = 1; ri < rings.length; ri++) for (let i = 0; i < nn; i++) { const a2 = i / nn * 6.2832, sh = 0.92 + 0.08 * Math.sin(i * 2.4 + ri), rr = rings[ri][0]; op.vert(cx + Math.cos(a2) * rr, y + rings[ri][1], cz + Math.sin(a2) * rr, ri === 2 ? Math.cos(a2) * 0.42 : 0, ri === 2 ? 0.9 : 1, ri === 2 ? Math.sin(a2) * 0.42 : 0, sand2[0] * sh, sand2[1] * sh, sand2[2] * sh, sk, false); }
              for (let i = 0; i < nn; i++) { const j = (i + 1) % nn; op.tri(c0, c0 + 1 + i, c0 + 1 + j); op.tri(c0 + 1 + i, c0 + 1 + nn + i, c0 + 1 + nn + j); op.tri(c0 + 1 + i, c0 + 1 + nn + j, c0 + 1 + j); } }
            { const c0 = op.nv, nn = 12; op.vert(cx, y + 2.08, cz, 0, 1, 0, sand[0], sand[1], sand[2], sk, false); for (let i = 0; i < nn; i++) { const a2 = i / nn * 6.2832; op.vert(cx + Math.cos(a2) * 0.72, y + 1.98, cz + Math.sin(a2) * 0.72, 0, 1, 0, sand[0] * 0.92, sand[1] * 0.92, sand[2] * 0.92, sk, false); } for (let i = 0; i < nn; i++) op.tri(c0, c0 + 1 + i, c0 + 1 + (i + 1) % nn); }
            continue; }
          op.tube([[cx, y + 2.5, cz], [cx, y + 3.3, cz], [cx, y + 3.5, cz]], [0.07, 0.1, 0.16], jet, { sky: 1, segs: 6, cap0: 'none', cap1: 'round', emis: true }); // the jet
          for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.3; const r0 = 0.7, r1 = 1.9; const path = []; for (let i = 0; i <= 4; i++) { const t = i / 4; path.push([cx + Math.cos(a) * (r0 + (r1 - r0) * t), y + 2.0 - t * t * 1.45, cz + Math.sin(a) * (r0 + (r1 - r0) * t)]); } op.tube(path, [0.06, 0.05, 0.045, 0.04, 0.03], spill, { sky: 1, segs: 5, cap0: 'none', cap1: 'round', emis: true }); } // water spilling from the bowl
          if (moonPods) { /* the pool of light in the basin and in the bowl: two glowing discs on the solid mesh (the water mesh would give them waves and a sky to mirror) */
            for (const [yy, rr, nn] of [[y + 0.5, 2.2, 24], [y + 1.98, 0.72, 12]]) { const c0 = op.nv, gc = [0.5, 0.92, 0.5]; op.vert(cx, yy, cz, 0, 1, 0, gc[0], gc[1], gc[2], 1, true); for (let i = 0; i < nn; i++) { const a2 = i / nn * 6.2832; op.vert(cx + Math.cos(a2) * rr, yy, cz + Math.sin(a2) * rr, 0, 1, 0, gc[0] * 0.8, gc[1] * 0.8, gc[2] * 0.8, 1, true); } for (let i = 0; i < nn; i++) op.tri(c0, c0 + 1 + i, c0 + 1 + (i + 1) % nn); }
            continue; }
          // the water surface in the basin, on the water mesh so it shimmers and reflects
          wa.curMat = 0; const wc = [0.1, 0, 0]; const N = 24; const c0 = wa.nv; wa.vert(cx, y + 0.5, cz, 0, 1, 0, wc[0], wc[1], wc[2], sk, false); for (let i = 0; i < N; i++) { const a = i / N * 6.2832; wa.vert(cx + Math.cos(a) * 2.2, y + 0.5, cz + Math.sin(a) * 2.2, 0, 1, 0, wc[0], wc[1], wc[2], sk, false); } for (let i = 0; i < N; i++) wa.tri(c0, c0 + 1 + i, c0 + 1 + (i + 1) % N);
          const b0 = wa.nv; wa.vert(cx, y + 1.98, cz, 0, 1, 0, 0, 0, 0, sk, false); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; wa.vert(cx + Math.cos(a) * 0.72, y + 1.98, cz + Math.sin(a) * 0.72, 0, 1, 0, 0, 0, 0, sk, false); } for (let i = 0; i < 12; i++) wa.tri(b0, b0 + 1 + i, b0 + 1 + (i + 1) % 12);
          continue;
        }
        if (id === B.CHIMNEY) { // the top of a chimney: a corbelled cap wider than the stack, soot round the flues, and two or three clay pots of different heights
          const sk = skyAt(lx, y + 1, lz); const hv = U.hash3(wx, y, wz, 217); const br = [0.66, 0.31, 0.21], cap = [0.56, 0.53, 0.5], clay = [0.8, 0.43, 0.26];
          { const below = get(lx, y - 1, lz); const bc = BLOCKS[below] && below !== B.AIR ? BLOCKS[below].side : br; op.curMat = MAT_OF[below] || 0; op.box(lx + 0.001, y - 0.001, lz + 0.001, lx + 0.999, y + 0.16, lz + 0.999, bc, sk, false); } op.curMat = 14; op.box(lx - 0.1, y + 0.16, lz - 0.1, lx + 1.1, y + 0.3, lz + 1.1, cap, sk, false); op.box(lx + 0.03, y + 0.3, lz + 0.03, lx + 0.97, y + 0.38, lz + 0.97, [0.3, 0.27, 0.25], sk, false); op.curMat = 0;
          const pots = hv < 0.35 ? [[0.3, 0.5, 0.5], [0.7, 0.5, 0.36]] : hv < 0.7 ? [[0.28, 0.3, 0.42], [0.7, 0.34, 0.56], [0.5, 0.72, 0.34]] : [[0.5, 0.5, 0.62]];
          if (U.hash3(wx, y, wz, 219) < 0.65) { const p0 = pots[0]; const sx = lx + p0[0], sz = lz + p0[1], sy = y + 0.36 + p0[2]; const H = 2.6; const pts = [], rad = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([sx + t * t * 0.9, sy + t * H, sz + t * t * 0.35]); rad.push(0.1 + t * 0.42); } // a wisp of smoke from the first pot, leaning with the wind
            op.curMat = 21; op.tube(pts, rad, [0, 0, 0], { sky: sk, segs: 8, cap0: 'none', cap1: 'round', shade: (p) => { const t = Math.max(0, Math.min(1, (p[1] - sy) / H)); return [t, t, t]; } }); op.curMat = 0; }
          for (const [px, pz, ph] of pots) { const cx = lx + px, cz = lz + pz; const r = pots.length === 1 ? 0.2 : 0.14; op.tube([[cx, y + 0.36, cz], [cx, y + 0.36 + ph * 0.75, cz], [cx, y + 0.36 + ph * 0.86, cz], [cx, y + 0.36 + ph, cz]], [r * 1.15, r * 0.82, r * 1.02, r * 0.95], clay, { sky: sk, segs: 8, cap0: 'none', cap1: 'flat', shade: (p) => p[1] > y + 0.36 + ph * 0.97 ? [0.12, 0.1, 0.09] : clay }); }
          continue;
        }
        if (id === B.FALLS) { // falling water: a pale sheet down the rock behind it, a lip where it comes over the top, white water where it lands
          const sk = skyAt(lx, y, lz); let d = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpaque(get(lx + a, y, lz + b))) { d = [a, b]; break; } if (!d) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(lx + a, y, lz + b) === B.FALLS) { d = [a, b]; break; } } if (!d) d = [0, -1];
          { const h00 = CHt(lx, lz), h10 = CHt(lx + 1, lz), h11 = CHt(lx + 1, lz + 1), h01 = CHt(lx, lz + 1); const lo = Math.min(h00, h10, h11, h01), hi = Math.max(h00, h10, h11, h01);
            if (lo >= 0 && hi - lo > 1.2) { // the rock here is a slope, so the water runs down it: a ribbon laid on the ground from the lip to the pool
              if (get(lx, y - 1, lz) === B.FALLS) continue; const wcc = [0.72, 0.87, 0.98]; op.curMat = 18;
              { const gx = (h10 + h11 - h00 - h01) / 2, gz = (h01 + h11 - h00 - h10) / 2; const alongX = Math.abs(gx) >= Math.abs(gz); const down = alongX ? (gx < 0 ? 1 : -1) : (gz < 0 ? 1 : -1); // the way the water runs: +1 or -1 along x or z
                const H = (px, pz) => { const u = px - lx, v = pz - lz; return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v; };
                const nA = [cornerN(lx, lz), cornerN(lx + 1, lz), cornerN(lx + 1, lz + 1), cornerN(lx, lz + 1)]; let nn = [0, 0, 0]; for (const q of nA) { nn[0] += q[0]; nn[1] += q[1]; nn[2] += q[2]; } const nl = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = [nn[0] / nl, nn[1] / nl, nn[2] / nl];
                // a point on the ribbon: t runs down the flow from -0.7 (back on the level above the lip) to 1.25 (out into the pool), u across it; it stands proud in the middle and tucks into the rock at its edges
                const P = (t, u) => { const tc = Math.max(0, Math.min(1, t)); const a = down > 0 ? tc : 1 - tc, ax = down > 0 ? t : 1 - t; const px = alongX ? lx + ax : lx + u, pz = alongX ? lz + u : lz + ax; const hx = alongX ? lx + a : lx + u, hz = alongX ? lz + u : lz + a; return [px, H(hx, hz) + 0.16 * Math.sin(Math.PI * (u - 0.08) / 0.84) - 0.04, pz]; };
                const TS = [-0.7, 0, 0.25, 0.5, 0.75, 1, 1.25], US = [0.08, 0.29, 0.5, 0.71, 0.92];
                for (let a = 0; a < TS.length - 1; a++) for (let b = 0; b < US.length - 1; b++) { const q = [P(TS[a], US[b]), P(TS[a], US[b + 1]), P(TS[a + 1], US[b + 1]), P(TS[a + 1], US[b])]; const flip = alongX ? down < 0 : down > 0; op.quad(flip ? [q[3], q[2], q[1], q[0]] : q, [wcc, wcc, wcc, wcc], [sk, sk, sk, sk], false, [nn, nn, nn, nn]); } }
              const cs = [[lx, h00, lz], [lx + 1, h10, lz], [lx + 1, h11, lz + 1], [lx, h01, lz + 1]].sort((a, b) => a[1] - b[1]); const fx0 = (cs[0][0] + cs[1][0]) / 2, fz0 = (cs[0][2] + cs[1][2]) / 2, fy0 = (cs[0][1] + cs[1][1]) / 2;
              for (let k = 0; k < 7; k++) { const fx = fx0 + (U.hash3(wx, k, wz, 213) - 0.5) * 1.1, fz = fz0 + (U.hash3(wx, k, wz, 214) - 0.5) * 1.1, r = 0.16 + U.hash3(wx, k, wz, 215) * 0.16; op.blob(fx - r, fy0 - 0.05, fz - r, fx + r, fy0 + r * 1.3, fz + r, 0.9, [1, 1, 1], { sky: sk, n: 1 }); }
              op.curMat = 0; continue; } }
          const wc = [0.72, 0.87, 0.98]; const t = 0.2; op.curMat = 18;
          const x0 = d[0] > 0 ? lx + 1 - t : d[0] < 0 ? lx : lx + 0.1, x1 = d[0] > 0 ? lx + 1 : d[0] < 0 ? lx + t : lx + 0.9, z0 = d[1] > 0 ? lz + 1 - t : d[1] < 0 ? lz : lz + 0.1, z1 = d[1] > 0 ? lz + 1 : d[1] < 0 ? lz + t : lz + 0.9;
          op.box(x0, y, z0, x1, y + 1, z1, wc, sk, false);
          if (get(lx, y + 1, lz) !== B.FALLS) op.box(Math.min(x0, x0 + d[0] * 1.2), y + 1, Math.min(z0, z0 + d[1] * 1.2), Math.max(x1, x1 + d[0] * 1.2), y + 1.07, Math.max(z1, z1 + d[1] * 1.2), wc, sk, false);
          if (get(lx, y - 1, lz) !== B.FALLS) for (let k = 0; k < 6; k++) { const fx = lx + 0.5 + d[0] * 0.25 + (U.hash3(wx, k, wz, 213) - 0.5) * 0.9, fz = lz + 0.5 + d[1] * 0.25 + (U.hash3(wx, k, wz, 214) - 0.5) * 0.9, r = 0.16 + U.hash3(wx, k, wz, 215) * 0.14; op.blob(fx - r, y - 0.05, fz - r, fx + r, y + r * 1.4, fz + r, 0.9, [1, 1, 1], { sky: sk, n: 1 }); }
          op.curMat = 0; continue;
        }
        if (id === B.SAILS) { // a windmill's sails: a hub on the wall behind, four spars, a lattice of canvas along each
          const sk = skyAt(lx, y + 1, lz); let d = [0, -1]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpaque(get(lx + a, y, lz + b))) { d = [a, b]; break; }
          const cx = lx + 0.5 + d[0] * 0.15, cy = y + 0.5, cz = lz + 0.5 + d[1] * 0.15; const px = d[0] ? 0 : 1, pz = d[0] ? 1 : 0; const rot = 0.35 + U.hash3(wx, y, wz, 212) * 0.9; const wood = [0.46, 0.32, 0.18], canvas = [0.95, 0.91, 0.8];
          op.tube([[cx + d[0] * 0.4, cy, cz + d[1] * 0.4], [cx - d[0] * 0.25, cy, cz - d[1] * 0.25]], [0.16, 0.12], wood, { sky: sk, segs: 7, cap0: 'flat', cap1: 'round' });
          { const tx = lx + 0.5 + d[0] * 3, tz = lz + 0.5 + d[1] * 3; const tc = [0.79, 0.38, 0.23]; op.curMat = 9; // the mill's cap: one round cone of tiles over the tower behind, an uneven skirt at its eave, a finial on top
            op.tube([[tx, y + 2.9, tz], [tx, y + 3.15, tz], [tx, y + 4.3, tz], [tx, y + 5.7, tz]], [3.25, 3.05, 1.75, 0.06], tc, { sky: sk, segs: 14, cap0: 'flat', cap1: 'round', shade: (p, nx, ny, nz) => { const k = 0.84 + U.hash3(Math.floor(Math.atan2(nz, nx) * 4.4 + 20), Math.floor(p[1] * 2.5), wx + wz, 216) * 0.3; return [tc[0] * k, tc[1] * k, tc[2] * k]; } });
            op.curMat = 0; op.tube([[tx, y + 5.6, tz], [tx, y + 6.3, tz]], [0.07, 0.03], [0.3, 0.26, 0.22], { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); op.blob(tx - 0.14, y + 6.2, tz - 0.14, tx + 0.14, y + 6.48, tz + 0.14, 0.95, [0.85, 0.68, 0.25], { sky: sk, n: 1 }); }
          op.curMat = 6;
          for (let k = 0; k < 4; k++) { const an = rot + k * Math.PI / 2, c = Math.cos(an), sn = Math.sin(an); const AT = (r, o) => [cx + px * (c * r - sn * o), cy + sn * r + c * o, cz + pz * (c * r - sn * o)];
            op.tube([AT(0, 0), AT(3.9, 0)], [0.08, 0.05], wood, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' });
            for (let j = 0; j < 6; j++) { const r0 = 0.7 + j * 0.53, r1 = r0 + 0.47; const q = [AT(r0, 0.08), AT(r1, 0.08), AT(r1, 0.95), AT(r0, 0.95)]; const cc = j % 2 ? canvas : [canvas[0] * 0.93, canvas[1] * 0.92, canvas[2] * 0.9]; const nrm = [-d[0], 0, -d[1]];
              op.quad(q, [cc, cc, cc, cc], [sk, sk, sk, sk], false, [nrm, nrm, nrm, nrm]); op.quad([q[3], q[2], q[1], q[0]], [cc, cc, cc, cc], [sk, sk, sk, sk], false, [[d[0], 0, d[1]], [d[0], 0, d[1]], [d[0], 0, d[1]], [d[0], 0, d[1]]]); }
            op.tube([AT(0.65, 0.97), AT(3.9, 0.97)], [0.03, 0.03], wood, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); }
          op.curMat = 0; continue;
        }
        if (id === B.BARREL) { // a cooper's barrel: bulged staves, two iron hoops, sometimes a lid of apples or a little keg beside it
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz); const hv = U.hash3(wx, y, wz, 190), hj = U.hash3(wx, y, wz, 191); const cx = lx + 0.5 + (hj - 0.5) * 0.12, cz = lz + 0.5 + (U.hash3(wx, y, wz, 192) - 0.5) * 0.12;
          const wood = [0.58 + hv * 0.08, 0.38 + hv * 0.05, 0.19], dark = [0.2, 0.19, 0.2];
          op.tube([[cx, gy, cz], [cx, gy + 0.28, cz], [cx, gy + 0.6, cz], [cx, gy + 0.86, cz]], [0.28, 0.35, 0.35, 0.28], wood, { sky: sk, segs: 10, cap0: 'flat', cap1: 'flat', shade: (p, nx, ny, nz) => { const k = 0.86 + U.hash3(Math.floor(Math.atan2(nz, nx) * 2.6 + 9), wx, wz, 7) * 0.26; return [wood[0] * k, wood[1] * k, wood[2] * k]; } });
          for (const hy of [0.2, 0.68]) op.tube([[cx, gy + hy, cz], [cx, gy + hy + 0.05, cz]], [0.355, 0.355], dark, { sky: sk, segs: 10, cap0: 'none', cap1: 'none' });
          if (hv < 0.3) for (let k = 0; k < 5; k++) { const a = k * 1.256 + hj * 6; const r = k ? 0.15 : 0; op.blob(cx + Math.cos(a) * r - 0.09, gy + 0.82, cz + Math.sin(a) * r - 0.09, cx + Math.cos(a) * r + 0.09, gy + 1.0, cz + Math.sin(a) * r + 0.09, 0.9, k % 2 ? [0.82, 0.16, 0.14] : [0.7, 0.78, 0.2], { sky: sk, n: 1 }); }
          else op.tube([[cx, gy + 0.86, cz], [cx, gy + 0.87, cz]], [0.24, 0.24], [wood[0] * 0.7, wood[1] * 0.7, wood[2] * 0.7], { sky: sk, segs: 10, cap0: 'flat', cap1: 'flat' });
          continue;
        }
        if (id === B.MIRROR) { /* v356 the foot a Moon dock's mirror turns on: a collar of basalt and a short neck with a ring of light round it. The head (the yoke and the glass) is the village's, because it turns */
          const sk = skyAt(lx, y + 1, lz), cx = lx + 0.5, cz = lz + 0.5, bas = [0.2, 0.22, 0.28];
          op.tube([[cx, y, cz], [cx, y + 0.1, cz], [cx, y + 0.2, cz]], [0.36, 0.34, 0.2], bas, { sky: sk, segs: 10, cap0: 'flat', cap1: 'flat' }); op.tube([[cx, y + 0.2, cz], [cx, y + 0.47, cz]], [0.13, 0.1], bas, { sky: sk, segs: 8, cap0: 'none', cap1: 'flat' });
          op.tube([[cx, y + 0.2, cz], [cx, y + 0.25, cz]], [0.215, 0.215], [0.5, 0.98, 1.0], { sky: 1, segs: 10, cap0: 'none', cap1: 'none', emis: true });
          continue;
        }
        if (id === B.DRUM) { /* v354 the worm's drum, at the dead end of a Halo yard: a hide as wide as a cartwheel stretched over a hoop of rib, laced down to a ring of scrap, the worm's red band round its belly, and two beaters of bone laid across the skin */
          const sk = skyAt(lx, y + 1, lz), cx = lx + 0.5, cz = lz + 0.5, hideC = [0.78, 0.66, 0.44], shell = [0.46, 0.31, 0.2], boneC = [0.86, 0.82, 0.7], scrap = [0.34, 0.29, 0.27], red = [0.6, 0.2, 0.13], rope = [0.28, 0.2, 0.14], TAU = Math.PI * 2;
          op.tube([[cx, y + 0.02, cz], [cx, y + 0.3, cz], [cx, y + 0.62, cz], [cx, y + 0.9, cz]], [0.37, 0.455, 0.465, 0.42], shell, { sky: sk, segs: 16, cap0: 'flat', cap1: 'flat', shade: (p, nx, ny, nz) => { const k = 0.84 + U.hash3(Math.floor(Math.atan2(nz, nx) * 2.9 + 11), wx, wz, 17) * 0.28; return [shell[0] * k, shell[1] * k, shell[2] * k]; } }); /* the shell, of staves */
          op.tube([[cx, y + 0.42, cz], [cx, y + 0.53, cz]], [0.472, 0.474], red, { sky: sk, segs: 16, cap0: 'none', cap1: 'none' }); /* her mark */
          op.tube([[cx, y + 0.04, cz], [cx, y + 0.13, cz]], [0.395, 0.425], scrap, { sky: sk, segs: 16, cap0: 'none', cap1: 'none' }); op.tube([[cx, y + 0.83, cz], [cx, y + 0.915, cz]], [0.45, 0.437], boneC, { sky: sk, segs: 16, cap0: 'none', cap1: 'none' }); /* a ring of scrap at the foot, a hoop of rib at the head */
          op.tube([[cx, y + 0.9, cz], [cx, y + 0.94, cz]], [0.432, 0.425], hideC, { sky: sk, segs: 16, cap0: 'none', cap1: 'flat' }); op.tube([[cx, y + 0.941, cz], [cx, y + 0.947, cz]], [0.19, 0.185], [0.62, 0.48, 0.3], { sky: sk, segs: 12, cap0: 'none', cap1: 'flat' }); /* the skin, and the dark place in the middle where it is beaten */
          for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU, a1 = (i + 0.5) / 12 * TAU, a2 = (i + 1) / 12 * TAU, top = (a) => [cx + Math.cos(a) * 0.462, y + 0.84, cz + Math.sin(a) * 0.462], bot = (a) => [cx + Math.cos(a) * 0.44, y + 0.15, cz + Math.sin(a) * 0.44], mid = (a, b) => { const A = top(a), Bq = bot(b), m = (a + b) / 2; return [cx + Math.cos(m) * 0.485, (A[1] + Bq[1]) / 2, cz + Math.sin(m) * 0.485]; };
            op.tube([top(a0), mid(a0, a1), bot(a1)], [0.016, 0.016, 0.016], rope, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); op.tube([bot(a1), mid(a2, a1), top(a2)], [0.016, 0.016, 0.016], rope, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); } /* the lacing, up and down all the way round */
          for (const [sx, a] of [[-0.11, 0.42], [0.12, -0.3]]) { const dx = Math.cos(a), dz = Math.sin(a), p0 = [cx + sx * -dz - dx * 0.36, y + 0.972, cz + sx * dx - dz * 0.36], p1 = [cx + sx * -dz + dx * 0.3, y + 0.972, cz + sx * dx + dz * 0.3]; op.tube([p0, p1], [0.022, 0.026], boneC, { sky: sk, segs: 6, cap0: 'round', cap1: 'round' }); op.blob(p1[0] - 0.062, y + 0.942, p1[2] - 0.062, p1[0] + 0.062, y + 1.0, p1[2] + 0.062, 1, [0.56, 0.36, 0.24], { sky: sk, n: 2 }); } /* two beaters, a bone each with its head bound in hide */
          continue;
        }
        if (id === B.CRATE) { // a slatted crate, sometimes a second one stacked askew, sometimes full of produce
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz); const hv = U.hash3(wx, y, wz, 193), hj = U.hash3(wx, y, wz, 194); const cx = lx + 0.5, cz = lz + 0.5;
          const crate = (x, y0, z, w, hh, rot) => { const c = [0.72, 0.56, 0.32], e = [0.5, 0.36, 0.2]; op.push(); op.rotate(0, rot, 0, [x, y0, z]);
            op.box(x - w, y0, z - w, x + w, y0 + hh, z + w, c, sk, false);
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x0 = sx < 0 ? x - w - 0.012 : x + w - 0.068, z0 = sz < 0 ? z - w - 0.012 : z + w - 0.068; op.box(x0, y0, z0, x0 + 0.08, y0 + hh + 0.012, z0 + 0.08, e, sk, false); }
            for (const yy of [0.02, hh - 0.08]) { op.box(x - w - 0.012, y0 + yy, z - w - 0.012, x + w + 0.012, y0 + yy + 0.07, z + w + 0.012, e, sk, false); }
            op.pop(); };
          crate(cx, gy, cz, 0.36, 0.62, (hj - 0.5) * 0.5);
          if (hv < 0.35) crate(cx + 0.04, gy + 0.63, cz - 0.03, 0.24, 0.4, 0.6 + hj);
          else if (hv < 0.7) for (let k = 0; k < 6; k++) { const px = cx - 0.2 + U.hash3(wx, k, wz, 195) * 0.4, pz = cz - 0.2 + U.hash3(wx, k, wz, 196) * 0.4; op.blob(px - 0.1, gy + 0.56, pz - 0.1, px + 0.1, gy + 0.76, pz + 0.1, 0.9, hv < 0.5 ? [0.95, 0.55, 0.12] : [0.5, 0.75, 0.25], { sky: sk, n: 1 }); }
          continue;
        }
        if (id === B.PLANTER) { // a clay pot with a clipped bush, a flowering shrub or a little fan of fronds
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz); const hv = U.hash3(wx, y, wz, 197), hj = U.hash3(wx, y, wz, 198); const cx = lx + 0.5, cz = lz + 0.5; const clay = [0.76, 0.42, 0.26];
          op.tube([[cx, gy, cz], [cx, gy + 0.3, cz], [cx, gy + 0.36, cz]], [0.2, 0.3, 0.32], clay, { sky: sk, segs: 9, cap0: 'flat', cap1: 'flat' });
          op.curMat = 7;
          if (hv < 0.4) { op.blob(cx - 0.32, gy + 0.34, cz - 0.32, cx + 0.32, gy + 0.95, cz + 0.32, 0.9, [0.2, 0.52, 0.22], { sky: sk, n: 3 }); op.blob(cx - 0.2, gy + 0.85, cz - 0.2, cx + 0.2, gy + 1.25, cz + 0.2, 0.95, [0.24, 0.58, 0.24], { sky: sk, n: 2 }); }
          else if (hv < 0.75) { op.blob(cx - 0.36, gy + 0.32, cz - 0.36, cx + 0.36, gy + 0.86, cz + 0.36, 0.85, [0.22, 0.55, 0.24], { sky: sk, n: 3 }); const fc = [[0.95, 0.35, 0.45], [0.98, 0.82, 0.25], [0.95, 0.95, 0.98], [0.7, 0.45, 0.9]][Math.floor(hj * 4)]; for (let k = 0; k < 7; k++) { const a = k * 0.9 + hj * 6, r = 0.14 + U.hash3(wx, k, wz, 199) * 0.16, hh = 0.62 + U.hash3(wx, k, wz, 200) * 0.24; op.blob(cx + Math.cos(a) * r - 0.07, gy + hh, cz + Math.sin(a) * r - 0.07, cx + Math.cos(a) * r + 0.07, gy + hh + 0.13, cz + Math.sin(a) * r + 0.07, 0.9, fc, { sky: sk, n: 1 }); } }
          else for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832 + hj * 6; const path = []; for (let i = 0; i <= 4; i++) { const t = i / 4; path.push([cx + Math.cos(a) * 0.5 * t, gy + 0.36 + 0.75 * t - 0.5 * t * t * t, cz + Math.sin(a) * 0.5 * t]); } op.tube(path, [0.05, 0.075, 0.07, 0.05, 0.015], [0.25, 0.6, 0.24], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); }
          op.curMat = 0; continue;
        }
        if (id === B.SIGNPOST) { // a fingerpost: a tall post with three boards pointing three ways
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz); const hj = U.hash3(wx, y, wz, 201); const cx = lx + 0.5, cz = lz + 0.5; const wood = [0.5, 0.35, 0.19], board = [0.74, 0.58, 0.36];
          op.tube([[cx, gy, cz], [cx, gy + 2.15, cz]], [0.075, 0.06], wood, { sky: sk, segs: 6, cap0: 'flat', cap1: 'round' });
          for (let k = 0; k < 3; k++) { const yy = gy + 1.92 - k * 0.3; const rot = hj * 6.283 + k * 2.3; const dirn = k === 1 ? -1 : 1; op.push(); op.rotate(0, rot, 0, [cx, yy, cz]);
            op.box(cx - 0.12 * dirn, yy - 0.12, cz - 0.11, cx + 0.66 * dirn, yy + 0.12, cz - 0.06, board, sk, false);
            op.plate([[cx + 0.66 * dirn, yy - 0.12, cz - 0.085], [cx + 0.66 * dirn, yy + 0.12, cz - 0.085], [cx + 0.86 * dirn, yy, cz - 0.085]], 0.05, board, { sky: sk });
            op.box(cx + 0.04 * dirn, yy - 0.025, cz - 0.118, cx + 0.54 * dirn, yy + 0.025, cz - 0.11, [0.32, 0.22, 0.12], sk, false); op.pop(); }
          continue;
        }
        if (id === B.BUNTING || id === B.GLOWLINE) { // a string of little flags: it sags across the whole run of bunting blocks
          const sk = skyAt(lx, y, lz); const runX = get(lx + 1, y, lz) === id || get(lx - 1, y, lz) === id;
          let i0 = 0, i1 = 0; while (i0 < 14 && (runX ? get(lx - i0 - 1, y, lz) : get(lx, y, lz - i0 - 1)) === id) i0++; while (i1 < 14 && (runX ? get(lx + i1 + 1, y, lz) : get(lx, y, lz + i1 + 1)) === id) i1++;
          const len = i0 + i1 + 1; const yAt = (t) => y + 0.9 - 0.3 * Math.sin(Math.PI * (i0 + t) / len); const P = (t) => runX ? [lx + t, yAt(t), lz + 0.5] : [lx + 0.5, yAt(t), lz + t];
          const pal = [[0.9, 0.22, 0.22], [0.98, 0.8, 0.2], [0.2, 0.5, 0.85], [0.25, 0.7, 0.35], [0.95, 0.5, 0.75], [0.95, 0.95, 0.9]];
          op.tube([P(0), P(0.25), P(0.5), P(0.75), P(1)], [0.012, 0.012, 0.012, 0.012, 0.012], [0.3, 0.24, 0.18], { sky: sk, segs: 3, cap0: 'none', cap1: 'none' });
          if (get(lx, y - 1, lz) === B.AIR && get(lx, y - 2, lz) === B.AIR && isOpaque(get(lx, y - 3, lz))) { // strung across open ground: a pole at each end of the run
            if (i0 === 0) { const e = P(0.08); op.tube([[e[0], y - 2, e[2]], [e[0], y + 0.98, e[2]]], [0.07, 0.05], [0.5, 0.35, 0.19], { sky: sk, segs: 6, cap0: 'flat', cap1: 'round' }); }
            if (i1 === 0) { const e = P(0.92); op.tube([[e[0], y - 2, e[2]], [e[0], y + 0.98, e[2]]], [0.07, 0.05], [0.5, 0.35, 0.19], { sky: sk, segs: 6, cap0: 'flat', cap1: 'round' }); } }
          if (id === B.GLOWLINE) { const gp = [[0.75, 1.0, 0.45], [0.45, 0.95, 1.0], [0.85, 0.6, 1.0]]; for (let k = 0; k < 3; k++) { const m = P((k + 0.5) / 3); const c = gp[U.mod((runX ? wx : wz) * 3 + k, 3)]; op.blob(m[0] - 0.09, m[1] - 0.22, m[2] - 0.09, m[0] + 0.09, m[1] - 0.02, m[2] + 0.09, 0.92, c, { emis: true, n: 1, sky: 1 }); } continue; } // little lamps strung on the line: green, cyan, violet
          for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3; const a = P(t - 0.13), b = P(t + 0.13), m = P(t); const c = pal[U.mod((runX ? wx : wz) * 3 + k + Math.floor(U.hash3(Math.floor(wx / 8), 3, Math.floor(wz / 8), 202) * 6), 6)]; op.plate([a, b, [m[0], m[1] - 0.3, m[2]]], 0.012, c, { sky: sk }); }
          continue;
        }
        if (id === B.AWNING) { // a market awning: striped canvas with a scalloped fringe, sagging a little between its posts
          const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(Math.floor(wx / 4), 1, Math.floor(wz / 4), 160); const pal = [[0.82, 0.22, 0.2], [0.2, 0.42, 0.78], [0.22, 0.6, 0.32], [0.9, 0.6, 0.15], [0.6, 0.3, 0.7]]; const c1 = pal[Math.floor(h0 * 5)], c2 = [0.94, 0.9, 0.82];
          const runX = get(lx + 1, y, lz) === B.AWNING || get(lx - 1, y, lz) === B.AWNING; // the run of awning blocks: stripes go across it
          const endA = runX ? get(lx - 1, y, lz) !== B.AWNING : get(lx, y, lz - 1) !== B.AWNING, endB = runX ? get(lx + 1, y, lz) !== B.AWNING : get(lx, y, lz + 1) !== B.AWNING;
          const yAt = (u) => y + 0.92 - (endA && endB ? 0 : 0.08 * Math.sin(Math.PI * u) * ((endA || endB) ? 0.5 : 1)); // a sag along the run
          { const free = (ax, az) => get(ax, y - 1, az) === B.AIR && get(ax, y - 2, az) === B.AIR && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => isOpaque(get(ax + a, y - 1, az + b))); // a free-standing stall: a slim pole under each end
            if (free(lx, lz)) for (const [e, t] of [[endA, 0.06], [endB, 0.94]]) if (e) for (const o of [0.08, 0.92]) { const px = runX ? lx + t : lx + o, pz = runX ? lz + o : lz + t; op.tube([[px, y - 2, pz], [px, y + 0.9, pz]], [0.045, 0.04], [0.5, 0.35, 0.19], { sky: sk, segs: 5, cap0: 'flat', cap1: 'flat' }); } }
          const stripes = 4;
          for (let i = 0; i < stripes; i++) { const t0 = i / stripes, t1 = (i + 1) / stripes; const c = i % 2 ? c2 : c1;
            const q = runX ? [[lx + t0, yAt(t0), lz], [lx + t0, yAt(t0), lz + 1], [lx + t1, yAt(t1), lz + 1], [lx + t1, yAt(t1), lz]] : [[lx, yAt(t0), lz + t0], [lx + 1, yAt(t0), lz + t0], [lx + 1, yAt(t1), lz + t1], [lx, yAt(t1), lz + t1]];
            op.quad(q, [c, c, c, c], [sk, sk, sk, sk], false, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); op.quad([q[3], q[2], q[1], q[0]], [c, c, c, c], [sk * 0.7, sk * 0.7, sk * 0.7, sk * 0.7], false, [[0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]]); }
          for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; const c = i % 2 ? c2 : c1; const yy = yAt(t); // the fringe along both long edges
            /* v344 (the flicker scan): the fringe hangs in the plane of the block's edge. Where that edge is against the shop's wall the fringe lay IN the wall's face, half a centimetre proud of it, and its cream and red
               took turns with the boards behind from any distance. An edge against a wall, or against the next strip of the same awning, has no fringe: there is nothing to hang it from and nobody to see it */
            const open = (da, db) => { const nb = get(lx + da, y, lz + db); return !isOpaque(nb) && nb !== B.AWNING; };
            if (runX) { for (const [ez, dz] of [[lz, -1], [lz + 1, 1]]) if (open(0, dz)) op.plate([[lx + t - 0.125, yy, ez], [lx + t + 0.125, yy, ez], [lx + t, yy - 0.16, ez]], 0.01, c, { sky: sk }); }
            else { for (const [ex, dx] of [[lx, -1], [lx + 1, 1]]) if (open(dx, 0)) op.plate([[ex, yy, lz + t - 0.125], [ex, yy, lz + t + 0.125], [ex, yy - 0.16, lz + t]], 0.01, c, { sky: sk }); } }
          continue;
        }
        if (id === B.BANNER) { // a banner hanging from the wall behind it: a pole bracketed out, cloth falling from it, a device in the middle
          const sk = skyAt(lx, y, lz); let d = [0, -1]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpaque(get(lx + a, y, lz + b))) { d = [a, b]; break; }
          const h0 = U.hash3(Math.floor(wx / 8), 2, Math.floor(wz / 8), 161); const pal = [[0.72, 0.14, 0.18], [0.14, 0.3, 0.66], [0.12, 0.45, 0.28], [0.8, 0.62, 0.14]]; const onFort = get(lx + d[0], y, lz + d[1]) === B.FORTSTONE; const c = onFort ? [0.3, 0.1, 0.42] : pal[Math.floor(h0 * 4)]; const gold = onFort ? [0.16, 0.06, 0.2] : [0.85, 0.7, 0.3];
          const cx = lx + 0.5 + d[0] * 0.3, cz = lz + 0.5 + d[1] * 0.3; const px = d[0] ? 0 : 1, pz = d[0] ? 1 : 0; // along the wall
          op.tube([[cx - px * 0.46, y + 0.92, cz - pz * 0.46], [cx + px * 0.46, y + 0.92, cz + pz * 0.46]], [0.03, 0.03], [0.3, 0.2, 0.1], { sky: sk, segs: 5, cap0: 'round', cap1: 'round' }); // the pole
          const spine = [], ws = []; for (let i = 0; i <= 5; i++) { const t = i / 5; spine.push([cx - d[0] * (0.04 * t + 0.14 * t * t), y + 0.9 - t * 1.8, cz - d[1] * (0.04 * t + 0.14 * t * t)]); ws.push(0.38 * (1 - 0.12 * t)); }
          op.ribbon(spine, ws, c, { sky: sk, tip: [c[0] * 0.75, c[1] * 0.75, c[2] * 0.75], droop: 0 });
          op.ball(cx - d[0] * 0.08, y + 0.25, cz - d[1] * 0.08, 0.13, gold, { sky: sk, n: 2 });
          continue;
        }
        if (id === B.THORN) { // a tangle of thorned vines: dark green stems crossing every way, thorns along them, a few dead leaves
          const sk = skyAt(lx, y + 1, lz); const vine = [0.16, 0.3, 0.12], dark = [0.1, 0.18, 0.08]; const hp = (k) => U.hash3(wx, y, wz, 190 + k);
          for (let k = 0; k < 5; k++) { const a0 = [lx + hp(k) , y + hp(k + 5), lz + hp(k + 10)], a1 = [lx + hp(k + 15), y + hp(k + 20), lz + hp(k + 25)]; const mid = [(a0[0] + a1[0]) / 2 + (hp(k + 30) - 0.5) * 0.4, (a0[1] + a1[1]) / 2 + (hp(k + 35) - 0.5) * 0.4, (a0[2] + a1[2]) / 2 + (hp(k + 40) - 0.5) * 0.4];
            op.tube([a0, mid, a1], [0.07, 0.09, 0.06], k % 2 ? vine : dark, { sky: sk, segs: 5, cap0: 'round', cap1: 'round' });
            for (let t = 0; t < 3; t++) { const f = (t + 0.5) / 3; const px = a0[0] + (a1[0] - a0[0]) * f, py = a0[1] + (a1[1] - a0[1]) * f, pz = a0[2] + (a1[2] - a0[2]) * f; const d = [hp(k + t + 50) - 0.5, hp(k + t + 55) - 0.5, hp(k + t + 60) - 0.5]; op.cone(px, py, pz, d, 0.22, 0.045, [0.42, 0.36, 0.28], { sky: sk, segs: 4 }); } }
          continue;
        }
        if (id === B.RUBBLE) { // a heap of broken stone
          const sk = skyAt(lx, y + 1, lz); const hp = (k) => U.hash3(wx, y, wz, 200 + k); const base = [0.5, 0.46, 0.4];
          for (let k = 0; k < 6; k++) { const r = 0.18 + hp(k) * 0.22; const cx = lx + 0.15 + hp(k + 6) * 0.7, cz = lz + 0.15 + hp(k + 12) * 0.7, cy = y + 0.1 + hp(k + 18) * 0.55 * (1 - r); const m = 0.8 + hp(k + 24) * 0.4;
            op.push(); op.rotate(hp(k + 30) * 1.2, hp(k + 36) * 6.283, hp(k + 42) * 1.2, [cx, cy, cz]); op.blob(cx - r, cy - r * 0.7, cz - r * 0.8, cx + r, cy + r * 0.7, cz + r * 0.8, 0.5, [base[0] * m, base[1] * m, base[2] * m], { sky: sk, n: 2 }); op.pop(); }
          continue;
        }
        if (id === B.BASALT && y < CORE_TOP) { // dripstone: a lone basalt block hanging under the roof or standing on an island is a cone, not a cube
          const up = get(lx, y + 1, lz), dn = get(lx, y - 1, lz); const sidesFree = !isOpaque(get(lx + 1, y, lz)) && !isOpaque(get(lx - 1, y, lz)) && !isOpaque(get(lx, y, lz + 1)) && !isOpaque(get(lx, y, lz - 1));
          const hang = sidesFree && isOpaque(up) && !isOpaque(dn), stand = sidesFree && !isOpaque(up) && isOpaque(dn) && dn !== B.LAVA;
          if (hang || stand) {
            const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 210), h1 = U.hash3(wx, y, wz, 211); const col = [0.3, 0.28, 0.3]; const cx = lx + 0.5 + (h0 - 0.5) * 0.2, cz = lz + 0.5 + (h1 - 0.5) * 0.2;
            const two = hang ? get(lx, y - 2, lz) === B.BASALT || get(lx, y - 1, lz) === B.BASALT : false; // (a two-block tip: the upper block is wide, the lower one draws its own point)
            const len = hang ? (get(lx, y - 1, lz) === B.BASALT ? 1.0 : 1.0 + h0 * 0.5) : 1.0 + h1 * 0.4;
            const path = hang ? [[lx + 0.5, y + 1.0, lz + 0.5], [cx, y + 1 - len * 0.6, cz], [cx, y + 1 - len, cz]] : [[lx + 0.5, y, lz + 0.5], [cx, y + len * 0.6, cz], [cx, y + len, cz]];
            const rad = hang ? [0.44, 0.22, 0.01] : [0.42, 0.2, 0.01];
            op.curMat = 15; op.tube(path, rad, col, { sky: sk, segs: 7, cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz, t) => { const k = 0.85 + U.hash3(Math.floor(Math.atan2(nz, nx) * 2), wx, wz, 9) * 0.3; return [col[0] * k, col[1] * k, col[2] * k]; } }); op.curMat = 0;
            if (hang && h0 > 0.5) op.ball(cx, y + 1 - len - 0.03, cz, 0.06, [1.0, 0.5, 0.15], { emis: true, n: 1 }); // a drip of lava at the tip
            continue;
          }
        }
        if (id === B.CLOUD || id === B.GLOWGRASS) { // a cloud billows: puffs hang under it and bulge from its rim, one per 2x2 cell, drawn by the cell's first block
          const below = get(lx, y - 1, lz); const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !isOpaque(get(lx + a, y, lz + b)));
          const under = !isOpaque(below) && below !== B.CLOUD; const top = !isOpaque(get(lx, y + 1, lz));
          const cell = ((wx & 1) === 0) && ((wz & 1) === 0);
          if ((under && cell) || rim.length || (top && cell)) {
            const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 220), h1 = U.hash3(wx, y, wz, 221); const white = id === B.GLOWGRASS ? [0.98, 0.99, 1.0] : [0.96, 0.97, 1.0], shade = [0.84, 0.88, 0.97]; const em = id === B.GLOWGRASS;
            if (under && cell) { const r = 1.15 + h0 * 0.35; op.blob(lx + 1 - r, y - r * 0.55, lz + 1 - r, lx + 1 + r, y + 0.3, lz + 1 + r, 1, white, { sky: sk * 0.85, n: 2, under: shade, soft: 0.6, emis: em }); }
            if (top && cell) { const r = 1.05 + h1 * 0.3, hgt = 0.22 + h0 * 0.18; op.blob(lx + 1 - r, y + 0.75, lz + 1 - r, lx + 1 + r, y + 1 + hgt, lz + 1 + r, 1, white, { sky: sk, n: lod ? 2 : 3, under: shade, soft: 0.7, emis: em }); } // the fluffy cover you walk on
            if (((wx + wz) & 1) === 0) for (const [a, b] of rim) { const r = 0.95 + h1 * 0.3; const cx = lx + 0.5 + a * 0.5, cz = lz + 0.5 + b * 0.5; op.blob(cx - r, y - r * 0.5 + (top ? 0.1 : 0), cz - r, cx + r, y + (top ? 1.0 : 0.9), cz + r, 1, white, { sky: sk, n: 2, under: shade, soft: 0.6, emis: em }); }
          }
          // the block itself still draws as a block below (falls through)
        }
        if (id === B.ROPEBRIDGE) continue; /* drawn whole by Sky.entities now, as one sagging run and not a block at a time */
        if (false) { // (the old per-block rope bridge: plank slats across the top of the block, a few missing, rope rails sagging between posts, two ropes under
          const sk = skyAt(lx, y + 1, lz); const isB = (b) => b === B.ROPEBRIDGE; const alongX = isB(get(lx + 1, y, lz)) || isB(get(lx - 1, y, lz)) || isB(get(lx + 1, y + 1, lz)) || isB(get(lx - 1, y + 1, lz)) || isB(get(lx + 1, y - 1, lz)) || isB(get(lx - 1, y - 1, lz));
          const wood = [0.6, 0.46, 0.26], rope = [0.72, 0.62, 0.42]; const hp = (k) => U.hash3(wx, y, wz, 230 + k);
          const top = y + 1.0; const S = (u, v) => alongX ? [lx + u, lz + v] : [lx + v, lz + u]; // u along the bridge, v across
          for (let i = 0; i < 4; i++) { if (hp(i) < 0.14) continue; const u0 = i * 0.25 + 0.02, u1 = u0 + 0.21; const [ax, az] = S(u0, 0.08), [bx, bz] = S(u1, 0.92); const m = 0.85 + hp(i + 4) * 0.3; const tilt = (hp(i + 8) - 0.5) * 0.05;
            op.box(Math.min(ax, bx), top - 0.1 + tilt, Math.min(az, bz), Math.max(ax, bx), top + tilt, Math.max(az, bz), [wood[0] * m, wood[1] * m, wood[2] * m], sk, false); }
          for (const v of [0.06, 0.94]) { const [ax, az] = S(0, v), [bx, bz] = S(1, v); op.tube([[ax, top - 0.14, az], [bx, top - 0.14, bz]], [0.03, 0.03], rope, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); } // the ropes the slats hang on
          for (const v of [0.02, 0.98]) { // posts and the hand ropes, sagging between posts
            const [px, pz] = S(0.5, v); op.tube([[px, top - 0.05, pz], [px, top + 0.72, pz]], [0.028, 0.022], wood, { sky: sk, segs: 4, cap0: 'none', cap1: 'round' });
            const [ax, az] = S(0, v), [bx, bz] = S(1, v); op.tube([[ax, top + 0.62, az], [px, top + 0.56 + hp(12) * 0.04, pz], [bx, top + 0.62, bz]], [0.02, 0.02, 0.02], rope, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' });
            const [cx, cz] = S(0, v), [dx, dz] = S(0.5, v); op.tube([[cx, top + 0.3, cz], [dx, top + 0.26, dz]], [0.012, 0.012], rope, { sky: sk, segs: 3, cap0: 'none', cap1: 'none' }); // a lower rope on the near half (the far half comes from the next block)
            const [ex, ez] = S(0.5, v), [fx, fz] = S(1, v); op.tube([[ex, top + 0.26, ez], [fx, top + 0.3, fz]], [0.012, 0.012], rope, { sky: sk, segs: 3, cap0: 'none', cap1: 'none' });
          }
          continue;
        }
        if (id === B.INCUBATOR) { // the incubator: a riveted brass drum with a warm glow in its vents, a glass bell on top, three brass cups for the eggs
          const sk = skyAt(lx, y + 1, lz); const cx = lx + 0.5, cz = lz + 0.5; const brass = [0.7, 0.55, 0.28], dark = [0.3, 0.25, 0.18], glow = [1.0, 0.72, 0.35];
          op.tube([[cx, y, cz], [cx, y + 0.06, cz], [cx, y + 0.4, cz], [cx, y + 0.46, cz]], [0.46, 0.48, 0.44, 0.4], brass, { sky: sk, segs: 16, cap0: 'flat', cap1: 'flat', shade: (p, nx, ny, nz, t) => { const v = (t > 0.3 && t < 0.7 && Math.floor((Math.atan2(nz, nx) / 6.283 + 1) * 24) % 3 === 0) ? 1 : 0; return v ? glow : [brass[0] * (0.85 + 0.15 * ny), brass[1] * (0.85 + 0.15 * ny), brass[2] * (0.85 + 0.15 * ny)]; } });
          for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; op.ball(cx + Math.cos(a) * 0.45, y + 0.12, cz + Math.sin(a) * 0.45, 0.025, dark, { sky: sk, n: 1 }); op.ball(cx + Math.cos(a) * 0.43, y + 0.36, cz + Math.sin(a) * 0.43, 0.025, dark, { sky: sk, n: 1 }); } // rivets
          op.blob(cx - 0.3, y + 0.42, cz - 0.3, cx + 0.3, y + 0.52, cz + 0.3, 0.3, glow, { emis: true, n: 2 }); // the warm plate the eggs sit on
          for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + 1.57; op.tube([[cx + Math.cos(a) * 0.2, y + 0.46, cz + Math.sin(a) * 0.2], [cx + Math.cos(a) * 0.2, y + 0.54, cz + Math.sin(a) * 0.2]], [0.1, 0.12], brass, { sky: sk, segs: 8, cap0: 'none', cap1: 'none' }); } // the cups
          op.tube([[cx, y + 0.98, cz], [cx, y + 1.08, cz]], [0.06, 0.03], brass, { sky: sk, segs: 8, cap0: 'none', cap1: 'round' }); // the knob on the bell
          // the bell: on the glass mesh, a dome of rings
          const R0 = 0.44; const rings = 7, segs = 16; const base = gs.nv; const gc = [0.8, 0.95, 1.0];
          for (let i = 0; i <= rings; i++) { const t = i / rings; const yy = y + 0.46 + Math.sin(t * 1.5708) * 0.52; const rr = R0 * Math.cos(t * 1.5708) + (i === rings ? 0.001 : 0); for (let j = 0; j <= segs; j++) { const a = j / segs * 6.283; const nx = Math.cos(a) * Math.cos(t * 1.5708), ny = Math.sin(t * 1.5708), nz = Math.sin(a) * Math.cos(t * 1.5708); gs.vert(cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr, nx, ny, nz, gc[0], gc[1], gc[2], sk, false); } }
          for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = base + i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; gs.tri(a, c, b); gs.tri(b, c, d); }
          continue;
        }
        if (id === B.GATE) { // a town gate. The wall's own stuff stands as a tall pier each side of the opening; this mark sits at the middle of the head, and the whole head is drawn from it:
          // on a palisade one great log across the posts with a little thatched roof riding on it, a shield hung under, a lantern at each end; on a stone or iron wall an arch from pier to pier with a battlement over it
          let gx = null, d0 = 0, d1 = 0; const PIER = (b) => b === B.LOG || b === B.MASONRY || b === B.STONE || b === B.IRONWALL || b === B.VOIDWALL || b === B.REGOLITH || b === B.BASALT || b === B.PLANKS;
          for (const A of ['x', 'z']) { let a = 0, b = 0; for (let d = 1; d <= 7 && !a; d++) if (PIER(A === 'x' ? get(lx - d, y, lz) : get(lx, y, lz - d))) a = d; for (let d = 1; d <= 7 && !b; d++) if (PIER(A === 'x' ? get(lx + d, y, lz) : get(lx, y, lz + d))) b = d; if (a && b && Math.abs(a - b) <= 1 && (!gx || a + b < d0 + d1)) { gx = A; d0 = a; d1 = b; } }
          if (!gx) continue;
          const pid = gx === 'x' ? get(lx - d0, y, lz) : get(lx, y, lz - d0), timber = pid === B.LOG || pid === B.PLANKS, al = gx === 'x' ? [1, 0] : [0, 1], ac = gx === 'x' ? [0, 1] : [1, 0], mx = lx + 0.5, mz = lz + 0.5, sk = skyAt(lx, y + 2, lz);
          const P = (a, c, yy) => [mx + al[0] * a + ac[0] * c, yy, mz + al[1] * a + ac[1] * c]; // along the gate, across it (the way you walk through), up
          const BX = (a0, a1, c0, c1, y0, y1, rnd, col, o) => { const p = P(a0, c0, y0), q = P(a1, c1, y1); op.blob(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), rnd, col, o); };
          const A0 = -d0, A1 = d1, AM = (A0 + A1) / 2, Y = y + 1, iron = [0.17, 0.18, 0.21], hv = U.hash3(wx, 7, wz, 411), HER = [[0.78, 0.2, 0.2], [0.2, 0.42, 0.75], [0.92, 0.72, 0.2], [0.24, 0.6, 0.36], [0.6, 0.3, 0.7]][Math.min(4, Math.floor(hv * 5))];
          if (world.preset.id === 'moon') { /* v350: the Moon's own gate, whatever its wall is made of. It was Earth's: a log and a thatched roof over the first wall, an arch with battlements and pennants over the others.
              Two pylons, each with a lit band let into it and a pale cap, and from cap to cap an arc of cold light with a finer one under it; a violet cut stone burns at the crown. Nothing hangs in the opening */
            const hull = [0.86, 0.89, 0.95], dk = [0.2, 0.22, 0.28], glow = [0.5, 0.98, 1.0], gl2 = [0.72, 1.0, 0.5]; op.curMat = 0;
            for (const a of [A0, A1]) { BX(a - 0.57, a + 0.57, -0.57, 0.57, Y - 1.5, Y - 1.32, 0.25, glow, { emis: true, sky: 1, n: 2 }); BX(a - 0.57, a + 0.57, -0.57, 0.57, Y - 0.62, Y - 0.44, 0.25, glow, { emis: true, sky: 1, n: 2 });
              BX(a - 0.62, a + 0.62, -0.62, 0.62, Y - 0.04, Y + 0.2, 0.3, dk, { sky: sk, n: 2 }); BX(a - 0.5, a + 0.5, -0.5, 0.5, Y + 0.16, Y + 1.2, 0.45, hull, { sky: sk, n: 3, tap: [1.0, 0.42] });
              const t = P(a, 0, Y + 1.36); op.ball(t[0], t[1], t[2], 0.2, gl2, { emis: true, sky: 1, n: 2 }); }
            const N = lod ? 8 : 18, arc = (lift, rise, r, col, in0) => { const pts = [], rr = []; for (let i = 0; i <= N; i++) { const t = i / N; pts.push(P(A0 + in0 + (A1 - A0 - 2 * in0) * t, 0, Y + lift + Math.sin(Math.PI * t) * rise)); rr.push(r); } op.tube(pts, rr, col, { emis: true, sky: 1, segs: lod ? 4 : 6, cap0: 'round', cap1: 'round' }); };
            arc(1.36, 1.5, 0.085, glow, 0); arc(0.5, 1.15, 0.04, gl2, 0.55);
            { const c = P(AM, 0, Y + 2.86), up = [c[0], c[1] + 0.62, c[2]], dn = [c[0], c[1] - 0.42, c[2]], q = [P(AM - 0.3, 0, Y + 2.86), P(AM, 0.3, Y + 2.86), P(AM + 0.3, 0, Y + 2.86), P(AM, -0.3, Y + 2.86)], hc = [0.8, 0.62, 1.0], e1 = [1, 1, 1]; /* violet: with the cyan of the arc and the lime of the bulbs it is the Moon's three lights. Not the shield's colour: that changes from gate to gate, and one town would have worn four */
              for (let i = 0; i < 4; i++) { const k = 0.8 + 0.2 * (i % 2), cc = [hc[0] * k, hc[1] * k, hc[2] * k], cd = [cc[0] * 0.78, cc[1] * 0.78, cc[2] * 0.78], a = q[i], b = q[(i + 1) % 4]; /* both ways round: it is seen from inside the town and from outside */
                op.quad([a, b, up, up], [cc, cc, cc, cc], e1.concat(1), true); op.quad([b, a, up, up], [cc, cc, cc, cc], e1.concat(1), true); op.quad([b, a, dn, dn], [cd, cd, cd, cd], e1.concat(1), true); op.quad([a, b, dn, dn], [cd, cd, cd, cd], e1.concat(1), true); } }
            op.curMat = 0; continue; }
          if (timber) { const WOOD = [0.5, 0.36, 0.2], DARK = [0.36, 0.25, 0.14], TH = BLOCKS[B.THATCH].top, ROPE = [0.74, 0.64, 0.44];
            op.curMat = 6;
            op.tube([P(A0 - 1.05, 0, Y + 0.3), P(AM, 0, Y + 0.36), P(A1 + 1.05, 0, Y + 0.3)], [0.34, 0.36, 0.34], WOOD, { sky: sk, segs: 9, cap0: 'flat', cap1: 'flat' }); // the head: one great log laid across the posts, its ends standing out past them
            op.tube([P(A0 + 0.3, 0, Y - 0.95), P(A1 - 0.3, 0, Y - 0.95)], [0.17, 0.17], DARK, { sky: sk, segs: 7, cap0: 'none', cap1: 'none' }); // the tie under it
            for (const [a, sg] of [[A0, 1], [A1, -1]]) op.tube([P(a + sg * 0.3, 0, Y - 2.25), P(a + sg * 1.2, 0, Y - 0.98)], [0.12, 0.12], DARK, { sky: sk, segs: 6, cap0: 'none', cap1: 'none' }); // a brace in each corner
            op.tube([P(AM, 0, Y - 0.95), P(AM, 0, Y + 0.1)], [0.11, 0.11], DARK, { sky: sk, segs: 6, cap0: 'none', cap1: 'none' });
            op.curMat = 0; for (const a of [A0, A1]) op.tube([P(a - 0.16, 0, Y + 0.31), P(a + 0.16, 0, Y + 0.31)], [0.385, 0.385], ROPE, { sky: sk, segs: 9, cap0: 'flat', cap1: 'flat' }); // lashed down with rope where it sits
            const e0 = A0 - 1.55, e1 = A1 + 1.55, ry = Y + 1.5, ey = Y + 0.66, hw = 1.25; // the roof: a little pitched roof of thatch riding on the head, wide enough to keep the rain off whoever stands in the gate
            op.curMat = 6; for (const a of [A0 - 0.7, AM, A1 + 0.7]) { op.tube([P(a, 0, Y + 0.6), P(a, 0, ry - 0.06)], [0.075, 0.075], DARK, { sky: sk, segs: 5, cap0: 'none', cap1: 'none' }); for (const sg of [-1, 1]) op.tube([P(a, 0, ry - 0.1), P(a, sg * (hw - 0.1), ey - 0.06)], [0.06, 0.06], DARK, { sky: sk, segs: 5, cap0: 'none', cap1: 'none' }); }
            op.curMat = 12; for (const sg of [-1, 1]) op.plate([P(e0, 0, ry), P(e1, 0, ry), P(e1 + 0.12, sg * hw, ey), P(e0 - 0.12, sg * hw, ey)], 0.17, [TH[0] * 0.98, TH[1] * 0.96, TH[2] * 0.9], { sky: sk, edge: [TH[0] * 0.7, TH[1] * 0.66, TH[2] * 0.55] });
            op.tube([P(e0 - 0.06, 0, ry + 0.06), P(e1 + 0.06, 0, ry + 0.06)], [0.18, 0.18], [TH[0] * 0.82, TH[1] * 0.78, TH[2] * 0.66], { sky: sk, segs: 7, cap0: 'round', cap1: 'round' });
            op.curMat = 0;
            let railUnder = false; for (let a = -d0 + 1; a <= d1 - 1 && !railUnder; a++) { const rb = get(lx + al[0] * a, y - 4, lz + al[1] * a); if ((rb === B.RAIL || rb === B.TRACK) && Math.abs(a - (AM)) < 1.6) railUnder = true; } /* v336: nothing hangs in a gateway the railway uses. The shield came down to head height and the bigger engine's chimney would have gone through it */
            const sy = Y - 1.72; if (!railUnder) BX(AM - 0.43, AM + 0.43, -0.075, 0.075, sy - 0.5, sy + 0.46, 0.8, HER, { sky: sk, n: 3, tap: [0.5, 1.0] }); // the shield of the place, hung under the tie on two chains
            if (!railUnder) for (const sg of [-1, 1]) { const b = P(AM, sg * 0.09, sy + 0.02); op.ball(b[0], b[1], b[2], 0.13, [0.95, 0.9, 0.76], { sky: sk, n: 2 }); op.tube([P(AM + sg * 0.3, 0, Y - 1.1), P(AM + sg * 0.3, 0, sy + 0.38)], [0.016, 0.016], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); }
            for (const a of [A0 - 0.9, A1 + 0.9]) { const t = P(a, 0, Y); op.tube([t, [t[0], Y - 0.44, t[2]]], [0.018, 0.018], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); // a lantern hangs from each end of the head
              op.blob(t[0] - 0.17, Y - 0.5, t[2] - 0.17, t[0] + 0.17, Y - 0.42, t[2] + 0.17, 0.6, iron, { sky: sk, n: 2 }); op.blob(t[0] - 0.13, Y - 0.8, t[2] - 0.13, t[0] + 0.13, Y - 0.48, t[2] + 0.13, 0.75, [1.0, 0.84, 0.46], { emis: true, sky: 1, n: 2 }); op.blob(t[0] - 0.1, Y - 0.86, t[2] - 0.1, t[0] + 0.1, Y - 0.79, t[2] + 0.1, 0.6, iron, { sky: sk, n: 2 }); }
          } else { const pal = world.preset.paletteRgb && world.preset.paletteRgb[pid], STN = pal ? pal[0] : BLOCKS[pid].top, SD = pal ? pal[1] : BLOCKS[pid].side, MT = MAT_OF[pid] || 14;
            const s0 = A0 + 0.5, s1 = A1 - 0.5, span = s1 - s0, yS = Y - 2.05, rise = 1.3, yT = Y + 0.34, hd = 0.5, N = lod ? 6 : 12, arc = (i) => yS + rise * Math.pow(Math.sin(Math.PI * i / N), 0.75);
            op.curMat = MT; // the head of the gate: a wall carried on an arch from pier to pier
            for (let i = 0; i < N; i++) { const a = s0 + span * i / N, b = s0 + span * (i + 1) / N, ya = arc(i), yb = arc(i + 1), sh = 0.9 + 0.1 * Math.sin(i * 1.7);
              for (const sg of [-1, 1]) op.quad([P(a, sg * hd, ya), P(b, sg * hd, yb), P(b, sg * hd, yT), P(a, sg * hd, yT)], [SD, SD, SD, SD].map(c => [c[0] * sh, c[1] * sh, c[2] * sh]), [sk, sk, sk, sk], false);
              const u = [SD[0] * 0.72, SD[1] * 0.72, SD[2] * 0.76]; op.quad([P(a, -hd, ya), P(b, -hd, yb), P(b, hd, yb), P(a, hd, ya)], [u, u, u, u], [sk * 0.8, sk * 0.8, sk * 0.8, sk * 0.8], false); }
            op.quad([P(s0, -hd, yT), P(s1, -hd, yT), P(s1, hd, yT), P(s0, hd, yT)], [STN, STN, STN, STN], [sk, sk, sk, sk], false);
            for (let i = 0; i <= N; i += lod ? 2 : 1) { const a = s0 + span * i / N, ya = arc(i); if (i % 2 === 0) BX(a - span / N * 0.48, a + span / N * 0.48, -hd - 0.05, hd + 0.05, ya - 0.06, ya + 0.34, 0.3, [STN[0] * 1.06, STN[1] * 1.06, STN[2] * 1.04], { sky: sk, n: 2 }); } // the ring of the arch: every other stone stands proud
            for (const a of [A0, A1]) BX(a - 0.62, a + 0.62, -0.62, 0.62, Y - 0.08, Y + 0.44, 0.25, STN, { sky: sk, n: 2 }); // a cap stone on each pier
            for (let a = s0 + 0.35; a < s1 - 0.1; a += 1.0) BX(a, a + 0.55, -hd, hd, yT - 0.05, yT + 0.52, 0.3, STN, { sky: sk, n: 2 }); // the battlement
            op.curMat = 0;
            for (const [a, sg] of [[A0, -1], [A1, 1]]) { const f = P(a, 0, Y + 0.4), top = Y + 2.5; op.tube([f, [f[0], top, f[2]]], [0.05, 0.035], iron, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); // a pennant on each pier
              op.plate([[f[0], top - 0.08, f[2]], [f[0] + al[0] * sg * 1.0 + ac[0] * 0.12, top - 0.34, f[2] + al[1] * sg * 1.0 + ac[1] * 0.12], [f[0], top - 0.62, f[2]]], 0.03, HER, { sky: sk }); }
            if (pid === B.IRONWALL || pid === B.VOIDWALL) for (let a = s0 + 0.3; a < s1 - 0.1; a += 0.45) { const i = (a - s0) / span * N, ya = yS + rise * Math.pow(Math.sin(Math.PI * i / N), 0.75), q = P(a, 0, ya); op.tube([[q[0], ya + 0.15, q[2]], [q[0], ya - 0.3, q[2]], [q[0], ya - 0.52, q[2]]], [0.05, 0.05, 0.006], iron, { sky: sk, segs: 5, cap0: 'none', cap1: 'none' }); } // an iron gate drawn up into the head, its teeth showing
          }
          op.curMat = 0; continue;
        }
        if (id === B.PALISADE) { // a palisade: two stout posts per block, pointed where the wall ends above
          const sk = skyAt(lx, y + 1, lz); const isP = (b) => b === B.PALISADE;
          const ax = (isP(get(lx + 1, y, lz)) || isP(get(lx - 1, y, lz))) ? 'x' : (isP(get(lx, y, lz + 1)) || isP(get(lx, y, lz - 1))) ? 'z' : 'x';
          const tip = !isP(get(lx, y + 1, lz)) && !isOpaque(get(lx, y + 1, lz)); const bark = [0.5, 0.36, 0.2]; const seed = wx * 3 + wz * 7;
          for (const t of [0.27, 0.73]) {
            const cx = ax === 'x' ? lx + t : lx + 0.5, cz = ax === 'x' ? lz + 0.5 : lz + t; const r = 0.23; const h0 = U.hash3(wx, t * 10, wz, 150);
            const path = [[cx, y - (isP(get(lx, y - 1, lz)) ? 0 : 0.1), cz], [cx, y + (tip ? 0.86 : 1.0), cz]]; const rad = [r, r]; /* v344 (the flicker scan): a post two blocks high is two tubes, and the upper began a hand below its own block, inside the top of the lower one: for that hand's height two skins of one post shared a place, each shaded its own way, and a band flickered round every post at the joint. On a palisade block the tube now starts at the joint */
            if (tip) { path.push([cx, y + 1.08 + h0 * 0.25, cz], [cx, y + 1.42 + h0 * 0.3, cz]); rad.push(r * 0.72, 0.01); }
            op.tube(path, rad, bark, { sky: sk, segs: 7, cap0: 'none', cap1: tip ? 'none' : 'none', shade: (p, nx, ny, nz, tt) => { const seg = Math.floor(Math.atan2(nx, nz) * 1.11 + 7); const k = U.hash3(seg, seed, Math.round(t * 10), 5); const m = (0.8 + k * 0.4) * (tt > 0.6 && tip ? 1.15 : 1); return [bark[0] * m, bark[1] * m, bark[2] * m]; } });
          }
          if (isP(get(lx, y - 1, lz)) || !isOpaque(get(lx, y - 1, lz))) {} // posts run on down; nothing to close
          // a binding rail between the posts
          const ry = y + 0.5 + U.hash3(wx, y, wz, 151) * 0.2; if (ax === 'x') op.box(lx, ry, lz + 0.42, lx + 1, ry + 0.1, lz + 0.58, [0.42, 0.3, 0.16], sk, false); else op.box(lx + 0.42, ry, lz, lx + 0.58, ry + 0.1, lz + 1, [0.42, 0.3, 0.16], sk, false);
          continue;
        }
        if (id === B.LAMP) { // a street lamp: an iron post with a caged lantern, or a lantern hung from a beam
          const sk = skyAt(lx, y, lz); const iron = [0.16, 0.17, 0.2], glass = [1.0, 0.86, 0.5]; const cx = lx + 0.5, cz = lz + 0.5;
          const hanging = isOpaque(get(lx, y + 1, lz)) && !isSolid(get(lx, y - 1, lz)); let ly;
          if (hanging) { op.tube([[cx, y + 1, cz], [cx, y + 0.74, cz]], [0.02, 0.02], iron, { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); ly = y + 0.3; }
          else { op.blob(cx - 0.2, y, cz - 0.2, cx + 0.2, y + 0.1, cz + 0.2, 0.5, iron, { sky: sk, n: 2 }); op.tube([[cx, y + 0.08, cz], [cx, y + 0.9, cz], [cx, y + 1.0, cz], [cx, y + 1.62, cz]], [0.065, 0.05, 0.07, 0.045], iron, { sky: sk, segs: 6, cap0: 'none', cap1: 'flat' }); ly = y + 1.62; }
          const w = 0.16, hgt = 0.32;
          op.blob(cx - w * 0.78, ly + 0.02, cz - w * 0.78, cx + w * 0.78, ly + hgt - 0.02, cz + w * 0.78, 0.2, glass, { emis: true, n: 1 });
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) op.box(cx + a * w - 0.018, ly, cz + b * w - 0.018, cx + a * w + 0.018, ly + hgt, cz + b * w + 0.018, iron, sk, false);
          op.box(cx - w - 0.03, ly - 0.03, cz - w - 0.03, cx + w + 0.03, ly + 0.01, cz + w + 0.03, iron, sk, false);
          op.blob(cx - w - 0.06, ly + hgt, cz - w - 0.06, cx + w + 0.06, ly + hgt + 0.17, cz + w + 0.06, 0.25, iron, { sky: sk, n: 2, tap: [1, 0.25] });
          op.ball(cx, ly + hgt + 0.2, cz, 0.035, iron, { sky: sk, n: 1 });
          continue;
        }
        if (id === B.FLOWERBOX) { // a window box against the wall behind it, spilling flowers
          const sk = skyAt(lx, y + 1, lz); let d = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpaque(get(lx + a, y, lz + b)) || isOpaque(get(lx + a, y - 1, lz + b))) { d = [a, b]; break; } if (!d) d = [0, -1];
          const cx = lx + 0.5 + d[0] * 0.34, cz = lz + 0.5 + d[1] * 0.34; const hw = d[0] ? 0.16 : 0.44, hd = d[0] ? 0.44 : 0.16; const wood = [0.44, 0.3, 0.15], soil = [0.25, 0.17, 0.1];
          op.box(cx - hw, y, cz - hd, cx + hw, y + 0.28, cz + hd, wood, sk, false); op.box(cx - hw + 0.04, y + 0.2, cz - hd + 0.04, cx + hw - 0.04, y + 0.29, cz + hd - 0.04, soil, sk, false);
          op.box(cx - hw - 0.03, y + 0.26, cz - hd - 0.03, cx + hw + 0.03, y + 0.3, cz + hd + 0.03, wood, sk, false); // the lip
          const h0 = U.hash3(wx, y, wz, 140); const cols = [[0.95, 0.3, 0.35], [0.98, 0.75, 0.2], [0.9, 0.9, 0.95], [0.75, 0.45, 0.9], [0.98, 0.55, 0.25]]; const c1 = cols[Math.floor(h0 * 5)], c2 = cols[(Math.floor(h0 * 5) + 2) % 5];
          for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6 - 0.5; const px = cx + (d[0] ? (U.hash3(wx, y, wz, 141 + k) - 0.5) * 0.16 : t * 0.8), pz = cz + (d[1] ? (U.hash3(wx, y, wz, 141 + k) - 0.5) * 0.16 : t * 0.8); const hh = 0.12 + U.hash3(wx, y, wz, 147 + k) * 0.14;
            op.blob(px - 0.09, y + 0.22, pz - 0.09, px + 0.09, y + 0.34 + hh * 0.3, pz + 0.09, 0.85, [0.28, 0.55, 0.22], { sky: sk, n: 1 }); op.ball(px + (U.hash3(wx, y, wz, 153 + k) - 0.5) * 0.06, y + 0.36 + hh, pz, 0.065, k % 2 ? c1 : c2, { sky: sk, n: 2 }); }
          continue;
        }
        // grass: a tuft of blades on every open grass top, and now and then a flower
        if (id === B.GRASS && y + 1 < WH && blocks[base + y + 1] === B.AIR) {
          const sk = skyAt(lx, y + 1, lz); const top0 = y + 1.0; const c00 = CHt(lx, lz) >= 0 ? CHt(lx, lz) : top0, c10 = CHt(lx + 1, lz) >= 0 ? CHt(lx + 1, lz) : top0, c01 = CHt(lx, lz + 1) >= 0 ? CHt(lx, lz + 1) : top0, c11 = CHt(lx + 1, lz + 1) >= 0 ? CHt(lx + 1, lz + 1) : top0;
          for (let i = 0; i < blades; i++) {
            const hx = U.hash3(wx, y, wz, 101 + i), hz = U.hash3(wx, y, wz, 201 + i), hh = U.hash3(wx, y, wz, 301 + i), ha = U.hash3(wx, y, wz, 401 + i);
            const bx = lx + 0.08 + hx * 0.84, bz = lz + 0.08 + hz * 0.84; const fx = bx - lx, fz = bz - lz; const top = U.lerp(U.lerp(c00, c10, fx), U.lerp(c01, c11, fx), fz); const hgt = 0.12 + hh * hh * 0.4; const a = ha * Math.PI; const w = 0.035 + hh * 0.025;
            const dx = Math.cos(a) * w, dz = Math.sin(a) * w; const lean = (hx - 0.5) * 0.18;
            const flower = U.hash3(wx, y, wz, 501 + i) < 0.05 && i === 0;
            const baseC = [tint[0] * 0.62, tint[1] * 0.66, tint[2] * 0.5], tipC = flower ? FLOWERS[Math.floor(hh * FLOWERS.length) % FLOWERS.length] : [tint[0] * 0.95 + 0.12, tint[1] * 1.0 + 0.06, tint[2] * 0.7];
            const tipY = top + hgt + (flower ? 0.12 : 0);
            gr.quad([[bx - dx, top + 0.001, bz - dz], [bx + dx, top + 0.001, bz + dz], [bx + lean * 0.5 + dx * 0.4, top + hgt * 0.6, bz + lean * 0.3 + dz * 0.4], [bx + lean * 0.5 - dx * 0.4, top + hgt * 0.6, bz + lean * 0.3 - dz * 0.4]], [baseC, baseC, [U.lerp(baseC[0], tipC[0], 0.6), U.lerp(baseC[1], tipC[1], 0.6), U.lerp(baseC[2], tipC[2], 0.6)], [U.lerp(baseC[0], tipC[0], 0.6), U.lerp(baseC[1], tipC[1], 0.6), U.lerp(baseC[2], tipC[2], 0.6)]], [sk, sk, sk, sk], false);
            const m0 = [bx + lean * 0.5 + dx * 0.4, top + hgt * 0.6, bz + lean * 0.3 + dz * 0.4], m1 = [bx + lean * 0.5 - dx * 0.4, top + hgt * 0.6, bz + lean * 0.3 - dz * 0.4], tp = [bx + lean, tipY, bz + lean * 0.6];
            const mc = [U.lerp(baseC[0], tipC[0], 0.6), U.lerp(baseC[1], tipC[1], 0.6), U.lerp(baseC[2], tipC[2], 0.6)];
            gr.quad([m1, m0, tp, tp], [mc, mc, tipC, tipC], [sk, sk, sk, sk], false);
            if (flower) { const fc = tipC; const s = 0.07; gr.quad([[tp[0] - s, tp[1], tp[2]], [tp[0], tp[1], tp[2] - s], [tp[0] + s, tp[1], tp[2]], [tp[0], tp[1], tp[2] + s]], [fc, fc, fc, fc], [sk, sk, sk, sk], false); }
          }
        }
        op.curMat = MAT_OF[id] || 0;
        if (isLeaf(id)) { // leaves: soft puffs that overlap into a canopy. Leaf blocks are grouped in 2x2x2 cells: the cell's even corner draws one big puff for all of them; a leaf whose cell corner is not a leaf draws its own small one
          const exposedAt = (x, yy, z) => { for (let f = 0; f < 6; f++) { const F = FACES[f]; const nid = get(x + F.n[0], yy + F.n[1], z + F.n[2]); if (!(isLeaf(nid) || isOpaque(nid))) return true; } return false; };
          const ax = lx - (wx & 1), ay = y - (y & 1), az = lz - (wz & 1); // this block's 2x2x2 cell; the first leaf in the cell draws one puff for all
          let first = true, any = false, nLeaf = 0, sx = 0, sy = 0, sz = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9, z1 = -9;
          for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const bx = ax + i, by = ay + j, bz = az + k; const b = get(bx, by, bz); if (!isLeaf(b)) continue; nLeaf++; sx += bx; sy += by; sz += bz; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); z0 = Math.min(z0, k); z1 = Math.max(z1, k); if (first && (bx !== lx || by !== y || bz !== lz)) { if (bx < lx || (bx === lx && (by < y || (by === y && bz < lz)))) first = false; } if (!any && exposedAt(bx, by, bz)) any = true; }
          if (!first || !any) continue;
          // the puff sits on the leaves it stands for: centred on them, stretched along whichever way they run (a hanging strand stays a strand)
          let cx = sx / nLeaf + 0.5, cy = sy / nLeaf + 0.5, cz = sz / nLeaf + 0.5;
          const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 61), h1 = U.hash3(wx, y, wz, 62), h2 = U.hash3(wx, y, wz, 63);
          const rs = 0.94 + h0 * 0.14, nd = id === B.NEEDLES; const rx = (0.66 + (x1 - x0) * 0.5) * rs * (nd ? 1.14 : 1), ry = (0.56 + (y1 - y0) * 0.44) * rs * (nd ? 0.62 : 1), rz = (0.66 + (z1 - z0) * 0.5) * rs * (nd ? 1.14 : 1); const r = Math.max(rx, rz); // a conifer's boughs lie in flat layers, wider than they are deep
          cx += (h1 - 0.5) * 0.2; cz += (h2 - 0.5) * 0.2; cy += (h0 - 0.5) * 0.12;
          let around = 0; for (let f = 0; f < 6; f++) { const F = FACES[f]; const nid = get(lx + F.n[0], y + F.n[1], lz + F.n[2]); if (isLeaf(nid) || isOpaque(nid)) around++; }
          const dark = 1 - 0.06 * Math.max(0, around - 2); // deeper in the crown, darker
          let c; if (id === B.NEEDLES) { const nv = 0.9 + h1 * 0.2; c = [0.19 * nv, 0.42 * nv, 0.3 * nv]; } else { const warm = id === B.BERRYLEAF ? 1 : 0; c = [tint[0] * (0.9 + warm * 0.25) * vr, tint[1] * 1.02 * vr, tint[2] * 0.72 * vr]; }
          const cc = chunkAt(lx, lz), bio = cc && cc.biome ? cc.biome[(((lx + 16) & 15) * CH) + ((lz + 16) & 15)] : -1;
          if (id !== B.NEEDLES && (bio === BIOME.PLAINS || bio === BIOME.FOREST)) { const au = U.vnoise2(wx, wz, 38, WORLD_W, world.seed + 1201), k = U.clamp((au - 0.6) / 0.08, 0, 1); if (k > 0) { const t = U.vnoise2(wx, wz, 19, WORLD_W, world.seed + 1203) < 0.5 ? [0.93, 0.7, 0.16] : [0.84, 0.33, 0.12]; const m = (0.85 + h1 * 0.3) * vr; c = [U.lerp(c[0], t[0] * m, k), U.lerp(c[1], t[1] * m, k), U.lerp(c[2], t[2] * m, k)]; } } // here and there a stand of trees has turned: gold in one place, red in another
          const hue = (h2 - 0.5) * 0.16; c = [c[0] * dark * (1 + hue), c[1] * dark, c[2] * dark * (1 - hue)]; // some puffs yellower, some bluer
          op.blob(cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz, 1, [c[0] * 1.1, c[1] * 1.1, c[2]], { sky: sk, n: lod || window.__lowGeo ? 2 : nLeaf >= 4 ? 5 : 4, under: [c[0] * 0.46, c[1] * 0.58, c[2] * 0.7], split: 0.0, soft: 0.8 }); /* rounder crowns, lit above and cool beneath, like the Kin */
          if (nd && nLeaf === 1 && !isLeaf(get(lx, y + 1, lz)) && !isLeaf(get(lx + 1, y, lz)) && !isLeaf(get(lx - 1, y, lz)) && !isLeaf(get(lx, y, lz + 1)) && !isLeaf(get(lx, y, lz - 1))) op.tube([[cx, cy - 0.1, cz], [cx, cy + 0.6, cz], [cx, cy + 1.25, cz]], [0.5, 0.26, 0.04], [c[0] * 1.1, c[1] * 1.1, c[2]], { sky: sk, segs: 6, cap0: 'none', cap1: 'round' }); // and the tree ends in a point
          if (!lod && !window.__lowGeo) for (let k = 0, NT = isMobile ? (nLeaf >= 4 ? 2 : 1) : 3; k < NT; k++) { const a = U.hash3(wx, y, wz, 70 + k) * 6.283, e = U.hash3(wx, y, wz, 73 + k), tr = (0.36 + e * 0.2) * Math.min(rx, rz), uy = 0.1 + 0.65 * U.hash3(wx, y, wz, 76 + k); const tx = cx + Math.cos(a) * (0.7 + 0.2 * e) * rx, ty = cy + uy * ry, tz = cz + Math.sin(a) * (0.7 + 0.2 * e) * rz, lt = 1.02 + 0.22 * uy; op.blob(tx - tr, ty - tr * 0.85, tz - tr, tx + tr, ty + tr * 0.85, tz + tr, 1, [c[0] * 1.1 * lt, c[1] * 1.1 * lt, c[2] * lt], { sky: sk, n: 2, under: [c[0] * 0.5, c[1] * 0.62, c[2] * 0.72], split: 0.0, soft: 0.8 }); } // smaller tufts break the outline: a crown is many clumps of leaf, not one ball
          if ((bio === BIOME.SNOW || (bio === BIOME.MOUNTAIN && y > 62)) && !isLeaf(get(Math.floor(cx), Math.floor(cy + ry + 0.7), Math.floor(cz)))) { const m0 = op.curMat; op.curMat = 5; op.blob(cx - rx * 0.84, cy + ry * 0.32, cz - rz * 0.84, cx + rx * 0.84, cy + ry * 1.05, cz + rz * 0.84, 1, [0.93, 0.95, 1.0], { sky: sk, n: 2 }); op.curMat = m0; } // in the cold country snow lies on the boughs
          if (id === B.BERRYLEAF) for (let k = 0; k < 3; k++) { const a = U.hash3(wx, y, wz, 64 + k) * 6.283, e = 0.2 + U.hash3(wx, y, wz, 67 + k) * 0.6; op.ball(cx + Math.cos(a) * r * 0.85, cy + r * 0.8 * (e - 0.4), cz + Math.sin(a) * r * 0.85, 0.08, [0.9, 0.15, 0.22], { sky: sk, n: 2 }); }
          continue;
        }
        if (id === B.PALMLOG) { // the lowest trunk block draws the whole palm: a curved trunk, a crown of arching fronds, coconuts. The trunk blocks above it draw nothing
          const isPalm = (b) => b === B.PALMLOG; const STEPS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
          if (STEPS.some(([a, b]) => isPalm(get(lx + a, y - 1, lz + b)))) continue;
          const dn = get(lx, y - 1, lz); const path = [[lx + 0.5, SOIL.has(dn) ? y - 0.6 : y, lz + 0.5]]; let px = lx, py = y, pz = lz;
          for (let k = 0; k < 16; k++) { path.push([px + 0.5, py + 0.5, pz + 0.5]); const st = STEPS.find(([a, b]) => isPalm(get(px + a, py + 1, pz + b))); if (!st) break; px += st[0]; pz += st[1]; py++; }
          const crownId = get(px, py + 1, pz); const crown = crownId === B.FROND || isLeaf(crownId);
          { const n0 = path.length, last = path[n0 - 1], prev = path[Math.max(0, n0 - 2)]; path.push([last[0] + (last[0] - prev[0]) * 0.5, last[1] + 0.5, last[2] + (last[2] - prev[2]) * 0.5]); } // the trunk top, carried on along its curve
          const sm = path.map((p, i) => (i === 0 || i === path.length - 1) ? p : [(path[i - 1][0] + 2 * p[0] + path[i + 1][0]) / 4, (path[i - 1][1] + 2 * p[1] + path[i + 1][1]) / 4, (path[i - 1][2] + 2 * p[2] + path[i + 1][2]) / 4]);
          const fine = []; for (let i = 0; i < sm.length; i++) { fine.push(sm[i]); if (i < sm.length - 1) fine.push([(sm[i][0] + sm[i + 1][0]) / 2, (sm[i][1] + sm[i + 1][1]) / 2, (sm[i][2] + sm[i + 1][2]) / 2]); }
          const N = fine.length; const hp = (k) => U.hash3(wx, y, wz, 130 + k);
          const sk = skyAt(lx, y + 1, lz), skc = skyAt(px, py + 2, pz);
          const bark = [0.58, 0.47, 0.31];
          op.tube(fine, fine.map((p, i) => { const t = i / (N - 1); return (0.4 - 0.13 * t) * (i % 2 ? 1 : 0.93) * (i === 0 ? 1.25 : 1); }), bark, { sky: sk, segs: 8, cap0: 'flat', cap1: crown ? 'none' : 'flat', shade: (p, nx, ny, nz, t) => { const ring = Math.round(t * (N - 1)); const k = U.hash3(ring, wx, wz, 7); const m = (ring % 2 ? 0.8 : 1.0) * (0.9 + k * 0.2); return [bark[0] * m, bark[1] * m, bark[2] * m]; } });
          if (crown) {
            const T = fine[N - 1]; const green = [0.2, 0.5, 0.19], tipc = [0.5, 0.64, 0.2], rib = [0.62, 0.66, 0.3], dead = [0.58, 0.45, 0.22];
            const frond = (a, L, lift, droopEnd, wmax, col, tcol, M) => { // one leaf: out along angle a, rising by lift then drooping droopEnd below the crown
              const dx = Math.cos(a), dz = Math.sin(a); const spine = [], ws = [];
              for (let i = 0; i <= M; i++) { const t = i / M; const yy = lift * Math.sin(Math.PI * t) * (1 - 0.3 * t) - droopEnd * t * t; spine.push([T[0] + dx * t * L, T[1] + yy, T[2] + dz * t * L]); ws.push((wmax * Math.sqrt(Math.sin(Math.PI * Math.min(0.999, t * 0.92 + 0.04))) * (1 - 0.3 * t) + 0.02) * (i % 2 ? 0.72 : 1)); }
              op.ribbon(spine, ws, col, { sky: skc, tip: tcol, rib, droop: 0.55 });
            };
            const nF = 9, a0 = hp(1) * 6.283;
            for (let k = 0; k < nF; k++) frond(a0 + k / nF * 6.283 + (hp(2 + k) - 0.5) * 0.45, 2.2 + hp(12 + k) * 0.9, 0.55 + hp(22 + k) * 0.5, 1.2 + hp(32 + k) * 0.5, 0.5, green, tipc, 10);
            for (let k = 0; k < 3; k++) frond(a0 + 0.7 + k / 3 * 6.283, 0.9 + hp(42 + k) * 0.4, 1.3, -0.1, 0.26, [0.3, 0.6, 0.24], [0.6, 0.72, 0.3], 6); // young fronds standing up from the heart
            for (let k = 0; k < 2; k++) { const a = a0 + 1.9 + k * 2.6; const dx = Math.cos(a), dz = Math.sin(a); const spine = [], ws = []; for (let i = 0; i <= 6; i++) { const t = i / 6; spine.push([T[0] + dx * (0.35 + 0.25 * t), T[1] - 0.1 - 1.7 * t * t, T[2] + dz * (0.35 + 0.25 * t)]); ws.push((0.3 * Math.sin(Math.PI * Math.min(0.999, t * 0.9 + 0.05)) + 0.02) * (i % 2 ? 0.72 : 1)); } op.ribbon(spine, ws, dead, { sky: skc, tip: [0.42, 0.32, 0.16], droop: 0.6 }); } // dead fronds hanging under the crown
            for (let k = 0; k < 4; k++) { const a = a0 + 0.4 + k * 1.5; op.ball(T[0] + Math.cos(a) * 0.24, T[1] - 0.18 - (k % 2) * 0.1, T[2] + Math.sin(a) * 0.24, 0.15, k % 2 ? [0.42, 0.29, 0.11] : [0.36, 0.34, 0.14], { sky: skc, n: 2 }); } // coconuts
          }
          continue;
        }
        if (id === B.LOG && typeof Sky !== 'undefined' && Sky.skyrootLog && Sky.skyrootLog(wx, y, wz)) continue; /* the Skyroot's own bark mesh draws these */
        if (id === B.LOG || id === B.BIRCHLOG) { // a free-standing log is round (a trunk, a post, a beam); one built into a wall stays square
          const isLog = (b) => b === B.LOG || b === B.BIRCHLOG; const free = (b) => !isOpaque(b) || isLog(b);
          const up = get(lx, y + 1, lz), dn = get(lx, y - 1, lz), xp = get(lx + 1, y, lz), xm = get(lx - 1, y, lz), zp = get(lx, y, lz + 1), zm = get(lx, y, lz - 1);
          const vy = isLog(up) || isLog(dn) || isLeaf(up), vx = isLog(xp) || isLog(xm), vz = isLog(zp) || isLog(zm);
          let axis = 'y'; if (!vy && (vx || vz)) axis = vx ? 'x' : 'z';
          const perp = axis === 'y' ? [xp, xm, zp, zm] : axis === 'x' ? [up, dn, zp, zm] : [up, dn, xp, xm];
          if (!isLog(up) && !isLog(dn) && [up, xp, xm, zp, zm].some(isLeaf) && ![up, dn, xp, xm, zp, zm].some((b) => isOpaque(b) && !isLog(b))) { // a bough inside a crown: a limb reaching out from the trunk, never a block of wood
            let from = null; for (const dy of [0, -1]) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (isLog(get(lx + a, y + dy, lz + b))) { from = [lx + a + 0.5, y + dy + 0.5, lz + b + 0.5]; break; } if (from) break; }
            if (from) { const to = [lx + 0.5, y + 0.6, lz + 0.5]; op.tube([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.1, (from[2] + to[2]) / 2], [to[0] + (to[0] - from[0]) * 0.3, to[1] + 0.25, to[2] + (to[2] - from[2]) * 0.3]], [0.26, 0.2, 0.1], id === B.BIRCHLOG ? [0.8, 0.72, 0.6] : [0.5, 0.36, 0.2], { sky: skyAt(lx, y + 1, lz), segs: 5, cap0: 'none', cap1: 'round' }); }
            continue; }
          { // a tree is drawn whole by the lowest log of its trunk: one stem that tapers and leans a little, its roots running into the ground and its limbs up into the crown. The logs above draw nothing: no stack of cylinders
            let yb = y; while (y - yb < 24 && isLog(get(lx, yb - 1, lz))) yb--; let yt = y; while (yt - y < 24 && isLog(get(lx, yt + 1, lz))) yt++;
            const crown = get(lx, yt + 1, lz), single = !(isLog(get(lx + 1, yb, lz)) || isLog(get(lx - 1, yb, lz)) || isLog(get(lx, yb, lz + 1)) || isLog(get(lx, yb, lz - 1)));
            if (isLeaf(crown) && yt - yb >= 2 && single && SOIL.has(get(lx, yb - 1, lz))) {
              if (y !== yb) continue;
              const H = yt - yb + 1, sk = skyAt(lx, yt + 1, lz), birch = id === B.BIRCHLOG, pine = crown === B.NEEDLES, sd = wx * 7 + wz * 13, hA = U.hash3(wx, 3, wz, 211), hB = U.hash3(wx, 4, wz, 212);
              const rb = birch ? 0.3 : pine ? 0.4 : 0.47, tipR = birch ? 0.13 : pine ? 0.12 : 0.24, lean = birch ? 0.36 : pine ? 0.1 : 0.24, gy = gnd(lx, yb, lz);
              const at = (t) => [lx + 0.5 + Math.sin(hA * 6.283 + t * 2.3) * lean * t * t + (hB - 0.5) * lean * t, yb + t * (H + 0.5), lz + 0.5 + Math.cos(hB * 6.283 + t * 1.9) * lean * t * t - (hA - 0.5) * lean * t];
              const pts = [[lx + 0.5, Math.min(gy, yb) - 0.9, lz + 0.5]], rad = [rb * 1.6], NP = Math.max(4, Math.min(9, H + 1));
              for (let i = 0; i <= NP; i++) { const t = i / NP; pts.push(at(t)); rad.push((rb + (tipR - rb) * Math.pow(t, 0.85)) * (i === 0 ? 1.3 : i === 1 ? 1.07 : 1)); }
              const base = birch ? [0.8, 0.72, 0.6] : pine ? [0.42, 0.29, 0.2] : [0.5, 0.36, 0.2];
              op.tube(pts, rad, base, { sky: sk, segs: 9, cap0: 'flat', cap1: 'round', shade: (p, nx, ny, nz) => { const k = U.hash3(Math.floor(Math.atan2(nx, nz) * 1.6 + 8), sd, 3, 5), m = 0.8 + k * 0.36; if (birch && k < 0.14) return [0.52, 0.44, 0.34]; return [base[0] * m, base[1] * m, base[2] * m]; } }); // bark in long ridges from root to crown
              for (let k = 0; k < (birch ? 3 : 4); k++) { const a = (k + U.hash3(wx, 88 + k, wz, 5) * 0.8) * (birch ? 2.094 : 1.5708) + hB * 6, L = (0.8 + U.hash3(wx, 92 + k, wz, 5) * 0.5) * (rb / 0.47 + 0.25), dx = Math.cos(a), dz = Math.sin(a); op.tube([[lx + 0.5 + dx * rb * 0.5, yb + 0.45, lz + 0.5 + dz * rb * 0.5], [lx + 0.5 + dx * L * 0.6, gy + 0.1, lz + 0.5 + dz * L * 0.6], [lx + 0.5 + dx * L, gy - 0.15, lz + 0.5 + dz * L]], [rb * 0.5, rb * 0.34, rb * 0.12], base, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); }
              if (!pine) for (let k = 0; k < 4; k++) { const tt = 0.64 + 0.28 * U.hash3(wx, 96 + k, wz, 5), o = at(tt), a = (k + U.hash3(wx, 100 + k, wz, 5) * 0.7) * 1.5708 + hA * 6, L = (birch ? 1.0 : 1.5) + U.hash3(wx, 104 + k, wz, 5) * (birch ? 0.7 : 1.1), dx = Math.cos(a), dz = Math.sin(a), rise = 0.8 + U.hash3(wx, 108 + k, wz, 5), r0 = (rb + (tipR - rb) * tt) * 0.62; op.tube([o, [o[0] + dx * L * 0.5, o[1] + rise * 0.4, o[2] + dz * L * 0.5], [o[0] + dx * L, o[1] + rise, o[2] + dz * L]], [r0, r0 * 0.7, r0 * 0.3], base, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); }
              continue; }
            if (crown === B.PLANKS && yt - yb >= 1 && single && yt <= SEA && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = get(lx + a, yb, lz + b); return n === B.WATER || n === B.BRINE; })) { /* only a post standing in water: a prop under a mine roof is not a pile, and used to come out as a bowed pole on splayed roots */ // a pile under a deck: one bowed pole standing in the water on splayed roots, like a mangrove, and no stack of logs
              if (y !== yb) continue;
              const sk = skyAt(lx, yt + 1, lz), hA = U.hash3(wx, 3, wz, 221), hB = U.hash3(wx, 4, wz, 222), top = yt + 1.0, bow = 0.16, pc = [0.36, 0.27, 0.17];
              const at = (t) => [lx + 0.5 + Math.sin(t * 3.1416) * bow * (hA - 0.5) * 2, yb - 0.6 + t * (top - yb + 0.6), lz + 0.5 + Math.sin(t * 3.1416) * bow * (hB - 0.5) * 2];
              op.tube([at(0), at(0.3), at(0.6), at(1)], [0.3, 0.25, 0.22, 0.21], pc, { sky: sk, segs: 7, cap0: 'flat', cap1: 'flat' });
              for (let k = 0; k < 3; k++) { const a = (k + hA) * 2.094, o = at(0.62), L = 1.0 + 0.4 * U.hash3(wx, 5 + k, wz, 223), dx = Math.cos(a), dz = Math.sin(a); op.tube([o, [o[0] + dx * L * 0.55, o[1] - (o[1] - yb) * 0.45, o[2] + dz * L * 0.55], [o[0] + dx * L, yb - 0.5, o[2] + dz * L]], [0.12, 0.1, 0.07], pc, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); }
              continue; } }
          if (axis === 'y' && perp.every(free)) { // a trunk four logs thick is one great round bole, drawn by the log at its low corner
            let sq = null; for (const sx of [0, -1]) for (const sz of [0, -1]) if (!sq && isLog(get(lx + sx, y, lz + sz)) && isLog(get(lx + sx + 1, y, lz + sz)) && isLog(get(lx + sx, y, lz + sz + 1)) && isLog(get(lx + sx + 1, y, lz + sz + 1))) sq = [sx, sz];
            if (sq) { if (sq[0] === 0 && sq[1] === 0) { const sk = skyAt(lx, y + 1, lz); const all = (dy) => isLog(get(lx, y + dy, lz)) && isLog(get(lx + 1, y + dy, lz)) && isLog(get(lx, y + dy, lz + 1)) && isLog(get(lx + 1, y + dy, lz + 1)); const seed = wx * 7 + wz * 13;
                const y0 = (!isLog(dn) && SOIL.has(dn)) ? y - 0.6 : y; const flare = !all(-1) ? 1.22 : 1.08, top = !all(1) ? 0.98 : 1.08;
                op.tube([[lx + 1, y0, lz + 1], [lx + 1, y + 0.45, lz + 1], [lx + 1, y + 1, lz + 1]], [flare, 1.08, top], [0.5, 0.36, 0.2], { sky: sk, segs: 12, cap0: all(-1) ? 'none' : 'flat', cap1: all(1) ? 'none' : 'round', shade: (p, nx, ny, nz) => { const k = U.hash3(Math.floor(Math.atan2(nx, nz) * 2.2 + 12), seed, 3, 5); const m = 0.76 + k * 0.42; return [0.5 * m, 0.36 * m, 0.2 * m]; } }); }
              continue; } }
          if (perp.every(free)) {
            const sk = skyAt(lx, y + 1, lz); const birch = id === B.BIRCHLOG; const base = birch ? [0.8, 0.72, 0.6] : [0.5, 0.36, 0.2];
            const a0 = [lx + 0.5, y + 0.5, lz + 0.5], a1 = [lx + 0.5, y + 0.5, lz + 0.5]; const n0 = axis === 'y' ? dn : axis === 'x' ? xm : zm, n1 = axis === 'y' ? up : axis === 'x' ? xp : zp;
            if (axis === 'y') { a0[1] = (!isLog(dn) && SOIL.has(dn)) ? y - 0.5 : y; a1[1] = y + 1; } else if (axis === 'x') { a0[0] = lx; a1[0] = lx + 1; } else { a0[2] = lz; a1[2] = lz + 1; }
            const rr = birch ? 0.4 : 0.5; const seed = wx * 7 + wz * 13 + y;
            const foot = axis === 'y' && !isLog(dn) && SOIL.has(dn); // the foot of a trunk spreads and goes well down into the ground, so it never stands on a slope like a post
            op.tube(foot ? [[a0[0], y - 1.0, a0[2]], [a0[0], y + 0.3, a0[2]], a1] : [a0, a1], foot ? [rr * 1.4, rr * 1.08, rr] : [rr, rr], base, { sky: sk, segs: 11, cap0: isLog(n0) ? 'none' : 'flat', cap1: isLog(n1) || isLeaf(n1) ? 'none' : 'flat', shade: (p, nx, ny, nz, t) => { const seg = Math.floor(Math.atan2(nx, nz) * 1.27 + 8) ; const k = U.hash3(seg, seed, 3, 5); if (birch) { const mb = 0.86 + k * 0.24; return k < 0.14 ? [0.52, 0.44, 0.34] : [0.8 * mb, 0.72 * mb, 0.6 * mb]; } const m = 0.78 + k * 0.4; return [0.5 * m, 0.36 * m, 0.2 * m]; } });
            if (axis === 'y') { let yy = y; while (yy - y < 16 && isLog(get(lx, yy + 1, lz))) yy++; const topLeaf = get(lx, yy + 1, lz);
              if (foot && isLeaf(topLeaf) && yy - y >= 2) { const gy = gnd(lx, y, lz); for (let k = 0; k < 4; k++) { const a = (k + U.hash3(wx, y, wz, 88 + k) * 0.8) * 1.5708 + (seed % 7), L = 0.85 + U.hash3(wx, y, wz, 92 + k) * 0.45, dx = Math.cos(a), dz = Math.sin(a); op.tube([[lx + 0.5 + dx * rr * 0.5, y + 0.42, lz + 0.5 + dz * rr * 0.5], [lx + 0.5 + dx * L * 0.62, gy + 0.1, lz + 0.5 + dz * L * 0.62], [lx + 0.5 + dx * L, gy - 0.14, lz + 0.5 + dz * L]], [rr * 0.5, rr * 0.34, rr * 0.12], base, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); } } // a tree's roots run out from its foot and into the ground
              if (yy === y && isLeaf(up) && up !== B.NEEDLES && isLog(dn)) for (let k = 0; k < 4; k++) { const a = (k + U.hash3(wx, y, wz, 96 + k) * 0.7) * 1.5708 + (seed % 5), L = 1.3 + U.hash3(wx, y, wz, 100 + k) * 0.9, dx = Math.cos(a), dz = Math.sin(a), rise = 0.9 + U.hash3(wx, y, wz, 104 + k) * 0.9; op.tube([[lx + 0.5, y + 0.55, lz + 0.5], [lx + 0.5 + dx * L * 0.5, y + 0.9 + rise * 0.35, lz + 0.5 + dz * L * 0.5], [lx + 0.5 + dx * L, y + 1 + rise, lz + 0.5 + dz * L]], [rr * 0.6, rr * 0.4, rr * 0.16], base, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); } } // and at its top the trunk forks into limbs that reach up into the crown
            continue;
          }
        }
        if (id === B.FROND) { // a palm frond: a long drooping leaf pointing away from the trunk. The crown of a standing palm is drawn by its trunk
          if (get(lx, y - 1, lz) === B.PALMLOG) continue;
          const sk = skyAt(lx, y + 1, lz); let dir = null;
          for (let d = 1; d <= 3 && !dir; d++) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { for (const dy of [0, -1, 1, -2]) { const b = get(lx + ax * d, y + dy, lz + az * d); if (b === B.LOG) { const l = Math.hypot(ax, az); dir = [-ax / l, -az / l]; break; } } if (dir) break; }
          if (!dir) { const a = U.hash3(wx, y, wz, 83) * 6.283; dir = [Math.cos(a), Math.sin(a)]; }
          const L = 1.9, pts = [], n = 6; const ox0 = lx + 0.5 - dir[0] * 0.6, oz0 = lz + 0.5 - dir[1] * 0.6;
          for (let i = 0; i <= n; i++) { const t = i / n; const w = 0.3 * Math.sin(Math.min(1, t * 1.3) * 3.14) * (i % 2 ? 1 : 0.6); const hgt = 0.5 + 0.6 * Math.sin(t * 2.2) - t * t * 1.3; pts.push([ox0 + dir[0] * t * L - dir[1] * w, y + hgt, oz0 + dir[1] * t * L + dir[0] * w]); }
          for (let i = n - 1; i >= 1; i--) { const t = i / n; const w = 0.3 * Math.sin(Math.min(1, t * 1.3) * 3.14) * (i % 2 ? 1 : 0.6); const hgt = 0.5 + 0.6 * Math.sin(t * 2.2) - t * t * 1.3; pts.push([ox0 + dir[0] * t * L + dir[1] * w, y + hgt, oz0 + dir[1] * t * L - dir[0] * w]); }
          op.plate(pts, 0.03, [tint[0] * 0.85, tint[1] * 1.02, tint[2] * 0.7], { sky: sk, edge: [tint[0] * 0.6, tint[1] * 0.75, tint[2] * 0.5] });
          continue;
        }
        if (id === B.BOULDER) { // a rounded rock, bigger than its block, sitting in the ground
          const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 84), h1 = U.hash3(wx, y, wz, 85); const gy = gnd(lx, y, lz);
          const stonePal = world.preset.paletteRgb && world.preset.paletteRgb[B.STONE]; const sc = stonePal ? stonePal[1] : BLOCKS[B.STONE].side; const c = [sc[0] * (0.85 + h0 * 0.2), sc[1] * (0.85 + h0 * 0.2), sc[2] * (0.88 + h0 * 0.2)];
          op.push(); op.rotate(0.15, h1 * 6.283, 0.1, [lx + 0.5, gy + 0.3, lz + 0.5]);
          op.blob(lx - 0.25 - h1 * 0.2, gy - 0.35, lz - 0.2, lx + 1.25 + h0 * 0.2, gy + 0.75 + h0 * 0.3, lz + 1.2, 0.75, c, { sky: sk, n: 3, tap: [1.08, 0.78] });
          op.pop();
          if (typeof Solids !== 'undefined') Solids.add(world, { id: 'rock:' + wx + ',' + y + ',' + wz, t: 'cyl', x: wx + 0.5, z: wz + 0.5, r: 0.7 + (h0 + h1) * 0.05, y0: gy - 0.2, y1: gy + 0.66 + h0 * 0.28 }); /* v342: the rock is drawn half as wide again as the block it stands for; it stops you as the round thing it is, and you can stand on it */
          if (h0 > 0.5) op.blob(lx + 0.2, gy + 0.55 + h0 * 0.3, lz + 0.15, lx + 0.9, gy + 0.8 + h0 * 0.3, lz + 0.85, 0.9, [0.4, 0.55, 0.28], { sky: sk, n: 2 }); // a cushion of moss
          continue;
        }
        if (id === B.MUSHROOM) { // one big or a few small: a pale stem and a red or brown cap
          const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 86); const red = h0 < 0.55; const cap = red ? [0.8, 0.22, 0.2] : [0.62, 0.45, 0.28], stem = [0.92, 0.88, 0.78]; const gy = gnd(lx, y, lz);
          const n = h0 < 0.35 ? 1 : 3;
          for (let k = 0; k < n; k++) { const a = U.hash3(wx, y, wz, 87 + k) * 6.283; const cx = lx + 0.5 + (n > 1 ? Math.cos(a) * 0.26 : 0), cz = lz + 0.5 + (n > 1 ? Math.sin(a) * 0.26 : 0); const hgt = n > 1 ? 0.22 + U.hash3(wx, y, wz, 90 + k) * 0.16 : 0.45; const rc = n > 1 ? 0.14 : 0.32;
            op.tube([[cx, gy, cz], [cx, gy + hgt, cz]], [rc * 0.4, rc * 0.32], stem, { sky: sk, segs: 6, cap0: 'none', cap1: 'none' });
            op.blob(cx - rc, gy + hgt - rc * 0.5, cz - rc, cx + rc, gy + hgt + rc * 0.75, cz + rc, 0.9, cap, { sky: sk, n: 3, tap: [1, 0.7] });
            if (red) for (let d = 0; d < 3; d++) { const b = U.hash3(wx, y, wz, 93 + d + k * 3) * 6.283; op.ball(cx + Math.cos(b) * rc * 0.55, gy + hgt + rc * 0.5, cz + Math.sin(b) * rc * 0.55, rc * 0.18, [0.98, 0.95, 0.9], { sky: sk, n: 1 }); } }
          continue;
        }
        if (id === B.FLOWERS) { // a clump of wildflowers: stems, round heads, a couple of leaves
          const sk = skyAt(lx, y + 1, lz); const h0 = U.hash3(wx, y, wz, 96); const gy = gnd(lx, y, lz);
          const cols = [[0.98, 0.85, 0.2], [0.95, 0.95, 0.95], [0.9, 0.35, 0.55], [0.55, 0.5, 0.98], [0.98, 0.5, 0.25]]; const c = cols[Math.floor(h0 * cols.length)];
          for (let k = 0; k < 5; k++) { const a = U.hash3(wx, y, wz, 97 + k) * 6.283, d = 0.1 + U.hash3(wx, y, wz, 102 + k) * 0.3; const cx = lx + 0.5 + Math.cos(a) * d, cz = lz + 0.5 + Math.sin(a) * d; const hgt = 0.3 + U.hash3(wx, y, wz, 107 + k) * 0.3;
            op.tube([[cx, gy, cz], [cx + 0.03, gy + hgt, cz]], [0.02, 0.015], [0.3, 0.55, 0.22], { sky: sk, segs: 4, cap0: 'none', cap1: 'none' }); op.ball(cx + 0.03, gy + hgt + 0.03, cz, 0.065, k % 3 === 2 ? cols[(Math.floor(h0 * 5) + 1) % 5] : c, { sky: sk, n: 2 }); }
          op.plate([[lx + 0.3, gy + 0.01, lz + 0.4], [lx + 0.1, gy + 0.12, lz + 0.15], [lx + 0.35, gy + 0.08, lz + 0.2]], 0.01, [0.3, 0.58, 0.24], { sky: sk }); op.plate([[lx + 0.6, gy + 0.01, lz + 0.6], [lx + 0.9, gy + 0.14, lz + 0.8], [lx + 0.65, gy + 0.1, lz + 0.85]], 0.01, [0.32, 0.6, 0.25], { sky: sk });
          continue;
        }
        if (id === B.PEBBLES) { // a few small stones
          const sk = skyAt(lx, y + 1, lz); const stonePal = world.preset.paletteRgb && world.preset.paletteRgb[B.STONE]; const sc = stonePal ? stonePal[1] : BLOCKS[B.STONE].side; const gy = gnd(lx, y, lz);
          for (let k = 0; k < 4; k++) { const a = U.hash3(wx, y, wz, 110 + k) * 6.283, d = U.hash3(wx, y, wz, 114 + k) * 0.32; const r = 0.07 + U.hash3(wx, y, wz, 118 + k) * 0.09; const cx = lx + 0.5 + Math.cos(a) * d, cz = lz + 0.5 + Math.sin(a) * d; const m = 0.8 + U.hash3(wx, y, wz, 122 + k) * 0.35; op.blob(cx - r, gy - r * 0.4, cz - r, cx + r, gy + r * 0.7, cz + r, 0.8, [sc[0] * m, sc[1] * m, sc[2] * m], { sky: sk, n: 2 }); }
          continue;
        }
        if (id === B.BERRY) { // a bush: three leafy mounds and a scatter of red berries
          const sk = skyAt(lx, y + 1, lz); const g1 = [0.27, 0.55, 0.24], g2 = [0.34, 0.64, 0.27]; const gy = gnd(lx, y, lz);
          const h0 = U.hash3(wx, y, wz, 40);
          op.blob(lx + 0.1, gy, lz + 0.12, lx + 0.68, gy + 0.62, lz + 0.7, 0.85, g1, { sky: sk, n: 3 }); op.blob(lx + 0.35, gy, lz + 0.3, lx + 0.92, gy + 0.7 + h0 * 0.1, lz + 0.9, 0.85, g2, { sky: sk, n: 3 }); op.blob(lx + 0.22, gy + 0.2, lz + 0.05, lx + 0.8, gy + 0.78, lz + 0.6, 0.85, g1, { sky: sk, n: 3 });
          for (let k = 0; k < 7; k++) { const a = U.hash3(wx, y, wz, 50 + k) * 6.283, e = 0.3 + U.hash3(wx, y, wz, 60 + k) * 0.5; const bx = lx + 0.5 + Math.cos(a) * 0.36, bz = lz + 0.5 + Math.sin(a) * 0.36, by = gy + 0.25 + e * 0.5; op.ball(bx, by, bz, 0.07, [0.88, 0.14, 0.22], { sky: sk, n: 2 }); }
          continue;
        }
        if (id === B.CAMPFIRE) { // a ring of stones, crossed logs, a tall blue flame (this fire is a camp's heart, not an ordinary fire)
          const sk = skyAt(lx, y + 1, lz); const gy = gnd(lx, y, lz);
          for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.3; const r = 0.42; const st = 0.1 + U.hash3(wx, y, wz, 30 + k) * 0.05; op.blob(lx + 0.5 + Math.cos(a) * r - st, gy, lz + 0.5 + Math.sin(a) * r - st, lx + 0.5 + Math.cos(a) * r + st, gy + st * 1.6, lz + 0.5 + Math.sin(a) * r + st, 0.6, [0.44, 0.43, 0.47], { sky: sk, n: 2 }); }
          op.tube([[lx + 0.18, gy + 0.14, lz + 0.3], [lx + 0.82, gy + 0.14, lz + 0.7]], [0.07, 0.07], [0.36, 0.25, 0.14], { sky: sk, segs: 6 }); op.tube([[lx + 0.2, gy + 0.26, lz + 0.72], [lx + 0.8, gy + 0.26, lz + 0.28]], [0.07, 0.07], [0.33, 0.23, 0.12], { sky: sk, segs: 6 });
          const fl = 0.08 * Math.sin(U.hash3(wx, y, wz, 9) * 6);
          op.blob(lx + 0.28, gy + 0.2, lz + 0.28, lx + 0.72, gy + 0.85 + fl, lz + 0.72, 1, [0.45, 0.9, 1.0], { emis: true, n: 3, tap: [1, 0.25] });
          op.blob(lx + 0.38, gy + 0.32, lz + 0.38, lx + 0.62, gy + 1.0 + fl, lz + 0.62, 1, [0.88, 1.0, 1.0], { emis: true, n: 2, tap: [1, 0.2] });
          continue;
        }
        if (id === B.PORTAL) {
          const sk = skyAt(lx, y, lz); const stone = [0.3, 0.32, 0.42]; const glow = [0.45, 0.85, 1.0];
          op.box(lx + 0.05, y, lz + 0.35, lx + 0.25, y + 2.3, lz + 0.65, stone, sk, false); op.box(lx + 0.75, y, lz + 0.35, lx + 0.95, y + 2.3, lz + 0.65, stone, sk, false); op.box(lx + 0.05, y + 2.3, lz + 0.35, lx + 0.95, y + 2.55, lz + 0.65, stone, sk, false);
          op.box(lx + 0.25, y + 0.05, lz + 0.46, lx + 0.75, y + 2.3, lz + 0.54, glow, 1, true);
          continue;
        }
        if (id === B.DOOR || id === B.DOOR_OPEN) {
          const sk = skyAt(lx, y, lz); const wood = [0.6, 0.46, 0.27], dark = [0.42, 0.31, 0.17];
          const sxS = isSolid(blocks[((lx - 1 + CH) % CH * CH + lz) * WH + y]) || isSolid(blocks[((lx + 1) % CH * CH + lz) * WH + y]); // neighbours along x: the door spans x
          /* v343 (the flicker scan, t-zfight.js): a door two blocks high is two door blocks, and each of them drew a whole leaf 1.95 high. So the top of the lower leaf and the bottom of the upper one lay in the same place,
             in the same wood but each lit by its own block's sky, and the pixels took turns. Each block now draws its own part of the one leaf: a full block where another door block stands on it, 0.95 at the top. One handle, on the lower */
          const isD = (q) => q === B.DOOR || q === B.DOOR_OPEN, onD = isD(get(lx, y - 1, lz)), dh = isD(get(lx, y + 1, lz)) ? 1 : onD ? 0.95 : 1.95;
          if (id === B.DOOR) { if (sxS) op.box(lx + 0.02, y, lz + 0.4, lx + 0.98, y + dh, lz + 0.6, wood, sk, false); else op.box(lx + 0.4, y, lz + 0.02, lx + 0.6, y + dh, lz + 0.98, wood, sk, false); }
          else { if (sxS) op.box(lx + 0.02, y, lz + 0.02, lx + 0.22, y + dh, lz + 0.98, wood, sk, false); else op.box(lx + 0.02, y, lz + 0.02, lx + 0.98, y + dh, lz + 0.22, wood, sk, false); }
          /* the handle. It was a little dark box in the very middle of the block: inside the wood of a shut door, where nobody ever saw it, and hanging in the air of an open doorway. Now it is a bar through the leaf near its edge */
          if (!onD) { const hy0 = y + 0.86, hy1 = y + 0.97; if (id === B.DOOR) { if (sxS) op.box(lx + 0.8, hy0, lz + 0.33, lx + 0.88, hy1, lz + 0.67, dark, sk, false); else op.box(lx + 0.33, hy0, lz + 0.8, lx + 0.67, hy1, lz + 0.88, dark, sk, false); }
            else { if (sxS) op.box(lx + 0.03, hy0, lz + 0.8, lx + 0.29, hy1, lz + 0.88, dark, sk, false); else op.box(lx + 0.8, hy0, lz + 0.03, lx + 0.88, hy1, lz + 0.29, dark, sk, false); } }
          continue;
        }
        if (id === B.GLOWWORM) { // a fat little segmented worm, its back glowing, curled in the grass
          const sk = skyAt(lx, y, lz); const g = [0.85, 1.0, 0.42], gd = [0.5, 0.78, 0.26]; const gy = gnd(lx, y, lz);
          const h0 = U.hash3(wx, y, wz, 71), h1 = U.hash3(wx, y, wz, 72), a0 = U.hash3(wx, y, wz, 73) * 6.283;
          const cx = lx + 0.3 + h0 * 0.4, cz = lz + 0.3 + h1 * 0.4; const path = [], rr = [];
          for (let k = 0; k <= 5; k++) { const t = k / 5; const a = a0 + t * 1.6; path.push([cx + Math.cos(a) * 0.2 * t, gy + 0.06 + Math.sin(t * 3.14) * 0.03, cz + Math.sin(a) * 0.2 * t]); rr.push(k === 5 ? 0.03 : 0.065 - t * 0.02); }
          op.tube(path, rr, gd, { sky: sk, segs: 6, cap0: 'round', cap1: 'round' });
          for (let k = 1; k <= 4; k++) { const p0 = path[k]; op.ball(p0[0], p0[1] + 0.035, p0[2], 0.03, g, { emis: true, n: 2 }); }
          op.ball(path[0][0], path[0][1] + 0.01, path[0][2], 0.05, g, { emis: true, n: 2 }); // the lit head
          continue;
        }
        if (id === B.CHEST) { // a strongbox: planked body, a domed lid, iron bands and a brass lock
          const sk = skyAt(lx, y + 1, lz); const wood = [0.6, 0.44, 0.22], dark = [0.42, 0.3, 0.14], iron = [0.5, 0.52, 0.58], brass = [0.9, 0.72, 0.3];
          op.blob(lx + 0.08, y, lz + 0.12, lx + 0.92, y + 0.56, lz + 0.88, 0.12, wood, { sky: sk, n: 2 });
          op.blob(lx + 0.06, y + 0.5, lz + 0.1, lx + 0.94, y + 0.84, lz + 0.9, 0.55, dark, { sky: sk, n: 3, tap: [1, 0.86] });
          for (const bz of [0.3, 0.7]) { op.box(lx + 0.05, y + 0.02, lz + bz - 0.05, lx + 0.95, y + 0.56, lz + bz + 0.05, iron, sk, false); op.blob(lx + 0.05, y + 0.5, lz + bz - 0.05, lx + 0.95, y + 0.86, lz + bz + 0.05, 0.5, iron, { sky: sk, n: 2, tap: [1, 0.86] }); }
          op.blob(lx + 0.42, y + 0.42, lz + 0.04, lx + 0.58, y + 0.66, lz + 0.14, 0.3, brass, { sky: sk, n: 2 }); op.box(lx + 0.47, y + 0.48, lz + 0.02, lx + 0.53, y + 0.56, lz + 0.06, [0.2, 0.15, 0.08], sk, false);
          continue;
        }
        if (id === B.CORAL_R || id === B.CORAL_B || id === B.CORAL_Y || id === B.PEARLCORAL) { // grown, not stacked: red branches like antlers, blue stands in fingers, gold heaps up in mounds, pearl coral holds its pearl up
          const sk = skyAt(lx, y + 1, lz), c1 = info.top, c2 = info.side, pearl = id === B.PEARLCORAL, hs = (k) => U.hash3(wx, y, wz, 82 + k), X = lx + 0.5, Z = lz + 0.5, gy = gnd(lx, y, lz);
          if (id === B.CORAL_Y) { const r0 = 0.3 + hs(1) * 0.12; op.blob(X - r0 - 0.06, gy - 0.1, Z - r0, X + r0 + 0.06, gy + r0 * 1.3, Z + r0, 1, c1, { sky: sk, n: lod ? 2 : 3, under: c2 });
            if (!lod) { const a = hs(2) * 6.283; op.blob(X + Math.cos(a) * 0.3 - 0.19, gy - 0.08, Z + Math.sin(a) * 0.3 - 0.19, X + Math.cos(a) * 0.3 + 0.19, gy + 0.3, Z + Math.sin(a) * 0.3 + 0.19, 1, c1, { sky: sk, n: 2, under: c2 }); } }
          else if (id === B.CORAL_B) { const n = lod ? 3 : 5; for (let k = 0; k < n; k++) { const a = hs(k + 2) * 6.283, d = k ? 0.12 + hs(k + 9) * 0.2 : 0, h = 0.45 + hs(k + 15) * 0.5, lean = 0.1 + hs(k + 20) * 0.15, bx = X + Math.cos(a) * d, bz = Z + Math.sin(a) * d;
              op.tube([[bx, gy - 0.06, bz], [bx + Math.cos(a) * lean * 0.4, gy + h * 0.55, bz + Math.sin(a) * lean * 0.4], [bx + Math.cos(a) * lean, gy + h, bz + Math.sin(a) * lean]], [0.085, 0.078, 0.062], k % 2 ? c1 : c2, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' }); } }
          else { const n = lod ? 2 : 3 + (hs(1) > 0.5 ? 1 : 0), top = [X + (hs(2) - 0.5) * 0.12, gy + 0.28 + hs(3) * 0.12, Z + (hs(4) - 0.5) * 0.12];
            op.tube([[X, gy - 0.06, Z], top], [0.1, 0.075], c2, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' });
            for (let k = 0; k < n; k++) { const a = (k + hs(5 + k)) / n * 6.283, sp = 0.2 + hs(9 + k) * 0.14, h = 0.3 + hs(13 + k) * 0.3, m = [top[0] + Math.cos(a) * sp * 0.6, top[1] + h * 0.45, top[2] + Math.sin(a) * sp * 0.6], e = [top[0] + Math.cos(a) * sp, top[1] + h, top[2] + Math.sin(a) * sp];
              op.tube([top, m, e], [0.07, 0.055, 0.035], c1, { sky: sk, segs: 5, cap0: 'none', cap1: 'round' });
              if (!lod) { const a2 = a + 1.3, e2 = [m[0] + Math.cos(a2) * 0.13, m[1] + 0.2, m[2] + Math.sin(a2) * 0.13]; op.tube([m, e2], [0.045, 0.028], c1, { sky: sk, segs: 4, cap0: 'none', cap1: 'round' }); } }
            if (pearl) op.ball(top[0], top[1] + 0.36, top[2], 0.13, [1, 0.97, 1], { sky: 1, emis: true, n: 2 }); }
          continue;
        }
        if (id === B.LADDER) { // two rails and rungs, flat against whichever side has a wall
          const sk = skyAt(lx, y, lz); const wood = [0.62, 0.47, 0.26], dark = [0.48, 0.35, 0.18];
          const wall = (dx, dz) => isOpaque(get(lx + dx, y, lz + dz));
          /* v362: ONE LADDER, ONE WALL. Each rung used to hang on the first wall it found, asking east, west, south, north in that order: so wherever a ladder passed something beside it (a plank perch, the hole in a deck,
             the sides of a pit) that one rung turned a quarter round and stood off the rest as a loose bit. The Skyroot's did it at its foot, at each perch and at the deck. Now the whole run of ladder this rung
             belongs to (twelve up and twelve down) is asked, and it hangs where most of the run has a wall; even, and the old order decides. A rung with nothing behind it still lines up with the rest */
          let ya = y, yb = y; while (ya > y - 12 && get(lx, ya - 1, lz) === B.LADDER) ya--; while (yb < y + 12 && get(lx, yb + 1, lz) === B.LADDER) yb++;
          let side = 'x+', most = 0; for (const [nm, dx, dz] of [['x+', 1, 0], ['x-', -1, 0], ['z+', 0, 1], ['z-', 0, -1]]) { let n = 0; for (let yy = ya; yy <= yb; yy++) if (isOpaque(get(lx + dx, yy, lz + dz))) n++; if (n > most) { most = n; side = nm; } }
          const at = side === 'x+' ? 0.86 : side === 'x-' ? 0.02 : side === 'z+' ? 0.86 : 0.02;
          if (side[0] === 'x') { op.box(lx + at, y, lz + 0.12, lx + at + 0.12, y + 1, lz + 0.22, dark, sk, false); op.box(lx + at, y, lz + 0.78, lx + at + 0.12, y + 1, lz + 0.88, dark, sk, false); for (const r of [0.15, 0.4, 0.65, 0.9]) op.box(lx + at, y + r - 0.04, lz + 0.22, lx + at + 0.1, y + r + 0.04, lz + 0.78, wood, sk, false); }
          else { op.box(lx + 0.12, y, lz + at, lx + 0.22, y + 1, lz + at + 0.12, dark, sk, false); op.box(lx + 0.78, y, lz + at, lx + 0.88, y + 1, lz + at + 0.12, dark, sk, false); for (const r of [0.15, 0.4, 0.65, 0.9]) op.box(lx + 0.22, y + r - 0.04, lz + at, lx + 0.78, y + r + 0.04, lz + at + 0.1, wood, sk, false); }
          continue;
        }
        if (id === B.FERN) { // six fronds arching out from a crown, each a notched leaf
          const fc = chunkAt(lx, lz), jung = !!(fc && fc.biome && fc.biome[(((lx + 16) & 15) * CH) + ((lz + 16) & 15)] === BIOME.LOSTWORLD); // in the Lost World the same plant stands waist high, with leaves as broad as a door
          if (jung) { // three plants share the floor of the Lost World: a fern that stands to your waist, a plant with leaves like shields held out on stalks, and a rosette with a spike of flowers as bright as paint
            const v = U.hash3(wx, y, wz, 79), sk = skyAt(lx, y + 1, lz), gy = gnd(lx, y, lz), px = lx + 0.5, pz = lz + 0.5, a0 = U.hash3(wx, y, wz, 74) * 6.283, lo = lod || window.__lowGeo, gv = 0.84 + U.hash3(wx, y, wz, 72) * 0.32;
            if (v < 0.5) { const FS0 = 2.3 + U.hash3(wx, y, wz, 71) * 1.1, NFR = lo ? 2 : 5, n = lo ? 2 : 4; op.curMat = 31;
              for (let k = 0; k < NFR; k++) { const a = a0 + k / NFR * 6.283, ux = Math.cos(a), uz = Math.sin(a), L = (0.5 + U.hash3(wx, y, wz, 75 + k) * 0.25) * FS0, spine = [], ws = [];
                for (let i = 0; i <= n; i++) { const t = i / n; spine.push([px + ux * t * L, gy + 0.08 + Math.sin(t * 2.4) * 0.42 * L, pz + uz * t * L]); ws.push(0.02 + 0.17 * FS0 * Math.sin(Math.min(1, t * 1.04) * 3.14) * (lo ? 1 : i % 2 ? 1.25 : 0.78)); }
                op.ribbon(spine, ws, k % 2 ? [0.15 * gv, 0.44 * gv, 0.17 * gv] : [0.27 * gv, 0.6 * gv, 0.21 * gv], { sky: sk, droop: 0.3, rib: [0.4 * gv, 0.66 * gv, 0.28 * gv] }); } }
            else if (v < 0.83) { const NE = lo ? 2 : 3 + (U.hash3(wx, y, wz, 81) > 0.6 ? 1 : 0), stalk = [0.36 * gv, 0.5 * gv, 0.22 * gv];
              for (let k = 0; k < NE; k++) { const a = a0 + k / NE * 6.283 + (U.hash3(wx, y, wz, 82 + k) - 0.5) * 0.7, ux = Math.cos(a), uz = Math.sin(a), hgt = 0.8 + U.hash3(wx, y, wz, 86 + k) * 0.95, out = 0.3 + U.hash3(wx, y, wz, 90 + k) * 0.45, sz = 0.6 + U.hash3(wx, y, wz, 94 + k) * 0.5, tilt = 0.5 + U.hash3(wx, y, wz, 98 + k) * 0.5;
                const top = [px + ux * out, gy + hgt, pz + uz * out], dx = ux * Math.cos(tilt), dy = -Math.sin(tilt), dz = uz * Math.cos(tilt);
                if (!lo) { op.curMat = 0; op.tube([[px + ux * 0.05, gy - 0.05, pz + uz * 0.05], [px + ux * out * 0.45, gy + hgt * 0.62, pz + uz * out * 0.45], top], [0.04, 0.032, 0.026], stalk, { sky: sk, segs: 3, cap0: 'none', cap1: 'none' }); }
                op.curMat = 31; const c = (al) => [top[0] + dx * al * sz, top[1] + dy * al * sz + 0.1 * sz * Math.sin(Math.min(1, Math.max(0, al)) * 3.14), top[2] + dz * al * sz];
                op.ribbon(lo ? [c(-0.16), c(0.3), c(1.05)] : [c(-0.18), c(0.05), c(0.34), c(0.7), c(1.08)], (lo ? [0.3, 0.46, 0.02] : [0.26, 0.44, 0.47, 0.32, 0.02]).map(w => w * sz), k % 2 ? [0.2 * gv, 0.5 * gv, 0.2 * gv] : [0.26 * gv, 0.58 * gv, 0.22 * gv], { sky: sk, droop: 0.16, rib: [0.46 * gv, 0.7 * gv, 0.32 * gv], tip: [0.3 * gv, 0.56 * gv, 0.2 * gv] }); } }
            else { const NS = lo ? 3 : 6, hk = U.hash3(wx, y, wz, 83), hot = hk < 0.36 ? [0.92, 0.18, 0.12] : hk < 0.6 ? [0.98, 0.56, 0.12] : hk < 0.8 ? [0.93, 0.3, 0.62] : [0.98, 0.86, 0.22], sh = 0.85 + U.hash3(wx, y, wz, 84) * 0.5; op.curMat = 31;
              for (let k = 0; k < NS; k++) { const a = a0 + k / NS * 6.283, ux = Math.cos(a), uz = Math.sin(a), L = 0.7 + U.hash3(wx, y, wz, 100 + k) * 0.45, c = (tt) => [px + ux * L * tt, gy + L * (0.95 * tt - 0.8 * tt * tt), pz + uz * L * tt];
                op.ribbon([c(0.04), c(0.5), c(1)], [0.1, 0.13, 0.02], [0.24 * gv, 0.52 * gv, 0.24 * gv], { sky: sk, droop: 0.2, tip: [0.34 * gv, 0.6 * gv, 0.22 * gv] }); }
              op.curMat = 0; if (!lo) op.tube([[px, gy, pz], [px + 0.03, gy + sh, pz - 0.02]], [0.035, 0.028], [0.36 * gv, 0.5 * gv, 0.22 * gv], { sky: sk, segs: 3, cap0: 'none', cap1: 'none' });
              for (let i = 0, NBl = lo ? 1 : 3; i < NBl; i++) { const fy = gy + sh * (lo ? 0.9 : 0.62 + i * 0.2), r = lo ? 0.2 : 0.17 - i * 0.03, ax = i % 2 ? 0.07 : -0.07; op.blob(px + ax - r, fy - r * 0.8, pz - ax - r, px + ax + r, fy + r * 0.8, pz - ax + r, 1, hot, { sky: sk, n: 2, under: [hot[0] * 0.7, hot[1] * 0.6, hot[2] * 0.6], split: 0.0, soft: 0.6 }); } }
            op.curMat = 0; continue; }
          const FS0 = jung ? 2.3 + U.hash3(wx, y, wz, 71) * 1.1 : 1, FW = jung ? FS0 * 1.9 : 1, NFR = jung && (lod || window.__lowGeo) ? 2 : jung ? 4 : 6;
          const sk = skyAt(lx, y + 1, lz); const g = jung ? [0.15, 0.44, 0.17] : [0.25, 0.55, 0.21], g2 = jung ? [0.27, 0.6, 0.21] : [0.36, 0.7, 0.28]; const gy = gnd(lx, y, lz);
          const a0 = U.hash3(wx, y, wz, 74) * 6.283; const cx = lx + 0.5, cz = lz + 0.5;
          for (let k = 0; k < NFR; k++) { const a = a0 + k / NFR * 6.283; const ux = Math.cos(a), uz = Math.sin(a); const L = (0.5 + U.hash3(wx, y, wz, 75 + k) * 0.25) * FS0; const pts = [];
            const n = jung ? 3 : 5; for (let i = 0; i <= n; i++) { const t = i / n; const w = 0.09 * FW * Math.sin(t * 3.14) * (i % 2 ? 1.3 : 0.7); const h = 0.08 + Math.sin(t * 2.4) * 0.42 * L; pts.push([cx + ux * t * L - uz * w, gy + h, cz + uz * t * L + ux * w]); }
            for (let i = n - 1; i >= 1; i--) { const t = i / n; const w = 0.09 * FW * Math.sin(t * 3.14) * (i % 2 ? 1.3 : 0.7); const h = 0.08 + Math.sin(t * 2.4) * 0.42 * L; pts.push([cx + ux * t * L + uz * w, gy + h, cz + uz * t * L - ux * w]); }
            op.plate(pts, 0.012, k % 2 ? g : g2, { sky: sk, edge: g }); }
          continue;
        }
        if (world.preset.spires && (id === B.BASALT || id === B.VOID || (id === B.CLOUD && (get(lx, y - 1, lz) === B.BASALT || get(lx, y + 1, lz) === B.BASALT || get(lx, y + 1, lz) === B.VOID))) && !isOpaque(get(lx + 1, y, lz)) && !isOpaque(get(lx - 1, y, lz)) && !isOpaque(get(lx, y, lz + 1)) && !isOpaque(get(lx, y, lz - 1)) && !(moonPods && id === B.BASALT && podCrowns().some((c) => c[0] === lx && c[1] === y && c[2] === lz)) /* v342: not the cap on a pod's crown. It is a lone block of basalt with nothing beside it, so this took it for a needle, drew a crag there and went on, and the pod branch below never saw its crown: every pod on the Moon stood without its dome, the glass you could not see still stopping you */) { /* the Moon's needles: a lone column of basalt is a crag of rock that leans and thins as it climbs, and the void at its tip is a spray of violet crystal. Still one block wide to climb and to mine */
          const sk = skyAt(lx, y + 1, lz), hx = U.hash3(wx, 3, wz, 88), rad = (yy) => 0.44 + 0.07 * Math.sin(yy * 1.9 + hx * 6.28) + 0.03 * Math.sin(yy * 4.3 + hx * 11), ox2 = (yy) => 0.5 + 0.09 * Math.sin(yy * 0.9 + hx * 9), oz2 = (yy) => 0.5 + 0.09 * Math.cos(yy * 0.7 + hx * 5);
          if (id === B.CLOUD) { const c = [0.5, 0.5, 0.56]; op.tube([[lx + ox2(y), y, lz + oz2(y)], [lx + ox2(y + 0.5), y + 0.5, lz + oz2(y + 0.5)], [lx + ox2(y + 1), y + 1, lz + oz2(y + 1)]], [rad(y), 0.66, rad(y + 1)], c, { sky: sk, segs: 8, cap0: 'flat', cap1: 'flat' }); continue; } /* a paler knuckle in the needle */
          if (id === B.BASALT) { const c0 = BLOCKS[B.BASALT].side, m = 0.9 + 0.2 * U.hash3(wx, y, wz, 89), c = [c0[0] * m, c0[1] * m, c0[2] * m]; op.tube([[lx + ox2(y), y, lz + oz2(y)], [lx + ox2(y + 0.5), y + 0.5, lz + oz2(y + 0.5)], [lx + ox2(y + 1), y + 1, lz + oz2(y + 1)]], [rad(y), rad(y + 0.5) + 0.03, rad(y + 1)], c, { sky: sk, segs: 7, cap0: 'flat', cap1: 'flat' }); continue; }
          if (!isOpaque(get(lx, y + 1, lz))) { const cA = [0.72, 0.38, 1.0], cB = [0.5, 0.2, 0.85], bx = lx + ox2(y), bz = lz + oz2(y); op.tube([[bx, y, bz], [bx, y + 0.3, bz]], [rad(y), 0.3], BLOCKS[B.BASALT].side, { sky: sk, segs: 7, cap0: 'flat', cap1: 'flat' });
            op.blob(bx - 0.17, y + 0.15, bz - 0.17, bx + 0.17, y + 1.25, bz + 0.17, 1, cA, { emis: true, n: 2, sky: 1, tap: [1, 0.1] }); for (let k = 0; k < 4; k++) { const a2 = k * 1.571 + hx * 6, r2 = 0.24, hh2 = 0.55 + 0.3 * U.hash3(wx + k, y, wz, 90), cx2 = bx + Math.cos(a2) * r2, cz2 = bz + Math.sin(a2) * r2; op.blob(cx2 - 0.12, y + 0.1, cz2 - 0.12, cx2 + 0.12, y + 0.1 + hh2, cz2 + 0.12, 1, cB, { emis: true, n: 2, sky: 1, tap: [1, 0.1] }); } continue; }
        }
        if (id === B.RINGSHARD && !isOpaque(get(lx, y + 1, lz))) { /* a ring shard standing in the open (a town's light, an outcrop) is a cluster of pointed crystals, not a cube. Buried in rock it stays a block */
          const h0 = U.hash3(wx, y, wz, 78), cA = [1.0, 0.94, 0.72], cB = [1.0, 0.84, 0.5];
          op.blob(lx + 0.3, y - 0.05, lz + 0.3, lx + 0.7, y + 1.05, lz + 0.7, 1, cA, { emis: true, n: 2, sky: 1, tap: [1, 0.12] });
          for (let k = 0; k < 3; k++) { const a2 = k * 2.1 + h0 * 6, r2 = 0.26, hh2 = 0.5 + 0.25 * U.hash3(wx + k, y, wz, 79), cx2 = lx + 0.5 + Math.cos(a2) * r2, cz2 = lz + 0.5 + Math.sin(a2) * r2; op.blob(cx2 - 0.14, y - 0.05, cz2 - 0.14, cx2 + 0.14, y + hh2, cz2 + 0.14, 1, cB, { emis: true, n: 2, sky: 1, tap: [1, 0.12] }); }
          continue;
        }
        if (id === B.MOONGLOW) {
          const sk = skyAt(lx, y, lz); const pulse = 0.3 + U.hash3(wx, y, wz, 77) * 0.08;
          op.box(lx + 0.44, y, lz + 0.44, lx + 0.56, y + 0.3, lz + 0.56, [0.12, 0.14, 0.2], sk, false);
          op.blob(lx + 0.5 - pulse, y + 0.26, lz + 0.5 - pulse, lx + 0.5 + pulse, y + 0.26 + pulse * 2.1, lz + 0.5 + pulse, 0.92, [0.75, 1.0, 0.45], { emis: true, n: 2, sky: 1 }); for (let k = 0; k < 3; k++) { const a = k * 2.1 + pulse * 20; op.blob(lx + 0.5 + Math.cos(a) * 0.3 - 0.07, y + 0.12 + k * 0.05, lz + 0.5 + Math.sin(a) * 0.3 - 0.07, lx + 0.5 + Math.cos(a) * 0.3 + 0.07, y + 0.28 + k * 0.05, lz + 0.5 + Math.sin(a) * 0.3 + 0.07, 0.9, [0.6, 0.95, 0.7], { emis: true, n: 1, sky: 1 }); } // a round bulb of light with three small buds round its stem
          continue;
        }
        if (info.partial) { // torch: a stick, a bound head, a teardrop flame
          const sk = skyAt(lx, y, lz); const gy = gnd(lx, y, lz);
          op.tube([[lx + 0.5, gy, lz + 0.5], [lx + 0.5, gy + 0.58, lz + 0.5]], [0.05, 0.045], [0.45, 0.32, 0.17], { sky: sk, segs: 6, cap0: 'none' });
          op.blob(lx + 0.4, gy + 0.5, lz + 0.4, lx + 0.6, gy + 0.68, lz + 0.6, 0.4, [0.3, 0.22, 0.14], { sky: sk, n: 2 });
          op.blob(lx + 0.37, gy + 0.62, lz + 0.37, lx + 0.63, gy + 1.02, lz + 0.63, 1, [1.0, 0.72, 0.25], { emis: true, n: 3, tap: [1, 0.2] });
          op.blob(lx + 0.44, gy + 0.66, lz + 0.44, lx + 0.56, gy + 0.9, lz + 0.56, 1, [1.0, 0.95, 0.7], { emis: true, n: 2, tap: [1, 0.2] });
          continue;
        }
        if (id === B.FUSION || id === B.DARKTABLE) { // the fusion table: a flared stone pedestal with a rune ring and a crystal floating over it
          const dark = id === B.DARKTABLE; const sk = skyAt(lx, y + 1, lz);
          const stone = dark ? [0.12, 0.08, 0.16] : [0.36, 0.38, 0.5], rim = dark ? [0.22, 0.12, 0.3] : [0.5, 0.54, 0.68], glow = dark ? [0.75, 0.3, 1.0] : [0.5, 0.9, 1.0], glow2 = dark ? [1.0, 0.35, 0.4] : [0.85, 1.0, 1.0];
          op.tube([[lx + 0.5, y, lz + 0.5], [lx + 0.5, y + 0.12, lz + 0.5], [lx + 0.5, y + 0.5, lz + 0.5], [lx + 0.5, y + 0.82, lz + 0.5], [lx + 0.5, y + 0.95, lz + 0.5]], [0.47, 0.42, 0.26, 0.4, 0.46], stone, { sky: sk, segs: 10, cap0: 'none', cap1: 'flat' });
          op.tube([[lx + 0.5, y + 0.95, lz + 0.5], [lx + 0.5, y + 1.0, lz + 0.5]], [0.47, 0.47], rim, { sky: sk, segs: 10, cap0: 'none', cap1: 'flat' });
          for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; op.ball(lx + 0.5 + Math.cos(a) * 0.36, y + 1.01, lz + 0.5 + Math.sin(a) * 0.36, 0.035, glow, { emis: true, n: 2 }); }
          op.push(); op.rotate(0.35, U.hash3(wx, y, wz, 11) * 6.283, 0.25, [lx + 0.5, y + 1.42, lz + 0.5]);
          op.blob(lx + 0.34, y + 1.1, lz + 0.34, lx + 0.66, y + 1.8, lz + 0.66, 0.25, glow, { emis: true, n: 2, tap: [0.45, 0.25], bulge: 0.9 });
          op.blob(lx + 0.46, y + 1.2, lz + 0.46, lx + 0.54, y + 1.68, lz + 0.54, 0.2, glow2, { emis: true, n: 1, tap: [0.4, 0.3], bulge: 1.0 });
          op.pop();
          for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + 0.4; op.push(); op.rotate(0.5, a, 0.3, [lx + 0.5 + Math.cos(a) * 0.3, y + 1.3, lz + 0.5 + Math.sin(a) * 0.3]); op.blob(lx + 0.5 + Math.cos(a) * 0.3 - 0.05, y + 1.18, lz + 0.5 + Math.sin(a) * 0.3 - 0.05, lx + 0.5 + Math.cos(a) * 0.3 + 0.05, y + 1.44, lz + 0.5 + Math.sin(a) * 0.3 + 0.05, 0.2, glow, { emis: true, n: 1, tap: [0.4, 0.2], bulge: 1.0 }); op.pop(); }
          continue;
        }
        if (haloHuts && (id === B.HALOWALL || id === B.IRONWALL)) { const cr = hutCrowns(); let skip = false; /* a hut's own blocks are passed over; the hut is drawn once, from its crown */
          for (const c of cr) { const dx = lx - c[0], dz = lz - c[2]; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
            if (id === B.IRONWALL) { if (dx === 0 && dz === 0 && y === c[1]) { drawHut(lx, y, lz); skip = true; break; } continue; }
            const dy = y - (c[1] - 4), d = Math.hypot(dx, dy + 0.5, dz); if (dy >= 0 && dy <= 3 && d >= 3.05 && d <= 4.15) { skip = true; if (typeof Solids !== 'undefined' && Solids.ghost) Solids.ghost(world, wx, y, wz); /* v343: under the skin, and the skin is what stops you */ break; } }
          if (skip) continue;
        }
        if (moonPods && (id === B.SELGLASS || id === B.BASALT)) { // a Moon pod is one smooth dome of glass on a dark footing, not a heap of cubes: its blocks are passed over and the dome is drawn once, from its crown
          const cr = podCrowns(); let skip = false;
          for (const c of cr) { const dx = lx - c[0], dz = lz - c[2]; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
            if (id === B.BASALT && dx === 0 && dz === 0 && y === c[1]) { drawPod(lx, y, lz); skip = true; break; }
            if (id === B.SELGLASS ? (y <= c[1] - 1 && y >= c[1] - 4) : (y === c[1] - 4 && Math.hypot(dx, dz) > 2.5 && Math.hypot(dx, dz) <= 4.15)) { skip = true; if (typeof Solids !== 'undefined' && Solids.ghost) Solids.ghost(world, wx, y, wz); break; } }
          if (skip) continue;
        }
        const isWater = id === B.WATER || id === B.BRINE, isGlass = id === B.GLASS || id === B.SELGLASS;
        if (isGlass) { // glass set in a wall is a window: a frame with a cross, the pane in the middle of the block
          const wX = isOpaque(get(lx + 1, y, lz)) || isOpaque(get(lx - 1, y, lz)), wZ = isOpaque(get(lx, y, lz + 1)) || isOpaque(get(lx, y, lz - 1));
          if (wX !== wZ) {
            const sk = skyAt(lx, y + 1, lz); const wood = [0.36, 0.25, 0.14]; op.curMat = 6;
            const bx = (x0, y0, z0, x1, y1, z1) => op.box(lx + x0, y + y0, lz + z0, lx + x1, y + y1, lz + z1, wood, sk, false);
            if (wX) { bx(0, 0, 0.38, 1, 0.12, 0.62); bx(0, 0.88, 0.38, 1, 1, 0.62); bx(0, 0.12, 0.38, 0.12, 0.88, 0.62); bx(0.88, 0.12, 0.38, 1, 0.88, 0.62); bx(0.46, 0.12, 0.42, 0.54, 0.88, 0.58); bx(0.12, 0.46, 0.42, 0.88, 0.54, 0.58); }
            else { bx(0.38, 0, 0, 0.62, 0.12, 1); bx(0.38, 0.88, 0, 0.62, 1, 1); bx(0.38, 0.12, 0, 0.62, 0.88, 0.12); bx(0.38, 0.12, 0.88, 0.62, 0.88, 1); bx(0.42, 0.12, 0.46, 0.58, 0.88, 0.54); bx(0.42, 0.46, 0.12, 0.58, 0.54, 0.88); }
            if (id === B.GLASS) { // shutters folded back on the wall outside, painted to go with the wash: green on cream, blue on white, oxblood on ochre, cream on brick
              const SH = (w) => w === B.HALFTIMBER ? [0.42, 0.6, 0.44] : w === B.HALFTIMBER_W ? [0.4, 0.56, 0.76] : w === B.HALFTIMBER_O ? [0.68, 0.33, 0.27] : w === B.HALOWALL ? [0.16, 0.56, 0.58] : w === B.BRICK ? [0.9, 0.86, 0.74] : null;
              const ax = wX ? [1, 0] : [0, 1], nz = wX ? [0, 1] : [1, 0]; const s0 = skyAt(lx - nz[0], y, lz - nz[1]), s1 = skyAt(lx + nz[0], y, lz + nz[1]);
              if (s0 !== s1) { const out = s0 > s1 ? -1 : 1; const so = Math.max(s0, s1);
                for (const sd of [-1, 1]) { const c = SH(get(lx + ax[0] * sd, y, lz + ax[1] * sd)); if (!c) continue; const f = out < 0 ? -0.07 : 1.0; const u0 = sd < 0 ? -0.45 : 1.03, u1 = u0 + 0.42;
                  const B3 = (ua, ub, va, vb, fa, fb, col) => wX ? op.box(lx + ua, y + va, lz + fa, lx + ub, y + vb, lz + fb, col, so, false) : op.box(lx + fa, y + va, lz + ua, lx + fb, y + vb, lz + ub, col, so, false);
                  B3(u0, u1, 0.08, 0.92, f, f + 0.07, c); const dk = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72]; const f2 = out < 0 ? f - 0.012 : f + 0.07;
                  for (let k = 0; k < 5; k++) B3(u0 + 0.05, u1 - 0.05, 0.16 + k * 0.15, 0.2 + k * 0.15, f2, f2 + 0.012, dk); } } }
            op.curMat = 0; const gc = info.top; const gcol = [gc, gc, gc, gc], gsk = [sk, sk, sk, sk];
            if (wX) { gs.quad([[lx, y, lz + 0.49], [lx + 1, y, lz + 0.49], [lx + 1, y + 1, lz + 0.49], [lx, y + 1, lz + 0.49]], gcol, gsk, false, [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]]); gs.quad([[lx + 1, y, lz + 0.51], [lx, y, lz + 0.51], [lx, y + 1, lz + 0.51], [lx + 1, y + 1, lz + 0.51]], gcol, gsk, false, [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]]); }
            else { gs.quad([[lx + 0.49, y, lz + 1], [lx + 0.49, y, lz], [lx + 0.49, y + 1, lz], [lx + 0.49, y + 1, lz + 1]], gcol, gsk, false, [[-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]]); gs.quad([[lx + 0.51, y, lz], [lx + 0.51, y, lz + 1], [lx + 0.51, y + 1, lz + 1], [lx + 0.51, y + 1, lz]], gcol, gsk, false, [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]]); }
            continue;
          }
        }
        if (ROUNDY.has(id) || (moonPods && id === B.BASALT && skyAt(lx, y + 1, lz) > 0.5)) { // nothing built stands on a knife edge (on the Moon that goes for basalt posts and walls in the open; underground it stays square): where two outside faces of a wall meet, the corner is turned
          const N4 = [[0, 1, 4], [1, 0, 0], [0, -1, 5], [-1, 0, 1]], CN = [[0, 1], [1, 1], [1, 0], [0, 0]], DR = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // edge k runs from corner k to corner k + 1; its outward normal and face
          const nbr = N4.map(([a, b]) => get(lx + a, y, lz + b)); const exp = nbr.map((q) => !isOpaque(q)); const soft = nbr.map((q) => !isOpaque(q) && q !== B.GLASS && q !== B.SELGLASS && q !== B.DOOR);
          const rnd = [0, 1, 2, 3].map((k) => soft[k] && soft[(k + 3) & 3]);
          if (rnd[0] || rnd[1] || rnd[2] || rnd[3]) {
            const r = 0.3; const pal = world.preset.paletteRgb && world.preset.paletteRgb[id]; const sC = pal ? pal[1] : info.side, tC = pal ? pal[0] : info.top; op.curMat = MAT_OF[id] || 0;
            const aoB = N4.map(([a, b]) => isOpaque(get(lx + a, y - 1, lz + b)) ? 0.74 : 1), aoT = N4.map(([a, b]) => isOpaque(get(lx + a, y + 1, lz + b)) ? 0.74 : 1), sks = N4.map(([a, b]) => skyAt(lx + a, y, lz + b));
            const wq = (a, b, na, nb, sa, sb, ab, at, sk) => op.quad([[lx + a[0], y, lz + a[1]], [lx + b[0], y, lz + b[1]], [lx + b[0], y + 1, lz + b[1]], [lx + a[0], y + 1, lz + a[1]]],
              [[sC[0] * sa * ab, sC[1] * sa * ab, sC[2] * sa * ab], [sC[0] * sb * ab, sC[1] * sb * ab, sC[2] * sb * ab], [sC[0] * sb * at, sC[1] * sb * at, sC[2] * sb * at], [sC[0] * sa * at, sC[1] * sa * at, sC[2] * sa * at]], [sk, sk, sk, sk], false, [[na[0], 0, na[1]], [nb[0], 0, nb[1]], [nb[0], 0, nb[1]], [na[0], 0, na[1]]]);
            const pts = [];
            for (let k = 0; k < 4; k++) { const k1 = (k + 1) & 3; const c0 = CN[k], c1 = CN[k1], d = DR[k], n0 = N4[k], n1 = N4[k1]; const s0 = rnd[k] ? r : 0, e0 = rnd[k1] ? r : 0;
              const p0 = [c0[0] + d[0] * s0, c0[1] + d[1] * s0], p1 = [c1[0] - d[0] * e0, c1[1] - d[1] * e0]; const sh0 = FACE_SHADE[n0[2]] * vr, sh1 = FACE_SHADE[n1[2]] * vr; pts.push(p0);
              if (exp[k]) wq(p0, p1, n0, n0, sh0, sh0, aoB[k], aoT[k], sks[k]);
              if (rnd[k1]) { const dn = DR[k1]; const cx0 = c1[0] - d[0] * r + dn[0] * r, cz0 = c1[1] - d[1] * r + dn[1] * r; const at = (t) => { const th = t * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th); const nx = n0[0] * cs + n1[0] * sn, nz = n0[1] * cs + n1[1] * sn; return [[cx0 + nx * r, cz0 + nz * r], [nx, nz], sh0 + (sh1 - sh0) * t]; };
                pts.push(p1); const ab = Math.min(aoB[k], aoB[k1]), att = Math.min(aoT[k], aoT[k1]), sk = Math.max(sks[k], sks[k1]);
                for (let j = 0; j < 3; j++) { const A = at(j / 3), Bq = at((j + 1) / 3); wq(A[0], Bq[0], A[1], Bq[1], A[2], Bq[2], ab, att, sk); if (j < 2) pts.push(Bq[0]); } } }
            const cap = (yy, up) => { const sk = skyAt(lx, yy + (up ? 0 : -1), lz); const sh = (up ? FACE_SHADE[2] : FACE_SHADE[3]) * vr; const cc = up ? tC : sC; const c = [cc[0] * sh, cc[1] * sh, cc[2] * sh]; const nn = up ? [0, 1, 0] : [0, -1, 0]; const ctr = [lx + 0.5, yy, lz + 0.5];
              for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const A = [lx + a[0], yy, lz + a[1]], Bq = [lx + b[0], yy, lz + b[1]]; op.quad(up ? [ctr, A, Bq, Bq] : [ctr, Bq, A, A], [c, c, c, c], [sk, sk, sk, sk], false, [nn, nn, nn, nn]); } };
            if (!isOpaque(get(lx, y + 1, lz))) cap(y + 1, true); if (!isOpaque(get(lx, y - 1, lz))) cap(y, false);
            op.curMat = 0; continue;
          }
        }
        const matSide = MAT_OF[id] || 0;
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], n = F.n;
          op.curMat = id === B.GRASS ? (f === 2 ? 1 : 4) : id === B.GLOWGRASS ? 16 : matSide;
          const nx = lx + n[0], ny = y + n[1], nz = lz + n[2];
          const nid = get(nx, ny, nz);
          if (isWater) { if (nid !== B.AIR && nid !== B.TORCH && nid !== B.GLASS && nid !== B.SELGLASS && !(BLOCKS[nid].partial && !BLOCKS[nid].solid)) continue; if (atl && nid === B.AIR && y >= atl.y && Math.hypot(lx + 0.5 - atl.x, lz + 0.5 - atl.z) < (y >= SEA ? 6.2 : 3.4)) continue; /* the falls of Atlantis are drawn as one column of falling water, not as the sides of blocks; and where the sea goes in at the top there is a whirlpool, not a flat sheet */ if (atl && f === 2 && y === atl.y - 1 && atlRill(lx, lz)) continue; }
          else if (isGlass) { if (nid === id || isOpaque(nid)) continue; }
          else if (id === B.LAVA) { if (nid !== B.AIR && nid !== B.TORCH && nid !== B.WATER) continue; }
          else if (isOpaque(nid)) { if (!(f === 2 && isTrunk(nid) && SOIL.has(id)) && !((f === 2 || f === 3) && loose(nx, ny, nz, nid))) continue; } // what stands on this face may be a round post or a wall with its corner turned: then the face shows past it, and leaving it out left a chink of sky at the foot of every such corner
          else if (isLeaf(id) && isLeaf(nid)) continue;
          // colour
          let c;
          const pal = world.preset.paletteRgb && world.preset.paletteRgb[id];
          const topC = pal ? pal[0] : info.top, sideC = pal ? pal[1] : info.side;
          if (f === 2) c = topC; else if (f === 3) c = id === B.GRASS ? BLOCKS[B.DIRT].side : sideC; else c = sideC;
          if (id === B.GRASS) { if (f === 2) c = tint; else c = BLOCKS[B.DIRT].side; }
          if (id === B.LEAVES) c = [tint[0] * 0.9, tint[1] * 0.98, tint[2] * 0.8];
          else if (id === B.BERRYLEAF) c = f === 2 ? [tint[0] * 0.7 + 0.3, tint[1] * 0.8, tint[2] * 0.6] : [0.62, 0.22, 0.26];
          const shade = FACE_SHADE[f] * vr;
          const emis = info.emissive && !(id === B.FUSION || id === B.DARKTABLE);
          const sk = id === B.CLOUD ? Math.max(0.6, skyAt(nx, ny, nz)) : skyAt(nx, ny, nz); /* v345: cloud is never black. The underside of a cloud isle lies nine blocks under its own top, which the light rule calls a cave: seen from below it was a black slab in a bright sky */
          const surf = SOIL.has(id) && ST(lx, lz) >= 0 && y <= ST(lx, lz);
          if (surf && f !== 2 && f !== 3) { // a side face exposed only by a small step: the slope covers it now
            const nxl = lx + n[0], nzl = lz + n[2]; const tn = ST(nxl, nzl);
            if (tn >= 0 && y > tn && ST(lx, lz) - tn <= SLOPE_MAX) {
              const e0 = n[0] === 1 ? [lx + 1, lz] : n[0] === -1 ? [lx, lz] : n[2] === 1 ? [lx, lz + 1] : [lx, lz]; const e1 = n[0] !== 0 ? [e0[0], e0[1] + 1] : [e0[0] + 1, e0[1]];
              if (CHt(e0[0], e0[1]) >= 0 && CHt(e1[0], e1[1]) >= 0) continue;
            }
          }
          const verts = [], cols = [], skys = [], aos = [];
          const a = (n[0] !== 0) ? 0 : (n[1] !== 0) ? 1 : 2; // normal axis
          const sloped = surf && f === 2 && y === ST(lx, lz);
          if (sloped && id === B.GRASS) { let ns = 0, nd = 0, nw = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const t = ST(lx + a, lz + b); if (t < 0) continue; const q = get(lx + a, t, lz + b); if (q === B.SNOW) nw++; else if (q === B.SAND) ns++; else if (q === B.DIRT) nd++; } if (nw + ns + nd > 0) op.curMat = nw >= ns && nw >= nd ? 24 : ns >= nd ? 22 : 23; } // turf that borders snow, sand or bare earth thins out into that, not into rock
          const sink = (f !== 2 && f !== 3 && isTrunk(id) && ST(lx, lz) === y - 1) ? 0.5 : 0; // a square trunk standing on sloping ground reaches down into it
          for (let i = 0; i < 4; i++) {
            const v = F.v[i];
            let vy = sloped && CHt(lx + v[0], lz + v[2]) >= 0 ? CHt(lx + v[0], lz + v[2]) : y + v[1] - (v[1] === 0 ? sink : 0);
            if (surf && f !== 2 && f !== 3) { const ch = CHt(lx + v[0], lz + v[2]); if (ch >= 0) vy = Math.min(vy, ch); } // a side face of smoothed ground stops at the slope: nothing stands up out of it as a fin
            verts.push([lx + v[0], vy, lz + v[2]]);
            // ambient occlusion
            let ao = 1;
            if (!isWater && id !== B.LAVA) {
              const d = [0, 0, 0]; d[a] = n[a];
              const bAxis = a === 0 ? 1 : 0, cAxis = a === 2 ? 1 : 2;
              const db = v[bAxis] ? 1 : -1, dc = v[cAxis] ? 1 : -1;
              const p1 = [nx, ny, nz]; p1[bAxis] += db;
              const p2 = [nx, ny, nz]; p2[cAxis] += dc;
              const p3 = [nx, ny, nz]; p3[bAxis] += db; p3[cAxis] += dc;
              // a neighbour that is part of the same smoothed slope is not an occluder: the slope runs through it, so no corner darkens against it
              const occ = (q) => { const b = get(q[0], q[1], q[2]); if (!isOpaque(b)) return 0; if (sloped && SOIL.has(b)) { const tn = ST(q[0], q[2]); if (tn >= 0 && q[1] <= tn && Math.abs(tn - ST(lx, lz)) <= SLOPE_MAX) return 0; } return 1; };
              const s1 = occ(p1), s2 = occ(p2), s3 = occ(p3);
              const lvl = (s1 && s2) ? 0 : 3 - (s1 + s2 + s3);
              ao = 0.64 + 0.12 * lvl;
            }
            aos.push(ao);
            const sh = shade * ao;
            cols.push([c[0] * sh, c[1] * sh, c[2] * sh]);
            skys.push(sk);
          }
          const pat = PATTERNS[id]; const pf = pat ? ((f === 2 || f === 3) ? (pat.top || pat.all) : (pat.side || pat.all)) : null;
          if (isWater) { // the depth under each corner, blended over the four columns that share it, so shallows shade into the deep without steps
            const dAt = (x, z) => { if (get(x, y, z) !== id) return 0; let d = 0; while (d < 10 && get(x, y - d - 1, z) === id) d++; return d + 1; }; const br = id === B.BRINE ? 1 : 0, jr = lostC && y >= LOST_WATER - 3 ? 1 : 0;
            if (f === 2) for (let i = 0; i < 4; i++) { const v = F.v[i]; const cx = lx + v[0], cz = lz + v[2]; let sum = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) sum += dAt(cx + a, cz + b); cols[i] = [Math.min(1, sum / 36), br, jr]; }
            else { const dc = [Math.min(1, dAt(lx, lz) / 9), br, jr]; for (let i = 0; i < 4; i++) cols[i] = dc; }
          }
          const nrms = sloped ? F.v.map(v => cornerN(lx + v[0], lz + v[2])) : null;
          if (sloped) { let rk = 0; for (let i = 0; i < 4; i++) { const cxx = lx + F.v[i][0], czz = lz + F.v[i][2]; const k = (cxx * 17 + czz) * 6; if (cornerCol[k] < 0) continue; skys[i] = cornerSky[cxx * 17 + czz]; let kr = U.clamp((0.76 - nrms[i][1]) / 0.18, 0, 1); kr = kr * kr * (3 - 2 * kr); rk += kr; { const tf = cornerTurf[cxx * 17 + czz] * (1 - kr), lt = (op.curMat === 1 || op.curMat >= 22) ? 1 - tf : (op.curMat >= 2 && op.curMat <= 5 ? tf : 0), q = 1 - 0.5 * lt; const nn = nrms[i]; nrms[i] = [nn[0] * q, nn[1] * q, nn[2] * q]; } const sh = shade * aos[i]; cols[i] = [(cornerCol[k] * (1 - kr) + cornerCol[k + 3] * kr) * sh, (cornerCol[k + 1] * (1 - kr) + cornerCol[k + 4] * kr) * sh, (cornerCol[k + 2] * (1 - kr) + cornerCol[k + 5] * kr) * sh]; } }
          if (!pf) { if (isWater) wa.quad(verts, cols, skys, false); else if (isGlass) gs.quad(verts, cols, skys, false); else { op.autoDiag = sloped; op.quad(verts, cols, skys, emis, nrms); op.autoDiag = false; } }
          else {
            // patterned face: sub-rectangles in face coordinates, then studs raised off the plane
            const o = verts[0]; const Uv = [verts[1][0] - o[0], verts[1][1] - o[1], verts[1][2] - o[2]], Vv = [verts[3][0] - o[0], verts[3][1] - o[1], verts[3][2] - o[2]];
            const stonePal = world.preset.paletteRgb && world.preset.paletteRgb[B.STONE];
            const baseC = pf.base === 'stone' ? (f === 2 ? (stonePal ? stonePal[0] : BLOCKS[B.STONE].top) : (stonePal ? stonePal[1] : BLOCKS[B.STONE].side)) : c;
            const aoAt = (u, v) => U.lerp(U.lerp(aos[0], aos[1], u), U.lerp(aos[3], aos[2], u), v);
            const at = (u, v) => [o[0] + Uv[0] * u + Vv[0] * v, o[1] + Uv[1] * u + Vv[1] * v, o[2] + Uv[2] * u + Vv[2] * v];
            /* v343 (the flicker scan): most patterns cut the face into pieces side by side, but a few paint one piece OVER another (an arrow slit on its stone, the rings of a target, the patches on rubble and thorn),
               and two pieces in one plane take turns pixel by pixel as the camera moves. A piece that lies over an earlier one is lifted a hair off the face, one hair for each piece under it (worked out once for each pattern) */
            if (pf.rects && !pf._lift) { const L = []; for (let i = 0; i < pf.rects.length; i++) { let l = 0; const a = pf.rects[i]; for (let j = 0; j < i; j++) { const b = pf.rects[j]; if (Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) > 1e-4 && Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0) > 1e-4) l = Math.max(l, L[j] + 1); } L.push(l); } pf._lift = L; }
            let ri = 0; for (const r of (pf.rects || [{ u0: 0, v0: 0, u1: 1, v1: 1, mul: 1 }])) {
              const rc = r.col || baseC; const vs = [], cs = [], ss = [], lf = pf._lift ? pf._lift[ri] * 0.012 : 0; ri++;
              for (const [u, v] of [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]]) { const q = at(u, v); if (lf) { q[0] += n[0] * lf; q[1] += n[1] * lf; q[2] += n[2] * lf; } vs.push(q); const sh = shade * aoAt(u, v) * r.mul; cs.push([rc[0] * sh, rc[1] * sh, rc[2] * sh]); ss.push(sk); }
              if (r.glass) gs.quad(vs, cs, ss, false); else op.quad(vs, cs, ss, !!r.emis);
            }
            const studs = typeof pf.studs === 'function' ? pf.studs((k) => U.hash3(wx, y * 8 + f, wz, k)) : pf.studs;
            if (studs && !lod) for (const s of studs) {
              const h = s.s / 2; const p0 = at(s.u - h, s.v - h), p1 = at(s.u + h, s.v + h);
              const x0 = Math.min(p0[0], p1[0]), x1 = Math.max(p0[0], p1[0]), y0 = Math.min(p0[1], p1[1]), y1 = Math.max(p0[1], p1[1]), z0 = Math.min(p0[2], p1[2]), z1 = Math.max(p0[2], p1[2]);
              const ex = n[0] * s.h, ey = n[1] * s.h, ez = n[2] * s.h;
              const sc = s.col || baseC; const m = (s.mul || 1) * vr;
              op.box(Math.min(x0, x0 + ex), Math.min(y0, y0 + ey), Math.min(z0, z0 + ez), Math.max(x1, x1 + ex), Math.max(y1, y1 + ey), Math.max(z1, z1 + ez), [sc[0] * m, sc[1] * m, sc[2] * m], sk, !!s.emis);
            }
          }
        }
      }
    }
    if (chunk.mesh) { freeMesh(chunk.mesh.op); freeMesh(chunk.mesh.wa); freeMesh(chunk.mesh.gs); freeMesh(chunk.mesh.gr); }
    if (chunkProbe) { try { chunkProbe(chunk, op, gs, ox, oz); } catch (er) { console.warn('probe:', er.message); } } /* a test's eye on what was just drawn, before it goes to the card (see t-solid.js: drawn walls against what actually stops you) */
    chunk.mesh = { op: upload(op), wa: upload(wa), gs: upload(gs), gr: upload(gr) };
    { let a = 1e9, b = -1e9; for (const m of [chunk.mesh.op, chunk.mesh.wa, chunk.mesh.gs, chunk.mesh.gr]) if (m && m.y0 != null) { a = Math.min(a, m.y0); b = Math.max(b, m.y1); } chunk.yb = a < b ? [a - 1, b + 2] : null; }
    chunk.dirty = false;
  }
  function freeChunk(chunk) { if (chunk.mesh) { freeMesh(chunk.mesh.op); freeMesh(chunk.mesh.wa); freeMesh(chunk.mesh.gs); freeMesh(chunk.mesh.gr); chunk.mesh = null; } }

  // ---------- entity meshes ----------
  // where a world point lands on the screen (CSS pixels), from the last frame's camera; on = in front of the camera and inside the view
  let lastPV = null;
  function project(x, y, z) {
    if (!lastPV) return null; const m = lastPV;
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw <= 0.05) return { on: false };
    const cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
    const sx = (cx * 0.5 + 0.5) * canvas.clientWidth, sy = (0.5 - cy * 0.5) * canvas.clientHeight;
    return { x: sx, y: sy, on: cx > -1.1 && cx < 1.1 && cy > -1.1 && cy < 1.1, depth: cw };
  }
  function entityMesh(key, buildFn, soft) { /* soft: a thing you are meant to walk through (standing corn, a spider's web), whatever it is listed as */
    let m = entityMeshes.get(key);
    if (!m) { const mb = new MeshBuilder(1024, true); buildFn(mb); let r2 = 0; for (let i = 0; i < mb.nv * 3; i += 3) { const d = mb.pos[i] * mb.pos[i] + mb.pos[i + 1] * mb.pos[i + 1] + mb.pos[i + 2] * mb.pos[i + 2]; if (d > r2) r2 = d; } m = upload(mb) || { count: 0 }; m.rad = Math.sqrt(r2); m.key = key; m.fn = buildFn; if (soft) m.soft = true; entityMeshes.set(key, m); } // rad: how far the mesh reaches from its own origin, for leaving it out when it is off the screen
    return m;
  }
  /* v342: the same model as a list of triangles to be stopped by (player.js, Solids). Built the first time somebody stands near one, from the same builder that drew it, so the two cannot disagree.
     Light is not a thing: whatever is drawn as pure glow (a beam, the film across a portal, a lit band) is left out, and you walk through it as you would through light. */
  function meshSolid(m) { if (!m || !m.fn) return null; if (m.sol !== undefined) return m.sol; let mb; try { mb = new MeshBuilder(2048, true); m.fn(mb); } catch (e) { return (m.sol = null); }
    const P = mb.pos, C = mb.col, I = mb.idx, out = new Float32Array(mb.ni * 3); let n = 0;
    for (let t = 0; t < mb.ni; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (C[a * 4 + 3] === 255 && C[b * 4 + 3] === 255 && C[c * 4 + 3] === 255) continue;
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-5) continue;
      out[n++] = ax; out[n++] = ay; out[n++] = az; out[n++] = P[b * 3]; out[n++] = P[b * 3 + 1]; out[n++] = P[b * 3 + 2]; out[n++] = P[c * 3]; out[n++] = P[c * 3 + 1]; out[n++] = P[c * 3 + 2]; }
    return (m.sol = { tri: out.slice(0, n), n: n / 9 }); }
  function dropEntityMesh(key) { const m = entityMeshes.get(key); if (m) { freeMesh(m); entityMeshes.delete(key); } }
  /* v364: the camera every shader works from (see VS). pvr: the lens and the way the camera is turned, with no place in it. hi: the camera's place as the card will hold it; lo: what that leaves over */
  const REL = { pvr: new Float32Array(16), hi: new Float32Array(3), lo: new Float32Array(3) };
  function relSet(proj, cam) { REL.pvr.set(U.m4mul(proj, U.m4view(0, 0, 0, cam.yaw, cam.pitch))); const c = [cam.x, cam.y, cam.z]; for (let i = 0; i < 3; i++) { const h = Math.fround(c[i]); REL.hi[i] = h; REL.lo[i] = c[i] - h; } }
  function relPlain(pv) { REL.pvr.set(pv); REL.hi[0] = REL.hi[1] = REL.hi[2] = 0; REL.lo[0] = REL.lo[1] = REL.lo[2] = 0; }
  function relSend(L) { if (L && L.uPVR) { gl.uniformMatrix4fv(L.uPVR, false, REL.pvr); gl.uniform3fv(L.uCamHi, REL.hi); gl.uniform3fv(L.uCamLo, REL.lo); } }
  // ---------- drawing the entity list (shared by the frame and by portraits) ----------
  let entPV = null;
  function setEntityUniforms(pv, cam, lightsL, lightsR) {
    entPV = pv; gl.useProgram(eprog); if (eloc.uTex) gl.uniform1i(eloc.uTex, 3); /* the model texture's sampler always reads unit 3, which only ever holds model textures: left on unit 0 it would point at whatever target is being drawn into (a feedback loop WebGL refuses) */
    gl.uniformMatrix4fv(eloc.uPV, false, pv); relSend(eloc); gl.uniform1f(eloc.uTime, performance.now() / 1000);
    gl.uniform4fv(eloc.uMist, state.mist || MIST0); bindHM(eloc, state.mist && state.mist[1] > 0); gl.uniform3f(eloc.uCam, cam.x, cam.y, cam.z); gl.uniform3f(eloc.uCamV, cam.x, cam.y, cam.z); gl.uniform1f(eloc.uZPush, zPush()); gl.uniform1f(eloc.uDay, state.dayLight); gl.uniform1f(eloc.uNight, nightOf()); gl.uniform3fv(eloc.uFog, state.fogColor); gl.uniform1f(eloc.uFogSky, state.fogSky ? (state.rangeKind || 1) : 0); gl.uniform1f(eloc.uCoreGlow, state.coreGlow ? 1 : 0);
    gl.uniform1f(eloc.uFogNear, state.fogNear); gl.uniform1f(eloc.uFogFar, state.fogFar); gl.uniform1f(eloc.uAmbient, state.ambient); gl.uniform3fv(eloc.uTint, state.tint);
    gl.uniform3fv(eloc.uSun, state.sun || [0, 1, 0]); gl.uniform3fv(eloc.uSunCol, state.sunCol || [1, 1, 1]); gl.uniform3fv(eloc.uZenith, state.zenith || state.fogColor); gl.uniform1f(eloc.uSunAmt, state.skyPass ? state.sunAmt : 0);
    gl.uniform3fv(eloc.uLights, lightsL); gl.uniform1fv(eloc.uLightR, lightsR); gl.uniform1f(eloc.uAlpha, 1); gl.uniform1f(eloc.uSkyMul, 1); gl.uniform1f(eloc.uOutline, 0); gl.uniform4f(eloc.uSway, 0, 0, 0, 0); gl.uniform1f(eloc.uFlash, 0); gl.uniform1f(eloc.uFairy, 0); gl.uniform2f(eloc.uBond, 0, 0);
    bindShadow(eloc, 1);
  }
  /* v186 night glow helpers. nightOf: 0 by day, 1 in full dark. glowPoint: a ripple in water (kind 0) or a footprint in sand (kind 1), up to 16 at once, aged here. kinGlowOf: colour and pattern */
  const GLOW = []; function glowPoint(x, z, kind) { GLOW.push({ x, z, t0: performance.now() / 1000, kind }); if (GLOW.length > 16) GLOW.shift(); }
  const GLOWA = new Float32Array(64); function glowArr() { const now = performance.now() / 1000; glowClue = 0; for (let i = 0; i < 16; i++) { const g = GLOW[i]; if (!g || now - g.t0 > 5) { GLOWA[i * 4 + 3] = -1; continue; } GLOWA[i * 4] = g.x; GLOWA[i * 4 + 1] = g.z; GLOWA[i * 4 + 2] = now - g.t0; GLOWA[i * 4 + 3] = g.kind; if (g.kind > 1.5) glowClue = 1; } return GLOWA; } let glowClue = 0;
  function nightOf() { if (state.inCore) return 0; const d = state.dayLight == null ? 1 : state.dayLight; const t = Math.max(0, Math.min(1, (0.82 - d) / 0.48)); return t * t * (3 - 2 * t); } /* eases in from early dusk (faint) to full dark (full), no switch */
  const KG = new Map(); function kinGlowOf(e) { const sp = e.kin.sp; if (!sp) return null; if (sp.dino) return null; /* v341 (Dude: "the dinosaurs shouldn't glow in the evening or at night ... everything else is digital. The dinosaurs aren't, they're real and organic"). The markings are the Thread showing through, and there is no Thread in a dinosaur. */ let v = KG.get(sp); if (v) return v; const id = String(((typeof KIN !== 'undefined' && KIN.nativeId) ? KIN.nativeId(sp) : null) || (sp.names && sp.names[0]) || sp.name || ''); let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    const el = (typeof KIN !== 'undefined' && KIN.dominant) ? KIN.dominant(sp.elem, 1)[0] : null, hex = (typeof ELEM_COLOR !== 'undefined' && el && ELEM_COLOR[el]) || '#7fe8ff'; let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255; const mx = Math.max(r, g, b, 0.01); r = 0.15 + 0.85 * r / mx; g = 0.15 + 0.85 * g / mx; b = 0.15 + 0.85 * b / mx; /* brightest it can be, and never black */
    v = sp.veil ? new Float32Array([0.62, 0.96, 1.0, 6]) : new Float32Array([r, g, b, (sp.wish || sp.wishOf) ? 5 : 1 + (h % 4)]); KG.set(sp, v); return v; }
  function drawEntities(entities, cam, now) {
    const outlineW = state.outlines === false ? 0 : (isMobile ? 0.013 : 0.015);
    let bonesId = true; gl.uniformMatrix4fv(eloc.uBones, false, IDENT_BONES);
    const drawOne = (e, outline) => { if (e.farFog) { gl.uniform1f(eloc.uFogNear, state.fogNear + e.farFog); gl.uniform1f(eloc.uFogFar, state.fogFar + e.farFog * 1.4); drawOne0(e, outline); gl.uniform1f(eloc.uFogNear, state.fogNear); gl.uniform1f(eloc.uFogFar, state.fogFar); return; } drawOne0(e, outline); }; /* v185: something meant to be seen from a long way off (the village smoke) pushes the fog back for itself */
    const drawOne0 = (e, outline) => {
      gl.uniformMatrix4fv(eloc.uModel, false, e.M || U.m4model(e.x, e.y + (e.hover || 0), e.z, e.glb && e.glb.ry != null ? e.glb.ry : e.yaw, e.scale || 1)); // an entity may bring its own matrix (a felled tree tipping over)
      const pose = poseOf(e, now);
      if (pose) { gl.uniformMatrix4fv(eloc.uBones, false, pose.mats); bonesId = false; gl.uniform4fv(eloc.uSway, pose.sway); }
      else { if (!bonesId) { gl.uniformMatrix4fv(eloc.uBones, false, IDENT_BONES); bonesId = true; } gl.uniform4f(eloc.uSway, 0, 0, 0, 0); }
      gl.uniform1f(eloc.uSkyMul, e.skyMul == null ? 1 : e.skyMul); { const kg = e.kin && !e.noGlow ? kinGlowOf(e) : null; if (kg) gl.uniform4fv(eloc.uKinGlow, kg); else gl.uniform4f(eloc.uKinGlow, 0, 0, 0, 0); }
      gl.uniform1f(eloc.uFairy, e.model && e.model.fairy ? (e.model.scale || 1) : 0); gl.uniform2f(eloc.uBond, e.kin && e.kin.bonded ? 1 : 0, (performance.now() / 1000) % 1000); gl.uniform1f(eloc.uFlash, e.shine > 0 ? Math.min(0.96, e.shine) /* v338 lit from inside: the glow */ : e.hitT > 0 ? Math.max(0, Math.min(0.7, e.hitT * 2.5)) : (e.kin && e.kin.shiny) ? 0.14 + 0.42 * Math.pow(Math.max(0, Math.sin(performance.now() / 420 + (e.kin.id % 97))), 8) : 0); /* a shining Kin carries a sheen and glints every couple of seconds */
      if (dimK > 0.01) gl.uniform3fv(eloc.uTint, e.isFx || e.shine > 0 || e.noDim ? state.tint0 : state.tint);
      gl.uniform1f(eloc.uAlpha, e.alpha == null ? 1 : e.alpha); gl.uniform1f(eloc.uMatte, e.kin || (e.model && e.model.temper) ? 1 : 0); /* every Kin is matte clay */
      gl.uniform1f(eloc.uOutline, outline ? outlineW * (e.outlineMul || 1) : 0);
      drawEntityMesh(meshOf(e));
    };
    const list = [];
    const P = entPV; for (const e of entities) { const em = meshOf(e); if (!em || !em.count) continue; const d2 = (e.x - cam.x) ** 2 + (e.z - cam.z) ** 2, far = state.viewDist + (e.wide || 0); if (d2 > far * far) continue; /* something as big as a town is judged by its near edge, not its middle, or it would not appear until you were half way across it */
      if (P && !e.M && em.rad) { const rad = em.rad * (e.scale || 1) + 1.5, y = e.y + (e.hover || 0) + rad * 0.4, cw = P[3] * e.x + P[7] * y + P[11] * e.z + P[15]; if (cw < -rad) continue; const m = rad * 3 + Math.max(cw, 0); if (Math.abs(P[0] * e.x + P[4] * y + P[8] * e.z + P[12]) > m || Math.abs(P[1] * e.x + P[5] * y + P[9] * e.z + P[13]) > m) continue; } // behind you, or off the side of the screen: not posed, not drawn
      e._d2 = d2; list.push(e); }
    const seeThru = [], glow = []; for (const e of list) { if (e.additive) glow.push(e); else if (e.alpha != null && e.alpha < 1) seeThru.push(e); else drawOne(e, false); }
    /* v337: the ink lines go on before anything you can see through. They used to go on last, so the outline of whoever stood behind a cloud of steam was drawn on top of the steam, like a pencil sketch floating in it */
    if (outlineW > 0) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const e of list) { if (e.isFx || e.noOutline || e._d2 > 1600 || (e.alpha != null && e.alpha < 0.9)) continue; drawOne(e, true); } gl.disable(gl.CULL_FACE); }
    gl.uniform1f(eloc.uOutline, 0);
    if (seeThru.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const e of seeThru) drawOne(e, false); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (glow.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const e of glow) drawOne(e, false); gl.depthMask(true); gl.disable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } /* light that adds: a blade's trail, a spell */
    gl.uniform1f(eloc.uOutline, 0); gl.uniform1f(eloc.uSkyMul, 1); gl.uniform1f(eloc.uAlpha, 1);
  }
  // ---------- portraits: the same mesh, drawn into a small offscreen target and copied onto a 2D canvas ----------
  let pfb = null, ptex = null, pdepth = null, psize = 0;
  function renderPortrait(cv, mesh, model, size, opts = {}) {
    if (!eprog || !mesh || !mesh.count) return false;
    size = size || 96; const OUT = Math.min(640, Math.round(size * Math.min(3, Math.max(1.5, window.devicePixelRatio || 1)))); const S = Math.min(1280, OUT * (OUT <= 320 ? 3 : 2)); /* drawn two or three times too big and shrunk: soft edges, no stair-steps */
    if (!pfb) { pfb = gl.createFramebuffer(); ptex = gl.createTexture(); pdepth = gl.createRenderbuffer(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, pfb);
    if (psize !== S) { gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindRenderbuffer(gl.RENDERBUFFER, pdepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ptex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pdepth); psize = S; }
    gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // frame the model's bounding box: look at its centre from the front-left, a little above
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    if (model && model.boxes) for (const b of model.boxes) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.h); z0 = Math.min(z0, b.z); z1 = Math.max(z1, b.z + b.d); }
    if (x0 > x1) { x0 = -0.5; x1 = 0.5; y0 = 0; y1 = model ? model.height : 1.5; z0 = -0.5; z1 = 0.5; }
    const yaw = opts.yaw == null ? -0.62 : opts.yaw, pitch = opts.pitch == null ? -0.24 : opts.pitch;
    const fwd = U.forwardVec(yaw, pitch);
    // the box's extent across the view: project its half-sizes onto the camera's right and up axes (generous, so nothing is clipped)
    const rx = Math.cos(yaw), rz = -Math.sin(yaw); const hw = Math.abs((x1 - x0) / 2 * rx) + Math.abs((z1 - z0) / 2 * rz), hh = (y1 - y0) / 2 * Math.cos(pitch) + (Math.abs((x1 - x0) / 2 * fwd[0]) + Math.abs((z1 - z0) / 2 * fwd[2])) * Math.abs(Math.sin(pitch));
    const half = Math.max(hw, hh, 0.3) * 0.98 / (opts.zoom || 1); const depth = Math.hypot((x1 - x0) / 2, (z1 - z0) / 2, (y1 - y0) / 2);
    let dist = half / Math.tan(0.32) + depth * 0.3;
    const tx = (x0 + x1) / 2, ty = (y0 + y1) / 2 + (opts.lift || 0), tz = (z0 + z1) / 2;
    { /* the near end of a long body looms in perspective: check the box's corners as the camera sees them, and step back until all fit */
      const upv = [rz * fwd[1], rx * fwd[2] - rz * fwd[0], -rx * fwd[1]]; let need = 0;
      for (const X of [x0, x1]) for (const Y of [y0, y1]) for (const Z of [z0, z1]) { const dx = X - tx, dy = Y - ty - (opts.lift || 0) * 0, dz = Z - tz; const d = dist + dx * fwd[0] + dy * fwd[1] + dz * fwd[2]; if (d < 0.05) continue; const r = Math.abs(dx * rx + dz * rz), u = Math.abs(dx * upv[0] + dy * upv[1] + dz * upv[2]); need = Math.max(need, Math.max(r, u) / d); }
      const lim = Math.tan(0.32) * 0.96; if (need > lim && !opts.zoom) dist *= need / lim; }
    const cx = tx - fwd[0] * dist, cy = ty - fwd[1] * dist, cz = tz - fwd[2] * dist;
    const pv = U.m4mul(U.m4perspective(0.64, 1, 0.1, 60), U.m4view(cx, cy, cz, yaw, pitch));
    const saved = { fog: state.fogColor, fn: state.fogNear, ff: state.fogFar, sun: state.sun, sc: state.sunCol, sa: state.sunAmt, day: state.dayLight, z: state.zenith, tint: state.tint, amb: state.ambient, sp: state.skyPass, sh: state.shadowOn, mist: state.mist }; state.mist = MIST0; state.shadowOn = 0; const cg0 = state.coreGlow; state.coreGlow = false; /* a portrait is drawn near y 0, where the world's core would light it red from below */
    state.fogColor = [0.5, 0.6, 0.7]; state.fogNear = 50; state.fogFar = 60; state.sun = [-0.45, 0.72, 0.53]; state.sunCol = [1.0, 0.95, 0.86]; state.sunAmt = 1; state.dayLight = 1; state.zenith = [0.5, 0.65, 0.95]; state.tint = [1, 1, 1]; state.ambient = 0.06; state.skyPass = true;
    const L = new Float32Array(24), LR = new Float32Array(8); for (let i = 0; i < 8; i++) { L[i * 3 + 1] = -999; LR[i] = 0.001; }
    relPlain(pv); setEntityUniforms(pv, { x: cx, y: cy, z: cz }, L, LR); /* v364: a portrait is drawn about its own middle, in small numbers: nothing to take away */
    const ent = { x: 0, y: 0, z: 0, yaw: 0, scale: 1, mesh, model, hover: 0, skyMul: 1, anim: opts.anim || null, _portrait: true, outlineMul: opts.outlineMul || 1 }; if (opts.glb) ent.glb = opts.glb; /* a model from a file, posed at rest */
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const ol = state.outlines; state.outlines = opts.outline === false ? false : true; const vd = state.viewDist; state.viewDist = 100;
    drawEntities([ent], { x: cx, y: cy, z: cz }, performance.now()); state.outlines = ol; state.viewDist = vd;
    Object.assign(state, { fogColor: saved.fog, fogNear: saved.fn, fogFar: saved.ff, sun: saved.sun, sunCol: saved.sc, sunAmt: saved.sa, dayLight: saved.day, zenith: saved.z, tint: saved.tint, ambient: saved.amb, skyPass: saved.sp, shadowOn: saved.sh, mist: saved.mist }); state.coreGlow = cg0;
    const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    // flip rows (GL is bottom-up) and un-premultiply nothing: alpha is 0 or 1
    const img = new ImageData(S, S); const d = img.data; for (let y = 0; y < S; y++) d.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    if (!renderPortrait._t) renderPortrait._t = document.createElement('canvas'); const tc = renderPortrait._t; tc.width = S; tc.height = S; tc.getContext('2d').putImageData(img, 0, 0);
    cv.width = OUT; cv.height = OUT; cv.style.width = cv.style.height = size + 'px';
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.clearRect(0, 0, OUT, OUT);
    if (S >= OUT * 3) { const hc = renderPortrait._h || (renderPortrait._h = document.createElement('canvas')); hc.width = hc.height = Math.round(S / 2); const hx = hc.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(tc, 0, 0, hc.width, hc.height); ctx.drawImage(hc, 0, 0, OUT, OUT); } else ctx.drawImage(tc, 0, 0, OUT, OUT);
    return true;
  }

  // ---------- frame ----------
  function setEnv(world, player) {
    const t = world.time; // 0..1
    const sun = -Math.cos(t * Math.PI * 2); // -1 at midnight (t=0), +1 at noon (t=0.5)
    const day = U.clamp((sun + 0.35) / 0.6, 0, 1);
    state.day = day;
    state.dayLight = 0.32 + 0.68 * day;
    const night = world.preset.skyNight || [0.02, 0.03, 0.09], noon = world.preset.skyNoon || [0.6, 0.79, 0.97], dusk = world.preset.skyDusk || [0.95, 0.55, 0.3]; /* a paler, kinder noon than pure sky blue (art/style) */
    let sky = U.mixColor(night, noon, day);
    const duskAmt = Math.max(0, 1 - Math.abs(day - 0.45) / 0.35) * 0.6;
    sky = U.mixColor(sky, dusk, duskAmt);
    if (world.preset.flatDay) { state.dayLight = world.preset.flatDay; state.day = 1; sky = world.preset.sky.slice(); }
    const wk = Weather.state.kind, wi = Weather.state.intensity;
    if (wi > 0.02) {
      const grey = [0.55, 0.58, 0.62], storm = [0.2, 0.22, 0.28];
      if (wk === 'rain') { sky = U.mixColor(sky, U.mixColor(grey, sky, 0.3), wi); state.dayLight *= 1 - 0.25 * wi; }
      else if (wk === 'fog') { sky = U.mixColor(sky, [0.72, 0.75, 0.78], wi * 0.8); state.dayLight *= 1 - 0.1 * wi; }
      else if (wk === 'storm') { sky = U.mixColor(sky, storm, wi * 0.8); state.dayLight *= 1 - 0.45 * wi; }
    }
    // the gloom round a hold you have not taken: a low grey sky, dull light, close haze
    const gl0 = (typeof Keeps !== 'undefined' && world.preset.id === 'earth') ? Math.max(Keeps.gloom(player.x, player.z), typeof Sky !== 'undefined' ? Sky.gloom(player.x, player.z) : 0) : 0; state.gloom = gl0;
    if (gl0 > 0.01) { sky = U.mixColor(sky, [0.36, 0.35, 0.4], gl0 * 0.85); state.dayLight *= 1 - 0.35 * gl0; }
    // the sun: where it is, how warm, and the sky it paints
    const ang = t * Math.PI * 2; let sd = [Math.sin(ang) * 0.75, -Math.cos(ang), 0.42]; const sl = Math.hypot(sd[0], sd[1], sd[2]); sd = sd.map(v => v / sl);
    if (world.preset.flatDay) sd = [0.35, 0.8, 0.45].map(v => v / Math.hypot(0.35, 0.8, 0.45));
    state.sun = sd; state.sunAmt = world.preset.flatDay ? 1 : U.clamp((sd[1] + 0.06) / 0.3, 0, 1);
    const warm = U.clamp(sd[1] * 2.2, 0, 1); state.sunCol = U.mixColor([1.0, 0.55, 0.3], world.preset.id === 'earth' ? [1.0, 0.93, 0.78] : [1.0, 0.95, 0.86], warm); /* Earth's sun is honey, not white */
    const dayK = world.preset.flatDay ? 0.6 : day;
    const earthSky = world.preset.id === 'earth' && !world.preset.flatDay, horizon = earthSky ? U.mixColor(sky, [1.0, 0.95, 0.84], 0.5 * dayK * (1 - duskAmt)) : U.mixColor(sky, [0.93, 0.95, 1.0], 0.32 * dayK * (1 - duskAmt)); /* on Earth the sky pales to warm cream at the horizon, as in the pictures */
    state.zenith = world.preset.airless ? sky.map(v => v * 0.6) : U.mixColor(sky.map(v => v * 0.75), world.preset.id === 'earth' ? [0.22, 0.48, 0.95] : [0.16, 0.38, 0.82], 0.45 * dayK * (world.preset.id === 'earth' ? 1 : 0.4));
    state.clouds = world.preset.airless ? 0 : (world.preset.id === 'earth' ? 0.55 : 0.3) + (wi > 0.02 && (wk === 'rain' || wk === 'storm') ? 0.45 * wi : 0);
    if (gl0 > 0.01) { state.zenith = U.mixColor(state.zenith, [0.28, 0.27, 0.32], gl0 * 0.85); state.clouds = Math.min(1, state.clouds + 0.45 * gl0); state.sunAmt *= 1 - 0.65 * gl0; state.sunCol = U.mixColor(state.sunCol, [0.75, 0.72, 0.8], gl0 * 0.6); }
    state.groundHere = world.preset.id === 'earth'; /* the painted ground is Earth's so far: the Moon and the Halo get pictures of their own */
    state.grade = world.preset.airless ? 0 : (world.preset.id === 'earth' ? 1 : 0.6) * U.clamp(day * 1.4 - 0.2, 0, 1) * (1 - 0.6 * gl0); /* how much of the storybook light this frame has (the shared tonemap) */
    state.skyPass = true; state.night = 1 - day;
    sky = horizon;
    state.skyColor = sky; state.fogColor = sky; state.ambient = 0.06; state.fogSky = true; { const wid = typeof G !== 'undefined' && G.world ? G.world.preset.id : 'earth'; state.rangeKind = wid === 'moon' ? 2 : wid === 'halo' ? 3 : 1; }
    // the fog has to be solid before the meshed land runs out (landReach: the chunks around you that are built, in blocks), or looking
    // between near trees at a far hillside shows sky where its top should be: a patch of blue in the middle of the land
    const fogMul = world.preset.fogMul || 1; const reach = state.landReach ? state.landReach - 1.5 : 1e9;
    state.fogFar = Math.min(state.viewDist * 0.98, reach) * fogMul; state.fogNear = state.fogFar * 0.68;
    if (wi > 0.02 && wk === 'fog') { state.fogNear = U.lerp(state.fogNear, 4, wi); state.fogFar = U.lerp(state.fogFar, 26, wi); }
    if (gl0 > 0.01) { state.fogNear = U.lerp(state.fogNear, state.viewDist * 0.32, gl0); state.fogFar = U.lerp(state.fogFar, state.viewDist * 0.88, gl0); }
    else if (wi > 0.02 && (wk === 'rain' || wk === 'storm')) { state.fogNear = U.lerp(state.fogNear, state.viewDist * 0.3, wi); state.fogFar = U.lerp(state.fogFar, state.viewDist * 0.75, wi); }
    state.tint = [1, 1, 1]; state.underwater = false; state.inCore = false; state.coreGlow = world.preset.id === 'earth';
    const eyeBlock = world.getBlock(Math.floor(player.x), Math.floor(player.y + 1.62), Math.floor(player.z));
    // under the dome of Atlantis it is day, whatever lies over it: the sun comes down through the sea, and what you see beyond the glass is water, not sky
    const AT = world.atlantis; let inAtl = false; if (AT && AT.halls && eyeBlock !== B.WATER) { const W = WORLD_W, dx = ((player.x - AT.x - 0.5) % W + W * 1.5) % W - W / 2, dz = ((player.z - AT.z - 0.5) % W + W * 1.5) % W - W / 2, dy = Math.max(0, player.y + 1.5 - AT.y); inAtl = player.y > AT.y - 4 && (dx * dx + dz * dz) / (AT.RH * AT.RH) + dy * dy / (AT.RV * AT.RV) < 1; }
    state.inAtl = inAtl;
    state.mist = MIST0; if (world.lost && !inAtl && eyeBlock !== B.WATER && player.y > 40) { const L = world.lost, W = WORLD_W, dx = ((player.x - L.x) % W + W * 1.5) % W - W / 2, dz = ((player.z - L.z) % W + W * 1.5) % W - W / 2, k = U.clamp((L.inner - Math.hypot(dx, dz)) / 14, 0, 1); if (k > 0) { state.mist = [LOST_WATER + 3.6, 0.72 * k * (1.3 - 0.45 * state.dayLight), 3.4, 0.3 + 0.7 * state.dayLight];
        const wet = U.mixColor(state.fogColor, [0.74, 0.88, 0.78].map(v => v * (0.25 + 0.75 * state.dayLight)), 0.42 * k); state.fogColor = wet; state.skyColor = wet; state.fogNear = U.lerp(state.fogNear, state.fogFar * 0.5, 0.8 * k * U.clamp((76 - player.y) / 8, 0, 1)); } } // wet green air: the trees pale into it one row behind another
    const inTun = !!world.lost && world.inLostTunnel(player.x, player.y, player.z); // the way into the Lost World is not a cave: the day shows at both ends of it, and the sky is drawn
    const caveK = inAtl || inTun ? 0 : world.caveK(player.x, player.y, player.z); state.caveK = caveK;
    if (eyeBlock === B.WATER || eyeBlock === B.BRINE || eyeBlock === B.LAVA || player.y < CORE_TOP || caveK > 0.995) state.skyPass = false;
    if (eyeBlock === B.WATER) { state.underwater = true; state.fogSky = false; state.fogColor = [0.05, 0.2, 0.45]; state.skyColor = state.fogColor; state.fogNear = 2; state.fogFar = 18; state.tint = [0.6, 0.8, 1.0];
      if (AT && AT.halls) { const W = WORLD_W, dx = ((player.x - AT.x) % W + W * 1.5) % W - W / 2, dz = ((player.z - AT.z) % W + W * 1.5) % W - W / 2, k = U.clamp(1 - (Math.hypot(dx, dz) - AT.RH - 30) / 70, 0, 1); state.fogFar = 18 + 66 * k; state.fogNear = 2 + 14 * k; } }
    else if (eyeBlock === B.BRINE) { state.underwater = true; state.fogSky = false; state.fogColor = [0.35, 0.42, 0.08]; state.skyColor = state.fogColor; state.fogNear = 1; state.fogFar = 9; state.tint = [0.9, 1.0, 0.5]; }
    else if (eyeBlock === B.LAVA) { state.fogSky = false; state.fogColor = [0.9, 0.3, 0.05]; state.skyColor = state.fogColor; state.fogNear = 0.5; state.fogFar = 4; state.tint = [1.2, 0.6, 0.3]; }
    else if (inAtl) { state.dayLight = Math.max(state.dayLight, 0.9); state.sun = [0.17, 0.97, 0.17]; state.sunAmt = 1; state.sunCol = [0.92, 0.98, 1.0]; state.tint = [1, 1, 1]; /* under the dome it is lit like day whatever the hour above, and the light comes straight down through the eye: no long shadows off the reef at dusk, no night */ const k = 0.3 + 0.7 * state.dayLight; state.fogSky = false; state.fogColor = [0.05 * k, 0.34 * k, 0.5 * k]; state.skyColor = state.fogColor; state.zenith = [0.16 * k, 0.6 * k, 0.74 * k]; state.clouds = 0; state.fogNear = 46; state.fogFar = 150; state.ambient = 0.18 + 0.3 * state.dayLight; }
    else if (player.y < CORE_TOP) { state.inCore = true; state.fogSky = false; state.fogColor = [0.2, 0.05, 0.015]; state.skyColor = state.fogColor; state.fogNear = 10; state.fogFar = 56; state.ambient = 0.3; state.tint = [1.08, 0.9, 0.82]; }
    else if (caveK > 0) { /* going underground: the day's colour drains out of the distance and a dim cold light takes over, so rock still has a shape past the reach of your torch. Not black: you can see where the gallery goes */
      const CAVE = [0.035, 0.038, 0.055]; state.fogColor = U.mixColor(state.fogColor, CAVE, caveK); if (caveK > 0.995) state.skyColor = state.fogColor; if (caveK > 0.5) state.fogSky = false;
      state.fogNear = U.lerp(state.fogNear, 18, caveK); state.fogFar = U.lerp(state.fogFar, 64, caveK); state.ambient = U.lerp(state.ambient, 0.17, caveK); }
  }

  function render(world, player, entities, cam, extras) {
    tickFps(); if (state.pendingQuality) { const q = state.pendingQuality; state.pendingQuality = null; setQuality(q); }
    resize();
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); // nothing left switched on from the last frame: a chunk remeshed since then has had its buffers deleted, and the sky would refuse to draw with one still attached
    setEnv(world, player);
    state.tint0 = state.tint; if (dimK > 0.01) { /* v338 the world goes dark round something that is giving off light: sky, haze, land and everyone standing on it, but not the light itself (see drawOne0) */ const m = 1 - 0.68 * dimK, mm = (a) => a ? [a[0] * m, a[1] * m, a[2] * m] : a; state.fogColor = mm(state.fogColor); state.zenith = mm(state.zenith || state.fogColor); state.skyColor = mm(state.skyColor); state.tint = mm(state.tint); state.sunAmt = (state.sunAmt || 0) * (1 - 0.55 * dimK); }
    { const gr = state.grade || 0; for (const g of GRADED) if (g.loc) { gl.useProgram(g.p); gl.uniform1f(g.loc, gr); } } /* the storybook grade for this frame, to every shader that tonemaps */
    const sc = state.skyColor;
    gl.clearColor(sc[0], sc[1], sc[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = canvas.width / canvas.height;
    if (state.skyPass && skyProg) { // the sky behind everything
      gl.useProgram(skyProg); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      const f = U.forwardVec(cam.yaw, cam.pitch); const r = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)]; const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      gl.uniform3fv(sloc.uFwd, f); gl.uniform3fv(sloc.uRight, r); gl.uniform3fv(sloc.uUp, u); gl.uniform1f(sloc.uTan, Math.tan(cam.fov / 2)); gl.uniform1f(sloc.uAspect, aspect);
      gl.uniform1f(sloc.uKind, state.rangeKind || 1);
      gl.uniform3fv(sloc.uHorizon, state.fogColor); gl.uniform3fv(sloc.uZenith, state.zenith); gl.uniform3fv(sloc.uSun, state.sun); gl.uniform3fv(sloc.uSunCol, state.sunCol); gl.uniform1f(sloc.uSunAmt, state.sunAmt); gl.uniform1f(sloc.uTime, performance.now() / 1000); gl.uniform1f(sloc.uClouds, state.clouds); gl.uniform1f(sloc.uNight, state.night);
      { const wid = typeof G !== 'undefined' && G.world ? G.world.preset.id : 'earth', fd = typeof G !== 'undefined' && G.world && G.world.preset.flatDay; gl.uniform1f(sloc.uStar, fd ? 1 : Math.max(0, Math.min(1, 1 - (state.day || 0) * 1.4)));
        const T = SKYB[wid] || [], a = new Float32Array(12), c = new Float32Array(12); T.forEach(([az, el, rad, r, g, b, ty], i) => { a[i * 4] = -Math.sin(az) * Math.cos(el); a[i * 4 + 1] = Math.sin(el); a[i * 4 + 2] = -Math.cos(az) * Math.cos(el); a[i * 4 + 3] = rad; c[i * 4] = r; c[i * 4 + 1] = g; c[i * 4 + 2] = b; c[i * 4 + 3] = ty; }); gl.uniform4fv(sloc.uPl, a); gl.uniform4fv(sloc.uPc, c); }
      { let fs = null; try { fs = typeof Sky !== 'undefined' && Sky.farStorm && world.preset.id === 'earth' ? Sky.farStorm(cam) : null; } catch (e) { fs = null; } if (sloc.uStorm) { gl.uniform4fv(sloc.uStorm, fs ? fs.v : NOSTORM); gl.uniform4fv(sloc.uStormF, fs ? fs.f : NOSTORM); } } /* v364 the Stormspire's storm on the horizon */
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.enableVertexAttribArray(sloc.aPos); gl.vertexAttribPointer(sloc.aPos, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(sloc.aPos);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    }
    const proj = U.m4perspective(cam.fov, aspect, 0.08, 400);
    const view = U.m4view(cam.x, cam.y, cam.z, cam.yaw, cam.pitch);
    const pv = U.m4mul(proj, view); lastPV = pv; relSet(proj, cam);
    const planes = U.frustumPlanes(pv);
    if (state.mist && state.mist[1] > 0) freshHM(world, player);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uPV, false, pv); relSend(loc);
    gl.uniform1f(loc.uTime, performance.now() / 1000);
    { const pl = typeof G !== 'undefined' && G.player; if (pl && !pl.flying) gl.uniform3f(loc.uFeet, pl.x, pl.y, pl.z); else gl.uniform3f(loc.uFeet, 0, -999, 0); }
    gl.uniform3f(loc.uCam, cam.x, cam.y, cam.z); gl.uniform3f(loc.uEyeV, cam.x, cam.y, cam.z); gl.uniform1f(loc.uZPush, zPush());
    gl.uniform1f(loc.uDay, state.dayLight); { const nt = nightOf(); gl.uniform1f(loc.uNight, nt); if (loc.uGlowPts) gl.uniform4fv(loc.uGlowPts, glowArr()); if (loc.uClue) gl.uniform1f(loc.uClue, glowClue); }
    gl.uniform4fv(loc.uMist, state.mist || MIST0); bindHM(loc, state.mist && state.mist[1] > 0); gl.uniform3fv(loc.uFog, state.fogColor); gl.uniform1f(loc.uFogSky, state.fogSky ? (state.rangeKind || 1) : 0); gl.uniform1f(loc.uCoreGlow, world.preset.id === 'earth' ? 1 : 0);
    gl.uniform1f(loc.uFogNear, state.fogNear); gl.uniform1f(loc.uFogFar, state.fogFar);
    gl.uniform1f(loc.uAmbient, state.ambient);
    if (gloomK > 0.01) state.tint = [state.tint[0] * (1 - 0.52 * gloomK), state.tint[1] * (1 - 0.36 * gloomK), state.tint[2] * (1 - 0.42 * gloomK)];
    gl.uniform3fv(loc.uTint, state.tint); gl.uniform1f(loc.uSeason, seasonK);
    gl.uniform1f(loc.uSkyMul, 1);
    groundUniforms();
    gl.uniform3fv(loc.uSun, state.sun || [0, 1, 0]); gl.uniform3fv(loc.uSunCol, state.sunCol || [1, 1, 1]); gl.uniform3fv(loc.uZenith, state.zenith || state.fogColor); gl.uniform1f(loc.uSunAmt, state.skyPass ? state.sunAmt : 0); gl.uniform1f(loc.uQuality, isMobile ? 0.6 : 1); gl.uniform1f(loc.uGrid, 1); gl.uniform3f(loc.uPlayer, player.x, player.y, player.z); gl.uniform1f(loc.uBladeShade, grassProg && coverKind(world) === 0 ? 1 : 0); if (loc.uTurf) gl.uniform1f(loc.uTurf, coverKind(world) === 0 ? 1 : 0);
    // lights
    const L = new Float32Array(24), LR = new Float32Array(8);
    const lights = extras.lights || [];
    for (let i = 0; i < 8; i++) { const l = lights[i]; if (l) { L[i * 3] = l[0]; L[i * 3 + 1] = l[1]; L[i * 3 + 2] = l[2]; LR[i] = l[4] ? -l[3] : l[3]; /* a cold light (Moonglow) is told to the shader by a reach below nought */ } else { L[i * 3 + 1] = -999; LR[i] = 0.001; } }
    gl.uniform3fv(loc.uLights, L); gl.uniform1fv(loc.uLightR, LR);
    gl.uniform1f(loc.uAlpha, 1); gl.uniform1f(loc.uWave, 0);
    const ident = U.m4identity();
    // opaque chunks
    const visible = [];
    const half = CH / 2, rad = Math.hypot(half, WH / 2, half);
    for (const c of world.chunks.values()) {
      if (!c.mesh) continue;
      const mx = c.cx * CH + half, mz = c.cz * CH + half;
      const dx = mx - cam.x, dz = mz - cam.z;
      if (dx * dx + dz * dz > (state.viewDist + 16) * (state.viewDist + 16)) continue;
      if (c.yb) { const cy = (c.yb[0] + c.yb[1]) / 2, ry = (c.yb[1] - c.yb[0]) / 2, hp = c.jtrees ? half + 7 : half; if (!U.sphereInFrustum(planes, mx, cy, mz, Math.hypot(hp, ry, hp))) continue; } /* a crown of the Lost World hangs out over the next chunk */ // a sphere round the land that is really there, not the whole column
      else if (!U.sphereInFrustum(planes, mx, WH / 2, mz, rad)) continue;
      visible.push(c);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    renderShadows(world, player, cam, entities, visible);
    gl.useProgram(prog); bindShadow(loc, 1);
    for (const c of visible) if (c.mesh.op) { ident[12] = c.cx * CH; ident[14] = c.cz * CH; gl.uniformMatrix4fv(loc.uModel, false, ident); drawMesh(c.mesh.op); }
    drawGrass(world, player, pv, cam);
    drawLife(world, player, pv, cam);
    gl.useProgram(prog); gl.uniformMatrix4fv(loc.uPV, false, pv); relSend(loc);
    // grass: blades within reach, swaying (fallback without instancing)
    gl.uniform1f(loc.uGrid, 0); gl.uniform1f(loc.uWave, 2);
    const gR = (isMobile ? 34 : 48) + 16;
    for (const c of visible) if (c.mesh.gr) { const dx = c.cx * CH + 8 - cam.x, dz = c.cz * CH + 8 - cam.z; if (dx * dx + dz * dz > gR * gR) continue; ident[12] = c.cx * CH; ident[14] = c.cz * CH; gl.uniformMatrix4fv(loc.uModel, false, ident); drawMesh(c.mesh.gr); }
    gl.uniform1f(loc.uWave, 0);
    // entities: their own program (smooth normals, bones, outline)
    setEntityUniforms(pv, cam, L, LR);
    drawEntities(entities, cam, animNow());
    gl.useProgram(prog);
    // water
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(loc.uAlpha, 0.62); gl.uniform1f(loc.uWave, 1);
    for (const c of visible) if (c.mesh.wa) { ident[12] = c.cx * CH; ident[14] = c.cz * CH; gl.uniformMatrix4fv(loc.uModel, false, ident); drawMesh(c.mesh.wa); }
    gl.uniform1f(loc.uWave, 0); gl.uniform1f(loc.uAlpha, 0.38);
    for (const c of visible) if (c.mesh.gs) { ident[12] = c.cx * CH; ident[14] = c.cz * CH; gl.uniformMatrix4fv(loc.uModel, false, ident); drawMesh(c.mesh.gs); }
    gl.depthMask(true);
    // lines
    if (extras.lines && extras.lines.length) {
      gl.useProgram(lineProg);
      gl.uniformMatrix4fv(lloc.uPV, false, pv); relSend(lloc);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      for (const seg of extras.lines) {
        gl.bufferData(gl.ARRAY_BUFFER, seg.data, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lloc.aPos); gl.vertexAttribPointer(lloc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.uniform4fv(lloc.uColor, seg.color);
        gl.drawArrays(gl.LINES, 0, seg.data.length / 3);
      }
    }
    if (extras.sprites && extras.sprites.length) drawSprites(extras.sprites, pv, cam); /* painted effects, as light over everything */
    gl.disable(gl.BLEND);
    drawHeld(extras.held, cam, aspect, L, LR);
  }
  // ---------- what you hold, drawn in front of everything from your own eyes ----------
  const m4rot = (rx, ry, rz) => { // the same order as MeshBuilder.rotate: yaw, then pitch, then roll
    let m = U.m4identity();
    if (ry) { const c = Math.cos(ry), sn = Math.sin(ry); const r = U.m4identity(); r[0] = c; r[2] = -sn; r[8] = sn; r[10] = c; m = U.m4mul(m, r); }
    if (rx) { const c = Math.cos(rx), sn = Math.sin(rx); const r = U.m4identity(); r[5] = c; r[6] = sn; r[9] = -sn; r[10] = c; m = U.m4mul(m, r); }
    if (rz) { const c = Math.cos(rz), sn = Math.sin(rz); const r = U.m4identity(); r[0] = c; r[1] = sn; r[4] = -sn; r[5] = c; m = U.m4mul(m, r); }
    return m;
  };
  function drawHeld(h, cam, aspect, L, LR) {
    if (!h || !h.mesh || !h.mesh.count || !eprog) return;
    gl.clear(gl.DEPTH_BUFFER_BIT); // never clipped by a wall you stand against
    const f = U.forwardVec(cam.yaw, cam.pitch); const r = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const t = performance.now() / 1000; const tanH = Math.tan(cam.fov / 2);
    const d = 0.66; const hx = d * tanH * aspect, hy = d * tanH; // the visible half-extents at the hand's distance
    const sw = h.swing || 0, bump = h.bump || 0, drop = h.drop || 0, mv = h.moving || 0, blk = h.block || 0;
    const bobX = Math.sin(h.bob) * 0.035 * mv, bobY = -Math.abs(Math.cos(h.bob)) * 0.03 * mv;
    const idleY = Math.sin(t * 1.7) * 0.006, idleX = Math.cos(t * 1.1) * 0.004;
    // where the fist sits: low right (low left for a shield), pulled up and across in a swing, lifted square in front when blocking
    let px = (h.shieldy ? -0.55 : 0.6) * hx + bobX + idleX - sw * 0.16 * hx, py = -0.74 * hy + bobY + idleY - drop * 0.4 - bump * 0.03 + sw * 0.1 * hy, pz = d - bump * 0.04;
    if (h.shieldy && blk) { px = -0.1 * hx; py = -0.3 * hy; pz = d - 0.1; }
    /* a bow: it comes up into the middle of the view, the hand pulls back toward you as it draws, and it kicks forward when you let go */
    const bk = h.bowK || 0;
    if (bk > 0.01) { const pull = h.pull || 0, ls = h.loose || 0; px += (0.3 * hx - px) * bk; py += ((-0.5 + 0.05 * pull) * hy - py) * bk; pz += ((d + 0.35 - 0.12 * pull + 0.08 * ls) - pz) * bk; }
    const pos = [cam.x + r[0] * px + u[0] * py + f[0] * pz, cam.y + r[1] * px + u[1] * py + f[1] * pz, cam.z + r[2] * px + u[2] * py + f[2] * pz];
    const base = new Float32Array([r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, pos[0], pos[1], pos[2], 1]);
    const local = m4rot(-sw * 1.3 - drop * 0.8 + (h.shieldy && blk ? 0.25 : 0) + 0.25 * bk, sw * 0.6 + (h.shieldy ? 0.35 : -0.25) + (h.shieldy && blk ? -0.6 : 0) + 0.25 * bk, sw * 0.35 - 0.35 * bk * (1 - 0.3 * (h.loose || 0)));
    const S = U.m4identity(); S[0] = S[5] = S[10] = 0.36; // the hand and what is in it, at a size that leaves the view clear
    const M = U.m4mul(U.m4mul(base, local), S);
    { const pj = U.m4perspective(cam.fov, aspect, 0.03, 60); relSet(pj, cam); setEntityUniforms(U.m4mul(pj, U.m4view(cam.x, cam.y, cam.z, cam.yaw, cam.pitch)), cam, L, LR); } /* v364: the hand has a lens of its own (nearer, shorter), and is the last thing drawn in a frame */
    gl.uniformMatrix4fv(eloc.uBones, false, IDENT_BONES); gl.uniformMatrix4fv(eloc.uModel, false, M);
    gl.uniform1f(eloc.uSkyMul, h.skyMul == null ? 1 : h.skyMul);
    drawEntityMesh(h.mesh);
    const outlineW = state.outlines === false ? 0 : (isMobile ? 0.013 : 0.015);
    if (outlineW > 0) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(eloc.uOutline, outlineW * 0.6); drawEntityMesh(h.mesh); gl.disable(gl.CULL_FACE); gl.uniform1f(eloc.uOutline, 0); }
    // the other hand: the shield rising square in front as you block, mirrored so the strap arm is the left one
    if (h.offhand && h.offhand.count && h.offK > 0.02) {
      const k = h.offK; const opx = (-0.62 + 0.46 * k) * hx + bobX * 0.5, opy = (-0.95 + 0.5 * k) * hy + bobY * 0.5, opz = d - 0.06 * k;
      const opos = [cam.x + r[0] * opx + u[0] * opy + f[0] * opz, cam.y + r[1] * opx + u[1] * opy + f[1] * opz, cam.z + r[2] * opx + u[2] * opy + f[2] * opz];
      const obase = new Float32Array([r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, opos[0], opos[1], opos[2], 1]);
      const olocal = m4rot(0.25 * k, 0.35 - 0.6 * k, 0); const OS = U.m4identity(); OS[0] = -0.36; OS[5] = OS[10] = 0.36;
      gl.uniformMatrix4fv(eloc.uModel, false, U.m4mul(U.m4mul(obase, olocal), OS));
      gl.frontFace(gl.CW); drawEntityMesh(h.offhand);
      if (outlineW > 0) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(eloc.uOutline, outlineW * 0.6); drawEntityMesh(h.offhand); gl.disable(gl.CULL_FACE); gl.uniform1f(eloc.uOutline, 0); }
      gl.frontFace(gl.CCW);
    }
    gl.useProgram(prog);
  }

  // helpers to build line sets
  function boxLines(x, y, z, pad = 0.003) {
    const a = x - pad, b = y - pad, c = z - pad, d = x + 1 + pad, e = y + 1 + pad, f = z + 1 + pad;
    return new Float32Array([a, b, c, d, b, c, d, b, c, d, b, f, d, b, f, a, b, f, a, b, f, a, b, c, a, e, c, d, e, c, d, e, c, d, e, f, d, e, f, a, e, f, a, e, f, a, e, c, a, b, c, a, e, c, d, b, c, d, e, c, d, b, f, d, e, f, a, b, f, a, e, f]);
  }
  // the block outline under the crosshair. Soil on smoothed ground gets a box whose top follows the slope, by the same rule the mesher uses
  function soilTopAt(world, x, z) { return soilScan((x, y, z) => world.getBlock(x, y, z), x, z); }
  const C4 = [[-1, -1], [0, -1], [-1, 0], [0, 0]];
  function cornerHeightRaw(world, cx, cz) { // the same rule as the mesher, for whatever stands on the land or looks at it
    let dry = false, wl = -1, cut = false; const ts = [], ws = [];
    let ncov = 0; for (const [a, b] of C4) { let [t, wt, cv] = soilTopAt(world, cx + a, cz + b); if (t < 0) { if (cv < 0) return -1; t = cv; ncov++; } ts.push(t); ws.push(wt); if (wt < 0) dry = true; else wl = Math.max(wl, wt); if (world.isCut(cx + a, cz + b)) cut = true; }
    if (ncov === 4) return -1;
    const shore = dry && wl >= 0; let sum = 0, lo = 999, hi = -999;
    for (let i = 0; i < 4; i++) { const t = shore && ws[i] >= 0 ? Math.max(ts[i], ws[i] - 2) : ts[i]; ts[i] = t; sum += t; lo = Math.min(lo, t); hi = Math.max(hi, t); }
    let v = hi - lo <= (cut ? 0 : SLOPE_MAX) ? sum / 4 + 1 : -1;
    if (v >= 0 && hi - lo >= 2) for (let i = 0; i < 4; i++) if (ts[i] >= lo + 2 && !isOpaque(world.getBlock(cx + C4[i][0], lo + 1, cz + C4[i][1]))) return -1;
    if (v >= 0 && shore) v = Math.max(v, wl - 0.45); return v;
  }
  // asked many times a frame (the player's feet, every creature, the camera): remembered until the world changes, and not for long, since land also arrives as chunks load
  let chMap = new Map(), chWorld = null, chSerial = -1, chAt = 0;
  function cornerHeight(world, cx, cz) {
    const now = performance.now(), ser = world.editSerial || 0;
    if (chWorld !== world || chSerial !== ser || now - chAt > 1500 || chMap.size > 8000) { chMap.clear(); chWorld = world; chSerial = ser; chAt = now; }
    const k = (cx + 70000) * 262144 + (cz + 70000); let v = chMap.get(k); if (v === undefined) { v = cornerHeightRaw(world, cx, cz); chMap.set(k, v); } return v;
  }
  // is this point in the air but under the drawn ground? The land is drawn as a smooth skin that can stand above the blocks it covers, so a camera that only avoids blocks can end up inside a slope, looking out through it
  function under(world, x, y, z, pad) {
    const s = surfaceAt(world, x, z); if (s == null || y >= s + pad) return false;
    const [t] = soilTopAt(world, Math.floor(x), Math.floor(z)); return t >= 0 && y > t + 0.9;
  }
  let surfCache = { k: null, h: null };
  // where a creature's feet should rest: on soil the drawn ground is a smooth slope between block corners, so stand on the highest
  // of it under the footprint (centre and four points at radius r), never more than a block's worth from the block top
  function standY(world, x, z, top, r) {
    const h = standY0(world, x, z, top, r); /* v342: and if something drawn as a model or a drift stands there with a top no more than a stride and a half up (the sand against a Halo hut, a plate, a low deck), on that */
    if (typeof Solids !== 'undefined' && Solids.topAt) { const t = Solids.topAt(world, x, h - 0.3, h + 1.3, z); if (t != null && t > h) return t; } return h; }
  function standY0(world, x, z, top, r) {
    const below = world.getBlock(Math.floor(x), Math.floor(top - 0.5), Math.floor(z)); if (!isSoil(below)) return top;
    let s = null; for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const t = surfaceAt(world, x + ox, z + oz); if (t != null && (s == null || t > s)) s = t; }
    return s == null ? top : Math.max(top - 1.2, Math.min(top + 2.5, s)); // never left buried in a bank; the land is gentle, so this is rarely more than half a block
  }
  function surfaceAt(world, x, z) {
    const bx = Math.floor(x), bz = Math.floor(z); const k = bx + ',' + bz + ',' + (world.editSerial || 0) + ',' + chAt;
    let h = surfCache.k === k ? surfCache.h : null;
    if (surfCache.k !== k) { const c = [[bx, bz], [bx + 1, bz], [bx, bz + 1], [bx + 1, bz + 1]].map(([cx, cz]) => cornerHeight(world, cx, cz)); h = c.some(v => v < 0) || soilTopAt(world, bx, bz)[0] < 0 ? null : c; surfCache = { k, h }; } // only where this column is itself smooth land: a track bed or a paved one is flat, whatever its neighbours do
    if (!h) return null; const fx = x - bx, fz = z - bz;
    return (h[0] * (1 - fx) + h[1] * fx) * (1 - fz) + (h[2] * (1 - fx) + h[3] * fx) * fz;
  }
  const isSoil = (b) => SOIL.has(b);
  function targetLines(world, x, y, z, pad = 0.003) {
    const id = world.getBlock(x, y, z); const [t] = soilTopAt(world, x, z);
    if (!SOIL.has(id) || t !== y) return boxLines(x, y, z, pad);
    const h = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]].map(([cx, cz]) => { const v = cornerHeight(world, cx, cz); return (v >= 0 ? v : y + 1) + pad; });
    const a = x - pad, c = z - pad, d = x + 1 + pad, f = z + 1 + pad, b = y - pad;
    const P = [[a, c], [d, c], [d, f], [a, f]]; const out = [];
    for (let i = 0; i < 4; i++) { const [px, pz] = P[i], [qx, qz] = P[(i + 1) % 4]; out.push(px, b, pz, qx, b, qz, px, h[i], pz, qx, h[(i + 1) % 4], qz, px, b, pz, px, h[i], pz); }
    return new Float32Array(out);
  }
  function ringLines(x, y, z, r, segs = 28) {
    const out = new Float32Array(segs * 6);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      out[i * 6] = x + Math.cos(a0) * r; out[i * 6 + 1] = y; out[i * 6 + 2] = z + Math.sin(a0) * r;
      out[i * 6 + 3] = x + Math.cos(a1) * r; out[i * 6 + 4] = y; out[i * 6 + 5] = z + Math.sin(a1) * r;
    }
    return out;
  }

  return { meshSolid, _setProbe: (fn) => { chunkProbe = fn || null; }, _zPush: (k) => { if (k != null) zPushK = k; return { k: zPushK, bits: zBits, push: zPush() }; }, setDim: (k) => { dimK = Math.min(1, Math.max(0, k || 0)); }, setTimeScale: (k) => { aScale = k > 0 ? Math.min(1, k) : 1; }, glowPoint, nightOf, canvasMesh, spriteAtlas, spriteReady, setGloom: (k) => { gloomK = k; }, setSeason: (k) => { seasonK = k; }, grassZone, init, resize, buildChunk, freeChunk, entityMesh, dropEntityMesh, glbUpload, renderPortrait, render, project, surfaceAt, standY, under, isSoil, boxLines, targetLines, ringLines, state, setQuality, QUALITY, get gl() { return gl; }, get scratch() { return scratchOpaque; } }; // scratch: the last chunk's solid mesh as it was built, for the tests to measure
})();
