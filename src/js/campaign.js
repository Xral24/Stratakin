// The Earth campaign: the people who hand you your tools. Every piece of gear comes from someone, after a job, in order.
//  - the Mining Camp: Foreman Garrick and his crew; a stone pick, then an iron pick, later the Lava Suit
//  - Old Brannock's shore: the rod and bait, and a water egg after your first fish
//  - Marisol's pier: the Breathing Bulb, then a dive for her sunken chest
//  - Hale's Ranch: build the paddock, ride out Thunderhoof, and riding is yours
//  - the snow camp: Ysolde's brother is lost in the snow; bring him home for a Frost Cloak
//  - the hermit's peak: a glider, and an egg on a pillar you can only reach by gliding
const Campaign = (() => {
  let G, world;
  const wd = (d) => d - Math.round(d / WORLD_W) * WORLD_W;
  const C = () => { if (!G.stats.camp) G.stats.camp = {}; return G.stats.camp; };
  const people = []; let rogue = null; let tick = 0;
  function init(game) { G = game; world = game.world; people.length = 0; rogue = null; }
  const onEarth = () => world.preset.id === 'earth';

  // ---------- gear that only people give ----------
  const QUEST_GEAR = { shovel: 'village', hatchet: 'village', axe_iron: 'pick', pick_stone: 'pick', pick_iron: 'pick', rod: 'rod', bulb: 'bulb', glider: 'glider', frostcloak: 'frost', lavasuit: 'lava', spacesuit: 'ship', wings: 'halojobs' };
  function locked(item) { const k = QUEST_GEAR[item]; if (!k) return false; if (k === 'never') return true; return !C()['got_' + item] && !G.player.has(item); }
  function give(item, n = 1) { G.player.add(item, n); C()['got_' + item] = true; UI.sfx('caught'); UI.openPanel('reveal', { kind: 'item', item, n, gift: true }); }

  // ---------- finding the sites, once, and remembering them ----------
  const land = (x, z) => { const i = world.colInfo(x, z); return i.h > SEA + 2 && i.h < 78 && !i.lost; };
  function ring(r0, r1, test, salt, from) {
    const s = from || world.spawn; /* v164: a place can be looked for round another place, not only round where you started, so one chapter's ground lies next to the last one's */ const r = U.rng(U.combine(world.seed, salt));
    for (let rr = r0; rr <= r1; rr += 12) { const a0 = r() * Math.PI * 2; for (let k = 0; k < 24; k++) { const a = a0 + k / 24 * Math.PI * 2; const x = Math.round(s.x + Math.cos(a) * rr), z = Math.round(s.z + Math.sin(a) * rr); const v = test(x, z); if (v) return v === true ? { x, z } : v; } }
    return null;
  }
  const flat = (x, z, r) => { let lo = 999, hi = -1; for (let dx = -r; dx <= r; dx += 2) for (let dz = -r; dz <= r; dz += 2) { if (!land(x + dx, z + dz)) return false; const h = world.colInfo(x + dx, z + dz).h; lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo <= 3; };
  const awayFromVillage = (x, z) => !G.village || Math.hypot(x - G.village.x, z - G.village.z) > 45;
  function sites() {
    const c = C(); if (c.sites && c.sites.v === 3) return c.sites;
    /* v167, THE STORY BY REGION (Dude, 11 Dec, after looking at how Pokemon, Zelda and RuneScape lay their stories out: 'make a decision on how to position the story with where you need to go, and the distances').
       Decided: each chapter's places stand round one hub, a few minutes apart on foot, and the next hub is one real journey on, made with what the last chapter gave you.
         HOME   the first village: the brook, Brannock's shore, the mining camp (within about 220 of the start)
         COAST  Marisol's shore is the hub: the ranch stands within about 300 of it, so you leave with Thunderhoof and Gill
         NORTH  the nearest snow to the coast, not to the start; Old Wren's peak within 700 of the snow camp, or a crag raised there
         FAR    the fort far out, and the trapper's zoo beside it instead of back toward home
       Only a game with no places yet is laid out this way. A game already begun keeps its map: moving a camp under a player would break their story. */
    const fresh = !c.sites || !c.sites.mine;
    const S = Object.assign({}, c.sites || {}, { v: 3 }); if (c.sites && c.sites.mine) { const old = c.sites; Object.assign(S, old, { v: 3 }); c.sites = S; if (!S.zoo) { /* add the new places to an older save */ } }
    if (S.mine && S.zoo && S.fort) return S;
    S.mine = S.mine || ring(80, 220, (x, z) => flat(x, z, 6) && awayFromVillage(x, z), 0x31) || { x: Math.round(world.spawn.x + 90), z: Math.round(world.spawn.z) };
    S.diver = S.diver || ring(60, 500, (x, z) => { // a shore with deep water a little way out
      if (!land(x, z) || !awayFromVillage(x, z)) return false;
      for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let ok = true; for (let t = 4; t <= 13 && ok; t++) if (world.colInfo(x + ux * t, z + uz * t).h > SEA - 4) ok = false; if (ok && world.colInfo(x + ux * 2, z + uz * 2).h < SEA + 2) return { x, z, ux, uz }; }
      return false; }, 0x32);
    if (!S.diver) { const f = ring(120, 400, (x, z) => flat(x, z, 10) && awayFromVillage(x, z) && Math.hypot(x - S.mine.x, z - S.mine.z) > 50, 0x3A); if (f) S.diver = { x: f.x - 9, z: f.z, ux: 1, uz: 0, lake: { x: f.x + 3, z: f.z } }; }
    if (fresh && S.diver && !S.ranch) S.ranch = ring(70, 300, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && Math.hypot(x - S.mine.x, z - S.mine.z) > 60 && world.colInfo(x, z).biome === BIOME.PLAINS, 0x43, S.diver) || ring(70, 320, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && Math.hypot(x - S.mine.x, z - S.mine.z) > 60, 0x44, S.diver);
    S.ranch = S.ranch || ring(140, 360, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && Math.hypot(x - S.mine.x, z - S.mine.z) > 60 && world.colInfo(x, z).biome === BIOME.PLAINS, 0x33) || ring(140, 400, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && Math.hypot(x - S.mine.x, z - S.mine.z) > 60, 0x34);
    if (fresh && S.diver && !S.snow) S.snow = ring(120, 2000, (x, z) => world.colInfo(x, z).biome === BIOME.SNOW && flat(x, z, 3), 0x45, S.diver);
    S.snow = S.snow || ring(150, 2000, (x, z) => world.colInfo(x, z).biome === BIOME.SNOW && flat(x, z, 3), 0x35);
    /* v164 (Dude, 11 Dec: 'make the quests way more centric to where you go, so you don't do one thing then bugger off to the other side of the world'). The snow camp and the hermit's peak were each the nearest
       of their kind to the START, which could put them on opposite sides of the map with a sea between. In a new game the peak is the nearest good one to the SNOW CAMP, so the snow chapter and the glider chapter share a country.
       A game already begun keeps the places it has. */
    const peakTest = (x, z) => { // a steep peak with room to glide out from it
      const i = world.colInfo(x, z); if (i.biome !== BIOME.MOUNTAIN || i.h < 76) return false;
      let best = { x, z, h: i.h }; for (let dx = -14; dx <= 14; dx += 2) for (let dz = -14; dz <= 14; dz += 2) { const h = world.colInfo(x + dx, z + dz).h; if (h > best.h) best = { x: x + dx, z: z + dz, h }; }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const nx = Math.round(best.x + Math.cos(a) * 30), nz = Math.round(best.z + Math.sin(a) * 30); const nh = world.colInfo(nx, nz).h;
        if (nh < best.h - 16 && nh > SEA) { let clear = true; for (let t = 6; t < 27 && clear; t += 2) { const tx = Math.round(best.x + Math.cos(a) * t), tz = Math.round(best.z + Math.sin(a) * t); if (world.colInfo(tx, tz).h > best.h - 2 - t * 0.22) clear = false; } if (clear) return { x: best.x, z: best.z, h: best.h, nx, nz, top: best.h - 7 }; } }
      return false; };
    S.peak = S.peak || (S.snow && ring(60, 700, peakTest, 0x41, S.snow));
    if (!S.peak && S.snow) { const f = ring(90, 420, (x, z) => flat(x, z, 8) && awayFromVillage(x, z), 0x42, S.snow); if (f) { const h = world.colInfo(f.x, f.z).h; S.peak = { x: f.x, z: f.z, h: h + 30, nx: f.x + 30, nz: f.z, top: h + 22, crag: true }; } } /* no real peak near the snow: a crag is raised there instead of sending you over the sea for one */
    S.peak = S.peak || ring(150, 2000, peakTest, 0x36);
    if (!S.peak) { const f = ring(260, 700, (x, z) => flat(x, z, 8) && awayFromVillage(x, z), 0x3B); if (f) { const h = world.colInfo(f.x, f.z).h; S.peak = { x: f.x, z: f.z, h: h + 30, nx: f.x + 30, nz: f.z, top: h + 22, crag: true }; } }
    if (fresh && S.snow && world.spawn && !S.fort) { /* Thornhold, the Kinmaster's fortress: at the far end of the same road, past the snow and under the sky city, not back across the map */
      const a = Math.atan2(wd(S.snow.z - world.spawn.z), wd(S.snow.x - world.spawn.x)), P = { x: Math.round(S.snow.x + Math.cos(a) * 520), z: Math.round(S.snow.z + Math.sin(a) * 520) };
      S.fort = ring(20, 460, (x, z) => flat(x, z, 10) && flat(x + 30, z, 10) && flat(x + 60, z, 10) && awayFromVillage(x, z) && Math.hypot(x - S.snow.x, z - S.snow.z) > 260, 0x47, P) || ring(20, 520, (x, z) => land(x, z) && land(x + 40, z) && land(x + 76, z) && Math.hypot(x - S.snow.x, z - S.snow.z) > 260, 0x48, P) || ring(260, 900, (x, z) => land(x, z) && land(x + 40, z) && land(x + 76, z) && awayFromVillage(x, z), 0x49, S.snow); /* no ground on the bearing: then anywhere within reach of the snow, before the far side of the world */ }
    S.fort = S.fort || ring(500, 1000, (x, z) => flat(x, z, 10) && flat(x + 30, z, 10) && flat(x + 60, z, 10) && awayFromVillage(x, z) && awayFromVillage(x + 40, z), 0x3F) || ring(400, 1200, (x, z) => land(x, z) && land(x + 40, z) && land(x + 76, z) && awayFromVillage(x, z), 0x40);
    if (fresh && S.fort && !S.zoo) S.zoo = ring(140, 420, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && [S.mine, S.ranch, S.diver].every(o => !o || Math.hypot(x - o.x, z - o.z) > 70), 0x46, S.fort);
    if (fresh) { S.regions = 1; if (S.snow && world.spawn) S.skyA = Math.atan2(wd(S.snow.z - world.spawn.z), wd(S.snow.x - world.spawn.x)); /* the way the story leaves home: the sky city and the Black Citadel are set out along the same bearing, beyond the snow */ }
    S.zoo = S.zoo || ring(280, 700, (x, z) => flat(x, z, 9) && awayFromVillage(x, z) && [S.mine, S.ranch, S.diver].every(o => !o || Math.hypot(x - o.x, z - o.z) > 70), 0x3C);
    if (S.zoo && world.lost) { // the trapper's country: further out, the way the Lost World lies
      const a = Math.atan2(wd(world.lost.z - S.zoo.z), wd(world.lost.x - S.zoo.x));
      const pick = (d, off, salt) => ring(0, 0, () => false, salt) || (() => { for (let k = 0; k < 30; k++) { const aa = a + off + (k % 2 ? 1 : -1) * k * 0.05; const dd = d + k * 6; const x = Math.round(S.zoo.x + Math.cos(aa) * dd), z = Math.round(S.zoo.z + Math.sin(aa) * dd); if (land(x, z)) return { x, z }; } return { x: Math.round(S.zoo.x + Math.cos(a) * d), z: Math.round(S.zoo.z + Math.sin(a) * d) }; })();
      S.halfA = pick(260, 0.25, 0x3D); S.halfB = pick(330, -0.3, 0x3E); S.country = { x: Math.round((S.halfA.x + S.halfB.x) / 2), z: Math.round((S.halfA.z + S.halfB.z) / 2) };
    }
    c.sites = S; return S;
  }

  // ---------- people ----------
  function personModel(colors, decos) {
    const sp = { shape: 'human', feat: { crest: false, ears: false, horns: false, spikes: false, tail: false, wings: false, bigEyes: false }, colors: Object.assign({ accent: '#c94c4c', dark: '#3a2a20', eye: '#222222' }, colors), size: 1, gen: 0, names: ['person'] };
    const m = KIN.model(sp, 2); for (const d of decos) KIN.decorate(m, d); return m;
  }
  function person(id, name, role, x, z, colors, decos, walk) {
    world.ensureAround(Math.floor(x / CH), Math.floor(z / CH), 0, 99);
    const gy = world.groundY(Math.floor(x), Math.floor(z)) + 1; const m = (KIN.folkFor && KIN.folkFor({ name, role: { miner: 'villager', snow: 'traveller', lost: 'traveller', hermit: 'hermit', keeper: 'keeper', merchant: 'banker', runesmith: 'keeper', rancher: 'villager', hand: 'villager', halfA: 'traveller', halfB: 'hermit', diver: 'villager' }[role] || 'villager', style: 'land', vid: 'camp', i: U.strHash(id) % 997, sp: { colors: colors || {} } })) || (KIN.castModel && KIN.castModel(name)) || personModel(colors, decos);
    const n = { id, name, role: 'camp', job: role, x: x + 0.5, y: gy, z: z + 0.5, yaw: 0, model: m, mesh: R.entityMesh('camp:' + id + (name === 'Pip' ? ':pip' : ''), (mb) => KIN.buildMesh(mb, m)), scale: 1, hover: 0, skyMul: 1, walk: walk || null, t: Math.random() * 10 };
    people.push(n); return n;
  }
  const near = (s, p, r) => s && Math.hypot(wd(s.x - p.x), wd(s.z - p.z)) < r;

  // ---------- stamping the places ----------
  const set = (x, y, z, b) => world.setBlock(x, y, z, b);
  function clearAbove(x, z, y0, h) { for (let y = y0; y <= y0 + h; y++) { const b = world.getBlock(x, y, z); if (b !== B.AIR) set(x, y, z, B.AIR); } }
  function pad(cx, cz, r, y0, mat) { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { for (let y = y0 - 3; y < y0; y++) if (!isSolid(world.getBlock(cx + dx, y, cz + dz))) set(cx + dx, y, cz + dz, B.DIRT); set(cx + dx, y0, cz + dz, mat || B.GRASS); clearAbove(cx + dx, cz + dz, y0 + 1, 8); } }
  // the shaft has to come out through the gallery ceiling, and its ladder has to reach the gallery floor, or you drop in and cannot climb out
  function openShaft(s, bottom) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) set(s.x + dx, bottom + 4, s.z + dz, B.AIR);
    for (let y = bottom; y <= bottom + 4; y++) { set(s.x, y, s.z + 1, B.LADDER); if (y <= bottom + 3) set(s.x, y, s.z + 2, B.BEAM); } // a beam behind the bottom of it, so it reads as one ladder down to the floor
  }
  function stampMine(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    const y0 = world.colInfo(s.x, s.z).h; pad(s.x, s.z, 7, y0, B.GRAVEL);
    // the headframe: four log legs, cross-beams, a plank roof, lamps
    for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = y0 + 1; y <= y0 + 7; y++) set(s.x + a, y, s.z + b, B.LOG);
    for (let i = -2; i <= 2; i++) { set(s.x + i, y0 + 7, s.z - 2, B.LOG); set(s.x + i, y0 + 7, s.z + 2, B.LOG); set(s.x - 2, y0 + 7, s.z + i, B.LOG); set(s.x + 2, y0 + 7, s.z + i, B.LOG); set(s.x + i, y0 + 4, s.z - 2, B.PLANKS); set(s.x + i, y0 + 4, s.z + 2, B.PLANKS); }
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) set(s.x + dx, y0 + 8, s.z + dz, Math.abs(dx) === 3 || Math.abs(dz) === 3 ? B.LOG : B.PLANKS);
    set(s.x, y0 + 9, s.z, B.IRONWALL); set(s.x, y0 + 10, s.z, B.TORCH); // the winding wheel
    for (const [a, b] of [[-2, -2], [2, 2]]) set(s.x + a, y0 + 8 - 1, s.z + b + (b > 0 ? -1 : 1), B.TORCH);
    // the shaft: 3x3, iron-lined, a ladder down one side to the gallery
    const bottom = Math.max(18, y0 - 26);
    for (let y = y0; y >= bottom; y--) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2; if (edge) { if (y < y0) set(s.x + dx, y, s.z + dz, (y % 5 === 0) ? B.BEAM : B.STONE); } else set(s.x + dx, y, s.z + dz, B.AIR);
    }
    for (let y = y0; y >= bottom + 1; y--) set(s.x, y, s.z + 1, B.LADDER);
    for (let y = y0 - 4; y >= bottom; y -= 6) set(s.x - 1, y, s.z - 1, B.TORCH);
    // the gallery: a long room with ore in the walls, props, lamps and the crew's chests
    for (let dx = -9; dx <= 9; dx++) for (let dz = -4; dz <= 4; dz++) for (let y = bottom; y <= bottom + 4; y++) {
      const wall = Math.abs(dx) === 9 || Math.abs(dz) === 4 || y === bottom + 4; const X = s.x + dx, Z = s.z + dz;
      if (y === bottom) { set(X, y - 1, Z, B.STONE); set(X, y, Z, B.AIR); continue; }
      if (wall) { const r = U.hash3(X, y, Z, 0x0E); set(X, y, Z, r < 0.12 ? B.COPPER : r < 0.2 ? B.IRON : r < 0.24 ? B.EMBER : r < 0.255 ? B.VOID : B.STONE); }
      else set(X, y, Z, B.AIR);
    }
    for (const dx of [-6, -2, 2, 6]) { for (let y = bottom; y <= bottom + 3; y++) { set(s.x + dx, y, s.z - 3, B.BEAM); set(s.x + dx, y, s.z + 3, B.BEAM); } for (let dz = -3; dz <= 3; dz++) set(s.x + dx, bottom + 3, s.z + dz, B.PLANKS); set(s.x + dx, bottom + 2, s.z - 2, B.TORCH); }
    openShaft(s, bottom);
    set(s.x + 7, bottom, s.z + 2, B.CHEST); set(s.x + 7, bottom, s.z + 1, B.CHEST);
    const ch = G.chestAt(s.x + 7, bottom, s.z + 2, true); ch.items = { torch: 6, bread: 2, copper: 2 };
    s.bottom = bottom; s.y0 = y0;
    // a hut for the foreman and a cart of ore
    for (let dx = 4; dx <= 7; dx++) for (let dz = -6; dz <= -3; dz++) { const wall = dx === 4 || dx === 7 || dz === -6 || dz === -3; for (let y = y0 + 1; y <= y0 + 3; y++) set(s.x + dx, y, s.z + dz, wall && !(dz === -3 && dx === 5 && y < y0 + 3) ? B.PLANKS : B.AIR); for (let y = y0 + 4; y <= y0 + 4; y++) set(s.x + dx, y, s.z + dz, B.LOG); }
    set(s.x + 6, y0 + 1, s.z - 5, B.FUSION);
    for (const [a, b] of [[-5, 4], [-4, 4], [-5, 5]]) { set(s.x + a, y0 + 1, s.z + b, B.PLANKS); set(s.x + a, y0 + 2, s.z + b, U.hash3(a, b, 1, 2) < 0.5 ? B.COPPER : B.IRON); }
  }
  // The mine dressed as a working one. Above: a braced headframe with a winding wheel, a track from the shaft to a spoil heap with
  // carts on it, stacked timber, sorted ore, lamps. Below: seams of ore running through the gallery walls, a track down the gallery
  // into a drift at each end with timber sets and a working face, lamps on the props. The shaft and its ladder are not touched.
  function dressMine(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    const y0 = s.y0 != null ? s.y0 : world.colInfo(s.x, s.z).h, bottom = s.bottom != null ? s.bottom : Math.max(18, y0 - 26), X = s.x, Z = s.z;
    const air = (x, y, z) => world.getBlock(x, y, z) === B.AIR;
    // --- the camp ---
    for (const [a, b] of [[-2, -2], [-2, 2], [2, 2]]) for (let i = 1; i <= 3; i++) { const x = X + a + Math.sign(a) * i, z = Z + b + Math.sign(b) * i, y = y0 + 7 - i * 2; set(x, y, z, B.LOG); set(x, y + 1, z, B.LOG); if (i === 3) for (let yy = y0 + 1; yy < y; yy++) set(x, yy, z, B.LOG); } // raking legs
    for (const [dx, dy] of [[-1, 9], [1, 9], [-1, 11], [1, 11], [0, 11], [-1, 10], [1, 10]]) set(X + dx, y0 + dy, Z, B.IRONWALL); set(X, y0 + 9, Z, B.IRONWALL); set(X, y0 + 10, Z, B.BEAM); set(X, y0 + 12, Z, B.TORCH); // the winding wheel, upright over the shaft
    for (let d = 3; d <= 9; d++) { const x = X - d; for (let y = y0 - 2; y < y0; y++) if (!isSolid(world.getBlock(x, y, Z))) set(x, y, Z, B.DIRT); set(x, y0, Z, B.GRAVEL); clearAbove(x, Z, y0 + 1, 4); set(x, y0 + 1, Z, d === 5 || d === 8 ? B.CART : B.RAIL); } // the tub road west to the tip
    for (let a = -3; a <= 2; a++) for (let b = -3; b <= 3; b++) { const h = Math.max(0, 3 - Math.round(Math.hypot(a, b * 0.9))); const x = X - 12 + a, z = Z + b; for (let y = y0 - 2; y <= y0; y++) if (!isSolid(world.getBlock(x, y, z))) set(x, y, z, B.GRAVEL); for (let y = y0 + 1; y <= y0 + h; y++) set(x, y, z, y === y0 + h && U.hash3(x, y, z, 5) < 0.4 ? B.RUBBLE : B.GRAVEL); } // the spoil heap
    for (let i = 0; i < 3; i++) { set(X - 6 + i, y0 + 1, Z + 6, B.LOG); set(X - 6 + i, y0 + 1, Z + 7, B.LOG); if (i < 2) set(X - 6 + i, y0 + 2, Z + 6, B.LOG); } // pit props, stacked
    for (const [a, b] of [[-7, -7], [7, 7], [-7, 7], [3, -7]]) if (air(X + a, y0 + 1, Z + b)) set(X + a, y0 + 1, Z + b, B.LAMP);
    for (const [a, b, id] of [[1, 6, B.COPPER], [2, 6, B.IRON], [1, 7, B.IRON], [3, 6, B.CHEST]]) if (air(X + a, y0 + 1, Z + b)) set(X + a, y0 + 1, Z + b, id); // ore sorted by the sheds
    // --- the gallery ---
    const ore = (x, y, z) => { const a = U.mod(x + y * 2, 13), b = U.mod(x * 2 - y * 3 + z, 17), c = U.mod(z * 3 + y * 2 + x, 23); return a < 2 ? B.COPPER : b < 2 ? B.IRON : c === 0 ? B.GOLD : c === 7 ? B.EMBER : null; }; // seams run slantwise through the rock
    for (let dx = -9; dx <= 9; dx++) for (let dz = -4; dz <= 4; dz++) for (let y = bottom + 1; y <= bottom + 4; y++) { const wall = Math.abs(dx) === 9 || Math.abs(dz) === 4 || y === bottom + 4; if (!wall) continue; const x = X + dx, z = Z + dz; const id = world.getBlock(x, y, z); if (id === B.STONE || id === B.COPPER || id === B.IRON || id === B.EMBER) set(x, y, z, ore(x, y, z) || B.STONE); }
    const drift = (sg) => { // a heading driven on from the end of the gallery: three wide, timbered, ending in a face of broken rock and ore
      for (let d = 9; d <= 15; d++) for (let dz = -2; dz <= 2; dz++) for (let y = bottom - 1; y <= bottom + 3; y++) { const x = X + sg * d, z = Z + dz; const inside = Math.abs(dz) <= 1 && y >= bottom && y <= bottom + 2 && d < 15;
        set(x, y, z, inside ? B.AIR : (y >= bottom && ore(x, y, z)) || B.STONE); }
      for (const d of [10, 13]) { for (let y = bottom; y <= bottom + 1; y++) for (const dz of [-1, 1]) set(X + sg * d, y, Z + dz, B.BEAM); for (let dz = -1; dz <= 1; dz++) set(X + sg * d, bottom + 2, Z + dz, B.PLANKS); }
      set(X + sg * 14, bottom, Z, B.RUBBLE); set(X + sg * 14, bottom, Z + 1, B.RUBBLE); set(X + sg * 14, bottom + 1, Z + 1, sg > 0 ? B.GOLD : B.EMBER); set(X + sg * 15, bottom + 1, Z, sg > 0 ? B.GOLD : B.VOID); set(X + sg * 15, bottom, Z - 1, B.COPPER); set(X + sg * 12, bottom + 1, Z - 1, B.TORCH); };
    drift(-1); drift(1);
    for (let dx = -13; dx <= 12; dx++) { const x = X + dx; if (!air(x, bottom, Z - 2) && Math.abs(dx) < 9) continue; const z = Math.abs(dx) >= 9 ? Z : Z - 2; if (Math.abs(dx) === 9) { set(x, bottom, Z - 1, B.RAIL); } if (air(x, bottom, z)) set(x, bottom, z, dx === -11 || dx === 5 ? B.CART : B.RAIL); } // the tub road: along the north side of the gallery, turning into each drift
    for (const dx of [-6, -2, 2, 6]) if (air(X + dx, bottom + 2, Z + 2)) set(X + dx, bottom + 2, Z + 2, B.TORCH);
    for (const [dx, dz] of [[-8, 3], [8, -3]]) if (air(X + dx, bottom, Z + dz)) set(X + dx, bottom, Z + dz, B.LAMP);
    for (const [dx, dz, id] of [[-7, 3, B.BEAM], [-6, 3, B.BEAM], [5, 3, B.CHEST]]) if (air(X + dx, bottom, Z + dz)) set(X + dx, bottom, Z + dz, id);
  }
  function stampDiver(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    if (s.lake) { // no deep shore near enough: Marisol dug herself a lake
      world.ensureAround(Math.floor(s.lake.x / CH), Math.floor(s.lake.z / CH), 1, 99);
      for (let dx = -12; dx <= 12; dx++) for (let dz = -9; dz <= 9; dz++) { const e = (dx * dx) / 144 + (dz * dz) / 81; if (e > 1) continue; const X = s.lake.x + dx, Z = s.lake.z + dz; const depth = Math.round(2 + 6 * (1 - e)); const gy = world.groundY(X, Z);
        for (let y = gy + 6; y > SEA; y--) set(X, y, Z, B.AIR); for (let y = SEA; y > SEA - depth; y--) set(X, y, Z, B.WATER); set(X, SEA - depth, Z, e < 0.7 ? B.SAND : B.GRAVEL); }
      s.lake = null;
    }
    const y0 = SEA + 1; const ux = s.ux, uz = s.uz; const px = -uz, pz = ux; // along the shore
    // the pier: a plank walkway on log stilts, out past the drop-off, with a roofed platform at the end
    for (let t = 0; t <= 10; t++) for (let w = -1; w <= 1; w++) { const x = s.x + ux * t + px * w, z = s.z + uz * t + pz * w; set(x, y0, z, B.PLANKS); clearAbove(x, z, y0 + 1, 4); if (w !== 0 && t % 3 === 0) for (let y = y0 - 1; y > 1 && (world.getBlock(x, y, z) === B.WATER || world.getBlock(x, y, z) === B.AIR); y--) set(x, y, z, B.LOG); }
    for (let t = 8; t <= 12; t++) for (let w = -2; w <= 2; w++) { const x = s.x + ux * t + px * w, z = s.z + uz * t + pz * w; set(x, y0, z, B.PLANKS); if (Math.abs(w) === 2 && (t === 8 || t === 12)) { for (let y = y0 + 1; y <= y0 + 3; y++) set(x, y, z, B.LOG); } set(x, y0 + 4, z, Math.abs(w) === 2 || t === 8 || t === 12 ? B.LOG : B.LEAVES); }
    set(s.x + ux * 12 + px * 2, y0 + 1, s.z + uz * 12 + pz * 2, B.TORCH); set(s.x + ux * 8 - px * 2, y0 + 1, s.z + uz * 8 - pz * 2, B.TORCH);
    // the hut on the shore
    const hx = s.x - ux * 4, hz = s.z - uz * 4; const hy = world.colInfo(hx, hz).h; pad(hx, hz, 3, hy, B.SAND);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const wall = Math.abs(dx) === 2 || Math.abs(dz) === 2; for (let y = hy + 1; y <= hy + 3; y++) set(hx + dx, y, hz + dz, wall && !(dx === ux * 2 && dz === uz * 2 && y < hy + 3) ? B.PLANKS : B.AIR); set(hx + dx, hy + 4, hz + dz, B.LEAVES); }
    set(hx, hy + 5, hz, B.LOG);
    // the sunken chest, out in the deep
    const cx = s.x + ux * 14, cz = s.z + uz * 14; let ch = world.groundY(cx, cz, SEA + 2); while (ch > 1 && world.getBlock(cx, ch, cz) === B.WATER) ch--; set(cx, ch + 1, cz, B.CHEST); set(cx + 1, ch + 1, cz, B.CORAL_R); set(cx - 1, ch + 1, cz, B.CORAL_Y);
    const c = G.chestAt(cx, ch + 1, cz, true); c.items = { pearl: 3, coral: 4, gold: 1 }; c.treasure = true; s.chest = { x: cx, y: ch + 1, z: cz };
    pierWays(s);
  }
  // ways on and off the pier: a ladder up the bank at the land end (into the hut door), and one down to the sea floor at the far end
  function pierWays(s) {
    const y0 = SEA + 1, ux = s.ux, uz = s.uz; let changed = false;
    const put = (x, y, z, id) => { if (world.getBlock(x, y, z) !== id) { set(x, y, z, id); changed = true; } };
    const lx = s.x - ux, lz = s.z - uz; let g = y0; // the real top of the bank, whatever has grown over it since
    while (g < y0 + 40) { const b = world.getBlock(lx, g + 1, lz); if (isSolid(b) || b === B.LADDER) g++; else break; }
    if (g > y0) { for (let y = y0 + 1; y <= g; y++) put(lx, y, lz, B.LADDER); for (let y = y0 + 1; y <= g + 2; y++) put(s.x, y, s.z, B.AIR); for (let y = g + 1; y <= g + 2; y++) { put(lx, y, lz, B.AIR); const bx = lx - ux, bz = lz - uz; if (isSolid(world.getBlock(bx, y, bz))) put(bx, y, bz, B.AIR); } }
    const ex = s.x + ux * 13, ez = s.z + uz * 13; let fy = y0; while (fy > 1 && !isSolid(world.getBlock(ex, fy - 1, ez))) fy--;
    for (let y = fy; y <= y0; y++) put(ex, y, ez, B.LADDER);
    for (let y = y0 + 1; y <= y0 + 2; y++) put(ex, y, ez, B.AIR);
    return changed;
  }


  function stampRanch(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    const y0 = world.colInfo(s.x, s.z).h; pad(s.x, s.z, 9, y0);
    // the barn: plank walls, log frame, a pitched roof
    const bx = s.x - 6, bz = s.z;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -4; dz <= 4; dz++) { const wall = Math.abs(dx) === 3 || Math.abs(dz) === 4; const corner = Math.abs(dx) === 3 && Math.abs(dz) === 4;
      for (let y = y0 + 1; y <= y0 + 4; y++) set(bx + dx, y, bz + dz, wall ? (corner ? B.LOG : (dx === 3 && Math.abs(dz) <= 1 && y <= y0 + 3) ? B.AIR : B.PLANKS) : B.AIR);
      for (let k = 0; k <= 3; k++) if (Math.abs(dx) <= 3 - k) set(bx + dx, y0 + 5 + k, bz + dz, Math.abs(dx) === 3 - k ? B.LOG : B.AIR); }
    set(bx + 2, y0 + 1, bz + 3, B.CHEST); const c = G.chestAt(bx + 2, y0 + 1, bz + 3, true); c.items = { bread: 3, berry: 6 };
    set(bx + 4, y0 + 2, bz + 2, B.TORCH); set(bx + 4, y0 + 2, bz - 2, B.TORCH);
    // a water trough and hay
    for (let i = -1; i <= 1; i++) { set(s.x + 1 + i, y0 + 1, s.z - 9, B.PLANKS); } set(s.x + 1, y0 + 1, s.z - 9, B.WATER);
    s.pen = { x: s.x + 4, z: s.z }; s.y0 = y0;
  }
  function stampSnow(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    const y0 = world.colInfo(s.x, s.z).h; pad(s.x, s.z, 4, y0, B.SNOW);
    for (let k = 0; k < 4; k++) for (let dx = -3 + k; dx <= 3 - k; dx++) for (let dz = -3 + k; dz <= 3 - k; dz++) if (Math.abs(dx) === 3 - k || Math.abs(dz) === 3 - k) set(s.x + 6 + dx, y0 + 1 + k, s.z + dz, k === 3 ? B.LOG : B.PLANKS);
    set(s.x + 3, y0 + 1, s.z, B.AIR); set(s.x + 3, y0 + 2, s.z, B.AIR); set(s.x, y0 + 1, s.z, B.CAMPFIRE);
  }
  // where Tam got lost: the same spot every session, and always on land you can stand on (never out on the water or up a cliff face)
  // a dark hold near the snow camp: if there is one, that is where the Bound took Tam
  function tamHold(s) { if (!s || typeof Keeps === 'undefined') return null; let best = null, bd = 1e9; for (const k of Keeps.sites()) { if (k.core || (k.i || 0) > 2) continue; const d = Math.hypot(k.x - s.x, k.z - s.z); if (d < bd) { bd = d; best = k; } } if (C().sites && C().sites.regions && bd > 320) return null; /* v167: in a game laid out by region, a keep more than a few minutes from the snow camp is not Tam's prison. He is found in the snow instead, as the story first had it, and the keeps wait for their own chapter */ return best; } /* always one of the first three holds you meet: whichever of them is nearest the snow camp */
  const holdStamped = (k) => world.getBlock(k.x + 8, k.y + 2, k.z) === B.FORTSTONE;
  // his cell: iron bars in the front corner of the courtyard, and a roof
  function cellBlocks(L, fn) { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { for (let y = L.y + 1; y <= L.y + 2; y++) if (dx || dz) fn(L.x + dx, y, L.z + dz); fn(L.x + dx, L.y + 3, L.z + dz); } }
  function cellOpen(L) { if (!L.hold) return true; return world.getBlock(L.x + 1, L.y + 1, L.z) !== B.IRONWALL; }
  function lostOf(s) {
    if (!s) return null; if (s.lost && s.lost.v === 6) return s.lost;
    { const k = tamHold(s); if (k) { const was = s.lost; s.lost = { x: k.x + 12, z: k.z - 10, y: k.y, hold: k.id, holdName: k.name, v: 6, moved: !!was && (was.x !== k.x + 12 || was.z !== k.z - 10) }; /* v310 the keep is bigger: the cage stands in the yard's front corner, clear of the hall */ /* the cage stands in the yard's back corner, clear of the keep's wall */ return s.lost; } }
    const was = s.lost; const r = U.rng(U.combine(s.x, s.z, 0x5A)); let fallback = null;
    // the real ground, not the map's guess: no water on it, above the sea
    const dry = (x, z) => { world.ensureAround(Math.floor(x / CH), Math.floor(z / CH), 0, 4); const gy = world.groundY(x, z); if (!(gy > SEA + 1)) return false; const top = world.getBlock(x, gy, z), up = world.getBlock(x, gy + 1, z); return top !== B.WATER && up !== B.WATER; };
    const flatAt = (x, z) => { const h = world.colInfo(x, z).h; for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (Math.abs(world.colInfo(x + dx, z + dz).h - h) > 2) return false; return true; };
    // he went out after a white Kin into the snow: a snowfield spot first, any dry flat ground if the snow runs out
    for (let i = 0; i < 60; i++) {
      const a = r() * Math.PI * 2, d = 50 + r() * 35; const x = Math.round(s.x + Math.cos(a) * d), z = Math.round(s.z + Math.sin(a) * d);
      if (!land(x, z) || !flatAt(x, z) || !dry(x, z)) continue;
      if (world.colInfo(x, z).biome === BIOME.SNOW) { s.lost = { x, z, v: 4, moved: !!was && (x !== was.x || z !== was.z) }; return s.lost; }
      if (!fallback) fallback = { x, z };
    }
    const f = fallback || { x: s.x + 25, z: s.z }; s.lost = { x: f.x, z: f.z, v: 4, moved: !!was && (f.x !== was.x || f.z !== was.z) }; return s.lost;
  }


  function stampShelter(s) { const L = lostOf(s); world.ensureAround(Math.floor(L.x / CH), Math.floor(L.z / CH), 0, 99); const y0 = world.groundY(L.x, L.z); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) { set(L.x + dx, y0 + 1, L.z + dz, B.SNOW); if ((dx + dz) % 2) set(L.x + dx, y0 + 2, L.z + dz, B.SNOW); } set(L.x + 2, y0 + 1, L.z, B.AIR); set(L.x - 1, y0 + 1, L.z - 1, B.TORCH); L.y0 = y0; }
  /* v161: a way up the peak. The glider quest needs you on the summit, and a mountain here often rises two and three blocks at a step near the top, which nobody can walk.
     A stone stair two wide is walked down from the summit on the side away from the nest, a block a pace on solid footing, until the mountain's own slope can be walked. Found by the sweep of 11 Dec. */
  function peakStair(s) { world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 4, 99); /* and no cloud sits on Old Wren's mountain: a sky island over the summit buried the top and stood between the peak and the nest */ for (let dx = -40; dx <= 40; dx++) for (let dz = -40; dz <= 40; dz++) { if (dx * dx + dz * dz > 1600) continue; for (let y = s.h - 12; y <= Math.min(WH - 2, s.h + 14); y++) if (world.getBlock(s.x + dx, y, s.z + dz) === B.CLOUD) set(s.x + dx, y, s.z + dz, B.AIR); } let top = s.h; for (let y = s.h + 3; y > s.h - 12; y--) { const b = world.getBlock(s.x, y, s.z); if (b !== B.AIR && b !== B.TORCH && isSolid(b)) { top = y; break; } } /* the summit as it really stands: the height noted when the peak was first made can be a few blocks out, and a sky island may hang over it */ const a = Math.atan2(s.z - s.nz, s.x - s.nx), ux = Math.cos(a), uz = Math.sin(a), px = -uz, pz = ux;
    const notGround = (b) => b === B.AIR || b === B.WATER || b === B.CLOUD || !isSolid(b) || isLeaf(b) || isTrunk(b), /* cloudstone is not ground: a sky island can sit round a summit, and a stair that stopped on it led nowhere */ ground = (x, z, from) => { for (let y = from; y > Math.max(1, from - 60); y--) if (!notGround(world.getBlock(x, y, z))) return y; return Math.max(1, from - 60); };
    let cur = top, easy = 0; for (let j = 1; j <= 90 && easy < 10; j++) { const cx = Math.round(s.x + ux * j), cz = Math.round(s.z + uz * j), g = ground(cx, cz, cur + 4), ty = g < cur - 1 ? cur - 1 : g > cur + 1 ? cur + 1 : g; if (ty < 3) break; easy = ty === g ? easy + 1 : 0;
      for (const w of [0, 1]) { const x = Math.round(s.x + ux * j + px * w), z = Math.round(s.z + uz * j + pz * w); for (const [xx, zz] of [[x, z], [x + 1, z]]) { const gg = ground(xx, zz, ty); for (let y = gg + 1; y <= ty; y++) set(xx, y, zz, B.STONE); for (let y = ty + 1; y <= ty + 3; y++) { const b = world.getBlock(xx, y, zz); if (b !== B.AIR && b !== B.TORCH) set(xx, y, zz, B.AIR); } } } cur = ty; } }
  function realTop(s) { for (let y = Math.min(WH - 3, s.h + 4); y > s.h - 20; y--) { const b = world.getBlock(s.x, y, s.z); if (b !== B.AIR && b !== B.TORCH && b !== B.CLOUD && isSolid(b)) return y; } return world.groundY(s.x, s.z); }
  /* the nest pillar raised to where it was meant to stand, seven below the summit, with a torch at each corner of its crown so it shows against the hill by day and burns by night. For a peak stamped before v170 */
  function nestRaise(s) { world.ensureAround(Math.floor(s.nx / CH), Math.floor(s.nz / CH), 2, 99); const top = realTop(s), old = s.top || 0, tt = Math.max(old, top - 7);
    if (tt > old) { for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) if (world.getBlock(s.nx + dx, old + 1, s.nz + dz) === B.LOG) set(s.nx + dx, old + 1, s.nz + dz, B.AIR);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (dx * dx + dz * dz > 6) continue; for (let y = Math.max(1, old - 1); y <= tt; y++) set(s.nx + dx, y, s.nz + dz, y >= tt - 1 ? B.MOSS : B.STONE); clearAbove(s.nx + dx, s.nz + dz, tt + 1, 6); }
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) set(s.nx + dx, tt + 1, s.nz + dz, B.LOG); set(s.nx, tt + 1, s.nz, B.AIR); s.top = tt; }
    for (const [dx, dz] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) if (world.getBlock(s.nx + dx, s.top + 1, s.nz + dz) === B.AIR) set(s.nx + dx, s.top + 1, s.nz + dz, B.TORCH);
    const st = realTop(s); if (world.getBlock(s.x, st + 1, s.z) === B.AIR) set(s.x, st + 1, s.z, B.TORCH); s.peakY = st; }
  function stampPeak(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 2, 99); world.ensureAround(Math.floor(s.nx / CH), Math.floor(s.nz / CH), 1, 99);
    if (s.crag) { // no peak tall enough nearby: a crag of stone, steep but climbable by jumping its ledges
      const g0 = world.colInfo(s.x, s.z).h;
      for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++) { const d = Math.hypot(dx, dz); const hgt = Math.round((s.h - g0) * Math.max(0, 1 - d / 9.5) ** 0.8 + (U.hash3(s.x + dx, 3, s.z + dz, 9) - 0.5) * 2); if (hgt <= 0) continue; const X = s.x + dx, Z = s.z + dz; const gy = world.groundY(X, Z); for (let y = gy + 1; y <= g0 + hgt; y++) set(X, y, Z, U.hash3(X, y, Z, 4) < 0.15 ? B.MOSS : B.STONE); if (g0 + hgt >= s.h - 6) set(X, g0 + hgt, Z, B.SNOW); }
      s.crag = false;
    }
    const top = realTop(s); set(s.x, top + 1, s.z, B.TORCH); s.peakY = top; /* v170: the summit as it really stands. The old reading came back about fifteen blocks low (77 on a 92 block peak in every world tried), so the torch was buried in the rock and the nest pillar, set seven below it, was a stub among the trees that nobody could pick out */
    // the nest pillar: 5 wide at the top, sheer stone, no way up but from the air
    const gy = world.groundY(s.nx, s.nz); const tt = Math.max(gy + 8, top - 7); s.top = tt;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const r2 = dx * dx + dz * dz; if (r2 > 6) continue; for (let y = world.groundY(s.nx + dx, s.nz + dz); y <= tt; y++) set(s.nx + dx, y, s.nz + dz, y >= tt - 1 ? B.MOSS : B.STONE); clearAbove(s.nx + dx, s.nz + dz, tt + 1, 6); }
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) set(s.nx + dx, tt + 1, s.nz + dz, B.LOG); // the nest
    set(s.nx, tt + 1, s.nz, B.AIR);
  }

  function stampZoo(s) {
    world.ensureAround(Math.floor(s.x / CH), Math.floor(s.z / CH), 1, 99);
    const y0 = world.colInfo(s.x, s.z).h; pad(s.x, s.z, 10, y0, B.GRAVEL);
    // a yard fence, a painted gate, three iron-barred cages with glass roofs; the big one holds the dinosaur
    for (let i = -10; i <= 10; i++) for (const [x, z] of [[s.x + i, s.z - 10], [s.x + i, s.z + 10], [s.x - 10, s.z + i], [s.x + 10, s.z + i]]) { if (Math.abs(i) <= 1 && z === s.z + 10) continue; set(x, y0 + 1, z, (i + 10) % 4 === 0 ? B.LOG : B.PLANKS); if ((i + 10) % 4 === 0) set(x, y0 + 2, z, B.TORCH); }
    for (const dx of [-2, 2]) for (let y = y0 + 1; y <= y0 + 5; y++) set(s.x + dx, y, s.z + 10, B.LOG); for (let dx = -2; dx <= 2; dx++) set(s.x + dx, y0 + 6, s.z + 10, dx % 2 ? B.CORAL_R : B.CORAL_Y);
    const cage = (cx, cz, r, h) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const edge = Math.abs(dx) === r || Math.abs(dz) === r; for (let y = y0 + 1; y <= y0 + h; y++) set(cx + dx, y, cz + dz, edge ? ((dx + dz) % 2 === 0 || y === y0 + h ? B.IRONWALL : B.GLASS) : B.AIR); set(cx + dx, y0 + h + 1, cz + dz, edge ? B.IRONWALL : B.GLASS); set(cx + dx, y0, cz + dz, edge ? B.GRAVEL : B.GRASS); } };
    cage(s.x, s.z - 4, 4, 6); cage(s.x - 7, s.z + 3, 2, 3); cage(s.x + 7, s.z + 3, 2, 3);
    set(s.x - 7, y0 + 1, s.z + 3, B.FERN); set(s.x + 7, y0 + 1, s.z + 3, B.BERRY); set(s.x - 2, y0 + 1, s.z - 6, B.FERN); set(s.x + 2, y0 + 1, s.z - 2, B.FERN);
    s.y0 = y0; s.dino = { x: s.x, z: s.z - 4 };
  }
  // ---------- Thornhold: the Kinmaster's fortress, a run of rooms that each want something you have learned ----------
  function stampFort(s) {
    const X0 = s.x, Z0 = s.z; for (let cx = -1; cx <= 4; cx++) world.ensureAround(Math.floor((X0 + cx * 20) / CH), Math.floor(Z0 / CH), 2, 99);
    const y0 = world.colInfo(X0 + 30, Z0).h; s.y0 = y0; const F = B.FORTSTONE;
    const box = (x0, x1, z0, z1, ya, yb, b) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = ya; y <= yb; y++) set(X0 + x, y, Z0 + z, b); };
    for (let x = -24; x <= 80; x++) for (let z = -14; z <= 14; z++) { const X = X0 + x, Z = Z0 + z; for (let y = y0 + 1; y <= y0 + 22; y++) if (world.getBlock(X, y, Z) !== B.AIR) set(X, y, Z, B.AIR); for (let y = y0 - 4; y <= y0; y++) set(X, y, Z, y === y0 ? B.GRAVEL : B.STONE); }
    world.fellCrowns(X0 - 24, Z0 - 14, X0 + 80, Z0 + 14, (x, y, z) => { if (isTreeBlock(world.getBlock(x, y, z))) set(x, y, z, B.AIR); });
    box(-1, 76, -9, 9, y0 + 1, y0 + 15, F); box(0, 75, -8, 8, y0 + 1, y0 + 14, B.AIR); box(-1, 76, -9, 9, y0 - 12, y0, F);
    for (let x = -1; x <= 76; x += 2) { set(X0 + x, y0 + 16, Z0 - 9, F); set(X0 + x, y0 + 16, Z0 + 9, F); }
    // the face of it: square towers at the corners and flanking the gate, buttresses along the long walls, banners, thorns crawling up round the gate
    for (const [tx, tz] of [[-3, -11], [-3, 11], [78, -11], [78, 11], [-3, -4], [-3, 4]]) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { for (let y = y0 - 2; y <= y0 + 19; y++) set(X0 + tx + a, y, Z0 + tz + b, F); if ((a + b) % 2) set(X0 + tx + a, y0 + 20, Z0 + tz + b, F); } set(X0 + tx, y0 + 20, Z0 + tz, F); set(X0 + tx, y0 + 21, Z0 + tz, B.TORCH); }
    for (const z of [-10, 10]) for (let x = 8; x <= 70; x += 12) { for (let y = y0 + 1; y <= y0 + 13; y++) set(X0 + x, y, Z0 + z, F); set(X0 + x, y0 + 14, Z0 + z, F); set(X0 + x, y0 + 10, Z0 + z + (z < 0 ? -1 : 1), B.BANNER); }
    for (const z of [-7, 7]) set(X0 - 2, y0 + 12, Z0 + z, B.BANNER);
    for (const [vx, vy, vz] of [[-2, 1, 2], [-2, 2, 2], [-2, 3, 3], [-2, 1, -2], [-2, 2, -3], [-2, 4, -2], [-2, 5, 1], [-2, 6, 2]]) if (world.getBlock(X0 + vx, y0 + vy, Z0 + vz) === B.AIR) set(X0 + vx, y0 + vy, Z0 + vz, B.THORN);
    const wallAt = (x) => box(x, x, -8, 8, y0 + 1, y0 + 14, F);
    // room 1: the gate of thorns, then a ladder up to the launch ledge
    box(-1, -1, -1, 1, y0 + 1, y0 + 3, B.THORN); for (const z of [-3, 3]) set(X0 - 2, y0 + 3, Z0 + z, B.TORCH);
    box(0, 7, -8, 8, y0, y0, B.GRAVEL); for (let y = y0 + 1; y <= y0 + 9; y++) set(X0 + 7, y, Z0 + 4, B.LADDER); set(X0 + 2, y0 + 3, Z0 - 7, B.TORCH); set(X0 + 2, y0 + 3, Z0 + 7, B.TORCH);
    // room 2: the pit; a ledge at the top, water far below, the landing on the far side
    box(9, 29, -8, 8, y0 - 11, y0, B.AIR); box(9, 29, -8, 8, y0 - 12, y0 - 12, F); box(9, 29, -8, 8, y0 - 11, y0 - 9, B.WATER);
    box(8, 11, -8, 8, y0 - 11, y0 + 8, F); box(8, 8, -8, 8, y0 + 9, y0 + 14, F); box(8, 8, 3, 5, y0 + 9, y0 + 11, B.AIR); for (let y = y0 + 1; y <= y0 + 8; y++) set(X0 + 7, y, Z0 + 4, B.LADDER);
    for (let y = y0 - 8; y <= y0 + 8; y++) set(X0 + 12, y, Z0, B.LADDER);
    box(26, 29, -8, 8, y0 - 11, y0 + 4, F); set(X0 + 10, y0 + 9, Z0 + 4, B.TORCH); set(X0 + 28, y0 + 5, Z0 - 6, B.TORCH); set(X0 + 28, y0 + 5, Z0 + 6, B.TORCH);
    for (let x = 13; x <= 25; x += 4) set(X0 + x, y0 + 14, Z0, B.MOONGLOW);
    // room 3: the flooded hall, floor to ceiling
    wallAt(30); box(30, 30, -1, 1, y0 + 5, y0 + 7, B.AIR); box(31, 43, -8, 8, y0 + 1, y0 + 4, F); box(31, 43, -8, 8, y0 + 5, y0 + 14, B.WATER);
    for (let x = 33; x <= 41; x += 4) set(X0 + x, y0 + 5, Z0 + 7, B.CORAL_B);
    // room 4: the dead machine gate (Spark); room 5: the rubble (Stone)
    wallAt(44); box(44, 44, -1, 1, y0 + 5, y0 + 7, B.AIR); box(45, 75, -8, 8, y0 + 1, y0 + 4, F);
    wallAt(52); box(52, 52, -1, 1, y0 + 5, y0 + 7, B.DEADGATE); set(X0 + 48, y0 + 7, Z0 - 7, B.TORCH); set(X0 + 48, y0 + 7, Z0 + 7, B.TORCH);
    wallAt(60); box(60, 60, -1, 1, y0 + 5, y0 + 7, B.RUBBLE); box(57, 59, -2, 2, y0 + 5, y0 + 5, B.RUBBLE); set(X0 + 55, y0 + 7, Z0 - 7, B.TORCH);
    // the throne room: a long carpet, pillars with lamps, a gold throne
    for (let x = 61; x <= 74; x++) set(X0 + x, y0 + 4, Z0, B.CORAL_R);
    for (let x = 63; x <= 73; x += 5) for (const z of [-5, 5]) { box(x, x, z, z, y0 + 5, y0 + 13, F); set(X0 + x, y0 + 10, Z0 + z + (z < 0 ? 1 : -1), B.TORCH); }
    box(74, 74, -1, 1, y0 + 5, y0 + 5, B.GOLD); box(75, 75, -1, 1, y0 + 5, y0 + 8, B.GOLD); set(X0 + 74, y0 + 9, Z0, B.MOONGLOW);
    s.throne = { x: X0 + 72, z: Z0 }; s.floorY = y0 + 4;
    set(X0 + 70, y0 + 5, Z0 + 3, B.DARKTABLE); // his own table: the only one that takes dark materials
    // the canyon in front, and the broken bridge over it
    for (let x = -16; x <= -9; x++) for (let z = -40; z <= 40; z++) { const X = X0 + x, Z = Z0 + z; const gy = world.groundY(X, Z, y0 + 30); for (let y = y0 - 12; y <= Math.max(gy, y0) + 4; y++) set(X, y, Z, y <= y0 - 10 ? B.WATER : B.AIR); set(X, y0 - 13, Z, B.STONE); }
    for (const x of [-16, -9]) for (const z of [-1, 0, 1]) set(X0 + x, y0, Z0 + z, B.PLANKS);
    s.bridge = { x0: X0 - 16, x1: X0 - 9, z: Z0, y: y0 }; s.merchant = { x: X0 - 20, z: Z0 + 3 };
  }
  function fixBridge(s) { const b = s.bridge; for (let x = b.x0; x <= b.x1; x++) for (const dz of [-1, 0, 1]) set(x, b.y, b.z + dz, B.PLANKS); for (let x = b.x0; x <= b.x1; x += 2) for (const dz of [-2, 2]) set(x, b.y + 1, b.z + dz, B.LOG); }
  const GATES = { [B.THORN]: ['Flame', 'burns the thorns away'], [B.DEADGATE]: ['Spark', 'jolts the dead gate back to life: it grinds open'], [B.RUBBLE]: ['Stone', 'smashes the rubble flat'] };
  function tryGate(hit) {
    const g = GATES[hit.id]; if (!g) return false;
    try { if (typeof Citadel !== 'undefined' && Citadel.heistGate && Citadel.heistGate(hit)) return true; } catch (e) {} /* v316 in the Citadel's dead ground the gates are yours to open, not a Kin's */
    const k = G.activeKin(); const els = k ? KIN.dominant(k.sp.elem, 2) : [];
    if (!k || !els.includes(g[0])) { UI.toast(`${BLOCKS[hit.id].name}: nothing you have can move it. A ${g[0]} Kin in the lead could.`, 'bad'); return true; }
    const seen = new Set(), q = [[hit.x, hit.y, hit.z]]; let n = 0;
    while (q.length && n < 80) { const [x, y, z] = q.pop(); const key = x + ',' + y + ',' + z; if (seen.has(key)) continue; seen.add(key); if (world.getBlock(x, y, z) !== hit.id) continue; set(x, y, z, B.AIR); n++; for (const [a, b, c2] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) q.push([x + a, y + b, z + c2]); }
    G.meshPass(99); UI.sfx(hit.id === B.THORN ? 'fuse' : 'break'); UI.toast(`${KIN.name(k)} ${g[1]}.`, 'good'); return true;
  }
  function stampTent(at) { world.ensureAround(Math.floor(at.x / CH), Math.floor(at.z / CH), 0, 99); const y0 = world.groundY(at.x, at.z); for (let k = 0; k < 3; k++) for (let dx = -2 + k; dx <= 2 - k; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) === 2 - k) set(at.x + 3 + dx, y0 + 1 + k, at.z + dz, B.PLANKS); set(at.x, y0 + 1, at.z, B.CAMPFIRE); }
  // ---------- each frame ----------
  function update(dt, p, inBattle) {
    try { gillTick(dt); sailTick(dt); } catch (e) { console.warn('gill off:', e.message); }
    if (!onEarth()) { people.length = 0; return; }
    const S = sites(); const c = C();
    tick += dt; if (tick > 0.4) { tick = 0;
      if (near(S.mine, p, 90) && !c.st_mine) { c.st_mine = true; stampMine(S.mine); G.meshPass(99); }
      if (near(S.mine, p, 90) && c.st_mine && !c.mineLook1) { c.mineLook1 = true; dressMine(S.mine); G.meshPass(99); }
      else if (near(S.mine, p, 90) && c.st_mine && !c.mineBeams) { c.mineBeams = true; const m = S.mine, h0 = world.colInfo(m.x, m.z).h; for (let dx = -16; dx <= 16; dx++) for (let dz = -9; dz <= 9; dz++) for (let y = 8; y < h0 - 2; y++) if (world.getBlock(m.x + dx, y, m.z + dz) === B.LOG) set(m.x + dx, y, m.z + dz, B.BEAM); G.meshPass(99); } /* worlds stamped with log props underground: they drew as tree roots. Timber beams now */
      else if (near(S.mine, p, 90) && c.st_mine && !c.mineShaftFix2) { c.mineShaftFix2 = true; const m = S.mine; openShaft(m, Math.max(18, world.colInfo(m.x, m.z).h - 26)); G.meshPass(99); } // worlds stamped before the fix: the plug over the shaft comes out
      if (S.diver && near(S.diver, p, 90) && !c.st_diver) { c.st_diver = true; stampDiver(S.diver); G.meshPass(99); }
      else if (S.diver && near(S.diver, p, 60) && c.st_diver && pierWays(S.diver)) G.meshPass(99); // keeps the pier ladders whole, old worlds included (terrain can fill in after the stamp)
      if (S.ranch && near(S.ranch, p, 90) && !c.st_ranch) { c.st_ranch = true; stampRanch(S.ranch); G.meshPass(99); }
      if (S.snow && near(S.snow, p, 90) && !c.st_snow) { c.st_snow = true; stampSnow(S.snow); G.meshPass(99); }
      if (S.snow && c.frost === 1 && lostOf(S.snow) && near(lostOf(S.snow), p, 70)) { const L = lostOf(S.snow), at = L.x + ',' + L.z; if (L.hold) { const k = Keeps.sites().find(x => x.id === L.hold); if (k && holdStamped(k) && c.cellAt !== at) { c.cellAt = at; c.st_shelter = true; c.shelterAt = at; cellBlocks(L, (x, y, z) => set(x, y, z, B.IRONWALL)); G.meshPass(99); }
          // the cell door gives once his warriors are down (or the hold is yours)
          if (k && c.cellAt === at && !c.cellOpen && ((Combat.forHold(k.id).length && Combat.standingIn(k.id) === 0) || Keeps.gates(k.id) >= 4 || Keeps.isTaken(k.id))) { c.cellOpen = true; cellBlocks(L, (x, y, z) => set(x, y, z, B.AIR)); G.meshPass(99); UI.sfx('quest'); UI.toast('Every warrior in the hold is down. Out in the yard the lock on the cage drops open: Tam is in there, in the front corner by the wall.', 'good'); } }
        else if (!c.st_shelter || (c.shelterAt ? c.shelterAt !== at : L.moved)) { c.st_shelter = true; c.shelterAt = at; stampShelter(S.snow); G.meshPass(99); } else if (!c.shelterAt) c.shelterAt = at; }
      if (S.peak && near(S.peak, p, 110) && !c.st_peak) { c.st_peak = true; stampPeak(S.peak); G.meshPass(99); }
      if (S.peak && c.st_peak && !c.peakStair && near(S.peak, p, 100)) { c.peakStair = true; try { peakStair(S.peak); G.meshPass(99); } catch (e) { console.warn('peak stair off:', e.message); } }
      if (S.peak && c.st_peak && c.peakStair && !c.nestTall && near(S.peak, p, 100)) { c.nestTall = true; try { nestRaise(S.peak); G.meshPass(99); } catch (e) { console.warn('nest raise off:', e.message); } }
      if (S.fort && near(S.fort, p, 120) && !c.st_fort) { c.st_fort = true; stampFort(S.fort); G.meshPass(99); }
      if (S.fort && c.st_fort && S.fort.throne && near(S.fort, p, 110)) { const t = S.fort.throne, x = t.x - 2, y = S.fort.floorY + 1, z = t.z + 3; if (world.chunks.get(Math.floor(x / CH) + ',' + Math.floor(z / CH)) && world.getBlock(x, y, z) !== B.DARKTABLE) { world.setBlock(x, y, z, B.DARKTABLE); G.meshPass(99); } } // forts stamped before the table existed
      if (S.zoo && near(S.zoo, p, 90) && !c.st_zoo) { c.st_zoo = true; stampZoo(S.zoo); G.meshPass(99); }
      if (S.halfA && near(S.halfA, p, 80) && !c.st_halfA) { c.st_halfA = true; stampTent(S.halfA); G.meshPass(99); }
      if (S.halfB && near(S.halfB, p, 80) && !c.st_halfB) { c.st_halfB = true; stampTent(S.halfB); G.meshPass(99); }
      spawnPeople(S, p);
      checkSteps(S, p);
    }
    for (const n of people) { // the crew walks back and forth
      n.t += dt; if (n.walk) { const f = (Math.sin(n.t * Math.PI * 2 / n.walk.period) + 1) / 2; const tx = n.walk.ax + (n.walk.bx - n.walk.ax) * f, tz = n.walk.az + (n.walk.bz - n.walk.az) * f; const vx = tx - n.x, vz = tz - n.z; if (Math.hypot(vx, vz) > 0.01) n.yaw = Math.atan2(vx, vz); n.x = tx; n.z = tz; const g = world.groundY(Math.floor(n.x), Math.floor(n.z), Math.floor(n.y) + 2); n.y = g + 1; }
      else { const dx = p.x - n.x, dz = p.z - n.z; if (Math.hypot(dx, dz) < 7) n.yaw = Math.atan2(dx, dz);
        if ((n.ground = (n.ground || 0) - dt) <= 0) { n.ground = 1; const fx = Math.floor(n.x), fy = Math.floor(n.y), fz = Math.floor(n.z); const inside = isSolid(world.getBlock(fx, fy, fz)), under = isSolid(world.getBlock(fx, fy - 1, fz)); if (inside || !under) { const g = world.groundY(fx, fz, inside ? fy + 4 : fy); if (g > 0) n.y = g + 1; } } } // stands on the ground, even if the ground was not there yet when they arrived
    }
  }
  function spawnPeople(S, p) {
    const has = (id) => people.some(n => n.id === id);
    if (near(S.mine, p, 80) && C().st_mine && (G.stats.finchTest || ((G.stats.citadel || {}).profFree && !(G.stats.reachedMoon || (G.stats.reached || {}).moon))) /* v367: once you have flown to the Moon he has flown up behind you and keeps the Starwell (hub.js), so he is not at this forge as well. finchTest: the designer's button (v367; the older finchReady in a save means nothing now) */ && !has('prof_camp')) { const s = S.mine; person('prof_camp', 'Professor Aldous Finch', 'professor', s.x + 6, s.z - 3, { body: '#e8e8e0', belly: '#c9a87a', accent: '#4a8ad0', eye: '#222222' }, ['scientist', 'professor']); }
    if (near(S.mine, p, 80) && C().st_mine && !has('foreman')) {
      const s = S.mine;
      person('foreman', 'Foreman Garrick', 'foreman', s.x + 4, s.z + 3, { body: '#5a4a3a', belly: '#c68642' }, ['miner']);
      const mA = person('minerA', 'Bodie', 'miner', s.x - 5, s.z - 4, { body: '#4c6b8a', belly: '#e8c39e' }, ['miner'], { ax: s.x - 5.5, az: s.z - 4.5, bx: s.x + 3.5, bz: s.z - 4.5, period: 14 });
      person('orrin', 'Orrin the Runesmith', 'runesmith', s.x - 6, s.z + 1, { body: '#2a3a6a', belly: '#e8c39e', accent: '#7ad7ff' }, ['hat', 'star']);
      const mB = person('minerB', 'Ruth', 'miner', s.x - 4, s.z + 5, { body: '#8a5a3a', belly: '#8d5524' }, ['miner'], { ax: s.x - 5.5, az: s.z + 5.5, bx: s.x - 5.5, bz: s.z - 2.5, period: 11 });
    }
    if (S.diver && near(S.diver, p, 80) && C().st_diver && !has('diver')) { const s = S.diver; person('diver', 'Marisol', 'diver', s.x + s.ux * 9, s.z + s.uz * 9, { body: '#2f6f8a', belly: '#c68642' }, ['diver']); }
    if (S.ranch && near(S.ranch, p, 80) && C().st_ranch && !has('rancher')) { const s = S.ranch; person('rancher', 'Dusty Hale', 'rancher', s.x - 2, s.z + 2, { body: '#7a4a2a', belly: '#e8c39e' }, ['hat', 'star']); person('hand', 'Pip', 'hand', s.x - 3, s.z - 6, { body: '#4c7bc9', belly: '#f1d3b3' }, ['hat'], { ax: s.x - 3.5, az: s.z - 7.5, bx: s.x - 3.5, bz: s.z + 6.5, period: 16 }); }
    if (S.snow && near(S.snow, p, 80) && C().st_snow && !has('ysolde')) { const s = S.snow; person('ysolde', 'Ysolde', 'snow', s.x + 2, s.z + 2, { body: '#e8e8f0', belly: '#f1d3b3' }, ['hermit']); }
    if (S.snow && C().frost === 1 && C().st_shelter && lostOf(S.snow) && near(lostOf(S.snow), p, 70) && !has('tam')) { const L = lostOf(S.snow); const n = person('tam', 'Tam', 'lost', L.x, L.hold ? L.z : L.z + 1, { body: '#9aa8b8', belly: '#f1d3b3' }, ['hermit']); if (L.hold && n) n.y = L.y + 1; }
    if (S.peak && near(S.peak, p, 100) && C().st_peak && !has('hermit')) { const s = S.peak; const a = Math.atan2(s.nz - s.z, s.nx - s.x) + Math.PI; let hx = Math.round(s.x + Math.cos(a) * 18), hz = Math.round(s.z + Math.sin(a) * 18); person('hermit', 'Old Wren', 'hermit', hx, hz, { body: '#7a6f5a', belly: '#e8c39e' }, ['hermit']); }
    if (S.zoo && near(S.zoo, p, 80) && C().st_zoo && !has('keeper')) { const s = S.zoo; if ((G.stats.reached || {}).halo) person('keeper', 'Pip', 'keeper', s.x + 3, s.z + 6, { body: '#7a6a3a', belly: '#c68642' }, ['lamp']); /* Quill has gone to Halo to see the Pit: his stable hand minds what is left */ else person('keeper', 'Barnaby Quill', 'keeper', s.x + 3, s.z + 6, { body: '#6a2a4a', belly: '#e8c39e' }, ['hat', 'lamp']);
      if (!zooDino) { const sp = KIN.dex('earth').find(x => x.dino && x.shape === 'raptor') || KIN.dex('earth').find(x => x.dino); if (sp) { const gy = world.groundY(s.dino.x, s.dino.z) + 1; zooDino = Wild.makeEntity(sp, 40, s.dino.x + 0.5, gy, s.dino.z + 0.5, { senseR: 0 }); zooDino.peaceful = true; zooDino.exhibit = true; zooDino.patrol = { ax: s.dino.x - 2, az: s.dino.z + 0.5, bx: s.dino.x + 2.5, bz: s.dino.z + 0.5, period: 9, phase: 0 }; Wild.list.push(zooDino); } } }
    if (S.fort && C().st_fort && near(S.fort, p, 130)) {
      const f = S.fort;
      if (!has('silas')) person('silas', 'Silas Pennywise', 'merchant', f.merchant.x, f.merchant.z, { body: '#232334', belly: '#d8a060', accent: '#e0b84a', dark: '#17171f' }, ['silas']);
      if (C().kinmaster && !has('sable') && f.throne) { const n = person('sable', 'Sable the Hexwright', 'runesmith', f.throne.x - 3, f.throne.z + 5, { body: '#4a1a3a', belly: '#f1d3b3', accent: '#ff3a8a', dark: '#120818' }, ['hat', 'star']); n.y = f.floorY + 1; }
      if (C().kinmaster && !has('turncoat') && f.throne) { const n = person('turncoat', 'Vesper the Turncoat', 'turncoat', f.throne.x - 5, f.throne.z - 3, { body: '#1e1a2a', belly: '#c9b48a', accent: '#7a2aa8', dark: '#0a0812', eye: '#b0f0ff' }, ['mask']); n.y = f.floorY + 1; }
      if (!C().kinmaster && !has('kinmaster') && f.throne) { const n = person('kinmaster', 'The Kinmaster', 'kinmaster', f.throne.x, f.throne.z, { body: '#3a1a4a', belly: '#c9b48a', accent: '#b026ff', dark: '#120818', eye: '#ff3a3a' }, ['crown', 'mask']); n.y = f.floorY + 1; }
    }
    if (S.halfA && near(S.halfA, p, 70) && C().st_halfA && !has('jo')) person('jo', 'Trapper Jo', 'halfA', S.halfA.x + 2, S.halfA.z + 1, { body: '#5a4a2a', belly: '#c68642' }, ['hat']);
    if (S.halfB && near(S.halfB, p, 70) && C().st_halfB && !has('sela')) person('sela', 'Old Sela', 'halfB', S.halfB.x + 2, S.halfB.z + 1, { body: '#4a5a6a', belly: '#8d5524' }, ['hermit']);
    if (zooDino && !near(S.zoo, p, 110)) { Wild.remove(zooDino); zooDino = null; }
    // the rogue horse-Kin stands in the finished paddock
    if (rogue && !Wild.list.includes(rogue)) rogue = null; // the wild cleared him away when you walked off: he comes back when you return
    if (C().rogueTamed && !C().rideTold && !rideAsk && people.some(q => q.id === 'rancher') && S.ranch && near(S.ranch, p, 60)) { rideAsk = true; afterTame(null); } /* a game where he was tamed before v151 and the one pop-up was missed: Dusty says it the next time you are at the ranch */
    if (S.ranch && C().paddock && !C().rogueTamed && !rogue && near(S.ranch.pen, p, 45)) {
      const pen = S.ranch.pen; const sp = rogueSpecies(); const gy = world.groundY(pen.x, pen.z) + 1;
      rogue = Wild.makeEntity(sp, Math.max(12, G.trainerLevel + 4), pen.x + 0.5, gy, pen.z + 0.5, { senseR: 0 }); rogue.peaceful = true; rogue.rogue = true; rogue.patrol = { ax: pen.x - 2.5, az: pen.z + 0.5, bx: pen.x + 3.5, bz: pen.z + 0.5, period: 6, phase: 0 }; rogue.speed = 2.5;
      Wild.list.push(rogue);
    }
    for (let i = people.length - 1; i >= 0; i--) if (Math.hypot(wd(people[i].x - p.x), wd(people[i].z - p.z)) > 110) people.splice(i, 1);
  }
  let rogueSp = null; let zooDino = null; let bossRef = null; let kmSp = null;
  function kinmasterSpecies() { if (kmSp) return kmSp; const sp = KIN.species(U.combine(0x0BAD, 1), ['Void'], 0, { primary: 'Void', shape: 'biped', total: 760, rarity: 4 }); sp.names = ['Vexmaw', 'Vexmaw', 'Vexmaw']; sp.noFuse = true; sp.colors = { body: '#2a1038', belly: '#b026ff', accent: '#ff3a3a', dark: '#0a0410', eye: '#ff3a3a' }; sp.feat.horns = true; sp.feat.spikes = true; sp.feat.crest = true; sp.cap = 200; sp.sigId = 'x_vexmaw'; kmSp = sp; return sp; }
  function onBoss(result) { const c = C(); c.kinmaster = true; bossRef = null; const i = people.findIndex(x => x.id === 'kinmaster'); if (i >= 0) people.splice(i, 1); setTimeout(() => { const F = (sites() || {}).fort, P = G.player, tx = F && F.throne ? F.throne.x : P.x + 3, tz = F && F.throne ? F.throne.z : P.z; Cine.tell('The Kinmaster', { x: tx, y: P.y, z: tz, faceY: 2, faceD: 4.5 }, { 1: [{ orbit: { x: tx, y: P.y, z: tz, r: [6, 16], h: [3, 9], a: [P.yaw + 2.6, P.yaw + 3.9], ly: 2 }, secs: 6.5, glow: 'violet', shake: 0.8, mood: 'free', title: 'Thornhold is yours', sfx: 'quest' }, { flash: ['He is gone, down into the earth.', 'The Core. The Heart. The thing that sleeps on the Starmetal.', 'You have not finished him. You have made him hurry.'], mood: 'dread' }] }, ['Enough! You have not won anything. You have only made me hurry.', 'The Core, the Heart, the thing that sleeps on the Starmetal: I will have it before you can follow.'], () => { UI.toast('He is gone, down into the earth. The Core. The Mantlewyrm.', 'bad'); if (!G.player.has('voidshard')) setTimeout(() => Dialogue.show('A prisoner from his cells', ['You beat him in his own hall. Look, his table cracked when he ran: a splinter of it came off in my hand.', 'Keep it on you. The old tables in the villages lost the knack for dark work when he came; with this in your pocket, any of them will take Void for you again. Consider it a thank you from all of us.'], () => { G.player.add('voidshard', 1); UI.sfx('quest'); UI.toast('Void Shard: every Fusion Table now takes dark materials while you carry it.', 'good'); }), 900); }); }, 1200); }
  function rogueSpecies() {
    if (rogueSp) return rogueSp;
    const sp = KIN.species(U.combine(0x40CE, 7), ['Gale'], 0, { primary: 'Gale', shape: 'quadruped', total: 420, rarity: 2 });
    sp.names = ['Thunderhoof', 'Thunderhoof', 'Thunderhoof']; sp.fast = true; sp.noFuse = true; sp.dex = 0;
    sp.colors = { body: '#3a2a22', belly: '#e8d8c0', accent: '#f0f0f0', dark: '#1a1210', eye: '#ffcc33' }; sp.feat.ears = true; sp.feat.tail = true; sp.feat.bigTail = true; sp.feat.crest = true;
    rogueSp = sp; return sp;
  }

  // ---------- the steps ----------
  function checkSteps(S, p) {
    const c = C();
    // the dive: Marisol's chest opened
    if (c.bulbStep === 1 && S.diver && S.diver.chest) { const k = S.diver.chest; if (world.getBlock(k.x, k.y, k.z) === B.CHEST) { const ch = G.chestAt(k.x, k.y, k.z, false); if (ch && Object.keys(ch.items || {}).length === 0) { c.bulbStep = 2; UI.toast('You have her chest. Swim back to Marisol.', 'good'); } } }
    if (c.ranch === 1 && !c.posts) { c.posts = true; stampPosts(); G.meshPass(99); }
    // the paddock: a pen built where Hale put the posts
    if (c.ranch === 1 && S.ranch) { if (!c.penQ) c.penQ = { kind: 'build', what: 'pen', site: { x: S.ranch.pen.x, z: S.ranch.pen.z } }; if (near(S.ranch.pen, p, 40)) { const m = Builds.measure(c.penQ); if (m.pass) { c.ranch = 2; c.paddock = true; UI.sfx('quest'); UI.toast('The paddock stands. Go and tell Dusty Hale.', 'good'); } } }
    // finding Tam in the snow
    if (c.frost === 1 && S.snow && lostOf(S.snow) && near(lostOf(S.snow), p, 4) && (cellOpen(lostOf(S.snow)) || c.cellOpen)) { c.frost = 2; UI.toast(lostOf(S.snow).hold ? 'You found Tam. Talk to him.' : 'You found Tam. He is half frozen. Talk to him.', 'good'); }
    // the nest: you have to come in on the glider
    if (c.glider === 1 && S.peak && S.peak.top && !c.skyEgg) {
      const s = S.peak; const onTop = Math.hypot(p.x - (s.nx + 0.5), p.z - (s.nz + 0.5)) < 2.8 && p.y >= s.top + 0.9 && p.y < s.top + 3;
      if (onTop && p.onGround) {
        if ((p.glideT || 0) > 0 || (G.lastGlide && performance.now() - G.lastGlide < 1500)) { c.skyEgg = true; c.glider = 2; const sp = skyEggSpecies(); sp.eggLabel = 'sky egg'; if (G.addEgg(sp, 'the nest', 350)) UI.toast('You landed it. The egg is warm. Walk it back down to Old Wren.', 'good'); else c.skyEgg = false; }
        else if (!c.warnedNest) { c.warnedNest = true; UI.toast('The nest-keeper shrieks and flaps at you. You did not come in on the wind. Go back up the peak and glide in.', 'bad'); setTimeout(() => { c.warnedNest = false; }, 6000); }
      }
    }
  }
  function skyEggSpecies() { const list = KIN.dex('earth').filter(sp => KIN.lives(sp, 'Sky') && (sp.shape === 'bird' || sp.shape === 'floater') && sp.rarity <= 1); const sp = list[0] || KIN.dex('earth').find(sp => sp.shape === 'bird'); sp.tame = true; sp.skyMount = true; return sp; }
  function waterEggSpecies() { const list = KIN.dex('earth').filter(sp => sp.home && sp.home.layer === 'Water' && sp.shape === 'fish' && sp.rarity <= 1); const sp = list[1] || list[0]; sp.tame = true; return sp; }

  // ---------- talking ----------
  function talk(n) {
    G.talkNpc = n; const c = C(); const P = G.player; const say = (lines, then) => Dialogue.show(n.name, lines, then); const S = sites(); /* v153: the snow camp's lines asked about a place the talk never looked up, so tapping Ysolde or her brother threw an error and nothing was said */
    const relic = (seller) => () => { if (!(seller === 'turncoat' || Relics.forSeller(seller).some(r => r.need(G, c)))) return; const no = Relics.gate(seller); if (no) { setTimeout(() => Dialogue.show(n.name, [no]), 50); return; } UI.openPanel('relics', { seller, who: n.name }); };
    if (n.job === 'foreman') {
      { const tip = c.pick && typeof Masts !== 'undefined' && Masts.minerTip && Masts.minerTip(); if (tip) return say(tip, () => UI.toast('The Deep Chart: the island on the lava sea is marked on your map.', 'good')); } /* v312 */
      if (!c.pick) return say(['Another one who wants to dig with their fingernails. I can see it on you.', 'Here. A stone pick. Stone gives way to it, copper and iron will, slowly. Do not lose it.', 'Go down the shaft. Ladder\'s on the side. The gallery at the bottom has ore in every wall.'], () => { c.pick = 1; give('pick_stone'); });
      if (c.pick === 1) { const ok = P.count('copper') >= 6 && P.count('iron') >= 4; if (!ok) return say(['Bring me six copper and four iron and I will make you a proper pick.', 'Copper is the orange-brown ore, a bit like a rusty penny. Iron is the pale pinky-grey one. The bright red-orange stuff is ember, that is not copper. You find them in the stone below the Mines floor: dig down and look along the walls. Hold the pick on it, the stone pick takes a few seconds.', `You have ${P.count('copper')} copper and ${P.count('iron')} iron.`]); return say(['That is good ore. Give me a minute.', 'An iron pick. Void crystal, gold, diamond: all of it is yours to break now. And take this axe, it is wasted on me.'], () => { P.take('copper', 6); P.take('iron', 4); c.pick = 2; give('pick_iron'); G.player.add('axe_iron', 1); C().got_axe_iron = true; setTimeout(() => UI.toast('Garrick throws in an iron axe too: wood comes down twice as fast.', 'good'), 1500); }); }
      if (c.lava !== 2 && G.stats.reachedMines && (Quests.isActive('lavasuit') || c.lava === 1)) {
        if (!c.lava) return say(['You want to go under the basalt? Into the Core?', 'Then you want a Lava Suit, and I am the only one who knows how. Five iron, three void crystal, four ember ore. Bring them.'], () => { c.lava = 1; });
        const ok = P.count('iron') >= 5 && P.count('void') >= 3 && P.count('ember') >= 4; if (!ok) return say(['Five iron, three void, four ember.', `You have ${P.count('iron')}, ${P.count('void')} and ${P.count('ember')}.`]);
        return say(['Stand still. This is going to be hot.', 'There. It keeps the heat off you down there. It will not save you if you fall in the lava, so do not. Come back alive.'], () => { P.take('iron', 5); P.take('void', 3); P.take('ember', 4); c.lava = 2; give('lavasuit'); });
      }
      return say(['Mind the shaft.', c.pick >= 2 ? 'Gold and diamond deeper down. And if you ever get rich, I have something of my father\'s I might part with.' : ''], relic('foreman'));
    }
    if (n.job === 'miner' && typeof Masts !== 'undefined' && Masts.power && !Masts.power().storm && Masts.power().lava) return say(['You feel it through your boots down there now. Warm, and humming. Talk to Garrick. He has been wanting to tell somebody.']);
    if (n.job === 'miner') return say([['Tunnels go on forever down there. Take torches.', 'Copper is the green-flecked stone. Iron is the pale one.', 'Void crystal glows purple, way down. Garrick will want to see it.', 'If the ladder creaks, keep climbing.'][Math.floor(Math.random() * 4)]]);
    if (n.job === 'diver') {
      if (!c.bulb) { const ok = P.count('glass') >= 2 && P.count('iron') >= 2 && P.count('frond') >= 4; if (!c.diverMet) return say(['Nobody goes under without a bulb. Not even on the back of a fish: they come up, you do not.', 'Bring me two glass, two iron and four fronds and I will blow you a Breathing Bulb.'], () => { c.diverMet = true; }); if (!ok) return say(['Two glass, two iron, four fronds.', `You have ${P.count('glass')}, ${P.count('iron')} and ${P.count('frond')}.`]); return say(['Hold still while it seals.', 'A Breathing Bulb: two minutes under, and more with practice. Now, a favour.', 'My chest went over the side years ago, out past the end of the pier where it gets deep. Fetch what is in it. Keep half.'], () => { P.take('glass', 2); P.take('iron', 2); P.take('frond', 4); c.bulb = 1; c.bulbStep = 1; give('bulb'); }); }
      if (c.bulbStep === 1) return say(['Out past the pier, on the bottom. Look for the coral.']);
      if (c.bulbStep === 2) return say(['My mother\'s pearls. You kept your word.', 'Keep the gold. And the bulb is yours for good.'], () => { c.bulbStep = 3; c.bulbDone = true; G.shards += 80; UI.toast('+80 Shards.', 'good'); });
      return say(['The sea is bigger than the land. Remember that.', c.bulbDone && !(G.stats.atl || {}).seen ? 'Out where the water goes dark there are lights under it at night. A whole city of them, under glass. I have never dared go down. I have put it on your map.' : '', c.bulbDone ? 'And I keep one thing from down there I have never shown anyone. It is not cheap.' : ''].filter(Boolean), relic('diver'));
    }
    if (n.job === 'rancher') {
      if (!c.ranch) return say(['Ride? You? Nobody rides a Kin they have not been thrown off first.', 'I will teach you. But I need a paddock first, for the wild one they are bringing in. Wall in the square between my four posts, two blocks high, with a gap for a gate.', 'Any solid block does it. Planks are easiest: one log makes four at the table, and you will want about fifteen logs. Dirt or stone works too if you are short.'], () => { c.ranch = 1; });
      if (c.ranch === 1) return say(['The paddock. Two high, all the way round, between my four posts. Planks, logs, stone, dirt: anything solid. Leave one gap for the gate.']);
      if (c.ranch === 2 && !c.rogueTamed) return say(['They brought him in last night. Thunderhoof. Nobody has stayed on him longer than a breath.', 'He is in your paddock. Walk up and tap him to get on. He will throw his weight one way and then the other: lean against it with the stick and keep the needle in the middle. If he throws you, get up and try again.']);
      return say(['To ride: make the one you want your lead Kin (menu, your Kin, tap it, Make lead) and the Ride button comes up on your screen. Press it again to climb off.', 'You ride now. But almost nothing will take a rider. Thunderhoof will. Out there, maybe one or two others. You will know them when you meet them.', 'Each one has to be broken in once. Then ride it: trust builds over a couple of hours and it gets faster. Leave it unridden for a long time (hours of play) and the trust slowly fades.']);
    }
    if (n.job === 'hand') return say([['Hale was thrown seven times before he stayed on anything.', 'Feed them berries. They remember.', 'Mind the back legs.'][Math.floor(Math.random() * 3)]]);
    if (n.job === 'snow') {
      { const L = lostOf(S.snow); if (!c.frost && L && L.hold) return say(['Have you seen my brother? Tam went out after a white Kin three days ago and did not come back.', `A trapper saw the Bound drag him through the gate of ${L.holdName}, one of the Kinmaster's dark holds. They keep prisoners there, in a cage in the yard, and it will not open while one of his warriors is standing.`, 'The cold out there kills, and so do they. Take my broth: drink one and you will not freeze for a while. Please bring him back.'], () => { c.frost = 1; G.player.add('broth', 3); }); }
      if (!c.frost) return say(['Have you seen my brother? Tam went out after a white Kin three days ago and did not come back.', 'The cold out there kills. Take my broth: drink one and you will not freeze for a while. Stand by a fire if you can.', 'Out in the snow, that way somewhere. Please.'], () => { c.frost = 1; G.player.add('broth', 3); });
      if ((c.frost === 1 || c.frost === 2) && !G.player.has('broth')) return say(['Out of broth? Here, two more. Find him.'], () => G.player.add('broth', 2));
      if ((c.frost === 1 || c.frost === 2) && lostOf(S.snow) && lostOf(S.snow).hold && !(Combat.weapon && Combat.weapon()) && ![...P.inv.keys()].some(k => ITEMS[k] && ITEMS[k].melee)) return say([`He is in ${lostOf(S.snow).holdName}. But you cannot go like that: they carry steel in there, and you have nothing in your hands.`, 'Make a blade and a shield first. Any Fusion Table: Craft, Weapons and shields. Four wood is a sword, four planks a buckler.']);
      if (c.frost === 1 || c.frost === 2) return say([lostOf(S.snow) && lostOf(S.snow).hold ? `He is in ${lostOf(S.snow).holdName}. Get him out of there.` : 'Please. He went out into the snow.']);
      if (c.frost === 3) return say(['Tam! You brought him back.', 'Take this. I sewed it for him, but he says you need it more: a Frost Cloak. The mountains will not freeze you now.'], () => { c.frost = 4; give('frostcloak'); });
      return say(['Stay warm.']);
    }
    if (n.job === 'lost') {
      if (c.frost === 2 && lostOf(S.snow) && lostOf(S.snow).hold) return say(['You came in for me? Past all of them?', `I went after a white Kin in the snow and they were on me before I saw them. They have kept me in that cage since. ${lostOf(S.snow).holdName} is no place to be.`, 'I can walk. Tell Ysolde I am coming home.'], () => { c.frost = 3; const i = people.findIndex(x => x.id === 'tam'); if (i >= 0) people.splice(i, 1); });
      if (c.frost === 2) { const ok = P.count('torch') >= 3 && P.count('bread') >= 1; if (!ok) return say(['Cold. So cold. I cannot walk like this.', 'Three torches and something to eat. Please.']); return say(['Warmth. Food. Thank you.', 'I can make it home now. Tell Ysolde I am coming.'], () => { P.take('torch', 3); P.take('bread', 1); c.frost = 3; const i = people.findIndex(x => x.id === 'tam'); if (i >= 0) people.splice(i, 1); }); }
      if (c.frost === 1 && lostOf(S.snow) && lostOf(S.snow).hold) return say(['In here! Tam. Ysolde sent you?', 'The lock is theirs: it drops when the last of them is down. Every warrior in this hold, the yard and the floors above. Not the beast on the roof, that is the keeper\'s and it is not holding my lock.']);
      return say(['Thank you.']);
    }
    if (n.job === 'merchant') {
      if (c.bridgeFixed) return say(['A pleasure doing business. Mind the step.', 'Oh, and for a customer of means, I keep a certain crown under the counter.'], relic('merchant'));
      return say(['Silas Pennywise, purveyor of solutions. Your problem, I see, is a canyon.', 'The bridge is out. Terrible shame. I could have it mended for, oh, 300 Shards. Or you could find your own way across, if you are the climbing sort.', G.shards >= 300 ? 'Shall we? (it takes your Shards)' : `You have ${G.shards}. Come back richer.`], () => { if (G.shards >= 300 && !c.bridgeFixed) { G.shards -= 300; c.bridgeFixed = true; fixBridge(sites().fort); G.meshPass(99); UI.sfx('caught'); UI.toast('The bridge is mended. Silas counts your Shards twice.', 'good'); } });
    }
    if (n.job === 'spellbound') return Keeps.talkWarrior(n, say);
    if (n.job === 'kinmaster_final') return Citadel.talk(n, say);
    if (n.job === 'professor') return Citadel.talkProf(n, say);
    if (n.job === 'farmer') return Farms.talk(n, say);
    if (['skyfolk', 'skymayor', 'skyguard', 'skytrader', 'skyfreed', 'ringer'].includes(n.job)) return Sky.talk(n, say);
    if (n.job === 'runesmith' && n.id === 'sable' && Keeps.finalReady() && !Citadel.open()) {
      return say(['You have it. All of it. Hold it up... there. Do you feel it pulling?', 'He bound himself to it when he bound the others. It knows where he is: not in the Core. He lied. He went to the Black Citadel, far out where nobody goes.', 'It will not be like the holds. His own mast stands on it, the biggest he ever raised, and not one of your Kin will come out of its cartridge anywhere inside. You got into Thornhold with a Flame Kin, a Spark Kin and a Stone Kin. This time take a torch and a pick, and the glider, the bulb, your bow, your blade.', 'Go. End it.'], () => Citadel.begin());
    }
    if (n.job === 'runesmith' && n.id === 'sable' && Citadel.open() && !G.stats.lightReturned) return say(['The Black Citadel. Follow the pin. Glider, bulb, torch, pick, bow, blade. No Kin: his mast sees to that.']);
    if (n.job === 'runesmith') {
      const first = !c['met_' + n.id]; c['met_' + n.id] = true;
      const intro = n.id === 'orrin' ? 'Orrin hums over a forge that burns blue.' : 'Sable traces sigils on the Kinmaster\'s old anvil.';
      return say(first ? (n.id === 'orrin' ? ['Orrin. Runesmith. Garrick lets me keep a forge at the back of his camp because I mend his picks for free.', 'Relics are not forged, they are grown, and they wear like anything living. When yours start to crack, come to me. Or to Sable, at Thornhold, if you can stand her. There are no others.', 'Do not leave it. A crack costs little. A ruin costs a fortune.'] : ['Sable. I mended the Kinmaster\'s things for twenty years. Now I mend yours.', 'Relics, only relics. Bring shards, bring the right stones, and do not let them break.']) : ['Show me what you have.'], () => UI.openPanel('runeforge', { who: n.name, intro }));
    }
    if (n.job === 'turncoat') {
      if (!c.turncoatMet) return say(['Wait. Do not call the guards, there are none left. I am not one of his.', 'Vesper. Eleven years in his service, and every one of them spent passing word to the villages when I could. Who do you think left the gate on the canyon side unbarred?', 'He ran for the Core with what he could carry. He could not carry the vault. I have been emptying it.', 'There are pieces in here no forge on Earth could make. Armour for a Kin, cut from the dark itself. I will not give them away: I need the shards to get out of this country alive.', 'But I will sell them to you. Only to you. Free enough villages that I know you mean it, and bring a fortune.'], () => { c.turncoatMet = true; relic('turncoat')(); });
      return say(['Still here. Still selling. Nobody else is buying.'], relic('turncoat'));
    }
    if (n.job === 'kinmaster') {
      if (c.kinmaster) return;
      const f = sites().fort; /* who he was, the first time you stand in front of him: a memory over the room (it was a painted video until v343), and then he speaks */
      const talk = () => say(['So you are the one freeing my villages. Keychain wrote to me about you, before you sent him packing.', 'Every tyrant was mine. Every square, every wall. And under all of it, in the Core, something older than both of us is waking. I mean to be the one it obeys.', 'You came all this way through my little puzzles. Let us see if your Kin are as clever as you.'], () => { if (bossRef && Wild.list.includes(bossRef)) { Battle.start(bossRef, false); return; } const sp = kinmasterSpecies(); const e = Wild.makeEntity(sp, 36, f.throne.x - 3 + 0.5, f.floorY + 1, f.throne.z + 0.5, { senseR: 12, elite: true }); e.kinmaster = true; bossRef = e; Wild.list.push(e); Battle.start(e, false); });
      if (typeof Film !== 'undefined') { Film.once('kinmaster', talk); return; } return talk();
    }
    if (n.job === 'keeper') {
      if (n.name === 'Pip') { if (G.stats.lostMap && (G.stats.apex || {}).rex === true) return say(['You are the one. He wrote about you. He said if you ever came back with the big one I was to bring this out.', 'A tooth it shed in the cage, set in amber. The only one there will ever be. He said at cost. He underlined it twice.'], relic('keeper'));
        return say(['Mr Quill sold the big tent and went up in a ship. He heard there is a ring out there where they fight animals the size of barns.', 'He left me the small animals and the debts. Pip. I do the feeding.', G.stats.lostMap ? 'He writes. He says somebody found where the dinosaur came from. He says he is not at all surprised.' : 'He writes. Mostly about the coffee.']); }
      if (G.stats.lostMap) return say([(G.stats.apex || {}).rex === true ? 'You raised one. A Tyrannorex. I took a tooth when it shed one in the cage, set it in amber. It is the only one there will ever be, and it is for sale, to you, at a price that will make you sit down.' : 'You found it? The country they come from? Bring me back something with teeth.'], relic('keeper'));
      if (!c.zoo && !G.stats.lostMap && !(G.stats.garrison || {}).taken) return say(['Welcome to Quill\'s Menagerie! Yes, that is a dinosaur. A real one. A Kin that should not exist.', 'I found it half-starved out past the far hills. Where it came from, nobody can tell me, and I have asked everybody on this world.', 'On this world. Ha. Listen to me. As if there were another to ask on.']); /* the trail to the Lost World starts on the Moon now: until the survey has been seen, Quill has an animal and no answers */
      if (!c.zoo) return say(['Welcome to Quill\'s Menagerie! Yes, that is a dinosaur. A real one. A Kin that should not exist.', 'I found it half-starved out past the far hills, wandering the trapper country. It came from somewhere. Nobody believes me.', 'Two people live out that way: Trapper Jo and Old Sela. If anyone knows where it came from, they do. Ask them.'], () => { c.zoo = 1; c.zooHeard = true; });
      return say(['Trapper Jo and Old Sela, out in the trapper country. Follow your compass.']);
    }
    if (n.job === 'halfA' || n.job === 'halfB') {
      if (G.stats.lostMap) return say(['Good luck out there.']);
      const mine = n.job === 'halfA' ? 'mapA' : 'mapB'; const other = n.job === 'halfA' ? 'mapB' : 'mapA';
      if (c[mine]) return say([c[other] ? 'You have both halves already.' : (n.job === 'halfA' ? 'Old Sela had a scrap like mine once. Try her.' : 'Jo the trapper has the other piece, I would bet.')]);
      const lines = n.job === 'halfA' ? ['A dinosaur? Barnaby\'s raptor. I caught it, I sold it to him, and I wish I had not.', 'It came out of a gully with this tied to its leg: half a map, torn. I cannot read it. Take it.'] : ['The old trails? My grandmother walked them. She left me this: half a map, no use to anyone.', 'If you have the other half, the lines might make sense. Take it, before I burn it.'];
      return say(lines, () => { c[mine] = true; G.player.add(mine, 1); if (c.mapA && c.mapB) setTimeout(() => { G.player.take('mapA', 1); G.player.take('mapB', 1); G.explain('The Kindex reads the map', 'The two halves fit. The lines are Kin trails, and your Kindex knows them: they all lead to one jungle on the far side of the world.'); G.giveLostMap('the two halves'); c.zoo = 3; }, 1200); });
    }
    if (n.job === 'hermit') {
      if (!c.glider) return say(['Up there, on the peak, a sky Kin keeps her nest on a pillar of rock. One egg every spring. Nobody has climbed the pillar: you cannot. You fall to it.', 'Take my glider. Climb the peak, jump, hold ▲ to glide, and come down on that pillar top. Walk the egg home and it will hatch into something that flies.', 'Listen, because the pillar is small. Read the wind first: the little compass shows where it blows. Start upwind of the pillar and let it carry you in.', 'The stick: sideways to turn, forward to dive and gather speed, back to brake. Hold back too long and she stalls and drops like a stone.', 'Coming down, keep your speed until the last moment, then pull back. That is the flare: the speed turns into lift and you touch down like a leaf. Let go of ▲ only when your feet are almost on it.', 'And no ladders, no digging. She knows.'], () => { c.glider = 1; give('glider'); });
      if (c.glider === 1) return say(['The pillar, from the peak. Start upwind, the compass shows it. Forward to dive, back to brake, and pull back just before you touch. Let go of ▲ only when you are almost down.']);
      if (!c.flightSnare) return say(['You brought it down whole. Good hands.', 'Now look up. Those birds wheeling high over the hills: they never land. They drop stones on walkers and laugh about it. A Kin-Link aimed from the ground cannot hold a lock on them.', 'This is a Sky Cartridge: wound loose, for things that move fast through open air. It only locks from the air. Get above one on the glider, or on the back of a flier, pass close and tap it.', 'I will show you how to wind them. Two Cartridges and three Sky Feathers each pair. Feathers come down when you hit one of those birds with an arrow, or beat one. Here are three cartridges and some feathers to start.'], () => { c.flightSnare = true; give('snare_sky', 3); G.player.add('feather', 6); UI.toast('Sky Cartridge recipe learned. They lock from the air only.', 'good'); });
      return say(['Walk the egg until it hatches. Then it will carry you, below the clouds at least. Higher than that is for ships.', 'And the high birds: from the air, with a Sky Cartridge. Feathers from arrows.', 'One more thing. I have a talon from the old queen of the high birds. I would sell it, to the right person, for the right sum.'], relic('hermit'));
    }
  }
  // the fisherman, from Village: the rod first, then the water egg after your first fish
  function giveEgg(n) { const c = C(); Dialogue.show(n.name, ['Oh, and I forgot. I found this in my net last week. An egg, slippery. You have earned it.', 'Walk it, they say, and it hatches. Into something that swims, I would bet.'], () => { const sp = waterEggSpecies(); sp.eggLabel = 'water egg'; if (G.addEgg(sp, n.name, 400)) { c.rod = 2; c.waterEgg = true; UI.toast('A water egg. It hatches as you walk.', 'good'); } }); }
  let gillT = 0;
  function gillSpecies() { const g = KIN.dex('earth').find(sp => sp.gill); if (g) return g; const list = KIN.dex('earth').filter(sp => sp.home && sp.home.layer === 'Water' && sp.shape === 'fish' && sp.rarity <= 1); const sp = JSON.parse(JSON.stringify(list[0] || list[1])); sp.tame = true; return sp; } /* v190: her own body now, big enough to sit on */
  function gillTick(dt) { const c = C(); if (c.fishRide !== 1 || !c.fishAt) return; const p = G.player; gillT -= dt; if (gillT > 0 || !p.inWater || p.mount || Taming.active || Dialogue.active() || Battle.active || Math.hypot(p.x - c.fishAt.x, p.z - c.fishAt.z) > 60) return;
    const k = KIN.create(gillSpecies(), Math.max(8, G.trainerLevel || 1)); k.nick = 'Gill';
    Taming.start(k, { mode: 'water', need: 8, level: 0.2, noHurt: true, onFall: () => { gillT = 5; UI.toast('Gill rolls you off and circles back. Stay in the water: she will come up again.', 'bad'); },
      onDone: (kk) => { kk.tamed = true; const where = G.addKin(kk); c.fishRide = 2; const fn = people.find(q => q.job === 'fisher') || null;
        if (c.edda === 2) { c.edda = 3; G.player.add('rod', 1); UI.toast('Edda\'s rod, wound twice round Gill\'s fin. You have it.', 'good');
          setTimeout(() => Dialogue.show('Old Brannock', ['...', 'That is how she stood. Just like that. I had forgotten.', 'Forty years I have been afraid of that water, and you ride in on it before your boots are dry.', 'Keep the rod. No. Keep it. It has not had a day like this since she held it. When the marker crosses the glow, strike. She never missed.', where === 'party' ? 'And Gill has made her mind up, look. She will carry whoever leads with her, in water. Not up a beach. She has her pride.' : 'And Gill has made her mind up. Your party is full, so she has gone to storage: she will carry whoever leads with her, in water.', 'She is no racer, mind. Out past the shelf, where it goes dark under you, there are sailfins. Edda always said one would take to the right person.'], () => { if (fn && c.rod === 1) giveEgg(fn); }), 900); return; }
        setTimeout(() => Dialogue.show('Old Brannock', ['Ha! Twenty years and she never took to anyone that fast.', where === 'party' ? 'She swims with your party now. To ride her: get in the water, make her your lead Kin (menu, your Kin, tap Gill, Make lead) and press Ride. Hold the down arrow to dive.' : 'Your party was full, so she has gone to storage. Swap her in at a Fusion Table, make her your lead Kin, get in the water and press Ride.', 'Only in water, mind. She will not carry you up a beach.', 'And she is no racer. Out past the shelf, where it goes dark under you, there are sailfins. Maybe one would take to you the way she did.'].concat(c.rod === 1 ? ['Come and see me after. I have something else for you.'] : []), () => {}), 900); } }); }
  /* v161: the snow quest says where it stands (Dude, 11 Dec: cleared the keep, climbed to a Lv 30 beast at the top, never found Tam, 'there's no way I can beat that'). Tam was never behind the beast:
     he is caged in the yard, and the cage opens when the warriors are down. Nothing said so except one pop-up. */
  function frostHint() { const c = C(), S = sites(); if (!S.snow || !c.frost || c.frost >= 4) return ''; const L = lostOf(S.snow), p = G.player, dist = (x, z) => ` · ${Math.round(Math.hypot(x - p.x, z - p.z))}m`;
    if (c.frost === 3) return 'Tam is on his way home. Ysolde will want to know' + dist(S.snow.x, S.snow.z);
    if (!L) return ''; if (c.frost === 2) return 'Tam is out of the cage. See what he says' + dist(L.x, L.z);
    if (!L.hold) return 'Tam went out into the snow. Maybe he dug in somewhere' + dist(L.x, L.z);
    if (c.cellOpen || (c.cellAt && near(L, p, 60) && cellOpen(L))) return `Something came unlocked down in the yard of ${L.holdName}` + dist(L.x, L.z);
    return `Tam was dragged into ${L.holdName}. Maybe he is down in the yard, not up with the beast` + dist(L.x, L.z); } /* hints, not instructions (Dude, 11 Dec: 'Don't make it so obvious ... make it something like maybe Tam is in the yard. That's how everything should be') */
  /* v164, the sailfin (Dude, 11 Dec: Gill is slow over a sea crossing, 'now catch a bigger fish, like a sailfish, they go way faster').
     Once Gill is yours, the open sea has something quicker in it. Ride her out over deep water, well off any shore, and after a while a long fin comes alongside and it goes under you: the same needle, harder than Gill's.
     Stay on and the sailfin joins you, and it swims at twice her pace. It is hinted at, never announced: Brannock mentions it, and the fin shows before it takes you. */
  let sailT = 0, sailCool = 20, finSeen = false;
  function sailSpecies() { const list = KIN.dex('earth').filter(sp => sp.home && sp.home.layer === 'Water' && sp.shape === 'fish').sort((a, b) => (b.rarity || 0) - (a.rarity || 0) || (b.size || 1) - (a.size || 1)); const sp = JSON.parse(JSON.stringify(list[0])); sp.tame = true; sp.sail = true; sp.size = (sp.size || 1) * 1.35; return sp; }
  function sailTick(dt) { return; /* v190: no more sailfin. Gill is the one sea ride, and as fast as it was (Dude, 13 Dec 2026: 'only like 1 or 2') */ const c = C(); if (c.fishRide !== 2 || c.sail) return; const p = G.player; sailCool -= dt; if (!p.mount || p.mountMode !== 'water' || !p.inWater || p.mount.sp.sail || Taming.active || Dialogue.active() || Battle.active) { sailT = 0; return; }
    const deep = (x, z) => world.colInfo(Math.floor(x), Math.floor(z)).h < SEA - 7; let open = deep(p.x, p.z); for (let k = 0; k < 8 && open; k++) { const a = k / 8 * Math.PI * 2; if (!deep(p.x + Math.cos(a) * 34, p.z + Math.sin(a) * 34)) open = false; } if (!open || sailCool > 0) { sailT = 0; return; }
    sailT += dt; if (sailT > 6 && !finSeen) { finSeen = true; UI.toast('A long fin cuts the water, keeping pace with Gill.'); } if (sailT < 12) return; sailT = 0; finSeen = false;
    const gill = p.mount, k = KIN.create(sailSpecies(), Math.max(12, (G.trainerLevel || 1) + 2)); k.nick = 'Sailfin'; p.mount = null;
    Taming.start(k, { mode: 'water', need: 11, level: 0.55, noHurt: true, onFall: () => { sailCool = 45; UI.toast('It throws you and is gone, out to sea. Maybe it will come round again.', 'bad'); },
      onDone: (kk) => { kk.tamed = true; const where = G.addKin(kk); c.sail = true; setTimeout(() => Dialogue.show('Sailfin', [where === 'party' ? 'It settles under you, quivering. Nothing in this sea will catch it.' : 'It is yours, though your party was full: it waits in storage.', 'A sailfin swims at twice a river-fish\'s pace. Lead with it in the water, the same as Gill.']), 900); } }); }
  /* the first bite on Edda's rod is Gill, and she takes the rod with her */
  function firstBite() { const c = C(); if (c.edda !== 1) return false; const P = G.player, fn = people.find(q => q.job === 'fisher') || null, fs = G.fisherSpot; if (fs && Math.hypot(P.x - fs.x, P.z - fs.z) > 70) return false; /* it has to happen in front of him */
    c.edda = 2; c.fishRide = 1; c.fishAt = fn ? { x: Math.round(fn.x), z: Math.round(fn.z) } : { x: Math.round(P.x), z: Math.round(P.z) }; gillT = 2.5; if (P.has('rod')) P.take('rod', 1); UI.renderHotbar && UI.renderHotbar(); UI.sfx('alert'); UI.toast('Something far too big takes it. The rod is out of your hands and gone across the water.', 'bad');
    setTimeout(() => Dialogue.show('Old Brannock', ['EDDA!', 'No. The rod. That is her rod.', 'And that is Gill. Twenty years that fish has been stealing my bait, and now she has the rod and all.', 'Edda used to ride her over this water. Stood on her back like a queen. I never went in past my knees.', 'Look at her. She has it caught on her fin and she is not even hiding.']), 1400); return true; }
  function fisherHook(n) {
    const c = C(); const P = G.player;
    /* v172, Brannock rebuilt on the same lines as the opening (Dude, 12 Dec: 'the tasks are kind of boring'). He wants something: nobody has held his late wife's rod. It goes wrong: the first bite is Gill,
       and the rod goes with her. He cannot go in after it. You can. You ride in on the thing he has been afraid of for forty years, with the rod. Only for a game that has not met him yet (c.edda). */
    if (!c.rod) { Dialogue.show(n.name, ['Mind the line.', 'Forty years on this bank. Thirty of them next to my wife. That is Edda\'s rod, the good one. I fish with the bad one.', 'Nobody has held hers since. It hangs there and looks at me.', 'Fished out of a brook yourself, I hear. That is nearly funny. Go on. One cast. Somebody ought to.'], () => { c.rod = 1; c.edda = 1; give('rod'); P.add('bait_berry', 4); }); return true; }
    if (c.edda === 1) { Dialogue.show(n.name, ['One cast, I said. Face the water and throw it out. She liked the deep bit, off the bank.']); return true; }
    if (c.edda === 2) { Dialogue.show(n.name, G.player.inWater ? ['She is coming round. Hold on to something. Hold on to her.'] : ['I cannot go in after it. Past my knees and my chest shuts. Forty years.', 'She is circling, just off the bank. She is not even hiding. I think she wants somebody in the water.']); return true; }
    if (false) { Dialogue.show(n.name, ['You again. You look like someone who has never held a rod.', 'Here: a whole rod, and a handful of berry bait. Face the water, tap to cast, and tap again when the marker crosses the glow. Bring me news of your first fish.'], () => { c.rod = 1; give('rod'); P.add('bait_berry', 4); }); return true; }
    /* v157, the fish that carries you (Dude, 11 Dec: crossing water takes forever, 'shouldn't I be able to ride one of the fish? ... a bit like how you ride Thunderhoof, where it's got the gauge thing to stay on it', and the egg as the reward).
       After your first fish Brannock offers Gill, his old river-fish. Wade in near him and she comes up under you: the same needle as Thunderhoof, gentler. Stay on and she is yours to ride, and then he gives you the egg.
       A game that already has the egg is offered Gill the next time you speak to him. */
    const offer = (lines, then) => Dialogue.show(n.name, lines.concat(['Gill, my old river-fish, has carried me over this water for twenty years. She is too old for my weight, but not for yours.', 'Wade in off the bank here. She will come up under you and try to roll you off: lean against her with the stick and keep the needle in the middle. Stay on and she is yours.']), () => { c.fishRide = 1; c.fishAt = { x: Math.round(n.x), z: Math.round(n.z) }; if (then) then(); });
    if (c.rod === 1 && (G.stats.fished || 0) >= 1 && !c.fishRide) { offer(['A fish! Well done. Really.', 'Now, the other thing a fish is good for: getting across. You will be all day swimming this water.']); return true; }
    if (c.rod === 2 && !c.fishRide) { offer(['You have been swimming it, have you not? I can tell by the state of you.']); return true; }
    if (c.fishRide === 1) { Dialogue.show(n.name, [G.player.inWater ? 'She is coming. Hold on.' : 'Get in the water, off the bank here. Gill will come up under you.']); return true; }
    if (c.fishRide === 2 && c.rod === 1) { giveEgg(n); return true; }
    return false;
  }

  // ---------- for the main quests ----------
  function target(id) {
    if (!onEarth()) return null; const S = sites(); const c = C();
    if (id === 'foreman' || id === 'ironpick' || id === 'lavasuit') return S.mine && { x: S.mine.x, z: S.mine.z, note: 'the Mining Camp' };
    if (id === 'mines' && S.mine) return { x: S.mine.x, z: S.mine.z, note: 'the shaft' };
    if (id === 'diver') { if (c.bulbStep === 1 && S.diver && S.diver.chest) return { x: S.diver.chest.x, z: S.diver.chest.z, note: 'the sunken chest' }; return S.diver && { x: S.diver.x, z: S.diver.z, note: 'Marisol\'s pier' }; }
    if (id === 'ranch') { if (c.ranch === 1) return { x: S.ranch.pen.x, z: S.ranch.pen.z, note: 'the paddock posts' }; if (c.ranch === 2 && !c.rogueTamed) return { x: S.ranch.pen.x, z: S.ranch.pen.z, note: 'Thunderhoof, in the paddock' }; return S.ranch && { x: S.ranch.x, z: S.ranch.z, note: 'Hale\'s Ranch' }; }
    if (id === 'frost') { c.snowKnown = true; if ((c.frost === 1 || c.frost === 2) && S.snow && lostOf(S.snow)) { const L = lostOf(S.snow); return { x: L.x, z: L.z, note: L.hold ? `Tam, held in ${L.holdName}` : 'Tam' }; } return S.snow && { x: S.snow.x, z: S.snow.z, note: 'the snow camp' }; }
    if (id === 'kinmaster' && S.fort) { const gate = { x: S.fort.x + (c.st_fort ? 30 : -18), z: S.fort.z }; const P = G.player; if (c.st_fort && S.fort.throne && !c.kinmaster && P && Math.hypot(P.x - gate.x, P.z - gate.z) < 50) return { x: S.fort.throne.x, z: S.fort.throne.z, note: 'the Kinmaster, on his throne' }; return Object.assign(gate, { note: 'Thornhold' }); } // the gate first, then the throne once you are at the walls
    if (id === 'lost' && !G.stats.lostMap) { if (!c.zoo && S.zoo) return { x: S.zoo.x, z: S.zoo.z, note: 'Quill\'s Menagerie' }; if (S.halfA && !c.mapA) return { x: S.halfA.x, z: S.halfA.z, note: 'Trapper Jo' }; if (S.halfB && !c.mapB) return { x: S.halfB.x, z: S.halfB.z, note: 'Old Sela' }; }
    if (id === 'glider') { c.peakKnown = true; if (c.glider === 1 && S.peak) { const P = G.player, up = P && Math.hypot(P.x - S.peak.x, P.z - S.peak.z) < 12 && P.y > (S.peak.top || 0) + 2; return up ? { x: S.peak.nx, z: S.peak.nz, note: 'the nest pillar, below you' } : { x: S.peak.x, z: S.peak.z, note: 'the peak. Maybe there is a way up round the back' }; } /* v170: from the summit the star swings to the nest itself, so you know which way to jump */ return S.peak && { x: S.peak.x, z: S.peak.z, note: 'Old Wren\'s peak' }; }
    return null;
  }
  function stampPosts() { const S = sites(); if (!S.ranch) return; const pen = S.ranch.pen; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = pen.x + a * 5, z = pen.z + b * 5; const g = world.groundY(x, z); world.setBlock(x, g + 1, z, B.BASALT); world.setBlock(x, g + 2, z, B.TORCH); } }
  function mapMarks() { if (!onEarth()) return []; const S = sites(); const out = []; if (S.mine) out.push({ x: S.mine.x, z: S.mine.z, t: '⛏', name: 'Mining Camp' }); if (S.diver) out.push({ x: S.diver.x, z: S.diver.z, t: '◍', name: 'Marisol\'s Pier' }); if (S.ranch) out.push({ x: S.ranch.x, z: S.ranch.z, t: '♞', name: 'Hale\'s Ranch' }); if (C().frost >= 0 && S.snow && C().snowKnown) out.push({ x: S.snow.x, z: S.snow.z, t: '❄', name: 'Snow Camp' }); if (S.peak && C().peakKnown) out.push({ x: S.peak.x, z: S.peak.z, t: '▲', name: 'Wren\'s Peak' }); if (S.fort && (C().kinmaster || (G.questState && Quests.current() && Quests.current().id === 'kinmaster'))) out.push({ x: S.fort.x + 30, z: S.fort.z, t: '♜', name: 'Thornhold' }); if (S.zoo && C().zooHeard) out.push({ x: S.zoo.x, z: S.zoo.z, t: '🦎', name: 'Quill\'s Menagerie' }); return out; }
  function talkable() { return people; }
  function entities() { return people.map(n => ({ x: n.x, y: n.y, z: n.z, yaw: n.yaw, model: n.model, mesh: n.mesh, scale: 1, hover: 0, skyMul: 1, src: n })); }
  function onRogueTamed(k) { C().rogueTamed = true; C().ranch = 3; if (rogue) { Wild.remove(rogue); rogue = null; } afterTame(k); }
  /* v151: the moment Thunderhoof is yours, Dusty Hale walks over and tells you how riding works, in speech you tap through (Dude, 11 Dec: it was one pop-up that vanished, 'I have no idea how to summon him').
     What he says is true to where the horse went: your party, or storage if the party was full. */
  let rideAsk = false;
  function afterTame(k) { let tries = 0; const go = () => { tries++; if ((typeof Taming !== 'undefined' && Taming.active) || Dialogue.active() || Battle.active) { if (tries < 60) setTimeout(go, 400); return; }
      if (!k) k = G.kin.find(q => q.tamed) || null; const p = G.player, n = people.find(q => q.id === 'rancher'), inParty = !!k && G.kin.includes(k), lead = !!k && G.activeKin() === k, nm = k ? KIN.name(k) : 'Thunderhoof';
      if (n) { const a = (p.yaw || 0) + 0.6, x = p.x - Math.sin(a) * 2.2, z = p.z - Math.cos(a) * 2.2; n.x = x; n.z = z; n.y = world.groundY(Math.floor(x), Math.floor(z)) + 1; n.yaw = Math.atan2(p.x - x, p.z - z); n.walk = null; }
      const lines = ['Well, I will be. Nobody has sat him for two years. He is yours now, and so is the knack of it: you can ride.',
        inParty ? (lead ? `${nm} is your lead Kin already, so the Ride button is on your screen now. Press it and you are up. Press it again, it says Off, and you climb down.` : `He rides with you in your party, he does not wander loose. To call him: open the menu, go to your Kin, tap ${nm} and press Make lead. The Ride button comes up on your screen. Press it and you are up.`)
                 : `Your party was full, so he has gone to storage. Swap him in at any Fusion Table, then make him your lead Kin: menu, your Kin, tap ${nm}, Make lead. The Ride button comes up on your screen.`,
        'Only your lead Kin carries you, so whoever leads is who you ride. Not every Kin will have a rider: steeds will, they are marked in your Kindex.',
        'And every new one has to be broken in once, same as him. Press Ride and hold on.'];
      Dialogue.show('Dusty Hale', lines, () => { C().rideTold = true; }); }; setTimeout(go, 700); }
  /* v148: what somebody asked you to bring, kept where you can read it again (Dude, 11 Dec: Marisol says two glass, two iron, four fronds, you close the bubble, and nothing anywhere remembers it for you).
     Once a person has named their price it shows in the quest log and on the tracker, counted against what you carry, with where each thing comes from. */
  function needs(qid) { const c = C(), P = G.player, mk = (who, what, arr) => ({ who, what, list: arr.map(([k, n, how]) => ({ k, name: (ITEMS[k] || {}).name || k, have: P.count(k), need: n, how })) });
    const IRON = 'pale pinky-grey ore in the stone under the Mines floor', COPPER = 'orange-brown ore under the Mines floor';
    if (qid === 'diver' && c.diverMet && !c.bulb) return mk('Marisol', 'a Breathing Bulb', [['glass', 2, 'craft it: 4 sand and 1 ember make 4'], ['iron', 2, IRON], ['frond', 4, 'hold your finger on a low bush']]);
    if (qid === 'ironpick' && c.pick === 1) return mk('Garrick', 'an iron pick', [['copper', 6, COPPER], ['iron', 4, IRON]]);
    if (qid === 'lavasuit' && c.lava === 1) return mk('Garrick', 'a Lava Suit', [['iron', 5, IRON], ['void', 3, 'purple crystal below y 22, iron pick only'], ['ember', 4, 'bright red-orange ore in the Mines']]);
    return null; }
  function needsText(qid, long) { const n = needs(qid); if (!n) return ''; const ready = n.list.every(i => i.have >= i.need);
    if (!long) return ready ? `You have what ${n.who} asked for. Take it back` : `${n.who} wants: ` + n.list.map(i => `${i.name.toLowerCase()} ${Math.min(i.have, i.need)}/${i.need}`).join(' · ');
    return `<b>${n.who} asked for, to make ${n.what}:</b>` + n.list.map(i => `<br>${i.have >= i.need ? '✓' : '○'} ${i.need} ${i.name} (you have ${i.have})${i.have >= i.need ? '' : ' · ' + i.how}`).join('') + (ready ? `<br><b>You have it all. Go back to ${n.who}.</b>` : ''); }
  return { firstBite, _lostOf: lostOf, frostHint, needs, needsText, getPerson: (id) => people.find(n => n.id === id) || null, removePerson: (id) => { const i = people.findIndex(n => n.id === id); if (i >= 0) people.splice(i, 1); return i; }, kinmasterSp: () => kinmasterSpecies(), spawnPerson: (...a) => person(...a), hasPerson: (id) => people.some(n => n.id === id), init, update, talk, fisherHook, tryGate, onBoss, target, talkable, entities, locked, give, sites, mapMarks, onRogueTamed, stampPosts, get rogue() { return rogue; }, C };
})();

