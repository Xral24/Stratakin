'use strict';
// The Indians: a warrior people of the swamps and deserts, far from your camp. Their camps hold a chief's hoard and a Duststrider,
// the fastest mount there is. They cannot be fought: by day they chase you off with spears; by night most of them sleep, and a quiet
// visitor can take what they like. Only the Tyrannorex scares them away: while you are in its saddle and about 17 seconds after you step down.
const Camps = (() => {
  let G = null, world = null;
  const NC = 64, CELL = WORLD_W / 64;
  const camps = new Map(); let active = null;
  const wd = (d) => U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2;
  const dist2d = (ax, az, bx, bz) => Math.hypot(wd(ax - bx), wd(az - bz));
  const NAMES = ['the Red Hand', 'the Ashen', 'the Thornfolk', 'the Marsh Clan', 'the Dust Clan', 'the Bone Circle'];
  function init(game) { G = game; world = game.world; camps.clear(); active = null; chosen = null; }
  function stockArms(c, day) { const r = U.rng(c.seedN ^ (day + 1) * 7331); const o = { arrow: 12 + r.int(9), sp_painted: 1, bow_painted: 1 }; if (r() < 0.35) o.arrow_barbed = 3 + r.int(3); return o; }
  function poi(id) { if (!G.poiState) G.poiState = {}; if (!G.poiState[id]) G.poiState[id] = {}; return G.poiState[id]; }
  let chosen = null;
  function plan() {
    if (chosen) return chosen; chosen = new Set(); const sx = Math.floor(U.mod(world.spawn.x, WORLD_W) / CELL), sz = Math.floor(U.mod(world.spawn.z, WORLD_W) / CELL); const cands = [];
    for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) { const c = rawCamp(sx + dx, sz + dz); if (!c) continue; const d = dist2d(c.x, c.z, world.spawn.x, world.spawn.z); if (d < 400 || d > 2500) continue; cands.push([d, c]); }
    cands.sort((a, b) => a[0] - b[0]); const picked = [];
    for (const [, c] of cands) { if (picked.length >= 6) break; if (picked.some(o => dist2d(o.x, o.z, c.x, c.z) < 380)) continue;
      if (Village.townList().some(t => dist2d(t.x, t.z, c.x, c.z) < (t.R || 20) + 60)) continue; if (Keeps.sites().some(k => dist2d(k.x, k.z, c.x, c.z) < 200)) continue; if (Farms.sites().some(f => dist2d(f.x, f.z, c.x, c.z) < 150)) continue;
      picked.push(c); chosen.add(c.id); }
    return chosen;
  }
  function campFor(cx, cz) { if (world.preset.id !== 'earth') return null; const c = rawCamp(cx, cz); return c && plan().has(c.id) ? c : null; }
  function rawCamp(cx, cz) {
    if (world.preset.id !== 'earth') return null;
    cx = U.mod(cx, NC); cz = U.mod(cz, NC);
    const id = 'c' + cx + ',' + cz;
    if (camps.has(id)) return camps.get(id);
    let c = null;
    if (U.hash3(cx, 61, cz, 0x5EED) < 0.45) {
      const h1 = U.hash3(cx, 62, cz, 0x5EED), h2 = U.hash3(cx, 63, cz, 0x5EED);
      const x = Math.round(cx * CELL + 40 + h1 * (CELL - 80)), z = Math.round(cz * CELL + 40 + h2 * (CELL - 80));
      const info = world.colInfo(x, z);
      const biomeOk = info.biome === BIOME.SWAMP || info.biome === BIOME.DESERT || info.biome === BIOME.PLAINS || info.biome === BIOME.FOREST;
      if (biomeOk && info.h > SEA + 3 && info.h < 64 && !info.lost && !info.lostRim && dist2d(x, z, world.spawn.x, world.spawn.z) > 350) {
        let sum = 0, sum2 = 0, n = 0, wet = false;
        for (let dx = -10; dx <= 10; dx += 2) for (let dz = -10; dz <= 10; dz += 2) { const ci = world.colInfo(x + dx, z + dz); if (ci.h <= SEA + 1) wet = true; sum += ci.h; sum2 += ci.h * ci.h; n++; }
        const mean = sum / n, varc = sum2 / n - mean * mean;
        const villageNear = Village.markers(x, z, 1).some(m => m.kind === 'village' && dist2d(m.x, m.z, x, z) < 110);
        if (!wet && varc < 24 && !villageNear) { const r = U.combine(0xCA4, cx, cz); c = { id, x, z, y: Math.round(mean), name: 'camp of ' + NAMES[r % NAMES.length], seedN: r, warriors: [], strider: null, alarm: 0, scaredUntil: 0, scared: false, lastSeen: 0 }; }
      }
    }
    camps.set(id, c);
    return c;
  }
  /* v351, THE PLAN. Where the camp's things stand, worked out from its own place and seed EVERY session. It used to be written down only by stamp(), which runs once in the life of a save:
     come back to a camp after loading and it had no corral, no paddock and no tents to its name, so no Duststrider, no Windmanes, warriors with nowhere to sleep, and an error thrown the first frame.
     And the pens stood where two of the ten tipis stand (the second and the fifth): their fences went through the middle of each, which left no tent there, a few hide walls nobody could see,
     and, in the camps that keep their cloth or their arms in one of those two, a fence where the chest should be. The pens are nearer the fire now, clear of the ring. old: the pens as camps were built before */
  const PENS = { corral: [6, 4], paddock: [-6, 4] }, PENS0 = { corral: [6, 7], paddock: [-9, 4] }; /* a block clear of every tipi's doorway: the block a man steps out on to (two out from the tent's middle, toward the fire) is open ground for all ten */
  function plot(c, old) { const vx = c.x, vz = c.z, vy = c.y, P = old ? PENS0 : PENS;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3; c['tent' + i] = { x: vx + Math.round(Math.cos(a) * 13), z: vz + Math.round(Math.sin(a) * 13) }; }
    { const t = c['tent' + (c.seedN % 10)]; if (t) c.pieceChest = { x: t.x, y: vy, z: t.z }; } { const t = c['tent' + ((c.seedN + 5) % 10)]; if (t) c.armsChest = { x: t.x, y: vy, z: t.z }; }
    c.chest = { x: vx, y: vy, z: vz - 8 }; c.corral = { x: vx + P.corral[0], z: vz + P.corral[1] }; c.paddock = { x: vx + P.paddock[0], z: vz + P.paddock[1] }; c.oldPens = !!old; }
  function tipi(c, i) { const set = (x, y, z, id) => world.setBlock(x, y, z, id); const vx = c.x, vz = c.z, vy = c.y;
      const a = i / 10 * Math.PI * 2 + 0.3; const tx = vx + Math.round(Math.cos(a) * 13), tz = vz + Math.round(Math.sin(a) * 13);
      const fx = Math.sign(vx - tx), fz = Math.sign(vz - tz);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const wall = Math.abs(dx) === 1 || Math.abs(dz) === 1; set(tx + dx, vy, tz + dz, wall ? B.HIDE : B.TIPI); set(tx + dx, vy + 1, tz + dz, wall ? B.HIDE : B.AIR); for (let y = vy + 2; y <= vy + 5; y++) set(tx + dx, y, tz + dz, B.AIR); }
      set(tx + fx, vy, tz + fz, B.AIR); set(tx + fx, vy + 1, tz + fz, B.AIR);
      c['tent' + i] = { x: tx, z: tz };
  }
  function pens(c) { const set = (x, y, z, id) => world.setBlock(x, y, z, id); const vx = c.x, vz = c.z, vy = c.y;
    // the corral, east: fence posts round a patch of gravel, the Duststrider inside
    const kx = vx + PENS.corral[0], kz = vz + PENS.corral[1];
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { set(kx + dx, vy - 1, kz + dz, B.GRAVEL); if ((Math.abs(dx) === 3 || Math.abs(dz) === 3) && !(dz === -3 && Math.abs(dx) <= 1)) set(kx + dx, vy, kz + dz, B.FENCE); } // a rail fence with a gap toward the camp
    c.corral = { x: kx, z: kz };
    // the horse paddock, west: grass inside a ring of posts, where the camp keeps its Windmanes
    const qx = vx + PENS.paddock[0], qz = vz + PENS.paddock[1];
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { set(qx + dx, vy - 1, qz + dz, B.GRASS); if ((Math.abs(dx) === 3 || Math.abs(dz) === 3) && !(dx === 3 && Math.abs(dz) <= 1)) set(qx + dx, vy, qz + dz, B.FENCE); }
    c.paddock = { x: qx, z: qz };
  }
  /* a camp built before v351 is laid again, once: the old pens' fences come down and their gravel goes back to grass, the two tipis they stood in are put up whole, a chest that belongs in one of them is stood back in it (what was in it never left the books), and the pens go up in their new place */
  function relay(c) { const set = (x, y, z, id) => world.setBlock(x, y, z, id); const vx = c.x, vz = c.z, vy = c.y;
    for (const [ox, oz] of [PENS0.corral, PENS0.paddock]) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const x = vx + ox + dx, z = vz + oz + dz; if (world.getBlock(x, vy, z) === B.FENCE) set(x, vy, z, B.AIR); if (world.getBlock(x, vy - 1, z) === B.GRAVEL) set(x, vy - 1, z, B.GRASS); }
    plot(c); tipi(c, 1); tipi(c, 4); for (const q of [c.pieceChest, c.armsChest]) if (q && [1, 4].some(i => c['tent' + i].x === q.x && c['tent' + i].z === q.z)) set(q.x, vy, q.z, B.CHEST);
    pens(c); }
  // ---- the camp itself: a ring of hide tents round a fire, the chief's hut, the corral ----
  function stamp(c) {
    plot(c); const set = (x, y, z, id) => world.setBlock(x, y, z, id); const vx = c.x, vz = c.z, vy = c.y;
    for (let dx = -19; dx <= 19; dx++) for (let dz = -19; dz <= 19; dz++) for (let y = vy - 3; y <= vy + 7; y++) {
      const b = world.getBlock(vx + dx, y, vz + dz);
      if (y < vy - 1) { if (!isSolid(b) || isLeaf(b) || isTrunk(b)) set(vx + dx, y, vz + dz, B.DIRT); }
      else if (y === vy - 1) { if (!isSolid(b) || isLeaf(b) || isTrunk(b)) set(vx + dx, y, vz + dz, B.GRASS); }
      else if (b !== B.AIR) set(vx + dx, y, vz + dz, B.AIR);
    }
    // the fire: a pit of stones on bare earth, logs round it to sit on
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.hypot(dx, dz) < 2.3) set(vx + dx, vy - 1, vz + dz, B.DIRT);
    set(vx, vy, vz, B.FIREPIT);
    for (const [dx, dz] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) set(vx + dx, vy, vz + dz, B.LOG);
    // ten tipis on a ring, their doors toward the fire: the centre block draws the tent, a ring of hide blocks keeps you out of its walls
    for (let i = 0; i < 10; i++) tipi(c, i);
    { const t = c['tent' + (c.seedN % 10)]; if (t) { set(t.x, vy, t.z, B.CHEST); c.pieceChest = { x: t.x, y: vy, z: t.z }; const pst = poi(c.id); if (!pst.pieceSet) { const ch = G.chestAt(t.x, vy, t.z, true); ch.items = { painted_piece: 1, berry: 3, warmask: 1 }; pst.pieceSet = true; } } }
    // the weapon tent: the Indians always keep a store of plain arrows, spears and bows, refilled every night
    { const t = c['tent' + ((c.seedN + 5) % 10)]; if (t) { set(t.x, vy, t.z, B.CHEST); c.armsChest = { x: t.x, y: vy, z: t.z }; const ast = poi(c.id); if (!ast.armsSet) { const ch = G.chestAt(t.x, vy, t.z, true); ch.items = stockArms(c, 0); ch.arms = true; ast.armsSet = true; } } }
    // the chief's lodge, north of the fire: a great tipi, totems either side of its door, the hoard at the back
    const hx = vx, hz = vz - 7;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const wall = Math.abs(dx) === 2 || Math.abs(dz) === 2; set(hx + dx, vy, hz + dz, wall ? B.HIDE : (dx === 0 && dz === 0) ? B.LODGE : B.AIR); set(hx + dx, vy + 1, hz + dz, wall ? B.HIDE : B.AIR); for (let y = vy + 2; y <= vy + 7; y++) set(hx + dx, y, hz + dz, B.AIR); }
    set(hx, vy, hz + 2, B.AIR); set(hx, vy + 1, hz + 2, B.AIR); // door toward the fire
    set(hx - 3, vy, hz + 3, B.TOTEM); set(hx + 3, vy, hz + 3, B.TOTEM); set(hx - 3, vy + 1, hz + 3, B.AIR); set(hx + 3, vy + 1, hz + 3, B.AIR); set(hx - 3, vy + 2, hz + 3, B.AIR); set(hx + 3, vy + 2, hz + 3, B.AIR); // totems
    set(hx, vy, hz - 1, B.CHEST); c.chest = { x: hx, y: vy, z: hz - 1 };
    const st = poi(c.id);
    if (!st.looted) { const ch = G.chestAt(hx, vy, hz - 1, true); const r = U.rng(c.seedN ^ 0x60); ch.items = { gold: 5 + r.int(4), diamond: r.int(2) }; ch.treasure = true; st.looted = true; st.refillDay = G.dayCount || 0; }
    pens(c);
  }
  /* v351: the ground was cleared seven blocks up and no higher, so in woodland every tree that had stood on it was left as a crown on a stump of trunk hanging over the tents. A tree whose trunk stood on the camp's ground comes down whole: its trunk, and the leaves round its top. Trees that stand outside and lean over are left alone */
  function crowns(c) { const vx = c.x, vz = c.z, vy = c.y, top0 = Math.min(WH - 2, vy + 44), cut = []; let n = 0;
    for (let dx = -19; dx <= 19; dx++) for (let dz = -19; dz <= 19; dz++) { let top = -1; for (let y = vy + 6; y <= top0; y++) if (isTrunk(world.getBlock(vx + dx, y, vz + dz))) { world.setBlock(vx + dx, y, vz + dz, B.AIR); top = y; n++; } if (top >= 0) cut.push([vx + dx, vz + dz, top]); }
    if (!cut.length) return 0;
    /* its leaves go with it, but not a neighbour's: a leaf with a standing trunk within three blocks of it belongs to that tree (taking every leaf near a felled trunk left the trees at the camp's edge as bare poles) */
    const seen = new Set(), mine = (x, y, z) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { if (a * a + b * b > 10) continue; for (let q = y - 7; q <= y + 2; q++) if (isTrunk(world.getBlock(x + a, q, z + b))) return false; } return true; };
    for (const [tx, tz, top] of cut) for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { if (a * a + b * b > 40) continue; const x = tx + a, z = tz + b; for (let y = vy + 2; y <= Math.min(WH - 1, top + 7); y++) { if (!isLeaf(world.getBlock(x, y, z))) continue; const k = x + ',' + y + ',' + z; if (seen.has(k)) continue; seen.add(k); if (mine(x, y, z)) { world.setBlock(x, y, z, B.AIR); n++; } } }
    return n; }
  function warriorSpecies(i, seedN) {
    const r = U.rng(U.combine(0x4A7, i, seedN));
    const skin = r.pick(['#c68642', '#8d5524', '#a0683a', '#6b4a2b']);
    const acc = r.pick(['#e0302a', '#f0e0a0', '#2a6fc0']); /* the Indians: long black hair, and no two warriors built quite alike */
    return { build: r.pick(['man', 'man', 'slim', 'stout']), hairVar: 3, hair: r.pick(['#14100c', '#1a1410', '#241812']), shape: 'human', feat: { crest: false, ears: false, horns: false, spikes: false, tail: false, wings: false, bigEyes: false }, colors: { body: skin, belly: skin, accent: acc, dark: '#3a2a20', eye: '#222222' }, size: 1.05, gen: 0, names: ['warrior'] };
  }
  function populate(c) {
    c.warriors = [];
    for (let i = 0; i < 12; i++) {
      const sp = warriorSpecies(i, c.seedN); const m = KIN.model(sp, 2); KIN.decorate(m, 'warrior');
      const t = c['tent' + (i % 10)]; const a = i / 12 * Math.PI * 2; const r0 = [10, 17.5, 16, 19][i % 4]; /* v351: the second ring was 13 across, which is where the ten tipis stand: its three men spent a third of their round on top of the tents. It walks outside them now */
      const w = { i, role: 'warrior', name: 'Indian warrior', x: c.x + Math.cos(a) * r0, z: c.z + Math.sin(a) * r0, y: c.y, yaw: 0, model: m, mesh: R.entityMesh('warrior:' + (i % 4), (mb) => KIN.buildMesh(mb, m)), route: { r: r0, phase: a, period: 26 + i * 3 }, tent: t, alert: 0, hitCd: 0, sleeping: false, bob: Math.random() * 6, state: 'patrol' };
      { const T = routeAt(c, w, performance.now() / 1000, isNight()); let ang = Math.atan2(T[1] - c.z, T[0] - c.x); for (let k = 0; k < 24; k++) { const x = c.x + Math.cos(ang) * r0, z = c.z + Math.sin(ang) * r0; w.x = x; w.z = z; if (!penned(c, x, z) && room({ x, y: c.y, z }, x, z, c) != null && !(typeof Solids !== 'undefined' && Solids.at && Solids.at(world, x, c.y, z, 0.28, 1.6, 0.3))) break; ang += 0.262; } } /* he starts where his round has got to by the clock, or the next clear ground along it: never inside the corral, and with no walk across the camp to catch his place up */
      w.y = standY(w.x, c.y, w.z) ?? c.y; w.rider = i < 4; if (w.rider) { w.name = 'Indian rider'; w.scale = 1.35; }
      c.warriors.push(w);
    }
    // the Duststrider: a fast, sandy quadruped that will not go in a table and never changes
    const sp = KIN.species(U.combine(0xD057, c.seedN), ['Gale'], 4, { primary: 'Gale', shape: 'quadruped', total: 430, evolveAt: [9999, 9999], size: 1.35 });
    sp.names = ['Duststrider', 'Duststrider', 'Duststrider']; sp.colors = { body: '#d8b074', belly: '#f0dfb0', accent: '#8a5a2a', dark: '#5a3a1a', eye: '#222222' }; sp.feat = { horns: false, wings: false, spikes: false, tail: true, ears: true, crest: true, bigEyes: false, stripes: false, spots: false, armor: false, bigTail: true }; sp.fast = true; sp.noFuse = true; sp.tame = true; sp.rarity = 3;
    const m = KIN.model(sp, 2);
    c.strider = { role: 'duststrider', name: 'Duststrider', sp, x: c.corral.x + 0.5, y: standY(c.corral.x + 0.5, c.y, c.corral.z + 0.5) ?? c.y, z: c.corral.z + 0.5, yaw: 0, model: m, mesh: R.entityMesh('strider:' + c.id, (mb) => KIN.buildMesh(mb, m)), bob: 0 };
    if (poi(c.id).striderTaken) c.strider = null;
    // three Windmanes: the camp horses. In Indian dress one will carry you out of camp, but the moment you get down it gallops home
    c.horses = [];
    if (c.paddock) for (let i = 0; i < 3; i++) {
      const hs = horseSpecies(c.seedN, i); const hm = KIN.model(hs, 2); const hx = c.paddock.x + 0.5 + (i - 1) * 1.8, hz = c.paddock.z + 0.5 + (i % 2 ? 1.2 : -1.2);
      c.horses.push({ role: 'camphorse', name: 'Windmane', sp: hs, i, x: hx, z: hz, y: standY(hx, c.y, hz) ?? c.y, hx, hz, yaw: i * 2.1, model: hm, mesh: R.entityMesh('horse:' + c.id + ':' + i, (mb) => KIN.buildMesh(mb, hm)), bob: i, out: false });
    }
  }
  function horseSpecies(seedN, i) {
    const sp = KIN.species(U.combine(0x4053, seedN, i), ['Gale'], 4, { primary: 'Gale', shape: 'quadruped', total: 400, evolveAt: [9999, 9999], size: 1.3 });
    const coats = [{ body: '#f2ede4', belly: '#f2ede4', accent: '#6a3a1e' }, { body: '#7a4a2a', belly: '#f0e6d8', accent: '#f0e6d8' }, { body: '#2a2220', belly: '#f2ede4', accent: '#c94a2a' }, { body: '#b07a48', belly: '#f2e4cc', accent: '#3a2216' }];
    const c0 = coats[U.mod(seedN + i, coats.length)];
    sp.names = ['Windmane', 'Windmane', 'Windmane']; sp.colors = Object.assign({ dark: '#2a1a10', eye: '#222222' }, c0); sp.feat = { horns: false, wings: false, spikes: false, tail: true, ears: true, crest: true, bigEyes: false, stripes: false, spots: i !== 1, armor: false, bigTail: true };
    sp.fast = true; sp.noFuse = true; sp.tame = true; sp.rarity = 2; sp.campHorse = true; return sp;
  }
  // borrowing a Windmane: never yours, never catchable, only a getaway
  let lent = null; // { k, camp, horse }
  function dressed() { return G.player.has('painted_cloak') || G.skin === 'painted'; }
  function borrow(n) {
    const c = active; if (!c || n.out) return;
    if (typeof Fields !== 'undefined' && Fields.shunInd()) { UI.toast('The horse is led away from you. Somebody rode against a town in their colours, and they think they know who.', 'bad'); return; }
    if (!dressed()) { UI.toast('The Windmane lays its ears back and sidesteps. It will not carry a stranger. In Indian dress it might.'); return; }
    if (G.player.mount) { UI.toast('Get down from your own mount first.'); return; }
    const k = KIN.create(n.sp, Math.max(10, G.trainerLevel)); k.borrowed = true; k.tamed = true; k.trust = 1;
    n.out = true; lent = { k, camp: c, horse: n };
    G.player.mount = k; G.player.mountMode = 'land'; UI.sfx('util');
    UI.toast('The Windmane takes you for one of its own and lets you up. Ride hard. The moment you get down, it goes home.', 'good');
  }
  function horseHome() {
    if (!lent) return; const { horse } = lent; lent = null; horse.out = false; horse.x = horse.hx; horse.z = horse.hz;
    UI.toast('The Windmane wheels round and gallops back to its camp. Gone.');
  }
  function standY(x, y, z) { const bx = Math.floor(x), bz = Math.floor(z); for (const dy of [0, 1, -1, 2, -2]) { const yy = Math.floor(y) + dy; const b0 = world.getBlock(bx, yy, bz), b1 = world.getBlock(bx, yy + 1, bz), below = world.getBlock(bx, yy - 1, bz); if ((b0 === B.AIR || (BLOCKS[b0].partial && !BLOCKS[b0].solid)) && (b1 === B.AIR || (BLOCKS[b1].partial && !BLOCKS[b1].solid)) && isSolid(below) && !isLeaf(below)) return yy; } return null; }
  const isNight = () => Math.cos(world.time * Math.PI * 2) > 0.17;
  function frame(c, px, pz) { const sx = Math.round((px - c.x) / WORLD_W) * WORLD_W, sz = Math.round((pz - c.z) / WORLD_W) * WORLD_W; if (!sx && !sz) return; c.x += sx; c.z += sz; for (const w of c.warriors) { w.x += sx; w.z += sz; } if (c.strider) { c.strider.x += sx; c.strider.z += sz; } for (const h of c.horses || []) { h.x += sx; h.z += sz; h.hx += sx; h.hz += sz; } if (c.corral) { c.corral.x += sx; c.corral.z += sz; } if (c.chest) { c.chest.x += sx; c.chest.z += sz; } for (let i = 0; i < 6; i++) if (c['tent' + i]) { c['tent' + i].x += sx; c['tent' + i].z += sz; } }
  // ---- per frame ----
  function update(dt, p, inBattle) {
    if (world.preset.id !== 'earth') return;
    if (lent && p.mount !== lent.k) horseHome();
    const cx0 = Math.floor(U.mod(p.x, WORLD_W) / CELL), cz0 = Math.floor(U.mod(p.z, WORLD_W) / CELL);
    let near = null, nd = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = campFor(cx0 + dx, cz0 + dz); if (!c) continue; const d = dist2d(c.x, c.z, p.x, p.z); if (d < nd) { nd = d; near = c; } }
    if (!near || nd > 90) { active = null; return; }
    frame(near, p.x, p.z);
    const st = poi(near.id);
    if (!st.stamped) { world.ensureAround(Math.floor(near.x / CH), Math.floor(near.z / CH), 2, 999); stamp(near); crowns(near); st.crown1 = true; st.lay = 2; st.stamped = true; G.meshPass(99); UI.toast(`A ${near.name}. Spears on the totems. They do not take visitors.`, 'bad'); }
    else { if (!st.crown1) { st.crown1 = true; world.ensureAround(Math.floor(near.x / CH), Math.floor(near.z / CH), 2, 999); if (crowns(near)) G.meshPass(99); } /* camps cleared before v351 get their hanging trees taken down, once */
      if ((st.lay || 1) < 2) { /* built before v351: laid again the first time he is near and not in it (nothing is moved under his feet, or while one of its horses is out with him) */
        if (nd > 45 && !lent) { world.ensureAround(Math.floor(near.x / CH), Math.floor(near.z / CH), 2, 999); relay(near); st.lay = 2; near.warriors = []; near.strider = null; near.horses = null; near._g = null; G.meshPass(99); }
        else if (!near.corral || !near.oldPens) plot(near, true); }
      else if (!near.corral || near.oldPens) plot(near); }
    if (!near.warriors.length) populate(near);
    if (near.armsChest && isNight() && st.armsDay !== (G.dayCount || 0)) { const ch = G.chestAt(near.armsChest.x, near.armsChest.y, near.armsChest.z, true); const add = stockArms(near, G.dayCount || 0); ch.items = ch.items || {}; for (const k in add) ch.items[k] = Math.max(ch.items[k] || 0, add[k]); ch.arms = true; st.armsDay = G.dayCount || 0; }
    if (near.chest && isNight() && st.refillDay !== (G.dayCount || 0)) { const ch = G.chestAt(near.chest.x, near.chest.y, near.chest.z, true); const r = U.rng(near.seedN ^ (G.dayCount || 0) * 977); ch.items = ch.items || {}; ch.items.gold = Math.max(ch.items.gold || 0, 5 + r.int(4)); if (r() < 0.4) ch.items.diamond = Math.max(ch.items.diamond || 0, 1); ch.treasure = true; st.refillDay = G.dayCount || 0; }
    active = near;
    const c = near; const night = isNight(); const now = performance.now() / 1000;
    // the Tyrannorex in the saddle scares them off; step down and you get about 17 seconds before they come back at you. Back in the saddle and they scatter again
    const onDino = !!(p.mount && p.mount.sp && p.mount.sp.apex === 'rex'); // only the Tyrannorex: smaller dinosaurs they will spear
    if (onDino && nd < 34) { if (!c.scared) UI.toast('The Indians see the Tyrannorex and run.', 'good'); c.scared = true; c.scaredUntil = now + 17; c.alarm = 0; }
    else if (c.scared && now > c.scaredUntil) { c.scared = false; if (nd < 40) { c.alarm = 25; for (const o of c.warriors) { o.sleeping = false; o.alert = 1; } UI.toast('Off the Tyrannorex too long. The Indians are coming back for you. Get in the saddle.', 'bad'); } }
    else if (c.scared && !onDino && c.scaredUntil - now < 16.9 && (G.frame & 63) === 0 && nd < 40) UI.toast(`${Math.ceil(c.scaredUntil - now)}s before the Indians return.`);
    if (c.alarm > 0) c.alarm -= dt;
    // the Indian Cloak: in it you pass as one of them, for a while, until you take their hoard and try to walk out with it
    const shun = typeof Fields !== 'undefined' && Fields.shunInd(); if (shun && nd < 40 && !c.shunTold) { c.shunTold = true; UI.toast('They have heard what was done in their colours. No cloak will pass you here, and no horse will be lent, for two days.', 'bad'); } if (!shun) c.shunTold = false;
    const cloak = p.has('painted_cloak') && !c.blown && c.alarm <= 0 && !c.scared && !shun;
    if (cloak && nd < 26) {
      c.disguiseT = (c.disguiseT || 0) + dt;
      if (!c.cloakTold) { c.cloakTold = true; UI.toast('In the cloak, the Indians nod at you and look away. You have a few minutes.', 'good'); }
      if ((c.stole && nd > 17) || c.disguiseT > 240) { c.blown = true; const w = c.warriors.filter(x => !x.sleeping).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        const lines = ['Ka\'teshru? Vo haneth ru kesh?', '(He waits for an answer. You do not have one.)', 'Tanu... RA\'TUK! Who ARE you?'];
        Dialogue.show(w ? w.name : 'An Indian warrior', lines, () => { c.alarm = 25; UI.sfx('alert'); UI.toast(c.stole ? 'They know. RUN, and do not drop the gold.' : 'You stayed too long. RUN.', 'bad'); for (const o of c.warriors) o.alert = 1; }); }
      for (const w of c.warriors) w.alert = 0;
    }
    if (nd > 60) { c.disguiseT = 0; c.stole = false; c.blown = false; c.cloakTold = false; }
    const sneaking = p.sneak, moving = Math.hypot(p.vx, p.vz) > 0.6;
    const noisy = !!p.mineTarget || p.vy > 3 || Math.hypot(p.vx, p.vz) > 5; // digging, jumping, galloping
    const hidden = G.repelUntil > performance.now() || (p.wingsOn && p.y - c.y > 3); // the Amulet of Shadow, or silent wings overhead
    for (const w of c.warriors) {
      w.bob += dt; w.hitCd -= dt;
      w.sleeping = night && w.i >= 2 && c.alarm <= 0 && !c.scared;
      const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
      if (c.scared) { // run from you, out to the edge of their land
        if (d < 30) { const sp = 4.6 * dt; w.moving = step(w, c, w.x - dx / (d || 1) * 6, w.z - dz / (d || 1) * 6, sp, now); } else w.moving = false;
        w.alert = 0; continue;
      }
      if (c.alarm > 0 && !inBattle) { // the chase
        const far = dist2d(w.x, w.z, c.x, c.z) > 48 || d > 60;
        const psp = Math.hypot(p.vx, p.vz);
        if (w.rider && !far && d < 14 && w.hitCd <= 0) { w.hitCd = 1.6; const chance = psp > 16 ? 0 : psp > 12 ? 0.3 : psp > 7 ? 0.6 : 0.85; if (Math.random() < chance) { p.damage(2, 'spear'); p.hurtFlash = 0.5; UI.sfx('hit'); } else UI.sfx('miss'); }
        if (!far && d > 1.4) { const sp = (w.rider ? (night ? 9 : 13.5) : 3.95) * dt; w.moving = step(w, c, p.x, p.z, Math.min(sp, d - 1.3), now); if (!w.moving) w.yaw = Math.atan2(dx, dz); }
        else if (far) { c.alarm = Math.min(c.alarm, 2); }
        else w.moving = false;
        if (d < 1.7 && Math.abs(p.y - w.y) < 2.2 && w.hitCd <= 0) { w.hitCd = 1.15; p.damage(2, 'spear'); p.hurtFlash = 0.5; w.hitT = 0.3; UI.sfx('hit'); }
        continue;
      }
      // off alarm: patrol by day (and two of them by night), sleep in the tents otherwise
      if (w.sleeping) { if (w.tent) { w.x += (w.tent.x + 0.5 - w.x) * 0.1; w.z += (w.tent.z + 0.5 - w.z) * 0.1; w.y = standY(w.x, w.y, w.z) ?? w.y; w.inBed = true; } w.moving = false; }
      else {
        const [tx, tz] = routeAt(c, w, now, night), far = Math.hypot(tx - w.x, tz - w.z), vt = Math.PI * 2 * w.route.r / w.route.period * (night ? 0.55 : 1);
        /* at the pace of his round; a little quicker when something has put him behind it, a run when he is well behind (he has just come out of his tent, or gone the long way round the corral) */
        if (far > 0.05) w.moving = step(w, c, tx, tz, (far > 8 ? Math.max(vt * 2.2, 5) : far > 1 ? vt * 1.4 + 0.6 : vt * 1.05 + 0.1) * dt, now); else w.moving = false;
      }
      // detection: eyes by day, ears at night
      if (hidden || inBattle || cloak) { w.alert = Math.max(0, w.alert - dt); continue; }
      const senseR = (w.sleeping ? 2.5 : night ? 5 : 8) + (noisy ? 7 : 0);
      if (d < senseR) {
        const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw); const facing = (fx * dx + fz * dz) / (d || 1);
        let rate = w.sleeping ? (noisy ? 1.2 : moving && !sneaking ? 0.35 : 0.05) : facing > 0.3 && !night ? 2.4 : noisy ? 2.0 : moving && !sneaking ? 1.0 : moving && sneaking ? 0.15 : -0.5;
        w.alert = U.clamp(w.alert + rate * dt, 0, 1);
        if (w.alert >= 1) { c.alarm = 25; UI.sfx('alert'); UI.toast('The Indians have seen you. RUN.', 'bad'); for (const o of c.warriors) o.alert = 1; }
      } else w.alert = Math.max(0, w.alert - dt * 0.6);
    }
    for (const h of c.horses || []) { if (h.out) continue; h.bob += dt; const dx = p.x - h.x, dz = p.z - h.z; if (Math.hypot(dx, dz) < 6) h.yaw = Math.atan2(dx, dz); else h.yaw += Math.sin(h.bob * 0.3 + h.i) * dt * 0.4; }
    if (c.strider) { c.strider.bob += dt; const dx = p.x - c.strider.x, dz = p.z - c.strider.z; if (Math.hypot(dx, dz) < 8) c.strider.yaw = Math.atan2(dx, dz); }
  }
  /* v351 (Dude: "anything that's supposed to be a solid, you can't walk through it", and that goes for the camp's own people). They were moved by putting them at a point on a circle, whatever stood there:
     measured over 70 s, 12% of the time one of them was on a tipi's wall, in a rail fence or on a chest, and the ring of radius 13 was up on the tents for a third of its round. Now they WALK:
     a step at a time toward where their round has got to, round whatever is in the way, never a jump. The camp's furniture is neither ground nor air to them, nobody climbs more than one block, and what is drawn as a thing stops them as it stops him */
  const FURN = new Set([B.HIDE, B.TIPI, B.LODGE, B.FENCE, B.TOTEM, B.CHEST, B.FIREPIT, B.CAMPFIRE, B.LOG].filter(b => b != null));
  function walkY(x, y, z) { const bx = Math.floor(x), bz = Math.floor(z); for (const dy of [0, 1, -1, -2]) { const yy = Math.floor(y) + dy; const b0 = world.getBlock(bx, yy, bz), b1 = world.getBlock(bx, yy + 1, bz), below = world.getBlock(bx, yy - 1, bz); if (FURN.has(b0) || FURN.has(b1) || FURN.has(below)) return null; if ((b0 === B.AIR || (BLOCKS[b0].partial && !BLOCKS[b0].solid)) && (b1 === B.AIR || (BLOCKS[b1].partial && !BLOCKS[b1].solid)) && isSolid(below) && !isLeaf(below)) return yy; } return null; }
  const penned = (c, x, z) => !!c && ((c.corral && Math.abs(x - c.corral.x - 0.5) < 3.5 && Math.abs(z - c.corral.z - 0.5) < 3.5) || (c.paddock && Math.abs(x - c.paddock.x - 0.5) < 3.5 && Math.abs(z - c.paddock.z - 0.5) < 3.5)); /* the corral and the paddock are for the animals. A man following his round went in at the gap and could not get out again until the round came back to him */
  function room(w, x, z, c) { if (penned(c, x, z) && !penned(c, w.x, w.z)) return null; const g = walkY(x, w.y, z); if (g == null) return null; for (const [ox, oz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const g2 = walkY(x + ox, w.y, z + oz); if (g2 == null || Math.abs(g2 - g) > 1.1) return null; } if (typeof Solids !== 'undefined' && Solids.bars && Solids.bars(world, w.x, w.y, w.z, x, g, z)) return null; return g; }
  /* one step toward a place, no longer than st, by the straightest way that is clear. Which side he went round last is kept for a moment, so he does not dither at a corner */
  function walk(w, tx, tz, st, now, c) { const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); if (d < 0.03) return false; const s = Math.min(d, st), h0 = Math.atan2(dx, dz), sd = (w.sideT || 0) > now ? w.side : (w.i % 2 ? 1 : -1);
    for (const o of [0, sd * 0.7, sd * 1.4, -sd * 0.7, sd * 2.1, -sd * 1.4, -sd * 2.1]) { const h = h0 + o, nx = w.x + Math.sin(h) * s, nz = w.z + Math.cos(h) * s, g = room(w, nx, nz, c); if (g == null) continue; w.x = nx; w.z = nz; w.y += (g - w.y) * 0.5; w.yaw += Math.atan2(Math.sin(h - w.yaw), Math.cos(h - w.yaw)) * 0.3; /* he turns into his step, he does not snap round at every block */ if (o) { w.side = Math.sign(o); w.sideT = now + 1.2; } return true; }
    return false; }
  /* out of whatever he is in. A man wakes inside his tipi: he goes out by its door, which faces the fire. Anywhere else (an old state, a fence put up round him) he makes for the middle of the camp. This is the one walk that asks nothing of what is in the way */
  const doorOut = (c, t) => [t.x + 0.5 + Math.sign(c.x - t.x) * 2, t.z + 0.5 + Math.sign(c.z - t.z) * 2]; /* the middle of the block beyond the doorway: a place he can stand with room all round */
  function plain(w, tx, tz, st) { const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); if (d < 0.03) return false; const s = Math.min(d, st); w.x += dx / d * s; w.z += dz / d * s; const g = standY(w.x, w.y, w.z); if (g != null && Math.abs(g - w.y) < 1.3) w.y += (g - w.y) * 0.5; w.yaw = Math.atan2(dx, dz); return true; }
  function step(w, c, tx, tz, st, now) { if (w.inBed) { /* getting up: out by the door before anything else */ if (!w.tent) w.inBed = false; else { const e = doorOut(c, w.tent); if (Math.hypot(e[0] - w.x, e[1] - w.z) < 0.25) w.inBed = false; else return plain(w, e[0], e[1], Math.max(st, 0.05)); } }
    if (walkY(w.x, w.y, w.z) == null) { const inTent = w.tent && Math.max(Math.abs(w.x - w.tent.x - 0.5), Math.abs(w.z - w.tent.z - 0.5)) < 2.2, e = inTent ? doorOut(c, w.tent) : [c.x + 0.5, c.z + 0.5]; return plain(w, e[0], e[1], Math.max(st, 0.03)); } return follow(w, c, tx, tz, st, now); }
  /* THE WAY ROUND. Feeling along a fence one step at a time wedged him in its corners. The camp stands on a levelled plate, so its ground is kept as a small map (one flag a block, made again every few seconds:
     the tents do not move, but he digs and builds, and what is drawn as a thing comes into the book as its chunk is drawn), and when the straight line to where he is going is not clear he takes the shortest way over the map,
     from the middle of one block to the middle of the next. Off the plate there is no furniture and he feels his way as before */
  const GR = 20, GW = GR * 2 + 1, NB = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, 1, -1, -1, 1, -1, -1], QX = new Int16Array(GW * GW), PREV = new Int16Array(GW * GW);
  function grid(c, now) { if (c._g && now - c._gT < 6) return c._g; const g = c._g || (c._g = new Uint8Array(GW * GW)); c._gT = now; const bx = Math.floor(c.x) - GR, bz = Math.floor(c.z) - GR;
    for (let i = 0; i < GW; i++) for (let j = 0; j < GW; j++) { const x = bx + i + 0.5, z = bz + j + 0.5, y = walkY(x, c.y, z); g[i * GW + j] = (y != null && !(typeof Solids !== 'undefined' && Solids.at && Solids.at(world, x, y, z, 0.28, 1.6, 0.3))) ? (penned(c, x, z) ? 2 : 1) : 0; } return g; } /* 2: open ground inside a pen, which only somebody already in the pen may cross (to get out by its gap) */
  function pathTo(c, w, tx, tz, now) { const g = grid(c, now), bx = Math.floor(c.x) - GR, bz = Math.floor(c.z) - GR, si = Math.floor(w.x) - bx, sj = Math.floor(w.z) - bz; if (si < 0 || sj < 0 || si >= GW || sj >= GW) return null;
    PREV.fill(-1); const s0 = si * GW + sj, ti = tx - bx - 0.5, tj = tz - bz - 0.5, pen = penned(c, w.x, w.z), ok = (v) => v === 1 || (pen && v === 2); let head = 0, tail = 0, best = s0, bd = Infinity; QX[tail++] = s0; PREV[s0] = s0;
    while (head < tail) { const k = QX[head++], i = (k / GW) | 0, j = k % GW, d = (i - ti) * (i - ti) + (j - tj) * (j - tj) + (g[k] === 2 ? 400 : 0) /* out of the pen first, whatever is nearest */; if (d < bd) { bd = d; best = k; if (d < 0.3) break; }
      for (let q = 0; q < 8; q++) { const di = NB[q * 2], dj = NB[q * 2 + 1], ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GW) continue; const nk = ni * GW + nj; if (PREV[nk] >= 0 || !ok(g[nk])) continue; if (di && dj && (!ok(g[ni * GW + j]) || !ok(g[i * GW + nj]))) continue; /* no cutting a corner between two things */ PREV[nk] = k; QX[tail++] = nk; } }
    const out = []; for (let k = best; k !== s0; k = PREV[k]) out.push([bx + ((k / GW) | 0) + 0.5, bz + (k % GW) + 0.5]); out.reverse(); return out; }
  function clearLine(w, c, tx, tz, d, now) { if ((w.lineT || 0) > now && Math.hypot(tx - w.lgx, tz - w.lgz) < 0.6) return w.lineOK; let ok = true; const n = Math.min(12, Math.ceil(Math.min(d, 7) / 0.6)); for (let k = 1; k <= n && ok; k++) { const f = Math.min(1, k * 0.6 / d); if (room(w, w.x + (tx - w.x) * f, w.z + (tz - w.z) * f, c) == null) ok = false; } if (ok && d > 7) ok = false; /* too far to see the whole of it: by the map */ w.lineT = now + 0.12; w.lgx = tx; w.lgz = tz; w.lineOK = ok; return ok; }
  function follow(w, c, tx, tz, st, now) { const d = Math.hypot(tx - w.x, tz - w.z); if (d < 0.03) return false;
    if (clearLine(w, c, tx, tz, d, now)) { w.path = null; return walk(w, tx, tz, st, now, c); }
    if (!w.path || now > (w.pathT || 0) || Math.hypot(tx - w.pgx, tz - w.pgz) > 2.5) { w.path = pathTo(c, w, tx, tz, now); w.pathT = now + 1.2; w.pgx = tx; w.pgz = tz; }
    if (!w.path) return walk(w, tx, tz, st, now, c); /* off the plate */
    while (w.path.length && Math.hypot(w.path[0][0] - w.x, w.path[0][1] - w.z) < 0.3) w.path.shift();
    if (!w.path.length) return false; /* as near as the ground lets him get: he waits there */
    return walk(w, w.path[0][0], w.path[0][1], st, now, c); }
  /* where his round has got to, by the clock */
  function routeAt(c, w, now, night) { const t = (now / w.route.period + w.route.phase / (Math.PI * 2)) % 1, a = t * Math.PI * 2 * (night ? 0.55 : 1); return [c.x + Math.cos(a) * w.route.r, c.z + Math.sin(a) * w.route.r]; }
  function entities() {
    if (!active) return [];
    const out = [];
    for (const w of active.warriors) { if (w.sleeping) continue; out.push({ x: w.x, y: w.y, z: w.z, yaw: w.yaw, model: w.model, mesh: w.mesh, scale: w.scale || 1, hover: 0, skyMul: 1, src: w }); }
    for (const h of active.horses || []) if (!h.out) out.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw, model: h.model, mesh: h.mesh, scale: 1, hover: 0, skyMul: 1, src: h });
    if (active.strider) { const s = active.strider; out.push({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, model: s.model, mesh: s.mesh, scale: 1, hover: 0, skyMul: 1, src: s }); }
    return out;
  }
  function onTake(chest, item) {
    const c = active; if (!c) return;
    if (item === 'painted_piece') { if (!G.stats.pieces) G.stats.pieces = {}; if (!G.stats.pieces[c.id]) { G.stats.pieces[c.id] = true; const n = Object.keys(G.stats.pieces).length, need = all().length; setTimeout(() => UI.toast(`Indian cloth, from ${c.name} (${n} of ${need} camps). Zazu in the city could make something of this.`, 'good'), 300); } return; }
    if (chest.treasure || chest.arms) c.stole = true;
  }
  function talkable() { if (!active) return []; return (active.strider ? [active.strider] : []).concat((active.horses || []).filter(h => !h.out)); }
  // taking the Duststrider: by night, unseen, or while they are scared
  function tame(n) {
    const c = active; if (!c || c.strider !== n) return;
    if (typeof Fields !== 'undefined' && Fields.shunInd()) { UI.toast('They will not let you near it. Not for two days.', 'bad'); return; }
    const night = isNight();
    if (c.alarm > 0) { UI.toast('It shies away from you while the camp is roused.'); return; }
    if (!night && !c.scared) { UI.toast('In daylight the whole camp watches it. Come back at night and be quiet, or come on the Tyrannorex.'); return; }
    const k = KIN.create(n.sp, Math.max(10, G.trainerLevel)); G.addKin(k); c.strider = null; poi(c.id).striderTaken = true;
    UI.sfx('caught'); UI.toast('The Duststrider lets you up. It is yours: faster than anything on legs, and it will never go in a table.', 'good');
    G.stats.caught++;
  }
  function marks(p) { if (!active) return []; return [{ t: '△', x: active.x, z: active.z, name: active.name }]; }
  function mapMarks(p, range) {
    const out = []; if (world.preset.id !== 'earth') return out;
    const cx0 = Math.floor(U.mod(p.x, WORLD_W) / CELL), cz0 = Math.floor(U.mod(p.z, WORLD_W) / CELL); const cells = Math.min(4, Math.ceil(range / CELL) + 1);
    for (let dx = -cells; dx <= cells; dx++) for (let dz = -cells; dz <= cells; dz++) { const c = campFor(cx0 + dx, cz0 + dz); if (c) out.push({ kind: 'camp', x: p.x + wd(c.x - p.x), z: p.z + wd(c.z - p.z), name: c.name }); }
    return out;
  }
  function all() { const out = []; for (let cx = 0; cx < NC; cx++) for (let cz = 0; cz < NC; cz++) { const c = campFor(cx, cz); if (c) out.push(c); } return out; }
  return { init, update, entities, talkable, tame, borrow, horseHome, get lent() { return lent; }, marks, mapMarks, all, onTake, get active() { return active; } };
})();
