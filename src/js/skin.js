'use strict';
/* One skin over a skeleton of shapes (Dude, 13 Dec 2026: "build the skeleton before you put the skin on it"; "everything should fit
   together, not Play-Doh stuck on"). A Kin is still designed as balls and tubes, but those are only the armature: this pours one
   continuous surface over all of them, with a smooth fillet wherever two meet, the way clay is smoothed with a thumb. Jaw muscle, cheek,
   haunch and belly come out as one piece. Teeth, claws, eyes and anything that glows stay as hard separate pieces on top.

   How: every shape gives a signed distance (negative inside). They are combined with a smooth minimum on a grid, and the surface where
   the distance is zero is pulled out as a mesh (surface nets). A limb only melts into the body near where it joins (its pivot), so an
   arm hanging by the chest is not webbed to it along its length. Colour and bone come from whichever shape is nearest at each spot. */
const SKIN = (() => {
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  // a distance for each kind of shape. Ellipsoid: a close approximation that is exact on the surface, which is all that matters here
  function sdEll(p, px, py, pz) { const rx = p.r[0], ry = p.r[1], rz = p.r[2], x = px - p.c[0], y = py - p.c[1], z = pz - p.c[2];
    const k0 = len(x / rx, y / ry, z / rz), k1 = len(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; }
  /* a turned ellipsoid: into its own axes first */
  function sdOri(p, px, py, pz) { const dx = px - p.c[0], dy = py - p.c[1], dz = pz - p.c[2], A = p.ax, x = dx * A[0][0] + dy * A[0][1] + dz * A[0][2], y = dx * A[1][0] + dy * A[1][1] + dz * A[1][2], z = dx * A[2][0] + dy * A[2][1] + dz * A[2][2], rx = p.r[0], ry = p.r[1], rz = p.r[2];
    const k0 = len(x / rx, y / ry, z / rz), k1 = len(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; }
  /* a turned rounded box (a slab): into its own axes, then the rounded box there */
  function sdOBox(p, px, py, pz) { const dx = px - p.c[0], dy = py - p.c[1], dz = pz - p.c[2], A = p.ax, rr = p.rr, x = Math.abs(dx * A[0][0] + dy * A[0][1] + dz * A[0][2]) - (p.r[0] - rr), y = Math.abs(dx * A[1][0] + dy * A[1][1] + dz * A[1][2]) - (p.r[1] - rr), z = Math.abs(dx * A[2][0] + dy * A[2][1] + dz * A[2][2]) - (p.r[2] - rr);
    return len(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - rr; }
  function sdRBox(p, px, py, pz) { const rr = p.rr, qx = Math.abs(px - p.c[0]) - (p.r[0] - rr), qy = Math.abs(py - p.c[1]) - (p.r[1] - rr), qz = Math.abs(pz - p.c[2]) - (p.r[2] - rr);
    return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr; }
  // a cone with rounded ends between two spheres (Inigo Quilez's round cone); a tube is a chain of them
  function sdRCone(s, px, py, pz) { const ax = s.a[0], ay = s.a[1], az = s.a[2], bx = s.ba[0], by = s.ba[1], bz = s.ba[2], l2 = s.l2, rr = s.rr, a2 = s.a2, il2 = s.il2;
    const pax = px - ax, pay = py - ay, paz = pz - az, y = pax * bx + pay * by + paz * bz, z = y - l2;
    const qx = pax * l2 - bx * y, qy = pay * l2 - by * y, qz = paz * l2 - bz * y, x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - s.r2;
    if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - s.r1;
    return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - s.r1; }
  function sdTube(p, px, py, pz) { let d = 1e9; for (const s of p.segs) { const v = sdRCone(s, px, py, pz); if (v < d) d = v; } return d; }
  // turn a part from kin.js into a shape with its bounds
  function prim(b, i) {
    if (b.k === 'blob' && b.ori) { const q = { i, c: b.ori.c, ax: b.ori.ax, r: b.ori.r, lo: [b.x, b.y, b.z], hi: [b.x + b.w, b.y + b.h, b.z + b.d], sd: sdOri }; if (b.round < 0.95) { q.rr = Math.max(1e-3, b.round * Math.min(q.r[0], q.r[1], q.r[2])); q.sd = sdOBox; } return q; }
    if (b.k === 'blob') { const c = [b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2], r = [Math.max(1e-3, b.w / 2), Math.max(1e-3, b.h / 2), Math.max(1e-3, b.d / 2)];
      const p = { i, c, r, lo: [c[0] - r[0], c[1] - r[1], c[2] - r[2]], hi: [c[0] + r[0], c[1] + r[1], c[2] + r[2]] };
      if (b.round >= 0.95) p.sd = sdEll; else { p.rr = Math.max(1e-3, b.round * Math.min(r[0], r[1], r[2])); p.sd = sdRBox; } return p; }
    const segs = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let j = 0; j < b.path.length; j++) { const q = b.path[j], r = Math.max(5e-4, b.radii[j][0]); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], q[a] - r); hi[a] = Math.max(hi[a], q[a] + r); } }
    for (let j = 0; j + 1 < b.path.length; j++) { const a = b.path[j], e = b.path[j + 1], r1 = Math.max(5e-4, b.radii[j][0]), r2 = Math.max(5e-4, b.radii[j + 1][0]); const ba = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], l2 = Math.max(1e-10, ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2]), rr = r1 - r2;
      segs.push({ a, ba, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2 }); }
    if (!segs.length) { const q = b.path[0], r = Math.max(5e-4, b.radii[0][0]); segs.push({ a: q, ba: [1e-5, 0, 0], l2: 1e-10, rr: 0, a2: 1e-10, il2: 1e10, r1: r, r2: r }); }
    return { i, segs, lo, hi, sd: sdTube };
  }
  /* parts: the kin.js parts in one skin. opts: cell (grid spacing), k (how wide the fillet where shapes meet), piv (bone index -> pivot),
     reach (bone index -> how far from its pivot a limb still melts into the body), col(part) -> [r,g,b], under(part) -> [r,g,b] or null.
     Returns arrays for the mesh: positions, normals, colours (0..1), bone and second bone with its weight, and triangles */
  function build(parts0, opts) {
    const parts = parts0.filter(b => !(b.o && (b.o.paint || b.o.cut))), paints = parts0.filter(b => b.o && b.o.paint).map((b, i) => Object.assign(prim(b, i), { col: opts.col(b), soft: b.o.soft || 0.01, emis: !!(b.emis || b.o.emis) })); /* paint: a volume that only recolours the skin that passes through it (the inside of a mouth, a marking) */
    const cuts = parts0.filter(b => b.o && b.o.cut && !b.o.paint).map((b, i) => prim(b, i)), floor = opts.floor; /* v222 cut: a shape carved out of the skin, its edge rounded (a doorway in a shell); floor: nothing of this skin below that height (a dome sits flat) */
    const h = opts.cell, K = opts.k, P = parts.map((b, i) => Object.assign(prim(b, i), { blend: b.o && b.o.blend != null ? b.o.blend : 1 })), /* blend: how soft this part's joins are (a muscle that should keep its edge melts in less) */ fam = (b) => (b <= 1 || b >= 10 ? 0 : b);
    // order: the trunk and head first, then the limbs, so a limb's own reach decides how it joins
    const order = P.map((p, j) => j).sort((a, b) => (fam(parts[a].bone || 0) ? 1 : 0) - (fam(parts[b].bone || 0) ? 1 : 0));
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of P) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p.lo[a]); hi[a] = Math.max(hi[a], p.hi[a]); }
    const pad = K + h * 2; for (let a = 0; a < 3; a++) { lo[a] -= pad; hi[a] += pad; }
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, sxy = nx * ny, N = sxy * nz;
    const F = new Float32Array(N).fill(h * 3), D = new Int16Array(N).fill(-1);
    const reach = opts.reach || {}, piv = opts.piv || {};
    for (const j of order) { const p = P[j], bj = parts[j].bone || 0, fj = fam(bj), m = K + h;
      const i0 = Math.max(0, Math.floor((p.lo[0] - m - lo[0]) / h)), i1 = Math.min(nx - 1, Math.ceil((p.hi[0] + m - lo[0]) / h));
      const j0 = Math.max(0, Math.floor((p.lo[1] - m - lo[1]) / h)), j1 = Math.min(ny - 1, Math.ceil((p.hi[1] + m - lo[1]) / h));
      const k0 = Math.max(0, Math.floor((p.lo[2] - m - lo[2]) / h)), k1 = Math.min(nz - 1, Math.ceil((p.hi[2] + m - lo[2]) / h));
      for (let kk = k0; kk <= k1; kk++) { const z = lo[2] + kk * h; for (let jj = j0; jj <= j1; jj++) { const y = lo[1] + jj * h; let idx = kk * sxy + jj * nx + i0;
        for (let ii = i0; ii <= i1; ii++, idx++) { const x = lo[0] + ii * h, a = F[idx], d = p.sd(p, x, y, z); if (d - a >= K) continue;
          let k = K * p.blend; const dj = D[idx]; if (dj >= 0) k = Math.min(k, K * P[dj].blend); if (dj >= 0) { const bo = parts[dj].bone || 0, fo = fam(bo); if (fo !== fj) { const limb = fj || fo, pv = piv[limb], R = reach[limb] || 0.1;
            if (fj && fo) k = 0; else if (pv) { const q = Math.max(0, 1 - len(x - pv[0], y - pv[1], z - pv[2]) / R); k *= q * q; } else k = 0; } }
          let v; if (k > 1e-6) { const hh = Math.max(k - Math.abs(a - d), 0) / k; v = Math.min(a, d) - hh * hh * k * 0.25; } else v = Math.min(a, d);
          F[idx] = v; if (d < a || dj < 0) D[idx] = j; } } } }
    const KC = K * 0.6, carve = (a, x, y, z) => { for (const c of cuts) { if (x < c.lo[0] - KC - h || x > c.hi[0] + KC + h || y < c.lo[1] - KC - h || y > c.hi[1] + KC + h || z < c.lo[2] - KC - h || z > c.hi[2] + KC + h) continue; const d = -c.sd(c, x, y, z), hh = Math.max(KC - Math.abs(a - d), 0) / KC; a = Math.max(a, d) + hh * hh * KC * 0.25; } if (floor != null) a = Math.max(a, floor - y); return a; };
    if (cuts.length || floor != null) for (let kk = 0; kk < nz; kk++) { const z = lo[2] + kk * h; for (let jj = 0; jj < ny; jj++) { const y = lo[1] + jj * h; for (let ii = 0; ii < nx; ii++) { const idx = kk * sxy + jj * nx + ii; if (F[idx] >= h * 3) continue; F[idx] = carve(F[idx], lo[0] + ii * h, y, z); } } }
    // gradient of the field at a grid point (central differences)
    const at = (i, j, k) => F[Math.min(nz - 1, Math.max(0, k)) * sxy + Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
    const grad = (i, j, k, out, o) => { out[o] = at(i + 1, j, k) - at(i - 1, j, k); out[o + 1] = at(i, j + 1, k) - at(i, j - 1, k); out[o + 2] = at(i, j, k + 1) - at(i, j, k - 1); };
    // surface nets: one vertex in every cell the surface passes through
    const cellV = new Int32Array(N).fill(-1); const pos = [], nrm = [], col = [], bone = [], bone2 = [], emi = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const cv = new Float32Array(8), G = new Float32Array(24);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let mask = 0; for (let c = 0; c < 8; c++) { const v = F[(k + CO[c][2]) * sxy + (j + CO[c][1]) * nx + i + CO[c][0]]; cv[c] = v; if (v < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) { const va = cv[a], vb = cv[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += CO[a][0] + (CO[b][0] - CO[a][0]) * t; sy += CO[a][1] + (CO[b][1] - CO[a][1]) * t; sz += CO[a][2] + (CO[b][2] - CO[a][2]) * t; n++; }
      let u = sx / n, v = sy / n, w = sz / n;
      // trilinear value and gradient here, and one step onto the surface
      for (let it = 0; it < 2; it++) { const f00 = cv[0] + (cv[1] - cv[0]) * u, f10 = cv[2] + (cv[3] - cv[2]) * u, f01 = cv[4] + (cv[5] - cv[4]) * u, f11 = cv[6] + (cv[7] - cv[6]) * u; const f0 = f00 + (f10 - f00) * v, f1 = f01 + (f11 - f01) * v, f = f0 + (f1 - f0) * w;
        const gu = ((cv[1] - cv[0]) * (1 - v) + (cv[3] - cv[2]) * v) * (1 - w) + ((cv[5] - cv[4]) * (1 - v) + (cv[7] - cv[6]) * v) * w, gv = (f10 - f00) * (1 - w) + (f11 - f01) * w, gw = f1 - f0, g2 = gu * gu + gv * gv + gw * gw; if (g2 < 1e-12) break;
        u = Math.min(1, Math.max(0, u - f * gu / g2)); v = Math.min(1, Math.max(0, v - f * gv / g2)); w = Math.min(1, Math.max(0, w - f * gw / g2)); }
      // the normal: the field's gradient at the eight corners, blended to this spot, so it turns smoothly from cell to cell
      for (let c = 0; c < 8; c++) grad(i + CO[c][0], j + CO[c][1], k + CO[c][2], G, c * 3);
      const wt = (c) => (CO[c][0] ? u : 1 - u) * (CO[c][1] ? v : 1 - v) * (CO[c][2] ? w : 1 - w);
      let gx = 0, gy = 0, gz = 0; for (let c = 0; c < 8; c++) { const q = wt(c); gx += G[c * 3] * q; gy += G[c * 3 + 1] * q; gz += G[c * 3 + 2] * q; } const gl = len(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
      // colour and bones from the nearest shape at each corner, blended the same way
      let r = 0, g = 0, bb = 0, ws = 0; const bw = {};
      for (let c = 0; c < 8; c++) { const dj = D[(k + CO[c][2]) * sxy + (j + CO[c][1]) * nx + i + CO[c][0]]; if (dj < 0) continue; const q = wt(c) + 1e-4, pc = opts.col(parts[dj]), un = opts.under(parts[dj]);
        let cc = pc; if (un) { const sp = parts[dj].o && parts[dj].o.split != null ? parts[dj].o.split : -0.12, so = parts[dj].o && parts[dj].o.soft != null ? parts[dj].o.soft : 0.3, t = Math.min(1, Math.max(0, (sp - gy) / so + 0.5)); cc = [pc[0] + (un[0] - pc[0]) * t, pc[1] + (un[1] - pc[1]) * t, pc[2] + (un[2] - pc[2]) * t]; }
        r += cc[0] * q; g += cc[1] * q; bb += cc[2] * q; ws += q; const bo = parts[dj].bone || 0; bw[bo] = (bw[bo] || 0) + q; }
      if (ws > 0) { r /= ws; g /= ws; bb /= ws; }
      let em = 0; if (paints.length) { const X = lo[0] + (i + u) * h, Y = lo[1] + (j + v) * h, Z = lo[2] + (k + w) * h; for (const pt of paints) { if (X < pt.lo[0] - pt.soft || X > pt.hi[0] + pt.soft || Y < pt.lo[1] - pt.soft || Y > pt.hi[1] + pt.soft || Z < pt.lo[2] - pt.soft || Z > pt.hi[2] + pt.soft) continue; const d = pt.sd(pt, X, Y, Z), t = Math.min(1, Math.max(0, 0.5 - d / (2 * pt.soft))); if (t > 0) { r += (pt.col[0] - r) * t; g += (pt.col[1] - g) * t; bb += (pt.col[2] - bb) * t; if (pt.emis) { if (t > 0.6) em = 1; } else if (t > 0.55) em = 0; } /* v282: a paint marked emis makes the skin it covers glow */ } }
      const bs = Object.keys(bw).map(Number).sort((a, b) => bw[b] - bw[a]); const b1 = bs.length ? bs[0] : 0, b2 = bs.length > 1 ? bs[1] : b1, w2 = bs.length > 1 ? bw[b2] / (bw[b1] + bw[b2]) : 0;
      cellV[k * sxy + j * nx + i] = pos.length / 3; pos.push(lo[0] + (i + u) * h, lo[1] + (j + v) * h, lo[2] + (k + w) * h); nrm.push(gx, gy, gz); col.push(r, g, bb); emi.push(em); bone.push(b1); bone2.push(b2, w2);
    }
    // faces: every grid edge the surface crosses joins the four cells around it
    const tris = []; const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) tris.push(a, b, c, a, c, d); else tris.push(a, d, c, a, c, b); };
    const V = (i, j, k) => cellV[k * sxy + j * nx + i];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const f0 = F[k * sxy + j * nx + i] < 0;
      if (i < nx - 1 && j > 0 && k > 0 && (F[k * sxy + j * nx + i + 1] < 0) !== f0) quad(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k), f0);
      if (j < ny - 1 && i > 0 && k > 0 && (F[k * sxy + (j + 1) * nx + i] < 0) !== f0) quad(V(i - 1, j, k - 1), V(i - 1, j, k), V(i, j, k), V(i, j, k - 1), f0);
      if (k < nz - 1 && i > 0 && j > 0 && (F[(k + 1) * sxy + j * nx + i] < 0) !== f0) quad(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k), f0); }
    /* the exact field at any point (the same blend as on the grid), for putting each vertex on the true surface and taking its normal
       from the shapes themselves rather than from the grid: no blotches where the light catches */
    const fieldAt = (x, y, z, cand) => { let a = h * 3, dj = -1; for (const j of (cand || order)) { const p = P[j]; if (x < p.lo[0] - K - h || x > p.hi[0] + K + h || y < p.lo[1] - K - h || y > p.hi[1] + K + h || z < p.lo[2] - K - h || z > p.hi[2] + K + h) continue;
        const d = p.sd(p, x, y, z); if (d - a >= K) continue; const bj = parts[j].bone || 0, fj = fam(bj); let k = K * p.blend; if (dj >= 0) { k = Math.min(k, K * P[dj].blend); const fo = fam(parts[dj].bone || 0); if (fo !== fj) { const limb = fj || fo, pv = piv[limb], R = reach[limb] || 0.1; if (fj && fo) k = 0; else if (pv) { const q = Math.max(0, 1 - len(x - pv[0], y - pv[1], z - pv[2]) / R); k *= q * q; } else k = 0; } }
        let v; if (k > 1e-6) { const hh = Math.max(k - Math.abs(a - d), 0) / k; v = Math.min(a, d) - hh * hh * k * 0.25; } else v = Math.min(a, d); if (d < a || dj < 0) dj = j; a = v; } return cuts.length || floor != null ? carve(a, x, y, z) : a; };
    /* the shapes near each vertex, found once and used for all the lookups below (the surface step, the normal, the hollows) */
    const s0 = Math.max(h * 1.2, K * 0.45), reachV = K + h + s0 * 2.2, cands = new Array(pos.length / 3);
    for (let v = 0; v < pos.length / 3; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], c = []; for (const j of order) { const p = P[j]; if (x < p.lo[0] - reachV || x > p.hi[0] + reachV || y < p.lo[1] - reachV || y > p.hi[1] + reachV || z < p.lo[2] - reachV || z > p.hi[2] + reachV) continue; c.push(j); } cands[v] = c; }
    { const e = h * 0.35; for (let v = 0; v < pos.length / 3; v++) { let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx = 0, gy = 0, gz = 0; const cd = cands[v];
      for (let it = 0; it < 1; it++) { const f = fieldAt(x, y, z, cd); gx = fieldAt(x + e, y, z, cd) - fieldAt(x - e, y, z, cd); gy = fieldAt(x, y + e, z, cd) - fieldAt(x, y - e, z, cd); gz = fieldAt(x, y, z + e, cd) - fieldAt(x, y, z - e, cd); const g = len(gx, gy, gz) / (2 * e); if (g < 1e-6) break; const st = Math.max(-h * 0.5, Math.min(h * 0.5, f / g)), l = len(gx, gy, gz); x -= gx / l * st; y -= gy / l * st; z -= gz / l * st; if (Math.abs(f) < h * 0.01) break; }
      const l = len(gx, gy, gz); if (l > 1e-9) { nrm[v * 3] = gx / l; nrm[v * 3 + 1] = gy / l; nrm[v * 3 + 2] = gz / l; } pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; } }
    /* clay in the hollows: how hemmed in each point is (sampled out along its normal through the field) darkens it a little, so creases,
       the neck line, armpits and the corners of the mouth read the way they do on a clay figure */
    if (opts.ao !== false && !(typeof window !== 'undefined' && window.SKIN_AO === 0)) { for (let v = 0; v < pos.length / 3; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], nx = nrm[v * 3], ny = nrm[v * 3 + 1], nz = nrm[v * 3 + 2]; let occ = 0;
      for (let i = 1; i <= 2; i++) { const d = s0 * i, f = fieldAt(x + nx * d, y + ny * d, z + nz * d, cands[v]); occ += Math.max(0, d - f) / d / i; }
      const a = 1 - Math.min(0.38, occ * 0.5); col[v * 3] *= a; col[v * 3 + 1] *= a; col[v * 3 + 2] *= a; } }
    /* smoothing: the grid leaves the skin faintly lumpy (it catches the light in blotches). Relax each vertex toward its neighbours a
       little (and back out again, so the shape does not shrink: Taubin), and average the normals across neighbours */
    { const nv = pos.length / 3, nb = new Array(nv); for (let v = 0; v < nv; v++) nb[v] = [];
      for (let t = 0; t < tris.length; t += 3) { const a = tris[t], b = tris[t + 1], c = tris[t + 2]; nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b); }
      const P2 = new Float32Array(pos), step = (lam) => { const Q = new Float32Array(P2); for (let v = 0; v < nv; v++) { const L = nb[v]; if (!L.length) continue; let x = 0, y = 0, z = 0; for (const q of L) { x += Q[q * 3]; y += Q[q * 3 + 1]; z += Q[q * 3 + 2]; } const n = L.length; P2[v * 3] += lam * (x / n - Q[v * 3]); P2[v * 3 + 1] += lam * (y / n - Q[v * 3 + 1]); P2[v * 3 + 2] += lam * (z / n - Q[v * 3 + 2]); } };
      for (let it = 0; it < (opts.smooth == null ? 1 : opts.smooth); it++) { step(0.5); step(-0.53); }
      for (let i = 0; i < pos.length; i++) pos[i] = P2[i];
      for (let it = 0; it < 1; it++) { const N0 = nrm.slice(); for (let v = 0; v < nv; v++) { const L = nb[v]; let x = N0[v * 3] * 2, y = N0[v * 3 + 1] * 2, z = N0[v * 3 + 2] * 2; for (const q of L) { x += N0[q * 3]; y += N0[q * 3 + 1]; z += N0[q * 3 + 2]; } const l = len(x, y, z) || 1; nrm[v * 3] = x / l; nrm[v * 3 + 1] = y / l; nrm[v * 3 + 2] = z / l; } } }
    return { pos, nrm, col, bone, bone2, emi, tris, cell: h };
  }
  return { build, prim };
})();