// ---------- taming: you get on an unbroken Kin and it bucks under you. A big gauge hangs in the middle of the screen, see-through, so you
// watch the animal through it. It throws its weight to one side and the needle goes with it; you lean against it with the stick (or A and D)
// to hold the needle in the middle. It swaps sides quicker and throws harder the longer you last. Last long enough and it gives in.
// The seahorse ring in Atlantis is the same ride with no end to it: it only gets faster, until nobody could stay on. ----------
const Taming = (() => {
  let st = null, el = null, needle = null, trustArc = null, tip = null, hint = null;
  const SWING = 78; // the needle swings this many degrees either side: at the end of the red, you are off
  const NEED = [6, 7, 8, 10, 12, 15], LEVEL = [0, 0.15, 0.3, 0.6, 0.9, 1.15]; // by rarity: seconds to hold on, and how hard it starts
  const pt = (deg, r) => { const a = deg * Math.PI / 180; return [200 + Math.sin(a) * r, 205 - Math.cos(a) * r]; };
  const arc = (d0, d1, r) => { const a = pt(d0, r), b = pt(d1, r); return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); };
  function build() {
    el = document.createElement('div'); el.id = 'tamegauge'; el.className = 'hidden';
    el.innerHTML = '<div class="tg-tip"></div><svg viewBox="0 0 400 226" aria-hidden="true"><path class="tg-back" d="' + arc(-SWING - 1.5, SWING + 1.5, 160) + '"/>' +
      '<path class="tg-band tg-red" d="' + arc(-SWING, -50, 160) + '"/><path class="tg-band tg-amb" d="' + arc(-50, -20, 160) + '"/><path class="tg-band tg-grn" d="' + arc(-20, 20, 160) + '"/>' +
      '<path class="tg-band tg-amb" d="' + arc(20, 50, 160) + '"/><path class="tg-band tg-red" d="' + arc(50, SWING, 160) + '"/>' +
      '<path class="tg-edge" d="' + arc(-SWING - 1.5, SWING + 1.5, 176.5) + '"/><path class="tg-tick" d="M200 26 L200 62"/>' +
      '<path class="tg-rail" d="' + arc(-SWING, SWING, 132) + '"/><path class="tg-trust" d="' + arc(-SWING, SWING, 132) + '"/>' +
      '<g class="tg-needle"><path d="M200 205 L192 74 L200 30 L208 74 Z"/></g><circle class="tg-hub" cx="200" cy="205" r="13"/></svg><div class="tg-hint"></div>';
    (document.getElementById('touch-ui') || document.body).appendChild(el);
    needle = el.querySelector('.tg-needle'); trustArc = el.querySelector('.tg-trust'); tip = el.querySelector('.tg-tip'); hint = el.querySelector('.tg-hint');
    let len = 360; try { len = trustArc.getTotalLength(); } catch (e) { /* an old browser: the guess will do */ } trustArc.style.strokeDasharray = len; trustArc.dataset.len = len;
  }
  // opts: hard (Thunderhoof), need (seconds), level, ramp, endless (no end: the ring in Atlantis), ent (the wild one you got on: hidden while you are on it),
  // mode ('land' | 'water' | 'air'), onDone(k), onFall(seconds), label(st) -> the big line, noHurt, drive(st, dt, p) -> moves you while you ride
  function start(k, opts = {}) {
    if (st) return;
    const p = G.player; const rar = Math.min(5, (k.sp && k.sp.rarity) || 0), hard = !!opts.hard;
    const need = opts.endless ? Infinity : (opts.need || (hard ? 12 : NEED[rar]));
    st = { k, t: 0, need, level: opts.level != null ? opts.level : (hard ? 0.7 : LEVEL[rar]), ramp: opts.ramp || (opts.endless ? 0.03 : 0.04), endless: !!opts.endless,
      b: 0, vb: 0, dir: Math.random() < 0.5 ? -1 : 1, mag: 0.35, pushT: 0.9, kickT: 0, spin: 0, ph: Math.random() * 6, hop: 0, said: -1,
      onDone: opts.onDone, onFall: opts.onFall, label: opts.label, drive: opts.drive, noHurt: !!opts.noHurt, ent: opts.ent || null, leap: opts.leap || 1,
      steady: !!opts.steady, ext: 0, hintGo: opts.hintGo || null, /* v358 the race yard: steady = the animal is running a course, so it does not spin or rear on the spot (its legs are its own gait); ext = a push on the needle from outside (a bend throws you outward), set every tick by drive */
      was: { mount: p.mount, mode: p.mountMode, frozen: p.frozen } };
    if (st.ent) { st.ent.ridden = true; p.x = st.ent.x; p.z = st.ent.z; if (Number.isFinite(st.ent.y)) p.y = st.ent.y + 0.02; p.vx = p.vy = p.vz = 0; }
    p.mount = k; p.mountMode = opts.mode || G.rideMode(k) || 'land'; p.frozen = true; // you are on its back from the first moment: the ride is the taming
    if (!el) build(); el.classList.remove('hidden'); el.classList.toggle('endless', st.endless); el.classList.toggle('race', !!opts.steady);
    /* a count in before it starts, on the ring and for your first rides anywhere: she stands still, the needle follows your thumb so you can feel
       which way it goes, then 3, 2, 1, go, and she starts gently (Alexander, 29 Nov 2026: it went from a message straight to full speed, and it was not clear it was the stick, not tilting the phone) */
    const learn = !!opts.countdown || ((G.stats && G.stats.tames) || 0) < 2; if (G.stats && !opts.countdown) G.stats.tames = (G.stats.tames || 0) + 1; /* the ring always counts in, so its rides do not use up your first two wild ones */ st.learn = learn; st.cd = learn ? 3.6 : 0;
    hint.textContent = learn ? (Controls.isTouch ? 'Use the joystick, not the phone. When the needle swings one way, push the stick the other way to bring it back to the middle. Try it now.' : 'Use A and D. When the needle swings one way, press the other key to bring it back to the middle. Try it now.') : (Controls.isTouch ? 'Lean against it with the left stick' : 'Lean against it: A and D'); if (opts.hint) hint.textContent = opts.hint;
    draw(); UI.sfx('alert');
    if (!opts.quiet) UI.toast(KIN.name(k) + ' bucks! Keep the needle in the middle: push the stick against the side it goes to.');
  }
  function draw() {
    if (!st || !el) return;
    needle.setAttribute('transform', 'rotate(' + (st.b * SWING).toFixed(1) + ' 200 205)');
    const len = +trustArc.dataset.len || 360; const k = st.endless ? 0 : U.clamp(st.t / st.need, 0, 1); trustArc.style.strokeDashoffset = (len * (1 - k)).toFixed(1);
    const danger = Math.abs(st.b) > 0.64; if (danger !== st.wasDanger) { st.wasDanger = danger; el.classList.toggle('danger', danger); }
    const line = st.cd > 0 ? '<span class="tm-cd">' + (st.cd > 2.6 ? '3' : st.cd > 1.6 ? '2' : st.cd > 0.6 ? '1' : 'GO!') + '</span>' : st.label ? st.label(st) : 'Hold on! ' + Math.max(1, Math.ceil(st.need - st.t)); if (line !== st.said) { st.said = line; tip.innerHTML = line; }
    if (st.t > 3.5 && !st.hintOff) { st.hintOff = true; hint.classList.add('gone'); } else if (st.t <= 3.5 && st.hintOff !== false) { st.hintOff = false; hint.classList.remove('gone'); }
  }
  function update(dt, p) {
    if (!st) return; dt = Math.min(dt, 0.06);
    if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt); // nothing else moves you while you ride, so a knock you took just before would stay red on the screen
    if (st.cd > 0) { const c0 = st.cd, step = (c) => c > 2.6 ? 3 : c > 1.6 ? 2 : c > 0.6 ? 1 : 0; st.cd -= dt; if (step(st.cd) !== step(c0)) UI.sfx(step(st.cd) ? 'click' : 'alert');
      const u0 = U.clamp((Controls.input && Controls.input.mx) || 0, -1, 1); st.b += (u0 * 0.45 - st.b) * Math.min(1, dt * 6); st.vb = 0; st.I = st.level; // practice: the needle goes the way you push
      if (st.drive) st.drive(st, dt, p);
      if (st.cd <= 0) { st.cd = 0; st.b = 0; st.vb = 0; st.pushT = 1.4; hint.textContent = st.hintGo || (Controls.isTouch ? 'Push the stick against the way the needle goes' : 'A and D against the way the needle goes'); }
      draw(); return; }
    st.t += dt; const I = st.level + st.t * st.ramp; st.I = I; const ease = st.learn ? 0.3 + 0.7 * Math.min(1, st.t / 7) : 1; // a learner's ride starts gently and builds over seven seconds
    // the animal throws its weight one way for a moment, then another: more often than not the way you are already slipping
    st.pushT -= dt;
    if (st.pushT <= 0) {
      const away = Math.abs(st.b) > 0.12 && Math.random() < 0.55; st.dir = away ? Math.sign(st.b) : (Math.random() < 0.75 ? -st.dir : st.dir);
      const gn = st.gentle || 1; /* v358: how hard it throws, set by a ride that has easier and harder stretches (a Runner at a walk throws six tenths as hard as one at a run) */
      st.mag = (0.5 + Math.random() * 0.5) * (0.6 + 0.62 * I) * ease * gn; st.pushT = (0.5 + Math.random() * 0.9) / (1 + I) / (0.55 + 0.45 * ease);
      st.vb += st.dir * (0.25 + 0.5 * I) * Math.random() * ease * gn; st.kickT = 1; st.hop = 0.5 + Math.random() * 0.5;
      if ((st.kicks = (st.kicks || 0) + 1) % 2 === 0) UI.sfx('mine'); try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { /* no buzz here */ }
    }
    const u = U.clamp((Controls.input && Controls.input.mx) || 0, -1, 1); st.u = u;
    let auth = 1.0 + 0.3 * I; // what you can put against it grows too, but slower than it does
    /* v365, a ride that asks for it (rescue, set by drive; the Run): pushed AGAINST a needle that is far over, the stick counts for more: nothing extra until the needle is well into the amber (0.55), then
       rising to (1 + rescue) times at 0.85, deep in the red. It is for getting back from the edge, not for riding the middle. Dude, 26 Dec, on the Run: "even when I'm going full of my analog stick on the
       right, like it takes a long time". In a bend at a walk the worst throw left a full stick 0.2 to 0.4 of a dial a second, and at a run less than nothing */
    if (st.rescue && u * st.b < 0) auth *= 1 + st.rescue * Math.max(U.clamp((Math.abs(st.b) - 0.55) / 0.3, 0, 1), st.offRail ? 1 : 0); /* offRail (set by drive): she has just been knocked by a rail, and for that half second the stick counts for all of it wherever the needle is: the way off a rail is quick */
    const vT = st.dir * st.mag + u * auth + (st.ext || 0); // (ext: v358, a bend's throw)
    st.vb += (vT - st.vb) * Math.min(1, dt * 7); st.b += st.vb * dt;
    st.kickT = Math.max(0, st.kickT - dt * 3); st.ph += dt * (7 + 5 * Math.min(2.5, I)); st.spin += st.dir * dt * (0.9 + 0.8 * Math.min(2.5, I));
    if (st.drive) st.drive(st, dt, p);
    if (Math.abs(st.b) >= 1) { fall(); return; }
    if (st.t >= st.need) { win(); return; }
    draw();
  }
  function restore(keepMount) { const p = G.player, w = st.was; if (st.ent) { st.ent.ridden = false; st.ent.x = p.x; st.ent.z = p.z; } if (!keepMount) { p.mount = w.mount || null; p.mountMode = w.mode; } p.frozen = false; st = null; if (el) { el.classList.add('hidden'); el.classList.remove('danger'); } }
  function win() {
    const s = st; s.k.tamed = true; UI.sfx('caught');
    if (s.onDone) { restore(false); UI.toast(KIN.name(s.k) + ' stops fighting. It will carry you now.', 'good'); s.onDone(s.k); }
    else { restore(true); UI.toast(KIN.name(s.k) + ' stops fighting. It carries you now.', 'good'); }
  }
  function fall() {
    const s = st, p = G.player, side = Math.sign(s.b) || 1; const secs = s.t; restore(false);
    const f = U.forwardVec(p.yaw, 0); p.vy = 7; p.vx = -f[2] * side * 4 + (Math.random() - 0.5) * 2; p.vz = f[0] * side * 4 + (Math.random() - 0.5) * 2; UI.sfx('down'); // off over the side the needle went
    if (!s.noHurt) p.damage(1, 'thrown');
    if (s.onFall) s.onFall(secs, s); else UI.toast('Thrown! ' + KIN.name(s.k) + ' snorts and stands there. Try again.', 'bad');
  }
  function end() { if (st) restore(false); }
  // how the ride looks this frame: the mount and its rider are both turned about the mount's feet. It rears and kicks, hops at every throw,
  // spins the way it is throwing you and leans the way the needle has gone; you lean further still, sliding off that side
  const RX = (a) => { const m = U.m4identity(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const RY = (a) => { const m = U.m4identity(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const RA = (x, y, z, a) => { const m = U.m4identity(), c = Math.cos(a), s = Math.sin(a), t = 1 - c; m[0] = c + x * x * t; m[1] = y * x * t + z * s; m[2] = z * x * t - y * s; m[4] = x * y * t - z * s; m[5] = c + y * y * t; m[6] = z * y * t + x * s; m[8] = x * z * t + y * s; m[9] = y * z * t - x * s; m[10] = c + z * z * t; return m; };
  const TR = (x, y, z) => { const m = U.m4identity(); m[12] = x; m[13] = y; m[14] = z; return m; };
  function pose(mt, me, camYaw) {
    if (!st || !mt) return;
    const I = Math.min(2.5, st.I || 0), wet = G.player.mountMode === 'water', air = G.player.mountMode === 'air';
    const hopH = (wet ? 0.12 * st.leap : air ? 0.3 : 0.34) * (0.6 + 0.4 * I) * (0.35 + 0.65 * st.hop); // in the ring the seahorse comes right out of the water
    const dy = st.steady ? (st.jumpY || 0) + st.kickT * 0.07 : Math.abs(Math.sin(st.ph * 0.5)) * hopH + st.kickT * 0.12; /* steady: it is running, and what lifts it is a jump (jumpY, set by drive) */
    const pitch = st.steady ? -(st.jumpP || 0) - st.kickT * 0.05 : Math.sin(st.ph * 0.5 + 0.9) * (wet ? 0.16 : 0.24) * (0.7 + 0.3 * I) - st.kickT * 0.16; // negative lifts the front: it rears at every throw
    const lean = st.b * (wet ? 0.5 : 0.36) + Math.sin(st.ph * 0.37) * 0.05; // toward the side of the screen the needle has gone to, whichever way the animal has spun
    const dyaw = st.steady ? Math.sin(st.ph * 0.23) * 0.05 + (st.head || 0) /* v365: head = which way its nose is off the line of the course, set by drive: it runs where it is looking */ : st.spin + Math.sin(st.ph * 0.23) * 0.3;
    const f = U.forwardVec(camYaw == null ? G.player.yaw : camYaw, 0);
    const K = (extra, lift) => U.m4mul(TR(mt.x, mt.y + dy + lift, mt.z), U.m4mul(RA(f[0], 0, f[2], lean + extra), U.m4mul(RY(mt.yaw + dyaw), U.m4mul(RX(pitch), U.m4mul(RY(-mt.yaw), TR(-mt.x, -mt.y, -mt.z))))));
    const base = (e) => U.m4model(e.x, e.y + (e.hover || 0), e.z, e.yaw, e.scale || 1);
    mt.M = U.m4mul(K(0, 0), base(mt)); if (!st.steady) mt.anim = Object.assign({}, mt._an || {}, { ph: st.ph, mv: wet ? 0.6 : 0.95, lt: performance.now() }); else if (st.gait) mt.anim = Object.assign({}, mt._an || {}, st.gait, { lt: performance.now() }); /* steady: its legs go by how far it has run (gait, set by drive), not by the bucking */
    if (me) { // you stay sat where you were sat: from the seat up you lean further than the animal does, and slide a little toward the side you are losing
      const sx = me.x, sy = me.y + (me.seatY || 0.5), sz = me.z, rx = -f[2], rz = f[0], sl = st.b * 0.14;
      const L = U.m4mul(TR(sx + rx * sl, sy, sz + rz * sl), U.m4mul(RA(f[0], 0, f[2], st.b * 0.5), TR(-sx, -sy, -sz)));
      me.M = U.m4mul(K(0, st.kickT * 0.04), U.m4mul(L, base(me)));
      if (me._an) me._an.attack = 0.72 + 0.22 * Math.sin(st.ph * 0.5); // one arm in the air, the way anyone rides a thing like this
    }
  }
  return { start, update, tap: () => !!st, end, pose, get active() { return !!st; }, get state() { return st; } };
})();
