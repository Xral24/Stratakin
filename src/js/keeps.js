'use strict';
// Dark keeps: the Kinmaster's outposts across Earth, about one for every three villages. Each is a walled square of fortress stone
// held by one of his warlords, with a Dark Fusion Table on a dais in the middle. Beat the warlord and the keep, and its table, are yours.
const Keeps = (() => {
  let G = null, worldRef = null, tick = 0;
  const cache = new Map();
  const NAMES = ['Gloomhold', 'Blackspire', 'Ashkeep', 'Duskwatch', 'Nightrest', 'Grimward', 'Shadeholt', 'Ravenmoor', 'Cinderkeep', 'Hollowfang', 'Mournwall', 'Thornreach', 'Vilegate', 'Soothmark', 'Briarhelm', 'Cragmourn'];
  // the Twelve Holds: eleven in a ring on the surface, nearer ones first, so you meet them as you push out; the twelfth is down in the Core, in the lava
  const RADII = [380, 500, 620, 740, 860, 980, 1100, 1220, 1340, 1460, 1580], COUNT = 11; // eleven on the surface, and one more down in the Core
  function init(game) { G = game; cache.clear(); worldRef = null; spawnedS = {}; dealNag = 0; }
  const W = () => G.world;
  function onEarth() { return W() && W().preset.id === 'earth'; }
  function sites() {
    if (!onEarth()) return [];
    if (G.stats.holds && G.stats.holdsV === 6) return G.stats.holds;
    const w = W(), out = []; const base = U.hash3(7, 7, 7, w.seed + 0xD4) * Math.PI * 2;
    for (let i = 0; i < COUNT; i++) {
      const a0 = base + i * 2.399; let k = null; // golden-angle spread round the compass
      for (let t = 0; t < 200 && !k; t++) {
        const a = a0 + ((t % 10) - 4.5) * 0.14, r = RADII[i] + Math.floor(t / 10) * 22;
        const x = Math.round(w.spawn.x + Math.cos(a) * r), z = Math.round(w.spawn.z + Math.sin(a) * r);
        const info = w.colInfo(x, z); if (info.lost || info.lostRim || info.h <= SEA + 2 || info.h > 74) continue;
        let sum = 0, sum2 = 0, n = 0, wet = 0;
        for (let dx = -10; dx <= 10; dx += 2) for (let dz = -10; dz <= 10; dz += 2) { const ci = w.colInfo(x + dx, z + dz); if (ci.h <= SEA + 1 || ci.lost) wet++; sum += ci.h; sum2 += ci.h * ci.h; n++; }
        if (wet > (t < 100 ? 0 : 12)) continue; const mean = sum / n; if (sum2 / n - mean * mean > (t < 80 ? 20 : 60)) continue;
        if (Village.markers(x, z, 2).some(m => m.kind === 'village' && Math.hypot(m.x - x, m.z - z) < (t < 140 ? 280 : 200))) continue; // towns keep their blue sky
        const f = (Campaign.sites() || {}).fort; if (f && Math.hypot(f.x - x, f.z - z) < 160) continue;
        if (out.some(o => Math.hypot(o.x - x, o.z - z) < 220)) continue;
        k = { id: 'hold' + i, i, x, z, y: Math.max(SEA + 2, Math.round(mean)), name: NAMES[(i * 5 + Math.floor(U.hash3(i, 93, 1, w.seed) * 16)) % NAMES.length] };
      }
      if (k) out.push(k);
    }
    // anything that found no ground on its bearing: sweep the whole compass for the nearest good spot past the others
    for (let i = 0; out.length < COUNT && i < 400; i++) {
      const a = U.hash3(i, 95, 3, w.seed) * Math.PI * 2, r = 400 + U.hash3(i, 96, 3, w.seed) * 1200;
      const x = Math.round(w.spawn.x + Math.cos(a) * r), z = Math.round(w.spawn.z + Math.sin(a) * r);
      const info = w.colInfo(x, z); if (info.lost || info.lostRim || info.h <= SEA + 2 || info.h > 74) continue;
      let sum = 0, n = 0, wet = 0; for (let dx = -10; dx <= 10; dx += 4) for (let dz = -10; dz <= 10; dz += 4) { const ci = w.colInfo(x + dx, z + dz); if (ci.h <= SEA + 1) wet++; sum += ci.h; n++; }
      if (wet) continue; const f = (Campaign.sites() || {}).fort; if (f && Math.hypot(f.x - x, f.z - z) < 160) continue; if (out.some(o => Math.hypot(o.x - x, o.z - z) < 220)) continue;
      out.push({ id: 'hold' + out.length + 'b', i: out.length, x, z, y: Math.max(SEA + 2, Math.round(sum / n)) });
    }
    out.sort((p, q) => Math.hypot(p.x - w.spawn.x, p.z - w.spawn.z) - Math.hypot(q.x - w.spawn.x, q.z - w.spawn.z));
    { const a = base + 1.1, r = 820; out.push({ id: 'holdcore', core: true, x: Math.round(w.spawn.x + Math.cos(a) * r), z: Math.round(w.spawn.z + Math.sin(a) * r), y: 5 }); }
    const used = new Set(); out.forEach((k, j) => { k.i = k.core ? 9 : j; let ni = Math.floor(U.hash3(j, 93, 1, w.seed) * NAMES.length); while (used.has(ni)) ni = (ni + 1) % NAMES.length; used.add(ni); k.name = NAMES[ni]; });
    G.stats.holds = out; G.stats.holdsV = 6; return out;
  }
  /* v160: a way up to the gate (Dude, 11 Dec: swam the sea to a keep and 'I can't get in the fucking castle'). A keep stands on a pad cut level at its own height, and where the land falls away
     in front of the gate, or is sea, the pad ended in a sheer face with stakes on top. Now a stair three wide runs out from the gate road and down, a block a pace, on solid footing,
     until it meets the ground or the sea bed. From the water you swim to it and walk up. Keeps already standing get theirs the next time you come near. */
  function steps(k, G0) { G0 = G0 || 8; const w = W(), y0 = k.y, X = k.x, Z = k.z, D = B.BASALT, set = (x, y, z, b) => w.setBlock(x, y, z, b), wet = (b) => b === B.WATER || b === B.AIR || !isSolid(b) || b === B.PALISADE || b === B.TORCH || (typeof isLeaf === 'function' && isLeaf(b)) || (typeof isTrunk === 'function' && isTrunk(b));
    const ground = (x, z, from) => { for (let y = from; y > Math.max(1, from - 40); y--) if (!wet(w.getBlock(x, y, z))) return y; return Math.max(1, from - 40); };
    for (let d = -1; d <= 1; d++) for (let j = G0 + 1; j <= G0 + 3; j++) { for (let y = y0 + 1; y <= y0 + 3; y++) { const b = w.getBlock(X + d, y, Z - j); if (b !== B.AIR && j > G0 + 1) set(X + d, y, Z - j, B.AIR); } if (!isSolid(w.getBlock(X + d, y0, Z - j))) set(X + d, y0, Z - j, D); }
    /* walked outward from the gate a pace at a time, keeping a path you can always take: where the land is within a step it is left alone, where it drops the stair goes down a block on solid footing,
       where it rears up a way is cut a block higher. Stakes, braziers and trees are not ground and are cleared off the path. It runs until it has gone twelve paces on the land's own shape */
    let cur = y0, easy = 0; for (let j = G0 + 4; j <= G0 + 52 && easy < 12; j++) { const g = ground(X, Z - j, cur + 6), ty = g < cur - 1 ? cur - 1 : g > cur + 1 ? cur + 1 : g; if (ty < 2) break; easy = ty === g ? easy + 1 : 0;
      for (let d = -1; d <= 1; d++) { const gg = ground(X + d, Z - j, ty); for (let y = gg + 1; y <= ty; y++) set(X + d, y, Z - j, D); if (ty !== g && w.getBlock(X + d, ty, Z - j) !== D && !isSolid(w.getBlock(X + d, ty, Z - j))) set(X + d, ty, Z - j, D); for (let y = ty + 1; y <= ty + 3; y++) { const b = w.getBlock(X + d, y, Z - j); if (b !== B.AIR && b !== B.WATER) set(X + d, y, Z - j, B.AIR); } } cur = ty; } }
  /* v310 THE KEEP REBUILT (Dude, 20 Dec 2026: "the castle ... was very small ... it needs to be at least twice as big. And then it needs to have, you know, some tables, chairs, maybe
     there's a kitchen ... herbs ... some dried meat ... hanging from the fireplace ... that you can give to your kin, and it increases the bond by a lot ... you can't buy, you can only get
     from there once you've taken it, it's gone ... give them depth"). Walls at 17 out (35 across, twice the old yard), corner towers, a tower half way along each side, a big gatehouse.
     The hall fills the back of the yard, two storeys: the great hall with long tables and the Dark Fusion Table on its dais, a kitchen with a brick hearth and meat drying over it, a
     barracks and store; upstairs the warlord's study and the battery heart that feeds his mast; the roof, where the warlord fights you on foot with his collared Kin.
     It is all on foot: the keep stands in the mast's dead ground, and the Link only comes back once the heart is smashed. */
  const KW = 17;
  /* v311 each keep its own (Dude, 20 Dec: "nothing else, like castle-wise, is smaller than that one ... change the layout a bit for each one ... unique"). The hall and its rooms
     stay the same plan so every keep plays the same way inside, but the wall's outline, its size (35 to 43 across), the stone, which side the kitchen is on and what stands in the yard all change. */
  const VARS = [{ R: 17, shape: 'square', F: 'FORTSTONE', trim: 'BASALT', wallH: 7, tower: 2, yard: 'well' }, { R: 19, shape: 'chamfer', F: 'MASONRY', trim: 'COBBLE', wallH: 8, tower: 2, yard: 'training' },
    { R: 21, shape: 'round', F: 'BRICK', trim: 'BASALT', wallH: 8, tower: 2, yard: 'smithy' }, { R: 18, shape: 'bastion', F: 'FORTSTONE', trim: 'SLATE', wallH: 9, tower: 3, yard: 'garden' },
    { R: 20, shape: 'chamfer', F: 'BASALT', trim: 'FORTSTONE', wallH: 10, tower: 2, yard: 'stables' }, { R: 18, shape: 'square', F: 'SLATE', trim: 'BASALT', wallH: 8, tower: 3, yard: 'shrine' }];
  function variant(k) { const h = U.strHash('keepv:' + k.id) >>> 0; const v = Object.assign({}, VARS[(k.i != null ? k.i : h) % VARS.length]); v.mx = (h >>> 4) & 1 ? -1 : 1; return v; }
  function insideV(v, a, b, R) { R = R || v.R; if (v.shape === 'round') return a * a + b * b <= R * R + R * 0.6; if (v.shape === 'bastion') return (Math.abs(a) <= R && Math.abs(b) <= R) || Math.abs(Math.abs(a) - R) + Math.abs(Math.abs(b) - R) <= 5; /* arrowhead bastions pushed out at the corners */ if (v.shape === 'chamfer') return Math.abs(a) <= R && Math.abs(b) <= R && Math.abs(a) + Math.abs(b) <= R * 1.72; return Math.abs(a) <= R && Math.abs(b) <= R; }
  function build2(k) {
    const w = W(), y0 = k.y, X = k.x, Z = k.z, v = variant(k), F = B[v.F] || B.FORTSTONE, D = B[v.trim] || B.BASALT, mx = v.mx, R = v.R, set = (x, y, z, b) => w.setBlock(x, y, z, b), at = (a, y, b, bl) => set(X + a, y0 + y, Z + b, bl), atH = (a, y, b, bl) => at(mx * a, y, b, bl), ins = (a, b, r) => insideV(v, a, b, r);
    w.ensureAround(Math.floor(X / CH), Math.floor(Z / CH), 2, 99); const P = R + 5;
    for (let dx = -P; dx <= P; dx++) for (let dz = -P; dz <= P; dz++) { for (let y = y0 - 5; y < y0; y++) if (!isSolid(w.getBlock(X + dx, y, Z + dz))) set(X + dx, y, Z + dz, B.STONE); set(X + dx, y0, Z + dz, ins(dx, dz) ? ((dx + dz) % 7 === 0 ? D : B.COBBLE) : B.GRAVEL); for (let y = y0 + 1; y <= y0 + 24; y++) if (w.getBlock(X + dx, y, Z + dz) !== B.AIR) set(X + dx, y, Z + dz, B.AIR); }
    // the curtain wall, following the keep's own outline: footing, slits, battlements; the gate in the middle of the front
    let n = 0; for (let a = -R - 1; a <= R + 1; a++) for (let b = -R - 1; b <= R + 1; b++) { if (!ins(a, b) || (ins(a + 1, b) && ins(a - 1, b) && ins(a, b + 1) && ins(a, b - 1))) continue; if (b < 0 && Math.abs(a) <= 1) continue; n++;
      for (let y = 1; y <= v.wallH; y++) at(a, y, b, y === 1 ? D : (y === 4 && n % 4 === 2) ? B.SLIT : F); if ((a + b) % 2 === 0) at(a, v.wallH + 1, b, F); }
    // towers: where the outline turns (the four diagonals), half way along each side, under slate spires with a void light
    const towerAt = (ang) => { let r = 0; while (r < R + 3 && ins(Math.round(Math.sin(ang) * (r + 1)), Math.round(Math.cos(ang) * (r + 1)))) r++; return [Math.round(Math.sin(ang) * r), Math.round(Math.cos(ang) * r)]; };
    const TT = v.tower, TH = v.wallH + 6;
    for (const ang of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) { const [ca, cb] = towerAt(ang); for (let i = -TT; i <= TT; i++) for (let j = -TT; j <= TT; j++) { const round = v.shape === 'round' && i * i + j * j > TT * TT + 1; if (round) continue; for (let y = 1; y <= TH; y++) at(ca + i, y, cb + j, y === 1 ? D : y === TH - 4 && (Math.abs(i) === TT || Math.abs(j) === TT) && (i + j) % 2 === 0 ? B.SLIT : F); if ((Math.abs(i) === TT || Math.abs(j) === TT) && (i + j) % 2 === 0) at(ca + i, TH + 1, cb + j, F); }
      for (let r = TT; r >= 0; r--) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) at(ca + i, TH + 2 + (TT - r), cb + j, B.SLATE); at(ca, TH + 3 + TT, cb, B.VOID); at(ca + Math.sign(ca) * (TT + 1), v.wallH, cb, B.BANNER); }
    for (const ang of [Math.PI / 2, -Math.PI / 2, 0]) { const [ma, mb] = towerAt(ang); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let y = 1; y <= v.wallH + 3; y++) at(ma + i, y, mb + j, y === 1 ? D : F); at(ma, v.wallH + 4, mb, B.SLATE); at(ma + Math.sign(ma), v.wallH - 1, mb + Math.sign(mb), B.EMBERLIGHT); }
    // the gatehouse: two turrets standing out at the front, the portcullis up in the lintel
    const GZ = -R; for (const sx of [-1, 1]) { for (let i = 2; i <= 4; i++) for (let j = GZ - 3; j <= GZ + 1; j++) for (let y = 1; y <= v.wallH + 5; y++) at(sx * i, y, j, y === 1 ? D : F); for (let i = 2; i <= 4; i++) at(sx * i, v.wallH + 6, GZ - 3 + ((i + 1) % 2) * 2, F); at(sx * 3, v.wallH + 7, GZ - 1, B.VOID); at(sx * 3, 6, GZ - 4, B.EMBERLIGHT); at(sx * 3, 8, GZ - 4, B.BANNER); at(sx * 5, 3, GZ - 2, B.TORCH); }
    for (let d = -1; d <= 1; d++) for (let j = GZ - 3; j <= GZ + 1; j++) { for (let y = 1; y <= 3; y++) at(d, y, j, B.AIR); for (let y = 5; y <= v.wallH + 4; y++) at(d, y, j, F); at(d, 4, j, j === GZ - 1 ? B.IRONWALL : F); at(d, 0, j, D); }
    for (let j = GZ + 2; j <= 0; j++) at(0, 0, j, B.BRICK);
    yardFeature(k, v, at);
    // the hall: 27 by 15 at the back of the yard, two storeys and a roof to fight on
    const H0 = 1, H1 = 15, HX = 13;
    for (let a = -HX; a <= HX; a++) for (let b = H0; b <= H1; b++) { const wall = Math.abs(a) === HX || b === H0 || b === H1; atH(a, 0, b, wall ? D : B.PLANKS);
      for (let y = 1; y <= 12; y++) { if (wall) atH(a, y, b, y === 1 ? D : (y === 3 || y === 9) && Math.abs(a) % 4 === 2 && b !== H1 ? B.SLIT : (y === 6 || y === 12) ? D : F); else if (y === 6) atH(a, y, b, B.PLANKS); else if (y === 12) atH(a, y, b, F); }
      if (wall && (a + b) % 2 === 0) atH(a, 13, b, F); }
    for (const a of [-12, -6, 0, 6, 12]) { atH(a, 4, H0 - 1, B.BANNER);  }
    for (let y = 1; y <= 3; y++) for (let d = -1; d <= 1; d++) atH(d, y, H0, B.IRONWALL); /* the hall door, shut until the yard is clear */
    // inside, the ground floor: store and barracks to the west, the great hall in the middle, the kitchen to the east
    for (const wa of [-8, 8]) for (let b = H0 + 1; b < H1; b++) for (let y = 1; y <= 5; y++) atH(wa, y, b, (b === 7 || b === 8) && y <= 3 ? B.AIR : y === 1 ? D : F);
    for (let i = -1; i <= 1; i++) for (let j = 12; j <= 14; j++) atH(i, 1, j, F); atH(0, 2, 13, B.DARKTABLE); for (let b = 2; b <= 11; b++) atH(0, 0, b, B.BRICK); /* the dais at the back of the great hall */
    for (const a of [-4, 4]) { atH(a, 4, H1 - 1, B.BANNER); } for (const [a, b] of [[-7, 4], [7, 4], [-7, 11], [7, 11]]) atH(a, 3, b, B.TORCH);
    for (let b = 6; b <= 10; b++) for (let y = 1; y <= 5; y++) atH(12, y, b, B.BRICK); atH(11, 1, 8, B.FIREPIT); for (let y = 6; y <= 15; y++) atH(12, y, 8, B.CHIMNEY); /* the kitchen hearth, its chimney up through the roof */
    for (const [a, b] of [[9, 2], [10, 2], [9, 14], [12, 14], [12, 2]]) atH(a, 1, b, B.BARREL); atH(12, 2, 2, B.CRATE); atH(9, 1, 13, B.CRATE);
    for (const [a, b, h] of [[-12, 2, 2], [-12, 3, 1], [-11, 2, 1], [-12, 14, 2], [-11, 14, 1], [-9, 14, 1]]) for (let y = 1; y <= h; y++) atH(a, y, b, y === 1 ? B.CRATE : B.BARREL); atH(-12, 1, 9, B.CHEST);
    for (const [a, b] of [[-10, 5], [-10, 11], [10, 11]]) atH(a, 4, b, B.LAMP);
    // ladders: up from the great hall beside the kitchen wall, and from the study to the roof; a hatch over each until its floor is clear
    for (let y = 1; y <= 5; y++) atH(7, y, 3, B.LADDER); atH(7, 6, 3, B.IRONWALL);
    for (let y = 7; y <= 11; y++) atH(-12, y, 3, B.LADDER); atH(-12, 12, 3, B.IRONWALL);
    // upstairs: the warlord's study to the west (books, a chest), the battery heart to the east (violet light, cables), a wall between with a door
    for (let b = H0 + 1; b < H1; b++) for (let y = 7; y <= 11; y++) atH(0, y, b, (b === 7 || b === 8) && y <= 9 ? B.AIR : F);
    for (const b of [10, 11, 12, 13, 14]) { atH(-12, 7, b, B.BOOKS); atH(-12, 8, b, B.BOOKS); } atH(-6, 7, 14, B.CHEST); for (const [a, b] of [[-1, 3], [-1, 12], [1, 3], [1, 12]]) atH(a, 9, b, B.TORCH);
    for (const [a, b] of [[2, 2], [12, 2], [2, 14], [12, 14]]) atH(a, 9, b, B.GLOWLINE);
    // the roof: battlements all round, fire at the corners, a banner pole
    for (const [a, b] of [[-12, 2], [12, 2], [-12, 14], [12, 14]]) atH(a, 13, b, B.TORCH); for (let y = 13; y <= 17; y++) atH(0, y, 14, B.BEAM); atH(0, 18, 14, B.BANNER);
    // sharpened stakes round the outside, following the wall, open before the gate
    for (let a = -P; a <= P; a++) for (let b = -P; b <= P; b++) { if (ins(a, b, R + 3) || !ins(a, b, R + 4)) continue; if (b < 0 && Math.abs(a) <= 6) continue; if ((a + b + 40) % 2 === 0 && w.getBlock(X + a, y0 + 1, Z + b) === B.AIR) at(a, 1, b, B.PALISADE); }
    G.meshPass(99);
  }
  /* what stands in the front of the yard: each keep its own (the mast stands at -11,-10 and Tam's cage at 12,-10, so these keep to the middle band) */
  function yardFeature(k, v, at) { const m = v.mx;
    if (v.yard === 'well') { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (i || j) { at(6 + i, 1, -6 + j, B.COBBLE); } else { at(6, 0, -6, B.WATER); at(6, -1, -6, B.WATER); } } at(5, 2, -6, B.BEAM); at(7, 2, -6, B.BEAM); at(5, 3, -6, B.BEAM); at(6, 3, -6, B.BEAM); at(7, 3, -6, B.BEAM); }
    else if (v.yard === 'training') { for (const [a, b] of [[5, -5], [7, -7], [9, -5], [-5, -5], [-7, -3]]) { at(a, 1, b, B.FENCE); at(a, 2, b, B.TARGET); } for (let a = 4; a <= 10; a++) at(a, 0, -9, B.SAND); }
    else if (v.yard === 'smithy') { for (let a = 5; a <= 9; a++) for (let b = -8; b <= -4; b++) at(a, 0, b, B.COBBLE); at(9, 1, -7, B.FIREPIT); for (let y = 1; y <= 4; y++) at(10, y, -7, B.BRICK); for (let y = 5; y <= 7; y++) at(10, y, -7, B.CHIMNEY); at(7, 1, -5, B.IRON); at(6, 1, -7, B.BARREL); at(5, 1, -8, B.CRATE); for (const [a, b] of [[5, -4], [9, -4], [5, -8], [9, -8]]) for (let y = 1; y <= 3; y++) at(a, y, b, B.BEAM); for (let a = 5; a <= 9; a++) for (let b = -8; b <= -4; b++) at(a, 4, b, B.THATCH); }
    else if (v.yard === 'garden') { for (let a = 4; a <= 10; a++) for (let b = -9; b <= -3; b++) { at(a, 0, b, (a + b) % 3 === 0 ? B.COBBLE : B.DIRT); if ((a + b) % 3 !== 0) at(a, 1, b, (a * 3 + b) % 4 === 0 ? B.PLANTER : B.FLOWERS); } at(-6, 1, -4, B.PLANTER); at(-7, 1, -4, B.PLANTER); }
    else if (v.yard === 'stables') { for (let a = 4; a <= 10; a++) for (let b = -8; b <= -3; b++) { const edge = a === 4 || a === 10 || b === -8 || b === -3; if (edge && !(b === -3 && (a === 7 || a === 8))) at(a, 1, b, B.FENCE); at(a, 0, b, B.DIRT); } for (const [a, b] of [[4, -8], [10, -8], [4, -6], [10, -6]]) for (let y = 2; y <= 3; y++) at(a, y, b, B.BEAM); for (let a = 4; a <= 10; a++) for (let b = -8; b <= -6; b++) at(a, 4, b, B.THATCH); at(6, 1, -8, B.BARREL); at(9, 1, -8, B.CART); }
    else { for (let a = 5; a <= 9; a++) for (let b = -8; b <= -4; b++) at(a, 0, b, B.MASONRY); at(7, 1, -7, B.MASONRY); at(7, 2, -7, B.STATUE); for (const [a, b] of [[5, -4], [9, -4]]) { at(a, 1, b, B.MASONRY); at(a, 2, b, B.LAMP); } at(7, 1, -4, B.FLOWERS); }
  }
  /* v312 the Core hold rebuilt as the lava plant: a basalt island 45 across in the lava sea, walled, channels of lava across the yard with bridges over them, a stack against the back wall and pipes out to where the four heat cores stand */
  function buildPlant(k) { const w = W(), y0 = k.y, X = k.x, Z = k.z, F = B.FORTSTONE, D = B.BASALT, set = (x, y, z, b) => w.setBlock(x, y, z, b), at = (a, y, b, bl) => set(X + a, y0 + y, Z + b, bl);
    w.ensureAround(Math.floor(X / CH), Math.floor(Z / CH), 2, 99);
    for (let dx = -26; dx <= 26; dx++) for (let dz = -26; dz <= 26; dz++) { const r = Math.max(Math.abs(dx), Math.abs(dz)); for (let y = 1; y <= y0 - 1; y++) set(X + dx, y, Z + dz, r <= 22 ? D : B.LAVA); set(X + dx, y0, Z + dz, r <= 22 ? D : B.AIR); for (let y = y0 + 1; y <= 12; y++) set(X + dx, y, Z + dz, B.AIR); set(X + dx, 13, Z + dz, D); }
    for (let d = -19; d <= 19; d++) for (let y = 1; y <= 7; y++) for (const [a, b] of [[d, -19], [d, 19], [-19, d], [19, d]]) { if (b === -19 && Math.abs(d) <= 1 && y <= 3) continue; at(a, y, b, y === 1 ? D : y === 4 && Math.abs(d) % 4 === 2 ? B.EMBERLIGHT : F); }
    for (const [ca, cb] of [[-19, -19], [19, -19], [-19, 19], [19, 19]]) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let y = 1; y <= 7; y++) at(ca + i, y, cb + j, y === 1 ? D : F);
    for (const sx of [-1, 1]) for (let i = 2; i <= 3; i++) for (let j = -21; j <= -19; j++) for (let y = 1; y <= 7; y++) at(sx * i, y, j, y === 1 ? D : F);
    for (let a = -18; a <= 18; a++) for (const b of [-7, 7]) { const bridge = Math.abs(a) <= 1 || Math.abs(Math.abs(a) - 12) <= 1; at(a, 0, b, bridge ? B.IRONWALL : B.LAVA); } /* two channels of lava across the yard, iron bridges over them */
    for (let a = -3; a <= 3; a++) for (let b = 15; b <= 18; b++) for (let y = 1; y <= 7; y++) at(a, y, b, y === 3 && b === 15 && a % 2 === 0 ? B.EMBERLIGHT : B.IRONWALL); /* the stack */
    for (let a = -12; a <= 12; a++) at(a, 6, 14, B.IRONWALL); for (const a of [-12, 12]) for (let b = -12; b <= 14; b++) at(a, 6, b, B.IRONWALL); for (const [a, b] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) at(a, 5, b, B.IRONWALL); /* pipes under the roof, out to each core */
    for (let i = -1; i <= 1; i++) for (let j = 10; j <= 12; j++) at(i, 1, j, F); at(0, 2, 11, B.DARKTABLE); for (let b = -18; b <= 9; b++) if (Math.abs(b) !== 7) at(0, 0, b, B.BRICK);
    for (const [a, b] of [[-17, -10], [17, -10], [-17, 3], [17, 3], [-6, 17], [6, 17]]) at(a, 1, b, B.BARREL); for (const [a, b] of [[-16, -16], [16, -16], [-9, 0], [9, 0]]) at(a, 3, b - (b === 0 ? 0 : 0), a * a === 81 ? B.AIR : B.TORCH);
    for (let d = 23; d <= 52; d++) for (let w2 = -1; w2 <= 1; w2++) { set(X + w2, y0, Z - d, D); for (let y = 1; y < y0; y++) set(X + w2, y, Z - d, D); for (let y = y0 + 1; y <= 9; y++) if (w.getBlock(X + w2, y, Z - d) !== B.AIR) set(X + w2, y, Z - d, B.AIR); } /* the causeway out across the lava */
    G.meshPass(99); }
  /* the hatches and the door, as the fight goes: 0 nothing open, 1 the hall door, 2 the ladder up, 3 the ladder to the roof */
  function gates2(k) { const w = W(), y0 = k.y, X = k.x, Z = k.z, g = taken(k.id) ? 4 : (st()['gate_' + k.id] || 0), at = (a, y, b, bl) => w.setBlock(X + a, y0 + y, Z + b, bl);
    for (let y = 1; y <= 3; y++) for (let d = -1; d <= 1; d++) at(d, y, 1, g >= 1 ? B.AIR : B.IRONWALL); const mx = variant(k).mx; at(7 * mx, 6, 3, g >= 2 ? B.LADDER : B.IRONWALL); at(-12 * mx, 12, 3, g >= 3 ? B.LADDER : B.IRONWALL); G.meshPass(99); }
  const FLOOR2 = ['The yard is clear. The hall door grinds open.', 'The great hall is clear. The hatch over the ladder slides back.', 'The heart is dark and the floor is clear. The way up to the roof is open, and the warlord is waiting.'];
  function muster2(k) { const i = k.i || 0, lv = Math.min(7, i + 1), s = st(), gN = s['gate_' + k.id] || 0; s['must_' + k.id] = true;
    const FL = [ [[['guard', -5, -10], ['guard', 5, -10], ['shield', 0, -6], ['archer', -13, -4], ['archer', 13, -4], ['axeman', -8, -2], ['lancer', 8, -2], ['guard', 0, -13]], Math.min(8, 4 + Math.floor(i * 0.5)), 1],
      [[['axeman', -4, 5], ['brute', 0, 9], ['axeman', 4, 5], ['shield', 0, 4], ['guard', -5, 10], ['guard', 5, 10]], Math.min(6, 2 + Math.ceil(i / 2)), 1],
      [[['archer', -6, 4], ['hexer', -9, 12], ['lancer', 4, 5], ['hexer', 9, 12], ['shield', 6, 9], ['archer', -3, 12]], Math.min(6, 2 + Math.floor(i / 2)), 7] ];
    /* v320 (Dude: yes to each keep leaning on different gear): the same posts, manned differently, so one keep is a bow fight, one a shield fight, one an axe fight, one an armour fight */
    const LEAN = [null, { map: { guard: 'archer', axeman: 'archer' }, say: 'Archers on every wall of %. Get a shield up, or outshoot them.' }, { map: { guard: 'brute', archer: 'lancer' }, say: 'Brutes and lancers hold %. Nothing in there goes down quickly: parry, then hit.' }, { map: { archer: 'guard', lancer: 'guard', shield: 'guard', brute: 'axeman', hexer: 'guard' }, more: 2, say: '% is packed shoulder to shoulder. An axe takes three at a swing.' }, { map: { guard: 'hexer', archer: 'hexer' }, say: 'Hexers at %. Close on them fast, and wear the best armour you own.' }], lean = LEAN[i % LEAN.length];
    FL.forEach(([plan, n, dy], fl) => { if (fl < gN) return; for (const [kind, ox, oz] of plan.slice(0, n + ((lean && lean.more) || 0))) Combat.spawn((lean && lean.map[kind]) || kind, k.x + ox * variant(k).mx + 0.5, k.y + dy, k.z + oz + 0.5, k.id, lv).floor = fl; });
    if (lean && !s['leanTold_' + k.id]) { s['leanTold_' + k.id] = true; UI.toast(lean.say.replace('%', k.name || 'this keep'), 'bad'); }
    if (gN >= 3) warlord2(k);
    if (!G.stats.holdFightTold) { G.stats.holdFightTold = true; G.explain('His warriors', 'Inside a hold you fight on foot. Hold a sword or an axe and tap to swing: a sword hits one, an axe cleaves everything in its arc. With a shield, hold to block; raise it just as a blow lands to parry and stagger them. Your bow works too.'); } }
  /* the warlord himself, on the roof: a captain twice the man, with two of his collared Kin */
  function warlord2(k) { if (Combat.forHold(k.id).some(f => f.floor === 3)) return; const i = k.i || 0, lv = Math.min(9, 3 + i);
    const f = Combat.spawn('captain', k.x + 0.5, k.y + 13, k.z + 9.5, k.id, lv); f.floor = 3; f.warlord = true; f.name = 'Warlord of ' + (k.name || 'the hold'); f.scale = 1.35; f.hp = f.max = Math.round(f.max * 3.2); f.dmg += 1;
    if (typeof Masts !== 'undefined' && Masts.collaredFoe) for (const [ox, oz] of [[-4, 7], [4, 7]]) Masts.collaredFoe(k.x + ox + 0.5, k.y + 13, k.z + oz + 0.5, k.id, lv, U.strHash(k.id + ox), 3);
    if (!st()['wl_' + k.id]) { st()['wl_' + k.id] = true; Dialogue.show('Warlord of ' + (k.name || 'the hold'), ['So you got through my yard, my hall and my heart. On foot. No Kin to hide behind.', 'Neither have I, up here. Just me, and two of his that do not care about your little mast trick.'], () => {}); } }
  /* the keep's larder and herb loft: things you can give your Kin that no shop sells. Each one is there once. */
  const LOOT = [{ id: 'haunch', item: 'smokedhaunch', a: 10.5, y: 2.6, b: 7.4, name: 'a smoked haunch off the hook over the hearth' }, { id: 'haunch2', item: 'smokedhaunch', a: 10.5, y: 2.6, b: 9.6, name: 'another haunch from the hearth' },
    { id: 'herbs', item: 'keepherbs', a: 10, y: 3.6, b: 13, name: 'a bundle of drying herbs from the beam' }, { id: 'herbs2', item: 'keepherbs', a: -10, y: 8.2, b: 13, name: 'herbs from the warlord\'s own shelf' }, { id: 'cake', item: 'honeycake', a: 0, y: 1.9, b: 6, name: 'a honey cake from the great table' }];
  function lootTick(k, p) { if (!st()['v3_' + k.id]) return; const got = st()['loot_' + k.id] = st()['loot_' + k.id] || {}; for (const L of LOOT) { if (got[L.id]) continue; const x = k.x + L.a * variant(k).mx + 0.5, y = k.y + L.y, z = k.z + L.b + 0.5; if (Math.hypot(p.x - x, p.z - z) < 1.7 && Math.abs(p.y + 1 - y) < 2.4) { got[L.id] = true; G.player.add(L.item, 1); UI.sfx('gift'); UI.toast(`You take ${L.name}. Give it to your Kin: nothing in a shop comes close.`, 'good'); if (UI.renderHotbar) UI.renderHotbar(); } } }
  function propMesh(k) { const mx = variant(k).mx; return R.entityMesh('keepprops2:' + mx, (mb) => { if (mx < 0) { mb.push(); mb.scale(-1, 1, 1); } const K = Sky.kit(mb), WOOD = [0.45, 0.3, 0.18], DW = [0.32, 0.2, 0.12], CL = [0.55, 0.18, 0.2], IR = [0.25, 0.25, 0.3];
    const table = (x, z, l, wd, y) => { mb.box(x - wd, y + 0.82, z - l, x + wd, y + 0.92, z + l, WOOD); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(x + sx * (wd - 0.12) - 0.06, y, z + sz * (l - 0.15) - 0.06, x + sx * (wd - 0.12) + 0.06, y + 0.82, z + sz * (l - 0.15) + 0.06, DW); };
    const bench = (x, z, l, y) => { mb.box(x - 0.2, y + 0.45, z - l, x + 0.2, y + 0.53, z + l, DW); for (const sz of [-1, 1]) mb.box(x - 0.15, y, z + sz * (l - 0.2) - 0.05, x + 0.15, y + 0.45, z + sz * (l - 0.2) + 0.05, DW); };
    const chair = (x, z, y, face) => { mb.box(x - 0.25, y + 0.45, z - 0.25, x + 0.25, y + 0.52, z + 0.25, DW); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(x + sx * 0.2 - 0.04, y, z + sz * 0.2 - 0.04, x + sx * 0.2 + 0.04, y + 0.45, z + sz * 0.2 + 0.04, DW); mb.box(x - 0.25, y + 0.52, z + face * 0.22 - 0.04, x + 0.25, y + 1.2, z + face * 0.22 + 0.04, DW); };
    const Y1 = 1, Y2 = 7; /* floor tops, from the hold's own height */
    for (const x of [-4.5, 0.5, 5.5]) { table(x, 6.5, 2.6, 0.6, Y1); bench(x - 1.0, 6.5, 2.4, Y1); bench(x + 1.0 + (x === 0.5 ? 0 : 0), 6.5, 2.4, Y1); for (let n = 0; n < 4; n++) { const z = 4.6 + n * 1.2; mb.blob(x - 0.12, Y1 + 0.92, z - 0.1, x + 0.12, Y1 + 1.12, z + 0.1, 1, n % 2 ? [0.7, 0.7, 0.74] : [0.6, 0.45, 0.3], { n: 2 }); } } /* three long tables, benches, cups and bowls */
    chair(0.5, 12.0, Y1 + 1, -1); /* his chair on the dais, by the table */
    // the kitchen: a rack over the hearth with haunches drying, a pot on the fire, a worktable, herbs hanging from a beam
    mb.box(10.8, Y1 + 2.6, 6.2, 11.0, Y1 + 2.7, 10.8, IR); for (const z of [6.8, 8.5, 10.2]) { mb.box(10.88, Y1 + 2.1, z - 0.02, 10.92, Y1 + 2.6, z + 0.02, IR); mb.blob(10.65, Y1 + 1.4, z - 0.22, 11.15, Y1 + 2.15, z + 0.22, 0.9, [0.48, 0.2, 0.14], { n: 3 }); }
    K.drum(11.5, 8.5, Y1, Y1 + 0.7, 0.45, 0.5, [0.18, 0.18, 0.2], { N: 10, course: 0.7 }); K.drum(11.5, 8.5, Y1 + 0.62, Y1 + 0.66, 0.4, 0.4, [0.55, 0.42, 0.2], { N: 10, course: 9, flat: true });
    table(9.8, 11.5, 1.2, 0.5, Y1); mb.box(9.4, Y1 + 0.92, 11.0, 10.2, Y1 + 0.98, 11.8, [0.75, 0.7, 0.6]); for (let n = 0; n < 3; n++) mb.blob(9.5 + n * 0.25, Y1 + 0.98, 12.1, 9.7 + n * 0.25, Y1 + 1.2, 12.35, 1, [0.85, 0.55, 0.2], { n: 2 });
    mb.box(8.6, Y1 + 3.8, 12.9, 12.8, Y1 + 3.95, 13.1, DW); for (let n = 0; n < 7; n++) { const x = 9 + n * 0.55; mb.box(x - 0.01, Y1 + 3.3, 12.99, x + 0.01, Y1 + 3.8, 13.01, [0.4, 0.35, 0.25]); mb.blob(x - 0.13, Y1 + 2.9, 12.85, x + 0.13, Y1 + 3.35, 13.15, 1, n % 2 ? [0.4, 0.6, 0.3] : [0.55, 0.62, 0.35], { n: 2 }); }
    // the barracks: bunks along the wall
    for (const z of [5, 8.5, 12]) { for (const y of [Y1, Y1 + 1.4]) { mb.box(-12.6, y + 0.5, z - 1.0, -10.8, y + 0.65, z + 1.0, WOOD); mb.box(-12.5, y + 0.65, z - 0.95, -10.9, y + 0.8, z + 0.95, CL); } for (const sz of [-1, 1]) mb.box(-10.9, Y1, z + sz * 0.95 - 0.06, -10.78, Y1 + 2.4, z + sz * 0.95 + 0.06, DW); }
    // upstairs: his desk and chair, a map on it; heavy cables across the heart room's floor to where the cells stand
    table(-6.5, 10.5, 0.9, 1.3, Y2); chair(-6.5, 12.0, Y2, 1); mb.box(-7.4, Y2 + 0.92, 10.0, -5.6, Y2 + 0.94, 11.0, [0.85, 0.78, 0.6]); mb.blob(-5.9, Y2 + 0.92, 9.8, -5.6, Y2 + 1.25, 10.1, 1, [0.85, 0.8, 0.7], { n: 2 });
    for (const [x0, z0, x1, z1] of [[1.2, 4, 4, 8], [1.2, 10, 8, 8], [12.5, 8, 6, 12]]) { const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, xa = x0 + (x1 - x0) * t0, za = z0 + (z1 - z0) * t0, xb = x0 + (x1 - x0) * t1, zb = z0 + (z1 - z0) * t1; mb.box(Math.min(xa, xb) - 0.1, Y2, Math.min(za, zb) - 0.1, Math.max(xa, xb) + 0.1, Y2 + 0.16, Math.max(za, zb) + 0.1, [0.15, 0.13, 0.18]); } }
    if (mx < 0) mb.pop();
  }); }
  function lootMesh(item) { return R.entityMesh('keeploot1:' + item, (mb) => { if (item === 'smokedhaunch') { mb.blob(-0.25, -0.35, -0.2, 0.25, 0.35, 0.2, 0.9, [0.62, 0.28, 0.16], { n: 3 }); mb.box(-0.04, 0.3, -0.04, 0.04, 0.55, 0.04, [0.9, 0.88, 0.8]); } else if (item === 'keepherbs') { for (let n = 0; n < 5; n++) { const a = n * 1.25; mb.blob(Math.cos(a) * 0.08 - 0.08, -0.35, Math.sin(a) * 0.08 - 0.08, Math.cos(a) * 0.08 + 0.08, 0.1, Math.sin(a) * 0.08 + 0.08, 1, [0.4 + n * 0.04, 0.62, 0.3], { n: 2 }); } mb.box(-0.1, 0.05, -0.1, 0.1, 0.12, 0.1, [0.6, 0.45, 0.25]); } else { mb.blob(-0.2, -0.08, -0.2, 0.2, 0.12, 0.2, 1, [0.9, 0.62, 0.25], { n: 3 }); mb.blob(-0.12, 0.08, -0.12, 0.12, 0.16, 0.12, 1, [1, 0.85, 0.4], { n: 2 }); } }); }
  function entities2() { if (!G || !onEarth()) return []; const p = G.player, out = []; for (const k of sites()) { if (k.core || !st()['v3_' + k.id]) continue; if (Math.hypot(p.x - k.x, p.z - k.z) > 70) continue;
      out.push({ x: k.x + 0.5, y: k.y, z: k.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: propMesh(k) });
      const got = st()['loot_' + k.id] || {}; const bob = Math.sin(performance.now() / 600) * 0.05; for (const L of LOOT) if (!got[L.id]) out.push({ x: k.x + L.a * variant(k).mx + 0.5, y: k.y + L.y + bob, z: k.z + L.b + 0.5, yaw: performance.now() / 2000, scale: 1, hover: 0, skyMul: 1.25, isStatue: true, mesh: lootMesh(L.item) }); }
    return out; }
  /* v313 SETTLING A KEEP (Dude, 20 Dec: "you can ask some of the villagers to move in ... so they won't rebuild it" and then "that's why you gotta strike a deal with the villagers
     or something ... it shouldn't just be moving automatically"). A keep you have taken stands empty. Leave it empty for about an hour of play and his men walk back into the yard
     (the mast stays dead: it is only men, and you clear them out again). To hold it for good, strike a deal with the elder of a freed village: each village will send families to one
     keep, the nearest one going, for a price that is that village's own. Pay it and they move in: a fire in the yard, people about, and nobody comes back for it. */
  const DEALS = [{ need: { planks: 24, bread: 6 }, say: 'Twenty-four planks for bunks and shutters, and six loaves for the road. Families do not move on promises.' }, { need: { shards: 500 }, say: 'Five hundred shards. Carts, oxen, a season of seed. It costs to move four families.' },
    { need: { iron: 6, planks: 12 }, say: 'Six iron for hinges and bolts, twelve planks for doors. I will not send children to sleep behind a gate that does not shut.' }, { need: { berry: 20, bread: 4 }, say: 'Twenty berries and four loaves. They will not plant until spring, and they have to eat until then.' }];
  const SETTLERS = ['Hale', 'Wenna', 'Osk', 'Little Bram'], settled = (id) => !!st()['settled_' + id]; let spawnedS = {}, dealNag = 0;
  const dealFor = (v) => DEALS[(U.strHash('deal:' + v.id) >>> 0) % DEALS.length];
  const canPay = (need) => Object.keys(need).every(it => it === 'shards' ? G.shards >= need[it] : G.player.has(it, need[it]));
  function settleTalk(n, v) { if (!G || !onEarth() || !v) return false; const s = st(), open = sites().filter(k => !k.core && taken(k.id) && !settled(k.id) && s['v3_' + k.id]);
    let k = open.find(q => s['deal_' + q.id] === v.id);
    if (!k) { if (s['dealv_' + v.id]) return false; const free = open.filter(q => !s['deal_' + q.id]).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z)); k = free[0]; if (!k || Math.hypot(k.x - v.x, k.z - v.z) > 1200) return false;
      s['deal_' + k.id] = v.id; const D = dealFor(v); Dialogue.show(n.name, [`${k.name}. You took it, and it is standing empty. You know what happens to an empty keep: his men walk back in.`, 'I have families here with no land of their own. Good walls, a well, a kitchen that size. They would go.', D.say, 'Bring me that and they leave in the morning.']); return true; }
    const D = dealFor(v); if (!canPay(D.need)) { const now = performance.now(); if (now < dealNag) return false; dealNag = now + 90000; Dialogue.show(n.name, [`About ${k.name}. The families are packed. ${D.say}`]); return true; }
    for (const it of Object.keys(D.need)) { if (it === 'shards') G.shards -= D.need[it]; else G.player.take(it, D.need[it]); } s['settled_' + k.id] = true; s['dealv_' + v.id] = k.id; s['raid_' + k.id] = false; s['dress_' + k.id] = false; if (UI.renderHotbar) UI.renderHotbar(); UI.sfx('quest');
    Dialogue.show(n.name, ['That will do it. Done, and my hand on it.', `They will be through the gate of ${k.name} by tomorrow. Smoke from that chimney for the first time in years, and not his.`, 'Go and see them when you pass. They will want to know who to thank.'], () => UI.toast(`${k.name} is settled. Nobody is coming back for it now.`, 'good')); return true; }
  function settleDress(k) { const w = W(), v = variant(k), at = (a, y, b, bl) => w.setBlock(k.x + a, k.y + y, k.z + b, bl); at(-5, 1, -6, B.CAMPFIRE); at(-7, 1, -3, B.CART); at(-3, 1, -v.R + 2, B.FLOWERBOX); at(3, 1, -v.R + 2, B.FLOWERBOX); at(-4, 1, -1, B.PLANTER); at(4, 1, -1, B.PLANTER); at(-6, 1, -8, B.BARREL); G.meshPass(99); }
  function settlers(k) { const s = st(); if (!s['dress_' + k.id]) { s['dress_' + k.id] = true; try { settleDress(k); } catch (e) {} } if (spawnedS[k.id]) return; spawnedS[k.id] = true;
    [[-4, -4], [-6, -7], [2, -9], [-3, -6]].forEach(([a, b], j) => { try { const n = Village.makeNpc(940 + j, 'villager', k.x + a, k.z + b, SETTLERS[j], null, k.y + 1, 'keep:' + k.id, 'land', j === 3); n.tag = 'Settler'; n.onTalk = () => Dialogue.show(n.name, [[`We sleep in his barracks and eat at his table. I keep expecting somebody to shout at me.`, `The elder said you are the one who emptied ${k.name}. The well is sweet. Thank you.`], ['My mother says the mast is only iron now. I climbed some of it. Do not tell her.'], ['First thing we did was take his banners down. Second thing was light the kitchen.'], ['There is a room upstairs full of books. I am not allowed in it. I have been in it.']][j % 4]); Village.addLoose(n); } catch (e) {} }); }
  function raidTick(k, s, d2) { const fl = Combat.forHold(k.id).filter(f => f.floor === 9);
    if (d2 < 75 && !fl.length) { const lv = Math.min(7, (k.i || 0) + 1); /* v320 (Dude: yes to raids coming through the portals): they step out of the keep's own arch upstairs, which flares as they come, and you meet them on the stair */ const mx = variant(k).mx, ax = k.x - 5 * mx + 0.5, az = k.z + 2.6; for (const [kind, ox, oz] of [['guard', 0, -2], ['guard', 2, -1], ['archer', -2, -1], ['axeman', 1, -3], ['shield', -1, -3]]) Combat.spawn(kind, ax + ox * mx, k.y + 7, az + oz, k.id, lv).floor = 9; try { UI.sfx('zap'); Hazards.sparks(ax, k.y + 9, az, 40, [0.5, 0.9, 1.0]); } catch (e) {} UI.toast(`The dead arch in ${k.name} flares. His men are coming through it. Nobody was living here to keep it shut.`, 'bad'); }
    else if (fl.length && !fl.some(f => f.state !== 'down')) { s['raid_' + k.id] = false; s['takenAt_' + k.id] = s.clock || 0; Combat.clearHold(k.id); UI.toast(`${k.name} is yours again. It will not stay that way empty: a village elder might send families, for a price.`, 'good'); }
    else if (d2 > 150 && fl.length) Combat.clearHold(k.id); }
  function near(px, pz, r) { return sites().filter(k => Math.hypot(k.x - px, k.z - pz) <= r); }
  function keepFor() { return null; }
  const st = () => { if (!G.stats.keeps) G.stats.keeps = {}; return G.stats.keeps; };
  const taken = (id) => st()[id] === 'taken';
  function stamp(k) {
    const w = W(), set = (x, y, z, b) => w.setBlock(x, y, z, b); const y0 = k.y, X = k.x, Z = k.z;
    w.ensureAround(Math.floor(X / CH), Math.floor(Z / CH), 1, 99);
    if (k.core) { // a basalt island in the lava sea, walled in, under the Core's ceiling
      for (let dx = -13; dx <= 13; dx++) for (let dz = -13; dz <= 13; dz++) { const r = Math.max(Math.abs(dx), Math.abs(dz));
        for (let y = 1; y <= y0 - 1; y++) set(X + dx, y, Z + dz, r <= 11 ? B.BASALT : B.LAVA); set(X + dx, y0, Z + dz, r <= 11 ? B.BASALT : B.AIR); for (let y = y0 + 1; y <= 12; y++) set(X + dx, y, Z + dz, B.AIR); set(X + dx, 13, Z + dz, B.BASALT); }
      const F = B.FORTSTONE;
      for (let d = -8; d <= 8; d++) for (let y = y0 + 1; y <= 11; y++) { set(X + d, y, Z - 8, F); set(X + d, y, Z + 8, F); set(X - 8, y, Z + d, F); set(X + 8, y, Z + d, F); }
      for (let d = -1; d <= 1; d++) for (let y = y0 + 1; y <= y0 + 3; y++) set(X + d, y, Z - 8, B.AIR);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) set(X + i, y0 + 1, Z + 3 + j, F); set(X, y0 + 2, Z + 3, B.DARKTABLE);
      for (const [a, b] of [[-7, -4], [-7, 4], [7, -4], [7, 4]]) set(X + a, y0 + 4, Z + b, B.EMBERLIGHT);
      for (let z = Z - 7; z <= Z + 1; z++) set(X, y0, z, B.CORAL_R);
      // a basalt causeway out across the lava, toward the nearest island
      for (let d = 12; d <= 40; d++) for (let w2 = -1; w2 <= 1; w2++) { set(X + w2, y0, Z - d, B.BASALT); for (let y = 1; y < y0; y++) set(X + w2, y, Z - d, B.BASALT); for (let y = y0 + 1; y <= 9; y++) if (w.getBlock(X + w2, y, Z - d) !== B.AIR) set(X + w2, y, Z - d, B.AIR); }
      G.meshPass(99); return;
    }
    for (let dx = -11; dx <= 11; dx++) for (let dz = -11; dz <= 11; dz++) {
      for (let y = y0 - 4; y < y0; y++) if (!isSolid(w.getBlock(X + dx, y, Z + dz))) set(X + dx, y, Z + dz, B.STONE);
      const edge = Math.max(Math.abs(dx), Math.abs(dz)); set(X + dx, y0, Z + dz, edge <= 8 ? B.BASALT : B.GRAVEL);
      for (let y = y0 + 1; y <= y0 + 14; y++) if (w.getBlock(X + dx, y, Z + dz) !== B.AIR) set(X + dx, y, Z + dz, B.AIR);
    }
    const F = B.FORTSTONE;
    for (let d = -8; d <= 8; d++) for (let y = y0 + 1; y <= y0 + 6; y++) { set(X + d, y, Z - 8, F); set(X + d, y, Z + 8, F); set(X - 8, y, Z + d, F); set(X + 8, y, Z + d, F); }
    for (let d = -8; d <= 8; d += 2) { set(X + d, y0 + 7, Z - 8, F); set(X + d, y0 + 7, Z + 8, F); set(X - 8, y0 + 7, Z + d, F); set(X + 8, y0 + 7, Z + d, F); } // battlements
    for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let y = y0 + 1; y <= y0 + 9; y++) set(X + a + i, y, Z + b + j, F); set(X + a, y0 + 10, Z + b, B.VOID); set(X + a, y0 + 11, Z + b, B.TORCH); }
    for (let d = -1; d <= 1; d++) for (let y = y0 + 1; y <= y0 + 3; y++) set(X + d, y, Z - 8, B.AIR); // the gate, open: he wants you to come in
    for (const [a, b] of [[-7, -4], [-7, 4], [7, -4], [7, 4], [-4, 7], [4, 7]]) set(X + a, y0 + 4, Z + b, B.TORCH);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) set(X + i, y0 + 1, Z + 3 + j, F); // the dais
    set(X, y0 + 2, Z + 3, B.DARKTABLE);
    for (let d = -7; d <= 7; d++) set(X, y0, Z - 8 + 1 + (d + 7) % 1, B.BASALT);
    for (let z = Z - 7; z <= Z + 1; z++) set(X, y0, z, B.CORAL_R); // a red carpet up to the dais
    G.meshPass(99);
  }
  // The Hold dressed as a stronghold: a twin-towered gatehouse with a raised portcullis, tall corner towers under dark spires, a wall-walk,
  // ember-lit slots, banners, a keep rising behind the dais, stakes round the outside. Nothing is put on the courtyard floor: the fight
  // needs it, and the back corner at +5, +5 stays clear for a cell. `cap` is the highest block it may use (the Core has a ceiling).
  function dress(k) {
    const w = W(), y0 = k.y, X = k.x, Z = k.z, F = B.FORTSTONE, D = B.BASALT, cap = k.core ? 12 : y0 + 30;
    const set = (x, y, z, b) => { if (y <= cap) w.setBlock(x, y, z, b); };
    const wallTop = k.core ? 11 : y0 + 6;
    // the walls: a footing of basalt, ember slots at head height, a walk behind the parapet
    for (let d = -8; d <= 8; d++) for (const [x, z, ox, oz] of [[X + d, Z - 8, 0, 1], [X + d, Z + 8, 0, -1], [X - 8, Z + d, 1, 0], [X + 8, Z + d, -1, 0]]) {
      if (Math.abs(d) <= 1 && z === Z - 8) continue; // the gate
      set(x, y0 + 1, z, D); if (Math.abs(d) < 7 && Math.abs(d) % 3 === 0 && !(z === Z - 8 && Math.abs(d) < 5)) set(x, y0 + 4, z, B.EMBERLIGHT);
      if (!k.core && Math.abs(d) <= 6) set(x + ox, y0 + 5, z + oz, D);
    }
    // corner towers: taller, a ring of battlements, a slate spire with a void light, a banner on the two outer faces
    for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { const top = k.core ? 11 : y0 + 11;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { for (let y = y0 + 1; y <= top; y++) set(X + a + i, y, Z + b + j, y === y0 + 1 ? D : F); if (!k.core) { if (i || j) { if ((i + j) % 2 !== 0) set(X + a + i, top + 1, Z + b + j, F); } } }
      if (!k.core) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) set(X + a + i, top + 2, Z + b + j, B.SLATE); set(X + a, top + 3, Z + b, B.SLATE); set(X + a, top + 4, Z + b, B.VOID); set(X + a, top + 1, Z + b, F); }
      set(X + a, top - 2, Z + b + Math.sign(b), B.EMBERLIGHT); set(X + a + Math.sign(a), top - 2, Z + b, B.EMBERLIGHT);
      set(X + a, y0 + 6, Z + b + Math.sign(b) * 2, B.BANNER); set(X + a + Math.sign(a) * 2, y0 + 6, Z + b, B.BANNER);
    }
    // the gatehouse: two turrets standing out from the wall either side of the gate, a block of stone bridging them, the portcullis drawn up into it
    const gt = k.core ? 11 : y0 + 9;
    for (const sx of [-1, 1]) { for (let i = 2; i <= 3; i++) for (let j = -10; j <= -8; j++) for (let y = y0 + 1; y <= gt; y++) set(X + sx * i, y, Z + j, y === y0 + 1 ? D : F);
      if (!k.core) { set(X + sx * 2, gt + 1, Z - 10, F); set(X + sx * 3, gt + 1, Z - 8, F); set(X + sx * 3, gt + 1, Z - 10, F); set(X + sx * 2, gt + 1, Z - 8, F); set(X + sx * 2, gt + 2, Z - 9, B.VOID); }
      set(X + sx * 3, y0 + 4, Z - 11, B.EMBERLIGHT); set(X + sx * 2, y0 + 5, Z - 11, B.BANNER); set(X + sx * 4, y0 + 3, Z - 11, B.TORCH); }
    for (let d = -1; d <= 1; d++) { for (let j = -10; j <= -8; j++) { for (let y = y0 + 1; y <= y0 + 3; y++) if (w.getBlock(X + d, y, Z + j) !== B.AIR) set(X + d, y, Z + j, B.AIR); for (let y = y0 + 5; y <= Math.min(gt - 1, y0 + 7); y++) set(X + d, y, Z + j, F); set(X + d, y0, Z + j, D); }
      set(X + d, y0 + 4, Z - 9, B.IRONWALL); set(X + d, y0 + 4, Z - 10, F); set(X + d, y0 + 4, Z - 8, F); }
    if (!k.core) for (let d = -1; d <= 1; d += 2) set(X + d, y0 + 8, Z - 10, F);
    set(X, y0 + 6, Z - 10, B.EMBERLIGHT);
    // the keep: a dark tower against the back wall behind the dais, an ember-lit door niche, banners down its face, a spire
    const kt = k.core ? 11 : y0 + 14;
    for (let a = -2; a <= 2; a++) for (let b = 5; b <= 7; b++) for (let y = y0 + 1; y <= kt; y++) set(X + a, y, Z + b, y === y0 + 1 ? D : F);
    for (let y = y0 + 1; y <= y0 + 3; y++) set(X, y, Z + 5, y === y0 + 3 ? B.EMBER : B.BASALT); // the door, shut
    for (const a of [-2, 2]) { set(X + a, y0 + 5, Z + 4, B.BANNER); if (!k.core) set(X + a, y0 + 10, Z + 5, B.EMBERLIGHT); }
    set(X, y0 + 6, Z + 5, B.EMBERLIGHT); set(X - 1, y0 + 4, Z + 4, B.TORCH); set(X + 1, y0 + 4, Z + 4, B.TORCH);
    if (!k.core) { for (let a = -3; a <= 3; a++) for (let b = 4; b <= 8; b++) if (Math.abs(a) === 3 || b === 4 || b === 8) { if ((a + b) % 2 === 0) set(X + a, kt + 1, Z + b, F); set(X + a, kt, Z + b, F); } // the keep's head stands out over its walls, battlemented
      for (let r = 2; r >= 0; r--) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) set(X + a, kt + 1 + (2 - r), Z + 6 + b, B.SLATE);
      set(X, kt + 4, Z + 6, B.VOID);
      // sharpened stakes round the outside, open before the gate; a basalt road up to it
      for (let d = -10; d <= 10; d++) for (const [x, z] of [[X + d, Z - 10], [X + d, Z + 10], [X - 10, Z + d], [X + 10, Z + d]]) { if (z === Z - 10 && Math.abs(d) <= 5) continue; if ((d + 40) % 2 === 0 && w.getBlock(x, y0 + 1, z) === B.AIR) set(x, y0 + 1, z, B.PALISADE); }
      for (let j = -13; j <= -11; j++) for (let d = -1; d <= 1; d++) if (isSolid(w.getBlock(X + d, y0, Z + j))) set(X + d, y0, Z + j, D);
    }
    G.meshPass(99);
  }
  /* The keep is a tower you climb. Behind its door: the hall with the Dark Fusion Table, then the gallery, then the guardroom, then the roof where the
     warlord waits. Each floor is held by its own men and the way up stays barred until they are down: the door for the courtyard, an iron hatch over each ladder after that. */
  const LADS = [[3, 7], [-3, 7], [3, 2]]; // where the ladder from floor n+1 to the one above stands (offsets from the hold's middle)
  function tower(k) {
    const w = W(), y0 = k.y, X = k.x, Z = k.z, F = B.FORTSTONE, D = B.BASALT, set = (x, y, z, b) => w.setBlock(x, y, z, b); const g = (st()['gate_' + k.id] || 0), open = taken(k.id) ? 4 : g;
    w.ensureAround(Math.floor(X / CH), Math.floor(Z / CH), 1, 99);
    for (let a = -4; a <= 4; a++) for (let b = 1; b <= 8; b++) for (let y = y0 + 1; y <= y0 + 26; y++) set(X + a, y, Z + b, B.AIR); // the old keep, the old dais
    for (let a = -3; a <= 3; a++) for (let b = 4; b <= 8; b++) for (let y = y0 + 15; y <= y0 + 26; y++) if (w.getBlock(X + a, y, Z + b) !== B.AIR) set(X + a, y, Z + b, B.AIR);
    for (let a = -4; a <= 4; a++) for (let b = 1; b <= 8; b++) { const wall = Math.abs(a) === 4 || b === 1 || b === 8; set(X + a, y0, Z + b, D);
      for (let y = y0 + 1; y <= y0 + 16; y++) { const slab = (y - y0) % 5 === 0; if (wall || slab) set(X + a, y, Z + b, (y === y0 + 1 || slab) && wall ? D : F); }
      if (wall && ((a + b) % 2 === 0 || (Math.abs(a) === 4 && (b === 1 || b === 8)))) set(X + a, y0 + 17, Z + b, F); }
    for (let n = 0; n < 3; n++) { const fy = y0 + 1 + n * 5; // light and windows on every floor
      for (const [a, b] of [[-4, 3], [-4, 6], [4, 3], [4, 6], [-2, 8], [2, 8]]) set(X + a, fy + 2, Z + b, B.EMBERLIGHT);
      for (const a of [-2, 2]) set(X + a, fy + 2, Z + 1, B.EMBERLIGHT); if (n > 0) set(X, fy + 2, Z + 1, B.EMBERLIGHT);
      for (const a2 of [-3, 3]) set(X + a2, fy, Z + 4, B.TORCH); /* and real fire to see by */
      const [la, lb] = LADS[n]; for (let y = fy; y <= fy + 3; y++) set(X + la, y, Z + lb, B.LADDER); set(X + la, fy + 4, Z + lb, open > n + 1 ? B.LADDER : B.IRONWALL); }
    for (let y = y0 + 1; y <= y0 + 3; y++) set(X, y, Z + 1, open > 0 ? B.AIR : B.IRONWALL); // the door
    for (const a of [-2, 2]) { set(X + a, y0 + 9, Z, B.BANNER); set(X + a, y0 + 14, Z, B.BANNER); } set(X - 1, y0 + 4, Z, B.TORCH); set(X + 1, y0 + 4, Z, B.TORCH);
    // the hall: the dais and the table at the back, a carpet to it
    for (let i = -1; i <= 1; i++) for (let j = 5; j <= 7; j++) set(X + i, y0 + 1, Z + j, F); set(X, y0 + 2, Z + 6, B.DARKTABLE); for (let b = 1; b <= 4; b++) set(X, y0, Z + b, B.CORAL_R);
    // the gallery: pillars to fight round
    for (const [a, b] of [[-1, 4], [1, 4], [-1, 6], [1, 6]]) for (let y = y0 + 6; y <= y0 + 9; y++) set(X + a, y, Z + b, y === y0 + 6 ? D : F);
    // the guardroom: a carpet down the middle, banners on the back wall
    for (let b = 2; b <= 7; b++) set(X, y0 + 10, Z + b, B.CORAL_R); for (const a of [-2, 0, 2]) set(X + a, y0 + 13, Z + 7, B.BANNER);
    // the roof: a plinth for the shard, fire at the corners
    set(X, y0 + 16, Z + 7, F); set(X, y0 + 17, Z + 7, B.VOID); for (const [a, b] of [[-3, 2], [3, 7], [-3, 7]]) set(X + a, y0 + 16, Z + b, B.TORCH);
    G.meshPass(99);
  }
  const FLOOR_NAMES = ['The courtyard is clear. The keep\'s door grinds open.', 'The hall is clear. The hatch over the ladder slides back.', 'The gallery is clear. The way up to the guardroom is open.', 'The guardroom is clear. Only the roof is left, and the warlord is on it.'];
  function openGate(k, n) {
    const w = W(), y0 = k.y, X = k.x, Z = k.z; st()['gate_' + k.id] = n + 1;
    if (n === 0) for (let y = y0 + 1; y <= y0 + 3; y++) w.setBlock(X, y, Z + 1, B.AIR); else { const [la, lb] = LADS[n - 1]; w.setBlock(X + la, y0 + (n - 1) * 5 + 5, Z + lb, B.LADDER); }
    G.meshPass(99); UI.sfx('quest'); UI.toast(FLOOR_NAMES[n], 'good');
  }
  function warlordSpecies(k) {
    const pool = KIN.dex('earth').filter(sp => !sp.fusion && sp.home && (sp.rarity || 0) >= 2 && (sp.rarity || 0) <= 3 && KIN.dominant(sp.elem, 1)[0] === 'Void');
    const any = pool.length ? pool : KIN.dex('earth').filter(sp => !sp.fusion && sp.home && (sp.rarity || 0) === 2);
    return any[Math.floor(U.hash3(k.x, 94, k.z, 0xD4) * any.length)];
  }
  const bosses = {};
  function update(dt, p) {
    if (!onEarth()) return; tick += dt; if (tick < 0.5) return; { const s0 = st(); s0.clock = (s0.clock || 0) + tick; for (const k of sites()) { if (k.core || !taken(k.id) || settled(k.id) || s0['raid_' + k.id]) continue; if (s0['takenAt_' + k.id] == null) s0['takenAt_' + k.id] = s0.clock; if (s0.clock - s0['takenAt_' + k.id] > 3600 && Math.hypot(k.x - p.x, k.z - p.z) > 120) s0['raid_' + k.id] = true; } } tick = 0;
    for (const k of near(p.x, p.z, 130)) {
      if (k.core && p.y > CORE_TOP + 8) continue; // the Core hold only wakes when you are down there
      const s = st();
      if (k.core) { const dc = Math.hypot(k.x - p.x, k.z - p.z); if (!s['v3_' + k.id] && dc < 110) { s['v3_' + k.id] = s['stamped_' + k.id] = s['dressed_' + k.id] = true; Combat.clearHold(k.id); try { buildPlant(k); } catch (e) { console.warn('plant:', e.message); } }
        if (s['v3_' + k.id]) { if (taken(k.id)) continue; if (dc < 75 && !Combat.forHold(k.id).length) muster(k); if (dc > 150 && Combat.forHold(k.id).length) Combat.clearHold(k.id); if (!s['seen_' + k.id] && dc < 50) { s['seen_' + k.id] = true; UI.toast('An island on the lava with walls on it, and pipes running out of the rock. This is what has been drinking the heat.', 'bad'); } continue; } }
      if (!k.core && !s['v3_' + k.id] && Math.hypot(k.x - p.x, k.z - p.z) < 110) { s['v3_' + k.id] = s['v2_' + k.id] = s['stamped_' + k.id] = s['dressed_' + k.id] = s['tower_' + k.id] = s['steps_' + k.id] = true; if (!taken(k.id)) s['gate_' + k.id] = 0; Combat.clearHold(k.id); try { build2(k); W().ensureAround(Math.floor(k.x / CH), Math.floor((k.z - 40) / CH), 2, 99); steps(k, variant(k).R + 3); gates2(k); G.meshPass(99); } catch (e) { console.warn('keep v2:', e.message); } }
      if (s['v3_' + k.id]) { const d2 = Math.hypot(k.x - p.x, k.z - p.z); lootTick(k, p);
        if (taken(k.id)) { if (settled(k.id)) { if (d2 < 80) settlers(k); } else if (s['raid_' + k.id]) raidTick(k, s, d2); if (d2 < 80 && !s['raid_' + k.id]) warriors(k); continue; }
        if (d2 < 75 && !Combat.forHold(k.id).length) muster2(k);
        if (d2 > 150 && Combat.forHold(k.id).length) Combat.clearHold(k.id);
        if (d2 < 60) { const gN = s['gate_' + k.id] || 0, fl = Combat.forHold(k.id);
          if (gN < 3 && fl.some(f => f.floor === gN) && !fl.some(f => f.floor === gN && f.state !== 'down')) { const heart = gN !== 2 || (typeof Masts === 'undefined' || !Masts.heartFor || Masts.heartFor(k.id)); if (heart) { s['gate_' + k.id] = gN + 1; gates2(k); UI.sfx('quest'); UI.toast(FLOOR2[gN], 'good'); if (gN + 1 === 3) warlord2(k); } else if (!s['hearthint_' + k.id]) { s['hearthint_' + k.id] = true; UI.toast('The floor is clear, but the hatch to the roof will not budge while the heart still hums. Smash the cells.', 'bad'); } }
          if (gN >= 3 && !fl.some(f => f.floor === 3)) warlord2(k);
          if (gN >= 3 && fl.some(f => f.floor === 3) && !fl.some(f => f.floor === 3 && f.state !== 'down')) { s['gate_' + k.id] = 4; gates2(k); onBattle(k.id, 'won'); } }
        continue; }
      if (!s['stamped_' + k.id] && Math.hypot(k.x - p.x, k.z - p.z) < 110) { s['stamped_' + k.id] = true; stamp(k); }
      if (s['stamped_' + k.id] && !s['dressed_' + k.id] && Math.hypot(k.x - p.x, k.z - p.z) < 110) { s['dressed_' + k.id] = true; W().ensureAround(Math.floor(k.x / CH), Math.floor(k.z / CH), 1, 99); dress(k); } /* old worlds get the stronghold look once */
      if (!k.core && s['dressed_' + k.id] && !s['steps_' + k.id] && Math.hypot(k.x - p.x, k.z - p.z) < 110) { s['steps_' + k.id] = true; try { W().ensureAround(Math.floor(k.x / CH), Math.floor((k.z - 30) / CH), 2, 99); steps(k); G.meshPass(99); } catch (e) { console.warn('keep steps off:', e.message); } }
      const d = Math.hypot(k.x - p.x, k.z - p.z);
      if (!k.core && s['dressed_' + k.id] && !s['tower_' + k.id] && d < 110) { s['tower_' + k.id] = true; tower(k); }
      const tw = !k.core && s['tower_' + k.id];
      if (tw && !taken(k.id) && d < 60) { const gN = s['gate_' + k.id] || 0, fl = Combat.forHold(k.id); if (gN < 4 && fl.some(f => f.floor === gN) && !fl.some(f => f.floor === gN && f.state !== 'down')) openGate(k, gN); } /* a floor opens when its own men are down: men who are there, and down */
      if (s['stamped_' + k.id] && d < 80 && taken(k.id)) warriors(k);
      if (!taken(k.id) && s['stamped_' + k.id] && d < 70 && !Combat.forHold(k.id).length) muster(k);
      if (!taken(k.id) && d > 150 && Combat.forHold(k.id).length) Combat.clearHold(k.id);
      if (!taken(k.id) && d < 50 && (Combat.standingIn(k.id) > 0 || (tw && (s['gate_' + k.id] || 0) < 4))) continue; // his warriors first; the warlord waits (on the roof of the keep, where there is one)
      if (!taken(k.id) && d < 50) {
        const b = bosses[k.id];
        if (!b || !Wild.list.includes(b)) {
          const sp = warlordSpecies(k); if (!sp) continue;
          const zl = Wild.zoneLevel(k.x, k.y + 1, k.z, { layer: 'Surface' }, G.trainerLevel || 1);
          const nT = sites().filter(h => taken(h.id)).length, lv = Math.min(72, 56 + nT * 4); /* the holds come after the cities on the ladder: 56 for the first you take, then 60, 64, 68, 72 */
          const e = tw ? Wild.makeEntity(sp, lv, k.x + 0.5, k.y + 16, k.z + 4.5, { senseR: 6 }) : Wild.makeEntity(sp, lv, k.x + 0.5, k.y + 1, k.z - 1 + 0.5, { senseR: 6 }); e.keepBoss = k.id; e.kin.sigId = 'x_warlord'; /* the warlord's Kin is an ordinary one: the attack is his, so it sits on this Kin and not on its kind */ e.elite = true; e.speed = 0; e.patrol = tw ? { ax: k.x - 1.5, az: k.z + 4.5, bx: k.x + 2.5, bz: k.z + 4.5, period: 10, phase: 0 } : { ax: k.x - 3.5, az: k.z - 1.5, bx: k.x + 4.5, bz: k.z - 1.5, period: 10, phase: 0 };
          Wild.list.push(e); bosses[k.id] = e; if (!tw && Combat.forHold(k.id).length) UI.toast('His warriors are down. The warlord comes off the dais with his Kin.', 'bad');
          if (!s['seen_' + k.id]) { s['seen_' + k.id] = true; UI.toast(`${k.name}: one of the Kinmaster's keeps. His warlord holds the Dark Fusion Table inside.`, 'bad'); }
        }
      }
    }
  }
  function onBattle(id, result) {
    if (result !== 'won' && result !== 'caught') return; st()[id] = 'taken'; st()['takenAt_' + id] = st().clock || 0; delete bosses[id]; Combat.clearHold(id);
    const after = []; if (id !== 'holdcore' && !st().emptyTold) { st().emptyTold = true; after.push(() => G.explain('An empty keep', 'It is yours, and it is empty. Leave it that way for long and his men will walk back into the yard. The elder of a freed village might send families to live in it, if you can meet the price. A keep with people in it is never taken back.')); } const k = sites().find(x => x.id === id); UI.sfx('quest');
    const n = sites().filter(x => taken(x.id)).length; G.stats.crystal = n; const NEED = sites().length;
    UI.toast(`${k ? k.name : 'The hold'} is yours. The spell on its warriors breaks, the clouds over it thin, and a shard of the Binding Crystal is left on the dais (${n} of ${NEED}).`, 'good');
    if (n >= NEED) after.push(() => G.explain('The Binding Crystal', 'Every shard. The crystal the Kinmaster used to bind his warriors is whole again in your hands, and it pulls toward him. Take it to the throne room at Thornhold. Sable will know what to do.'));
    { const surf = sites().filter(x => !x.core); if (surf.every(x => taken(x.id)) && !G.player.has('deepchart')) { G.player.add('deepchart', 1); after.push(() => G.explain('The Deep Chart', 'The last surface hold falls, and its freed captain presses a rolled chart into your hands. "He kept this locked up. It is the way down." It shows where to dig to the twelfth Hold, on the lava in the Core, and an older mark beyond it: the Heart, where something enormous sleeps on a bed of Starmetal. Dig anywhere else and you take your chances.')); } }
    G.addTrainerXp(120); G.shards += 400;
    /* the film: the grey lifts off the hold while the view turns round it, then whatever there is to be told comes after */
    { const P = G.player, kx = k ? k.x : P.x, kz = k ? k.z : P.z, a0 = Math.atan2(P.x - kx, P.z - kz); setTimeout(() => { const run = () => { let d = 0; for (const fn of after) setTimeout(fn, 300 + 1400 * d++); }; if (!Cine.play([{ orbit: { x: kx, y: P.y, z: kz, r: [14, 26], h: [5, 15], a: [a0 + 0.4, a0 - 0.7], ly: 3 }, secs: 7, glow: 'gold', mood: 'free', title: `${k ? k.name : 'The hold'} has fallen`, sfx: 'quest' }, { flash: ['The spell on its warriors breaks.', 'One by one they look at their own hands.', `A shard of the Binding Crystal lies on the dais. ${n} of ${NEED}.`], mood: 'memory' }], run)) run(); }, 900); }
    if (!G.stats.keepTold) { G.stats.keepTold = true; after.push(() => G.explain('A hold taken', 'There are twelve Holds, the Kinmaster\'s fortresses: eleven spread out from home, and one deep in the Core, out on the lava. In each, a shard of the Binding Crystal told his men what to do, and the mast in the yard saw to it that no Kin for a long walk round could hear anybody else. Those are the two halves of what he has built. Each hold you take frees its warriors, clears the grey sky over it, opens its Dark Fusion Table (the only tables that take Void), and leaves the shard with you. With all twelve, the crystal is whole, and it will lead you to him.')); }
  }
  // the gloom: grey sky and dim light around every hold you have not taken, fading out over a wide ring
  function gloom(px, pz) {
    if (!onEarth() || G.stats.lightReturned) return 0; let g = typeof Citadel !== 'undefined' ? Citadel.gloom(px, pz) : 0;
    const f = (Campaign.sites() || {}).fort; if (f && !Campaign.C().kinmaster) { const d = Math.hypot(f.x + 40 - px, f.z - pz); if (d < 220) g = 1 - U.clamp((d - 90) / 130, 0, 1); }
    for (const k of sites()) { if (taken(k.id) || k.core) continue; const d = Math.hypot(k.x - px, k.z - pz); if (d < 190) g = Math.max(g, 1 - U.clamp((d - 70) / 120, 0, 1)); }
    return g;
  }
  const WARRIOR_COLS = [{ body: '#3a3448', belly: '#c9b48a', accent: '#7a2aa8', eye: '#c04cff' }, { body: '#2e2a3a', belly: '#a8835a', accent: '#5a2a8a', eye: '#c04cff' }, { body: '#40384a', belly: '#e0b08a', accent: '#8a3ab8', eye: '#c04cff' }];
  function warriors(k) {
    for (let j = 0; j < 3; j++) { const id = 'sb_' + k.id + '_' + j; if (Campaign.hasPerson(id)) continue;
      const pos = st()['v3_' + k.id] ? [[-5, -4], [3, -4], [-4, -12]][j] : [[-5, 2], [5, 2], [-4, -4]][j]; const cols = Object.assign({}, WARRIOR_COLS[j]); if (taken(k.id)) cols.eye = '#ffe08a';
      const n = Campaign.spawnPerson(id, ['Bound Guard', 'Bound Archer', 'Bound Captain'][j], 'spellbound', k.x + pos[0], k.z + pos[1], cols, ['warrior']); n.holdId = k.id; n.yaw = Math.PI;
      { const kind = ['guard', 'archer', 'captain'][j], m = Combat.warriorModel(kind, true); n.model = m; n.mesh = R.entityMesh('freed3:' + kind, (mb) => KIN.buildMesh(mb, m)); } /* the same soldiers, with their own eyes back */ }
  }
  function muster(k) {
    const i = k.i || 0; const lv = Math.min(7, i); const s = st(); s['must_' + k.id] = true;
    if (k.core || !s['tower_' + k.id]) { // the Core's hold has no tower: everyone is in the yard
      const plan = [['guard', -3, -5], ['guard', 3, -5], ['shield', 0, -3], ['archer', -6, 5], ['archer', 6, 5], ['axeman', -4, 0], ['brute', 4, 0], ['captain', 0, 1]];
      const n = Math.min(plan.length, 4 + Math.floor(i * 0.6)); for (const [kind, ox, oz] of plan.slice(0, n - 1).concat([plan[7]])) Combat.spawn(kind, k.x + ox + 0.5, k.y + 1, k.z + oz + 0.5, k.id, lv).floor = 0; }
    else { const gN = s['gate_' + k.id] || 0; // floor by floor, and a floor you have cleared stays cleared
      const FL = [
        [[['guard', -3, -5], ['guard', 3, -5], ['shield', 0, -3], ['archer', -6, 5], ['archer', 6, 5], ['axeman', -5, -1], ['lancer', 5, -1]], Math.min(7, 3 + Math.floor(i * 0.5)), 1],
        [[['axeman', -2, 3], ['brute', 0, 4], ['axeman', 2, 3], ['shield', 0, 3]], 1 + Math.min(3, Math.ceil(i / 2)), 1],
        [[['archer', -3, 2], ['archer', 2, 2], ['hexer', 0, 3], ['lancer', -3, 5], ['hexer', 3, 5]], 2 + Math.min(3, Math.floor(i / 2)), 6],
        [[['captain', 0, 4], ['shield', -2, 3], ['shield', 2, 3], ['lancer', 0, 6], ['brute', -2, 6]], 1 + Math.min(4, Math.floor((i + 1) / 2)), 11]];
      FL.forEach(([plan, n, dy], fl) => { if (fl < gN) return; for (const [kind, ox, oz] of plan.slice(0, n)) Combat.spawn(kind, k.x + ox + 0.5, k.y + dy, k.z + oz + 0.5, k.id, lv).floor = fl; }); }
    if (!G.stats.holdFightTold) { G.stats.holdFightTold = true; G.explain('His warriors', 'Inside a hold you fight on foot. Hold a sword or an axe and tap to swing: a sword hits one, an axe cleaves everything in its arc. With a shield in your bag, hold to block; raise it just as a blow lands to parry and stagger them. Your bow works too, and every arrow type has its trick. Catch one from behind and the first hit counts double. A keep has floors: clear the yard and its door opens, clear a floor and the hatch over the ladder opens, and the warlord is on the roof. No wild Kin come inside these walls. Put them all on their knees and the warlord comes down from the dais with his Kin.'); }
  }
  function inHold(p) { return near(p.x, p.z, 21).some(k => !taken(k.id) && Math.abs(p.y - k.y) < 12); }
  function talkWarrior(n, say) {
    const freed = taken(n.holdId); const k = sites().find(x => x.id === n.holdId) || {};
    // every one of them says something of his own: picked by who he is, and moving on each time you talk to him
    const h = [...String(n.id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7); n.said = (n.said == null ? h : n.said + 1);
    const DAZED = [
      ['...', 'The crystal... it hums... we hold the gate... we hold the gate...', 'His eyes are glazed and violet. He does not see you at all.'],
      ['Stand back. Nobody passes. Nobody passes.', 'He says it to the air above your head, over and over.'],
      ['I had a farm once. Barley. Or was it...', 'The violet comes back into his eyes. ...No. There is only the hold.'],
      ['The master sees through us. The master sees you now.', 'He smiles without meaning it, and does not move.'],
      ['Cold. So cold in here. Why do I not feel it?', 'He looks at his own hands as if they belonged to someone else.'],
      ['Mind the prisoner. Mind the prisoner. Nobody talks to the prisoner.', 'His eyes slide past you toward the back of the courtyard.'],
      ['We keep the light out. That is the work. Keep the light out.', 'A faint hum comes off him, like a struck bell.'],
      ['Turn round, traveller. While you still choose where you walk.', 'For a moment he almost sounds like himself. Then it is gone.'],
      ['My daughter... she would be grown by now...', 'He blinks hard. The glaze settles back over his eyes.'],
      ['Break the shard on the dais and we are free. Break it. Break it.', 'He whispers it, and then stands straight again as if he never spoke.']];
    if (!freed) return say(DAZED[n.said % DAZED.length]);
    const c = Campaign.C(); const key = 'thanked_' + n.id; const first = !c[key]; c[key] = true;
    if (first) { G.shards += 150; UI.toast('+150 Shards.', 'good'); return say([`I can see. I can SEE. How long was I standing here?`, `He put a shard of that cursed crystal over ${k.name} and we were his. You broke it. Take this, it is all I have on me.`, 'There are other holds. Others like us. Free them.']); }
    if (n.id.endsWith('_2') && !(G.stats.holdDeeds || {})[n.holdId]) return say([`${k.name} is ours again because of you.`, 'The courtyard inside these walls, it should belong to someone who will not let him back in. Eight thousand shards and it is yours to build in. The walls stay as they are: nothing scratches that stone.'], () => { if (G.shards < 8000) { UI.toast('A courtyard deed is 8,000 shards.', 'bad'); return; } G.shards -= 8000; (G.stats.holdDeeds || (G.stats.holdDeeds = {}))[n.holdId] = true; UI.sfx('quest'); UI.toast(`The courtyard of ${k.name} is yours to build in.`, 'good'); });
    return say([`${k.name} is ours again because of you.`, (G.stats.crystal || 0) >= sites().length ? 'The crystal is whole? Then go. End him.' : `${G.stats.crystal || 0} shards of ${sites().length}. Keep going.`]);
  }
  // the end: the whole crystal drags him back to his throne, and he fights with everything he has
  function finalReady() { return sites().length > 0 && (G.stats.crystal || 0) >= sites().length && !G.stats.lightReturned; }
  function onFinal(result) {
    if (result !== 'won' && result !== 'caught') return;
    G.stats.lightReturned = true; Campaign.C().finalDone = true;
    const f = document.getElementById('flash'); f.style.transition = 'opacity 2.5s'; f.style.opacity = 1; setTimeout(() => { f.style.opacity = 0; setTimeout(() => { f.style.transition = ''; }, 2600); }, 900);
    UI.sfx('quest'); G.shards += 5000; G.addTrainerXp(3000);
    if (typeof Weather !== 'undefined') { Weather.state.kind = 'clear'; Weather.state.target = 0; Weather.state.next = 900; }
    setTimeout(() => { const P = G.player, done = () => G.explain('The light comes back', 'With Vexmaw down, the Binding Crystal shatters into light. It sweeps out across the whole kingdom, and every grey sky over every hold burns away. Every bound warrior is free. Earth is free. He is not: he is on his way to the Moon. And somebody is knocking on glass, behind the throne. (+5000 shards)'); if (!Cine.play([{ orbit: { x: P.x, y: P.y, z: P.z, r: [8, 30], h: [4, 26], a: [P.yaw, P.yaw + 1.6], ly: 2 }, secs: 9, glow: 'gold', mood: 'free', title: 'The light comes back', sfx: 'quest' }, { flash: ['The Binding Crystal shatters into light.', 'Every grey sky over every hold burns away.', 'Every bound warrior is free. Earth is free.', 'He is not. He is on his way to the Moon.'], mood: 'memory' }], done)) done(); }, 1800);
  }
  // is the dark table at this spot one you have earned?
  function tableOpen(x, z) {
    for (const k of near(x, z, 24)) if (Math.hypot(k.x - x, k.z - z) < 17) return taken(k.id) && !st()['raid_' + k.id];
    const f = (Campaign.sites() || {}).fort; if (f && Math.hypot(f.x + 72 - x, f.z - z) < 40) return !!Campaign.C().kinmaster;
    return true;
  }
  function mapMarks() { if (!onEarth()) return []; const p = G.player; return Citadel.mapMarks().concat(sites().filter(k => st()['seen_' + k.id] || taken(k.id) || (k.core && G.player.has('deepchart'))).map(k => ({ x: k.x, z: k.z, t: taken(k.id) ? '♜' : '☠', name: k.name + (k.core ? ' (deep in the Core)' : '') + (taken(k.id) ? ' (yours)' : '') }))); }
  /* the level of the warlord in an untaken hold near here, so the wild Kin round it can be his: somewhere to train for him */
  const levelNear = (x, z) => { if (!onEarth()) return 0; const S = sites(), nT = S.filter(h => taken(h.id)).length; for (const h of S) if (!h.core && !taken(h.id) && Math.hypot(h.x - x, h.z - z) < 130) return Math.min(72, 56 + nT * 4); return 0; };
  return { settleTalk, isSettled: (id) => settled(id), entities: entities2, variant, KW, levelNear, gates: (id) => st()['gate_' + id] || 0, isTaken: (id) => taken(id), inHold, init, update, onBattle, tableOpen, near, mapMarks, keepFor, sites, gloom, talkWarrior, finalReady, onFinal, COUNT };
})();
