'use strict';
// You, seen from outside: a box-built figure in one of the skins you have unlocked, drawn in third person, in the talk camera and in fights.
const Avatar = (() => {
  let G = null; const meshes = new Map();
  const SKINS = [
    { id: 'ranger', name: 'Ranger', colors: { body: '#4f7a3a', belly: '#e8c39e', accent: '#c9a84c', dark: '#5a3a22', eye: '#222222' }, deco: ['wanderer'], unlock: () => true, how: 'Yours from the start.' },
    { id: 'miner', name: 'Miner', colors: { body: '#6a6a72', belly: '#c68642', accent: '#ffd36a', dark: '#3a3a40', eye: '#222222' }, deco: ['lamp'], unlock: (g) => g.stats.reachedMines, how: 'Reach the Mines.' },
    { id: 'diver', name: 'Diver', colors: { body: '#1f4a8a', belly: '#f1d3b3', accent: '#7ad7ff', dark: '#163860', eye: '#222222' }, deco: ['mask'], unlock: (g) => g.player.has('bulb') || g.player.has('reeffins'), how: 'Own a Breathing Bulb or Reef Fins.' },
    { id: 'frontier', name: 'Frontier', colors: { body: '#7a4a2a', belly: '#e8c39e', accent: '#c94c4c', dark: '#3a2a1a', eye: '#222222' }, deco: ['hat'], unlock: (g) => (g.stats.villagesFreed || 0) >= 1, how: 'Free a village.' },
    { id: 'voodoo', name: 'Voodoo', colors: { body: '#2c3e50', belly: '#8d5524', accent: '#a65cff', dark: '#1a2430', eye: '#222222' }, deco: ['voodoo'], unlock: (g) => (g.stats.villagesFreed || 0) >= 3, how: 'Free three villages.' },
    { id: 'spacer', name: 'Spacer', colors: { body: '#e8f0ff', belly: '#e8c39e', accent: '#7ad7ff', dark: '#b8c4d8', eye: '#222222' }, deco: ['visor'], unlock: (g) => g.stats.reachedMoon || (g.stats.reached || {}).moon, how: 'Reach the Moon.' },
    { id: 'neon', name: 'Neon', colors: { body: '#101828', belly: '#39ff14', accent: '#ff2bd6', dark: '#05050f', eye: '#ffffff' }, deco: ['alien'], neon: true, unlock: (g) => Object.values(g.villageState || {}).some(st => st.freed && st.meta && st.meta.world === 'moon'), how: 'Free a village on the Moon.' },
    { id: 'dune', name: 'Dune', colors: { body: '#e8d8b0', belly: '#c9955a', accent: '#c9a45a', dark: '#9c7a42', eye: '#222222' }, deco: ['veil'], unlock: (g) => (g.stats.reached || {}).halo, how: 'Reach Halo.' },
    { id: 'painted', name: 'Indian Warrior', colors: { body: '#c68642', belly: '#c68642', accent: '#e0302a', dark: '#3a2a20', eye: '#222222' }, deco: ['warrior'], unlock: (g) => g.kin.some(k => k.sp.tame) || Object.values(g.poiState || {}).some(s => s && s.striderTaken), how: 'Take a Duststrider from an Indian camp.' },
    { id: 'legend', name: 'Legend', colors: { body: '#3a1458', belly: '#ffd25a', accent: '#ffe08a', dark: '#1a0a2a', eye: '#ff6a1f' }, deco: ['crown'], neon: true, unlock: (g) => Object.keys(g.stats.legends || {}).length > 0, how: "Beat a world's legendary." },
    { id: 'noble', name: 'Noble', colors: { body: '#5a1a3a', belly: '#f1d3b3', accent: '#ffd040', dark: '#2a0a1a', eye: '#222222' }, deco: ['crown'], unlock: (g) => (g.stats.boughtSkins || {}).noble, how: 'The Tailor in any city' },
    { id: 'knight', name: 'Knight', colors: { body: '#c8c8d0', belly: '#e8c39e', accent: '#c94c4c', dark: '#6a6a72', eye: '#222222' }, deco: ['visor'], unlock: (g) => (g.stats.boughtSkins || {}).knight, how: 'The Tailor in any city' },
    { id: 'corsair', name: 'Corsair', colors: { body: '#1a2a4a', belly: '#e8c39e', accent: '#e0302a', dark: '#0a1020', eye: '#222222' }, deco: ['hat'], unlock: (g) => (g.stats.boughtSkins || {}).corsair, how: 'The Tailor in any city' },
    { id: 'sage', name: 'Sage', colors: { body: '#3a2a6a', belly: '#e8c39e', accent: '#b0a0ff', dark: '#1a1030', eye: '#222222' }, deco: ['voodoo'], unlock: (g) => (g.stats.boughtSkins || {}).sage, how: 'The Tailor in any city' },
    { id: 'duelist', name: 'Duelist', colors: { body: '#15151a', belly: '#e8c39e', accent: '#d8d8e0', dark: '#05050a', eye: '#222222' }, deco: ['mask'], unlock: (g) => (g.stats.boughtSkins || {}).duelist, how: 'The Tailor in any city' },
    { id: 'royal', name: 'Royal', colors: { body: '#f0e8d8', belly: '#e8c39e', accent: '#ffd040', dark: '#7a1a2a', eye: '#222222' }, deco: ['crown'], neon: true, unlock: (g) => (g.stats.boughtSkins || {}).royal, how: 'The Tailor in any city' },
  ];
  function init(game) { G = game; }
  function skin() { return SKINS.find(s => s.id === (G.skin || 'ranger')) || SKINS[0]; }
  function unlocked(s) { try { return !!s.unlock(G); } catch (e) { return false; } }
  function species(s) { return { shape: 'human', feat: { crest: false, ears: false, horns: false, spikes: false, tail: false, wings: false, bigEyes: s.id === 'neon' }, colors: s.colors, size: 1, gen: 0, names: [s.name], neon: !!s.neon }; }
  // your look: hair, skin tone, height, face paint, a cape, your own outfit colours (from the barber, the mirror hall and the designer)
  /* what you look like, plus anything you're wearing on your face right now (a mask is worn, not held: see G.wearMask) */
  const look = () => { const L = (G && G.stats && G.stats.look) || {}, w = G && G.stats && G.stats.wearing; let r = ''; try { r = typeof Rare !== 'undefined' && G && G.player ? Rare.shown().join(',') : ''; } catch (e) { r = ''; } /* v359: and any of the rare pieces that are worn (rare.js). v360: the shield on his back is not shown there while it is on his arm */ return w || r ? Object.assign({}, L, w ? { wearing: w } : null, r ? { rare: r } : null) : L; };
  // hair, face paint and a cape, built with the same primitives as the folk. Head centre (0, 1.58, 0), radius 0.27, crown 1.88; shoulders (±0.33, 1.2)
  const HAIR = {
    short: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.94, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); H.blob(-0.26, 1.72, 0.1, 0.26, 1.9, 0.29, 0.8, c, { n: 3 }); },
    long: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.94, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); H.blob(-0.24, 1.74, 0.1, 0.24, 1.9, 0.29, 0.8, c, { n: 3 }); for (const sd of [-1, 1]) H.tube([[sd * 0.27, 1.75, -0.08], [sd * 0.3, 1.4, -0.1], [sd * 0.3, 1.05, -0.08]], [0.09, 0.09, 0.07], c, { segs: 6, cap0: 'none', cap1: 'round' }); H.blob(-0.26, 1.0, -0.34, 0.26, 1.7, -0.14, 0.7, c, { n: 3, tap: [1, 0.8] }); },
    mohawk: (H, c) => { for (let i = 0; i < 6; i++) { const z = 0.24 - i * 0.1; H.cone([0, 1.8 + Math.sin(i / 5 * Math.PI) * 0.03, z], [0, 1, 0.1 - i * 0.04], 0.32 + Math.sin(i / 5 * Math.PI) * 0.12, 0.065, c, { segs: 5 }); } H.blob(-0.08, 1.74, -0.3, 0.08, 1.9, 0.3, 0.8, c, { n: 2 }); },
    bun: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.93, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); H.ball(0, 1.92, -0.14, 0.14, c, { n: 3 }); H.ring(0, 1.92, -0.14, 0.13, 0.13, 0.02, '#c9a84c', { emis: true }, 'z'); },
    spiky: (H, c) => { H.blob(-0.29, 1.56, -0.3, 0.29, 1.9, 0.2, 0.9, c, { n: 3, tap: [0.98, 0.9] }); for (const [x, z, lx, lz] of [[-0.18, -0.12, -0.5, -0.2], [0, -0.16, 0, -0.5], [0.18, -0.12, 0.5, -0.2], [-0.12, 0.08, -0.4, 0.3], [0.12, 0.08, 0.4, 0.3], [0, 0.0, 0, 0.1]]) H.cone([x, 1.84, z], [lx, 1, lz], 0.3, 0.07, c, { segs: 5 }); },
    braids: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.93, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); for (const sd of [-1, 1]) { H.tube([[sd * 0.26, 1.7, -0.1], [sd * 0.36, 1.4, -0.02], [sd * 0.38, 1.0, 0.04], [sd * 0.38, 0.86, 0.06]], [0.06, 0.055, 0.05, 0.02], c, { segs: 6, cap0: 'none', cap1: 'round' }); for (let i = 0; i < 3; i++) H.ring(sd * (0.3 + i * 0.03), 1.56 - i * 0.2, -0.05 + i * 0.03, 0.07, 0.07, 0.015, '#c94c4c'); } },
    curls: (H, c) => { H.blob(-0.34, 1.52, -0.35, 0.34, 1.98, 0.24, 1, c, { n: 4 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; H.ball(Math.cos(a) * 0.3, 1.78 + Math.sin(i * 2.1) * 0.08, Math.sin(a) * 0.3 - 0.05, 0.1, c, { n: 2 }); } },
    laurel: (H, c) => { H.blob(-0.29, 1.56, -0.3, 0.29, 1.9, 0.2, 0.9, c, { n: 3, tap: [0.98, 0.9] }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.26; const x = Math.cos(a) * 0.29, z = Math.sin(a) * 0.29; H.plate([[x, 1.76, z], [x * 1.25 + Math.sin(a) * 0.06, 1.84, z * 1.25 - Math.cos(a) * 0.06], [x * 1.1, 1.9, z * 1.1], [x * 1.25 - Math.sin(a) * 0.06, 1.84, z * 1.25 + Math.cos(a) * 0.06]], 0.012, i % 2 ? '#5a9a3a' : '#c9a84c'); } },
    plume: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.93, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); H.feather(0, 1.9, -0.1, 0.55, c, 0.1); H.feather(0.04, 1.88, -0.12, 0.45, '#e0302a', -0.2); },
    topknot: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.93, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); H.tube([[0, 1.9, 0], [0, 2.12, 0]], [0.09, 0.07], c, { segs: 6, cap0: 'none', cap1: 'none' }); H.ball(0, 2.18, 0, 0.11, c, { n: 3 }); H.ring(0, 2.06, 0, 0.085, 0.085, 0.015, '#c94c4c'); },
    crownbraid: (H, c) => { H.blob(-0.3, 1.55, -0.31, 0.3, 1.93, 0.2, 0.9, c, { n: 4, tap: [0.98, 0.9] }); const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283; pts.push([Math.cos(a) * 0.3, 1.8 + Math.sin(a * 8) * 0.012, Math.sin(a) * 0.3]); } H.tube(pts, pts.map((p, i) => 0.05 + 0.015 * Math.sin(i * 2.4)), c, { segs: 6, cap0: 'none', cap1: 'none' }); },
  };
  /* v319 (Dude, 20 Dec: the human figures "still look generic ... put the 3 ears back on ... the body is too humanoid ... lean into your defaults"): the folk are the folk again, three
     fin ears a side, the marks on the face, the big fists and boots. The two big heads of hair made for the human trial are kept, cut to fit this head; small horns are there to be worn. */
  const curve = (pts, rad, n) => { const P = [], Rr = [], g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); P.push([0, 1, 2].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t * t * t))); Rr.push(rad[i] + (rad[i + 1] - rad[i]) * t); } P.push(pts[pts.length - 1]); Rr.push(rad[rad.length - 1]); return [P, Rr]; };
  const dk = (c) => U.rgbToHex(U.mixColor(U.hexToRgb(c), [0, 0, 0], 0.2));
  HAIR.wave = (H, c) => { const R = 0.29, hy = 1.6; H.blob(-0.3, 1.55, -0.31, 0.3, 1.95, 0.22, 0.9, c, { n: 4, tap: [0.98, 0.9] }); /* a mop swept hard to one side in thick soft spikes, a lock down over the brow */
    const SP = [[-0.55, 0.8, 0.35, 0.9, 1.0, 0.1, 1.0], [-0.15, 1.0, 0.25, 0.8, 1.0, 0.0, 1.25], [0.3, 1.0, 0.1, 0.9, 0.9, -0.1, 1.35], [0.65, 0.8, 0.0, 1.0, 0.6, -0.1, 1.15], [-0.75, 0.6, 0.0, 0.5, 0.9, -0.3, 0.85], [0.1, 0.9, -0.5, 0.7, 0.8, -0.7, 1.15], [-0.4, 0.7, -0.6, 0.3, 0.6, -0.9, 1.0], [0.5, 0.6, -0.65, 0.9, 0.4, -0.8, 1.05], [0.0, 0.35, -0.9, 0.4, 0.1, -1.0, 0.85]];
    SP.forEach(([x, y, z, dx, dy, dz, L], i) => { const l = Math.hypot(dx, dy, dz), d = [dx / l, dy / l, dz / l], b0 = [x * R, hy + y * R, z * R], pts = [], rr = []; for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push([b0[0] + d[0] * L * R * t + 0.3 * R * t * t, b0[1] + d[1] * L * R * t - 0.1 * R * t * t, b0[2] + d[2] * L * R * t]); rr.push(R * 0.44 * Math.pow(1 - t, 0.8) + 0.006); } H.tube(pts, rr, i % 3 === 2 ? dk(c) : c, { segs: 6, cap0: 'round', cap1: 'round' }); });
    for (const [x, dx, L] of [[-0.45, 0.1, 0.3], [0.0, 0.3, 0.5], [0.45, 0.3, 0.3]]) { const b0 = [x * R, hy + R * 0.95, R * 0.7]; H.tube([b0, [b0[0] + dx * R * 0.5, b0[1] - L * R * 0.5, b0[2] + R * 0.3], [b0[0] + dx * R, b0[1] - L * R, b0[2] + R * 0.28]], [R * 0.24, R * 0.19, 0.006], c, { segs: 5, cap0: 'round', cap1: 'round' }); } };
  HAIR.mane = (H, c) => { const R = 0.29, hy = 1.6; H.blob(-0.32, 1.52, -0.34, 0.32, 1.97, 0.22, 0.9, c, { n: 4, tap: [0.98, 0.9] }); /* a fringe swept across and a ponytail as thick as her arm, curving out to one side */
    for (let k = 0; k < 5; k++) { const t = k / 4, x0 = R * (0.7 - t * 0.5); H.tube([[x0, hy + R * (1.0 - t * 0.05), R * 0.6], [x0 - R * 0.45, hy + R * (0.78 - t * 0.08), R * 0.98], [x0 - R * (0.9 + t * 0.12), hy + R * (0.42 - t * 0.15), R * 0.86]], [R * 0.2, R * 0.18, 0.008], k % 2 ? dk(c) : c, { segs: 6, cap0: 'round', cap1: 'round' }); }
    const [pp, rr] = curve([[0, hy + R * 0.85, -R * 0.85], [R * 0.25, hy + R * 1.3, -R * 1.2], [R * 1.05, hy + R * 0.9, -R * 1.1], [R * 1.5, hy - R * 0.3, -R * 0.85], [R * 1.25, hy - R * 1.4, -R * 0.65], [R * 1.65, hy - R * 2.2, -R * 0.45], [R * 1.4, hy - R * 2.8, -R * 0.3]], [R * 0.26, R * 0.36, R * 0.4, R * 0.36, R * 0.3, R * 0.2, 0.01], 5); H.tube(pp, rr, c, { segs: 8, cap0: 'round', cap1: 'round' });
    H.ring(R * 0.12, hy + R * 1.08, -R * 1.05, R * 0.3, R * 0.3, R * 0.07, '#3a7a6a'); };
  const horns = (H, c) => { for (const sd of [-1, 1]) { H.cone([sd * 0.15, 1.84, 0.12], [sd * 0.45, 1, 0.15], 0.2, 0.06, c, { segs: 6 }); H.ring(sd * 0.15, 1.85, 0.12, 0.062, 0.062, 0.014, dk(c)); } };
  // face paint: patches laid on the face, following its curve
  /* paint follows the curve of the face: a band is laid in short pieces, each sitting on the surface, never one flat board cutting through the head */
  const strip = (H, x0, x1, yT, yB, c) => { const n = 10; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; H.plate([[a, yT, H.faceZ(a, yT) + 0.004], [b, yT, H.faceZ(b, yT) + 0.004], [b, yB, H.faceZ(b, yB) + 0.004], [a, yB, H.faceZ(a, yB) + 0.004]], 0.006, c); } };
  const PAINT = {
    stripes: (H, c) => { for (const sd of [-1, 1]) for (const y of [1.48, 1.41]) strip(H, sd * 0.09, sd * 0.23, y, y - 0.04, c); }, /* two bars on each cheek */
    dots: (H, c) => { for (const [x, y] of [[-0.2, 1.47], [0.2, 1.47], [0, 1.36], [-0.12, 1.7], [0.12, 1.7]]) H.ball(x, y, H.faceZ(x, y) + 0.004, 0.028, c, { n: 1 }); },
    mask: (H, c) => { strip(H, -0.25, 0.25, 1.735, 1.675, c); for (const sd of [-1, 1]) strip(H, sd * 0.19, sd * 0.25, 1.675, 1.5, c); strip(H, -0.03, 0.03, 1.675, 1.56, c); }, /* a band over the brow that comes down beside and between the eyes */
    tribal: (H, c) => { H.plate([[-0.025, 1.3, H.faceZ(-0.025, 1.3) + 0.006], [0.025, 1.3, H.faceZ(0.025, 1.3) + 0.006], [0.02, 1.47, H.faceZ(0.02, 1.47) + 0.006], [-0.02, 1.47, H.faceZ(-0.02, 1.47) + 0.006]], 0.004, c); for (const sd of [-1, 1]) H.plate([[sd * 0.1, 1.5, H.faceZ(sd * 0.1, 1.5) + 0.006], [sd * 0.25, 1.46, H.faceZ(sd * 0.25, 1.46) + 0.006], [sd * 0.25, 1.42, H.faceZ(sd * 0.25, 1.42) + 0.006], [sd * 0.1, 1.46, H.faceZ(sd * 0.1, 1.46) + 0.006]], 0.004, c); },
    star: (H, c) => { const x0 = 0.16, y0 = 1.44; const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57; const r = i % 2 ? 0.03 : 0.07; const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; pts.push([x, y, H.faceZ(x, y) + 0.006]); } H.plate(pts, 0.004, c); },
  };
  /* v306 you, drawn the same way as the cast and the folk (Dude, 20 Dec: "also our own character, we need to do ourselves"): a young adventurer, green travel jacket
     over a cream shirt, a satchel, the Link clipped to the belt and the glider rolled on the back (art/folkref/player_m.png, player_f.png). Each skin dresses
     that figure; the barber, the mirror hall and the designer still set the hair, the skin, the build, the outfit, the trim, face paint, a cape and the bandana. */
  const HAIRMAP = { short: 'short', long: 'long', mohawk: 'messy', bun: 'bun', spiky: 'messy', braids: 'braids', curls: 'curly', laurel: 'short', plume: 'slick', topknot: 'bun', crownbraid: 'braids' };
  function spec(s, L) {
    const C = s.colors, woman = L.build === 'woman', D = { build: L.build || 'man', skin: L.tone || '#eac4a2', eye: '#5a3a24', hair: L.hairCol || (woman ? '#2a1a12' : '#6a4428'), hairStyle: HAIRMAP[L.hair] || (woman ? 'pony' : 'messy'), shirt: '#e8dcc4', jacket: L.outfit || C.body, trou: C.dark && C.dark !== '#05050f' ? C.dark : '#5a4634', boot: '#4a3426', satchel: '#8a5a36', device: true, glider: '#c8b890', mood: 'warm' };
    if (!L.tone && !s.neon && C.belly && /^#/.test(C.belly) && C.belly !== C.body) D.skin = C.belly; D.player = true;
    const set = (x) => Object.assign(D, x), dec = s.deco || [];
    if (s.id === 'ranger' && !L.outfit) D.jacket = woman ? '#3a5a8a' : '#4f7a3a';
    if (dec.includes('lamp')) set({ hat: 'helmet', hatC: '#c8a040', sleeves: 'rolled', jacket: undefined, shirt: L.outfit || C.body, glider: undefined });
    if (dec.includes('mask') && s.id === 'diver') set({ jacket: undefined, shirt: L.outfit || C.body, trou: L.outfit || C.body, boot: C.dark, bootTall: 0.06, goggles2: true, satchel: undefined });
    if (dec.includes('mask') && s.id === 'duelist') set({ jacket: undefined, coat: L.outfit || C.body, coat2: C.accent, coatLen: 0.15, mask: '#15151a', hat: 'brim', hatC: '#15151a', band: C.accent });
    if (dec.includes('hat') && s.id === 'frontier') set({ hat: 'brim', hatC: '#7a5030', band: '#3a2418', vest: L.outfit || C.body, jacket: undefined, shirt: '#b8484a', scarf: L.trim || C.accent, trou: '#3a4a6a', bootTall: 0.3 });
    if (dec.includes('hat') && s.id === 'corsair') set({ hat: 'floppy', hatC: '#1a1a24', feather: '#e0302a', coat: L.outfit || C.body, coat2: '#c8a040', coatLen: 0.2, jacket: undefined, scarf: C.accent, bootTall: 0.3, boot: '#1a1a20' });
    if (dec.includes('voodoo')) set({ shawl: L.trim || C.accent, feathers: s.id === 'voodoo', charms: true, jacket: undefined, coat: L.outfit || C.body, coat2: C.dark, coatLen: 0.15, glider: undefined });
    if (dec.includes('visor') && s.id === 'spacer') set({ hat: 'hood', hatC: '#e8f0ff', goggles2: true, breather: true, jacket: undefined, coat: L.outfit || C.body, coat2: C.accent, coatLen: 0.35, boot: '#b8c4d8' });
    if (dec.includes('visor') && s.id === 'knight') set({ hat: 'iron', hatC: '#c8c8d0', armour: L.outfit || C.body, jacket: undefined, boot: '#6a6a72', bootTall: 0.3, scarf: C.accent, glider: undefined });
    if (dec.includes('alien')) set({ hat: 'hood', hatC: L.outfit || C.body, goggles2: true, breather: true, jacket: undefined, coat: L.outfit || C.body, coat2: C.belly, coatLen: 0.35, eye: '#39ff14' });
    if (dec.includes('veil')) set({ scarf: '#a84a2a', goggles2: true, plate: '#8a8478', jacket: undefined, coat: L.outfit || C.body, coat2: C.dark, coatLen: 0.35, bootTall: 0.26 });
    if (dec.includes('warrior')) set({ paint: L.paint || 'stripes', paintC: L.paintCol || '#e0302a', jacket: undefined, vest: '#8a5a3a', shirt: '#c8a070', hairStyle: woman ? 'braids' : 'long', hair: L.hairCol || '#1a1418', bare: true });
    if (dec.includes('crown')) set({ crown: true, crownC: s.id === 'legend' ? '#e0b84a' : '#d8b048', core: C.accent, coat: L.outfit || C.body, coat2: C.accent, coatLen: s.id === 'royal' ? 0.1 : 0.2, jacket: undefined, vest: C.belly && C.belly !== D.skin ? C.belly : undefined });
    if (L.paint && !D.paint) set({ paint: L.paint, paintC: L.paintCol || '#e0302a' });
    if (L.wearing === 'bandana') D.mask = '#1c1c22';
    if (L.wearing === 'warmask') D.paint = 'warmask';
    if (L.trim && !D.scarf && !dec.includes('crown')) D.scarf = L.trim;
    if (L.cape) D.cloak = L.cape;
    if (woman) { if (!HAIRMAP[L.hair]) D.hairStyle = 'pony'; }
    if (D.hat && (D.hairStyle === 'bun' || D.hairStyle === 'messy')) D.hairStyle = 'short';
    /* v318 the bold look */ D.bold = true; D.mood = 'grin'; D.plaster = !woman; D.toe = D.toe || '#e0d6c0'; if (D.jacket) { D.collarBig = true; if (!L.trim && !dec.includes('hat')) D.sash = '#a83a2a'; } if (!HAIRMAP[L.hair] && !D.hat) D.hairStyle = woman ? 'mane' : 'spikes'; if (s.id === 'ranger' && !L.outfit && !woman) D.jacket = '#5f7a34'; if (!L.hairCol) D.hair = woman ? '#3a2418' : '#6e4426';
    return D;
  }
  function model(s) {
    const L = look();
    if (KIN.folkModel && G && G.stats && G.stats.figLook) { /* v319 the human figure is only kept behind a switch */ try { const m = KIN.folkModel(spec(s, L)); if (m) { m.player = true; return m; } } catch (e) {} }
    return boxModel(s);
  }
  function boxModel(s) {
    const L = look(); const sp = species(s); sp.colors = Object.assign({}, sp.colors); if (L.tone) sp.colors.belly = L.tone; if (L.outfit) sp.colors.body = L.outfit; if (L.trim) sp.colors.accent = L.trim;
    const capped = s.deco.some(d => d === 'crown' || d === 'visor' || d === 'hat' || d === 'lamp'), hairK = L.hair && HAIR[L.hair] ? L.hair : (!capped ? (L.build === 'woman' ? 'mane' : 'wave') : null); const styled = !!hairK && !capped;
    if (L.build) sp.build = L.build;
    if (styled) sp.bald = true; else if (L.hairCol) sp.hair = L.hairCol;
    const m = KIN.model(sp, 2); for (const d of s.deco) KIN.decorate(m, d);
    const H = KIN.partHelpers(m); H.bone = 1;
    const helmed = !!(L.rare && L.rare.includes('ar_rare_beak')); /* under the Shrike Helm there is no hair to draw: the cap is where it was */
    if (styled && !helmed) HAIR[hairK](H, L.hairCol || (hairK === 'mane' ? '#7a3626' : hairK === 'wave' ? '#6e4426' : '#3a2a1a')); if (L.horns && !capped && !helmed) horns(H, L.hornCol || '#e8dcc0');
    if (L.paint && PAINT[L.paint]) PAINT[L.paint](H, L.paintCol || '#e0302a');
    if (L.wearing === 'bandana') { /* a black neckerchief pulled up over the nose, the knot behind the head */
      for (let y = 1.47; y > 1.26; y -= 0.035) strip(H, -0.27, 0.27, y, y - 0.04, '#1c1c22');
      H.ball(0, 1.42, -0.27, 0.05, '#1c1c22', { n: 2 }); H.tube([[0, 1.42, -0.29], [0.05, 1.3, -0.34]], [0.022, 0.014], '#1c1c22', { segs: 4, cap0: 'none', cap1: 'round' }); H.tube([[0, 1.42, -0.29], [-0.05, 1.31, -0.35]], [0.022, 0.014], '#1c1c22', { segs: 4, cap0: 'none', cap1: 'round' }); }
    if (L.wearing === 'warmask') { /* a painted wooden half-mask over the eyes, red with a pale band */
      strip(H, -0.27, 0.27, 1.75, 1.55, '#a8382a'); strip(H, -0.27, 0.27, 1.6, 1.565, '#e8d8b0'); }
    H.bone = 0;
    if (L.cape && !(L.rare && L.rare.includes('rare_sheet'))) { // a cape from the shoulders, falling behind to the calves, flaring a little (v360: not under the Crag Sheet, which hangs where it would)
      const spine = []; const widths = []; for (let i = 0; i <= 6; i++) { const t = i / 6; spine.push([0, 1.22 - t * 0.98, -0.2 - Math.sin(t * 2.4) * 0.14 - t * 0.04]); widths.push(0.3 + t * 0.14); }
      H.ribbon(spine, widths, L.cape, { droop: 0.25, tip: U.rgbToHex(U.mixColor(U.hexToRgb(L.cape), [0, 0, 0], 0.25)) });
      H.tube([[-0.3, 1.24, -0.12], [0, 1.22, -0.2], [0.3, 1.24, -0.12]], [0.03, 0.035, 0.03], '#c9a84c', { segs: 5, cap0: 'round', cap1: 'round' }); // the clasp cord
    }
    if (L.rare && typeof Rare !== 'undefined') { try { Rare.dress(H, L.rare.split(',')); } catch (e) { console.warn('rare dress:', e.message); } } /* v359 the rare pieces that are worn: the only armour that shows on him */
    H.done(); return m;
  }
  // what you hold, when you are seen from outside: the same item shapes as the first-person hand, gripped by the right hand (a shield
  // on the left forearm), built onto the arm's bone so they swing with it. The hands hang at (±0.45, 0.55, 0.06)
  function heldKeys(p) {
    const key = p && p.selected ? p.selected() : null; const item = key ? ITEMS[key] : null;
    if (typeof G !== 'undefined' && (G._glK || 0) > 0.16) return { main: null, off: null }; /* both hands are for the glider: what he held is put away until he lands */
    let main = item ? key : null, off = null;
    if (p && p.workUntil && performance.now() < p.workUntil && !p.blocking) { if (p.workKey && ITEMS[p.workKey]) return { main: p.workKey, off: null }; return { main: null, off: null }; } /* digging: the tool for the job is in his hand, or his bare hands, until a moment after he stops */
    if (main && main.startsWith('sh_')) { off = main; main = null; }
    if (main && ITEMS[main] && ITEMS[main].arrow && typeof Combat !== 'undefined' && Combat.bow) { const bw = Combat.bow(); if (bw && bw !== 'raygun' && ITEMS[bw]) main = bw; } /* arrows picked: he holds the bow they go in */
    if (p && p.blocking && !off && typeof Combat !== 'undefined' && Combat.shield) { const sh = Combat.shield(); if (sh && ITEMS[sh.id]) off = sh.id; }
    return { main, off };
  }
  function gripOut(key, item) { // where the item sits in the right hand (offset in hand units) and how it is tilted: rx > 0 leans the tip forward, rz > 0 away from the body
    if (key === 'torch') return { off: [0, 0.22, 0.02], rot: [0.3, 0, 0.1] };
    if (item.block != null && item.block !== B.STATUE) return { off: [0, 0.02, 0.1], rot: [0.3, -0.6, 0] };
    if (key === 'bow' || key.startsWith('bow_')) return { off: [0, 0.05, 0.04], rot: [0.12, 0.7, 0.05] };
    if (key.startsWith('sw_') || key.startsWith('ax_')) return { off: [0, 0.16, 0.02], rot: [0.25, 0, 0.42] }; // carried upright, blade out from the hip, so the swing brings it down and through
    if (key.startsWith('sp_')) return { off: [0, 0.3, 0.04], rot: [0.3, 0, 0.12] };
    if (key.startsWith('pick') || key === 'hatchet' || key.startsWith('axe') || key === 'shovel') return { off: [0, 0.2, 0.04], rot: [0.6, -0.4, 0.2] };
    if (key.startsWith('rod')) return { off: [0, 0.3, 0.04], rot: [1.1, 0, 0.1] };
    if (key.startsWith('snare')) return { off: [0, 0.02, 0.12], rot: [0.2, -0.4, 0] };
    return { off: [0, 0.02, 0.1], rot: [0.4, -0.4, 0] };
  }
  // the figure faces +z, so its right hand is the -x one (bone 2) and its left the +x one (bone 3)
  function addHeld(mb, main, off, fig) {
    const S = 0.95; if (fig) { /* the new figure's hands hang lower and closer in */
      if (main && ITEMS[main]) { const g = gripOut(main, ITEMS[main]); mb.setBone(2); mb.push(); mb.translate(-0.3, 0.78, 0.07); mb.scale(S, S, S); mb.translate(g.off[0], g.off[1], g.off[2]); mb.rotate(g.rot[0], g.rot[1], g.rot[2]); Held.build(mb, main, ITEMS[main]); mb.pop(); mb.setBone(0); }
      if (off && ITEMS[off]) { mb.setBone(3); mb.push(); mb.translate(0.36, 0.86, 0.12); mb.scale(S, S, S); mb.rotate(0.1, -0.2, -0.1); Held.build(mb, off, ITEMS[off]); mb.pop(); mb.setBone(0); }
      return; }
    if (main && ITEMS[main]) { const g = gripOut(main, ITEMS[main]); mb.setBone(2); mb.push(); mb.translate(-0.45, 0.55, 0.06); mb.scale(S, S, S); mb.translate(g.off[0], g.off[1], g.off[2]); mb.rotate(g.rot[0], g.rot[1], g.rot[2]); Held.build(mb, main, ITEMS[main]); mb.pop(); mb.setBone(0); }
    if (off && ITEMS[off]) { mb.setBone(3); mb.push(); mb.translate(0.5, 0.68, 0.14); mb.scale(S, S, S); mb.rotate(0.1, -0.2, -0.1); Held.build(mb, off, ITEMS[off]); mb.pop(); mb.setBone(0); }
  }
  function mesh(s, held) {
    const key = s.id + ':' + JSON.stringify(look()) + ':' + (held ? (held.main || '') + '/' + (held.off || '') : '');
    let m = meshes.get(key);
    if (!m) { const mdl = model(s); m = { model: mdl, mesh: R.entityMesh('avatar:' + key, (mb) => { KIN.buildMesh(mb, mdl); if (held) addHeld(mb, held.main, held.off, !!mdl.cast); }) }; meshes.set(key, m); }
    return m;
  }
  // the entity for the render list: standing where you stand, facing where you face, bobbing when you walk, seated on a mount
  const an = { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: 0, vy: 0, seed: 3, air: 0 };
  function entity(p, moving) {
    const s = skin(); const mm = mesh(s, heldKeys(p));
    const seat = p.mount ? 0.75 : p.flying ? 0.35 : 0;
    an.attack = 0; an.block = p.blocking ? 1 : 0; an.glideK = typeof G !== 'undefined' && !p.mount ? (G._glK || 0) : 0;
    if (p.swingT > 0 && p.swingDur) { const u = 1 - p.swingT / p.swingDur; an.atkU = u; an.atkKind = p.swingKind || 'slash'; an.atkN = p.swingN || 0;
      an.atkLean = Math.sin(Math.min(1, Math.max(0, (u - 0.25) / 0.5)) * Math.PI) * (an.atkKind === 'chop' ? 0.5 : an.atkKind === 'thrust' ? 0.4 : 0.22); /* the body goes into the blow */
      an.flip = p.swingAir ? (u < 0.75 ? u / 0.75 : 1) * Math.PI * 2 : 0; if (an.flip >= Math.PI * 2 - 0.001) an.flip = 0; }
    else { an.atkU = null; an.atkKind = null; an.atkLean = 0; an.flip = 0; if (p.swingT > 0) an.attack = Math.sin(Math.min(1, p.swingT / 0.25) * Math.PI); }
    if (p.mount || p.flying) { an.mv = 0; an.sit = 1; } else an.sit = 0;
    { const A = typeof Archery !== 'undefined' ? Archery : null, on = !!(A && A.drawing) && !p.mount && !p.flying; const now = performance.now(), dt = Math.min(0.1, (now - (an.bt || now)) / 1000); an.bt = now;
      an.bowK = (an.bowK || 0) + ((on || (A && A.loose > 0.3) ? 1 : 0) - (an.bowK || 0)) * Math.min(1, dt * 12); an.pull = on ? A.charge : 0; an.loose = A ? A.loose : 0; } /* the bow comes up, the string comes back to the cheek, and snaps when you let go */
    an.hlean = p.mount || p.flying ? 0 : (p.hillLean || 0) + 0.12 * (an.crouch || 0); // into the hill, and a touch forward in a crouch
    // sneaking: knees bend and he sinks by just what the bend takes, so his boots stay on the ground
    { const want = (p.sneak && !p.mount && !p.flying && !p.inWater) ? 1 : an.flip ? 0.9 : p.blocking && !p.mount && !p.flying ? 0.3 : 0; /* tucked in a flip, knees a little bent behind a shield */ const now = performance.now(); const dt = Math.min(0.1, (now - (an.ct || now)) / 1000); an.ct = now; an.crouch = (an.crouch || 0) + (want - (an.crouch || 0)) * Math.min(1, dt * 10); }
    const hip = (() => { const leg = (mm.model.bones || []).find(b => b && b.kind === 'leg'); return leg ? leg.piv[1] : 0.62; })();
    const sink = hip * (1 - Math.cos(0.85 * (an.crouch || 0))) * (look().height || 1) * (1 - 0.8 * (p.slopeK || 0)); // on a slope he crouches without sinking, or the hill comes up through him
    return { x: p.x, y: p.y + seat - sink + (p.drawLift ? p.drawLift() : 0), z: p.z, yaw: p.yaw + Math.PI, model: mm.model, mesh: mm.mesh, scale: look().height || 1, hover: 0, skyMul: 1, isMount: true, _an: an };
  }
  // a camera behind and a little above you, pulled in when something is in the way
  function thirdCam(cam, p, world, back = 4.2, lift = 0) {
    const f = U.forwardVec(cam.yaw, cam.pitch); cam = Object.assign({}, cam, { y: cam.y + lift });
    const free = (x, y, z) => { const b = world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)); return !isSolid(b) && !R.under(world, x, y, z, 0.35); }; // clear of the blocks and of the smooth ground drawn over them: the camera never sits inside a bank looking out through it
    /* a low roof over you (a mine gallery, a cave, a doorway): the camera comes in tight behind your shoulder and does not climb, or it ends up in the rock looking through it */
    const ex = Math.floor(cam.x), ez = Math.floor(cam.z); let roof = 99; for (let y = Math.floor(cam.y - lift); y <= Math.floor(cam.y - lift) + 5; y++) if (isSolid(world.getBlock(ex, y, ez)) && !isLeaf(world.getBlock(ex, y, ez))) { roof = y - (cam.y - lift); break; }
    const bore = !!(world.lost && world.inLostTunnel && world.inLostTunnel(p.x, p.y, p.z)); /* in the tunnel into the Lost World the walls are a drawn arch, not the blocks: the camera keeps inside the arch */
    const tight = roof < 4 || bore; if (tight) { back = Math.min(back, 2.6); cam.y = cam.y - lift + Math.max(0, Math.min(lift, roof - 0.9)); }
    const rise = tight ? 0 : 1;
    const clear = (x, y, z) => { if (!free(x, y, z)) return false; if (bore && !world.inLostBore(x, y, z, 0.35)) return false; for (const [a, b, c] of [[0.3, 0, 0], [-0.3, 0, 0], [0, 0.3, 0], [0, -0.3, 0], [0, 0, 0.3], [0, 0, -0.3]]) if (isSolid(world.getBlock(Math.floor(x + a), Math.floor(y + b), Math.floor(z + c)))) return false; return true; }; /* room round the lens too, or the near edge of the view cuts into the wall and you see through it */
    let d = back;
    for (let t = 0.3; t <= back; t += 0.2) { const x = cam.x - f[0] * t, y = cam.y - f[1] * t + 0.45 * rise * (t / back), z = cam.z - f[2] * t; if (!clear(x, y, z)) { d = Math.max(0.3, t - 0.3); break; } }
    if (d < (tight ? 0.9 : 1.3) && back > 2 - (tight ? 0.6 : 0)) return Object.assign({}, cam, { y: cam.y - lift, tooNear: true }); /* no room behind him (under an eave, back to a wall): look through his own eyes for now, not at the inside of his collar */
    const out = Object.assign({}, cam, { x: cam.x - f[0] * d, y: cam.y - f[1] * d + 0.6 * rise * (d / back), z: cam.z - f[2] * d });
    if (tight) { const r = U.forwardVec(cam.yaw + Math.PI / 2, 0); for (const sd of [1, -1]) { let k = 0; for (let t = 0.15; t <= 0.6; t += 0.15) { if (!clear(out.x + r[0] * t * sd, out.y, out.z + r[2] * t * sd)) break; k = t; } if (k >= 0.3) { out.x += r[0] * k * sd; out.z += r[2] * k * sd; break; } } } /* close in, the camera moves over a shoulder, so he is at the side of the view and the way ahead is in the middle */
    return out;
  }
  function portrait(cv, s, size) { KIN.portrait(cv, species(s), 2, size, model(s)); }
  return { init, SKINS, skin, unlocked, entity, thirdCam, portrait, model, mesh, HAIR, horns };
})();
