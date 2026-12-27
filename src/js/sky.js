'use strict';
// Up in the clouds on Earth, apart from the wild sky islands:
//  - Highmere, a sky city on a great cloud platform: a plaza, houses, a spire, its own people.
//  - Stormspire, an evil sky fortress a long way off: grey storm over it, the Storm Warden's warriors, then his Kin.
//  - Six small cloud isles scattered around, each with one person up there for reasons of their own, and a job for you.
// Everything is drawn into the chunks as they generate (like the towns), so none of it costs save space.
const Sky = (() => {
  let G = null, world = null, SITES = null, LAY = new Map(), tick = 0;
  const NCH = WORLD_W / CH;
  const onEarth = () => world && world.preset.id === 'earth';
  const st = () => { if (!G.stats.sky) G.stats.sky = {}; return G.stats.sky; };
  const ISLE_FOLK = [
    { name: 'Odile the Kite-Maker', job: 'kite', need: { feather: 6 }, reward: 450, say: ['Feathers. Sky Feathers, the long ones the high flyers drop. Six. My kites will not fly on anything less.', 'Shoot a high flyer with your bow, or beat one, and they come down.'], done: ['Oh, these are perfect. Here. And if you ever want a kite, I will remember your face.'] },
    { name: 'Brother Halloway', job: 'monk', need: { glowworm: 5 }, reward: 300, draught: true, say: ['I keep a lamp lit up here for travellers. The oil ran out a month ago.', 'Bring me five glowworms from the green country below and the lamp will burn again.'], done: ['Light. Thank you. Sit a while, if you like; nobody ever does.'] },
    { name: 'Pip Farrow', job: 'lost', need: { cloud: 12 }, reward: 350, egg: true, say: ['I came up on my uncle\'s glider and the glider went on without me.', 'I am building steps down out of Cloudstone. I need twelve more. Do not tell my mother.'], done: ['Twelve! I will be home by supper. Here, I found this egg in a cloud. It is warm. You have it.'] },
    { name: 'Madame Vey', job: 'astronomer', need: { glass: 4 }, reward: 400, say: ['From up here you can see the Moon\'s seas with a decent lens. I have no decent lens.', 'Four panes of glass. Sand in a furnace, you know the way.'], done: ['Clear as water. Come back at night and look through it with me.', 'There are lights on the dark side of the Moon that were not there a few years ago. Somebody has built on it.'] /* v367: the Garrison, seen from Earth */ },
    { name: 'Corwin Ash', job: 'hermit', need: { berry: 15 }, reward: 250, say: ['I came up here to be alone. It turns out alone is hungry.', 'Fifteen berries. Do not stay to chat.'], done: ['Hm. Thank you. Now go away. Kindly.'] },
    { name: 'Saskia Reeve', job: 'smuggler', need: { gold: 3 }, reward: 900, say: ['You did not see me. There is no cargo. This is a perfectly ordinary cloud.', 'But if someone brought three gold bars to a perfectly ordinary cloud, they would be paid very well.'], done: ['Pleasure. We never met.', 'One thing for nothing. I do not carry crates with a ring burned into the lid, whatever they pay. Nobody does who has heard one knock.'] /* v367: the Garrow crates of the episodes, from the other side of the trade */ },
  ];
  const CITY_FOLK = [
    { id: 'sky_mayor', name: 'Lady Aurelle', job: 'skymayor', col: { body: '#e8eef8', belly: '#f2d6b8', accent: '#7aa8ff' }, dx: 0, dz: 4 },
    { id: 'sky_trader', name: 'Fennick the Windtrader', job: 'skytrader', col: { body: '#4a7ab0', belly: '#e8c39e', accent: '#ffd040' }, dx: -8, dz: -3 },
    { id: 'sky_guard', name: 'Captain Ilse', job: 'skyguard', col: { body: '#b8c4d8', belly: '#e0b896', accent: '#3a5a8a' }, dx: 6, dz: -9 },
  ];
  function init(game) { G = game; world = game.world; SITES = null; LAY.clear(); try { TANGLES.clear(); patched.clear(); } catch (e) {} try { rootChecked = false; } catch (e) { /* declared further down */ } }
  /* ---- WHERE THE SKYROOT STANDS (v346. Dude, 24 Dec 2026, having pressed the new button: "the tree is in the water ... I'm literally in the water").
     Its own spot was asked to be above the sea and nothing was asked of the ground round it, so it could stand on the last block of a beach with the sea at its foot; and v345's "lowest dry ground" for hill country
     all but chose the shoreline, since that is where land is lowest. THE TREE STANDS ON LAND: a place counts only if there is no sea, no river and none of the Lost World within twelve blocks of it any way you look.
       1  where it stood up to v345, when that is on land: a tree that was never in the water does not move;
       2  otherwise the nearest land to where it stood (within 72), so it stays in the country the story sends you to for it;
       3  otherwise the first of the two dozen places that is low, clear of hills and on land;  4  the lowest of them on land;  5  the nearest low land to where it stood, up to 480 out;
       6  land near any of the two dozen;  7  land anywhere round the start (the start is on land, so there is some);  8  only then where it stood.
     A place it MOVES to also keeps clear of what is already there: a town, a keep and the dead ground round its mast, any of the story's camps, a hermit's cave. (Where it stood all along is not asked that: it stays.)
     The answer is kept with the game (stats.sky.tree), as the story's places are: a tree does not move under a player again because a rule changed, and two sessions cannot disagree. ---- */
  let ROOTMEMO = null;
  function rootSite(sp, ang, pending, bare) {
    const spots = []; /* what is already there: [x, z, how far to keep off] */
    if (!bare) try { if (typeof Village !== 'undefined' && Village.townList) for (const v of Village.townList()) spots.push([v.x, v.z, (v.R || 40) + 60]); } catch (e) { /* no towns yet */ }
    if (!bare) try { const hs = G.stats.holds && G.stats.holdsV === 6 ? G.stats.holds : (!pending && typeof Keeps !== 'undefined' && Keeps.sites ? Keeps.sites() : []); for (const kp of hs) spots.push([kp.x, kp.z, kp.core ? 90 : 236]); } catch (e) { /* no keeps yet */ }
    if (!bare) try { const cs = Campaign.C().sites; for (const id in cs || {}) { const q = cs[id]; if (q && typeof q === 'object' && typeof q.x === 'number' && typeof q.z === 'number') spots.push([q.x, q.z, 45]); } } catch (e) { /* no story places yet */ }
    const mk = [world.seed, sp.x, sp.z, ang.toFixed(4), pending ? 1 : 0, spots.length, spots.reduce((n, q) => n + q[0] * 3 + q[1] * 7 + q[2], 0)].join(','); if (ROOTMEMO && ROOTMEMO.k === mk) return ROOTMEMO.r;
    const hermit = (x, z) => { if (pending || bare) return false; try { return !!(typeof Village !== 'undefined' && Village.hermitNear && Village.hermitNear(x, z, 40)); } catch (e) { return false; } };
    const taken = (x, z) => spots.some(q => Math.hypot(dW(x, q[0]), dW(z, q[1])) < q[2]) || hermit(x, z);
    const wet = (x, z) => { const ci = world.colInfo(x, z); return ci.h <= SEA || !!ci.river || !!ci.lost || !!ci.lostRim; };
    const dry = (x, z) => { for (let dx = -12; dx <= 12; dx += 3) for (let dz = -12; dz <= 12; dz += 3) if (wet(x + dx, z + dz)) return false; return true; };
    const hills = (x, z) => { for (let dx = -150; dx <= 150; dx += 15) for (let dz = -150; dz <= 150; dz += 15) if (world.colInfo(x + dx, z + dz).h > 64) return true; return false; };
    const cand = []; for (let t = 0; t < 24; t++) { const a = ang + t * 0.13, D = 360 + t * 35, x = Math.round(sp.x + Math.cos(a) * D), z = Math.round(sp.z + Math.sin(a) * D); cand.push({ x, z, h: world.colInfo(x, z).h }); }
    /* where it stood up to v345: the first place on low ground with no hill near; none, the lowest ground tried (v345); none above the sea at all, the first place */
    let old = null, low = null; for (const c of cand) { if (c.h <= SEA + 1) continue; if (!low || c.h < low.h) low = c; if (c.h > 58 || hills(c.x, c.z)) continue; old = { x: c.x, z: c.z, h: c.h, found: true }; break; }
    if (!old) old = low ? { x: low.x, z: low.z, h: low.h, found: false } : { x: cand[0].x, z: cand[0].z, h: cand[0].h, found: false };
    /* how tall: on low ground its top is at 72 (v345: where the ground is high the top goes up with it, to 86 at most, since the Tangle climbs twelve above the crown and the sky ends at 104) */
    const done = (c, found, step, moved) => { const r = { x: c.x, z: c.z, h: c.h, y: found || c.h <= 54 ? Math.min(72, c.h + 30) : Math.min(86, c.h + 18), step, was: moved ? [old.x, old.z] : null }; ROOTMEMO = { k: mk, r, dbg: { sp: [sp.x, sp.z], ang: +ang.toFixed(4), pending: !!pending, spots: spots.map(q => q.join(':')), old: [old.x, old.z, old.h, old.found] } }; return r; };
    const near = (c, test, step, n0) => { for (let r = step; r <= 72; r += step) { const n = n0 || Math.max(8, Math.round(r * 0.9)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r * 0.37, x = Math.round(c.x + Math.cos(a) * r), z = Math.round(c.z + Math.sin(a) * r), h = world.colInfo(x, z).h; if (h <= SEA + 1 || taken(x, z)) continue; if (test(x, z, h)) return { x, z, h }; } } return null; };
    if (dry(old.x, old.z)) return done(old, old.found, 1, false);
    let got = near(old, (x, z, h) => (old.found ? h <= 58 : h <= old.h + 6) && dry(x, z) && (!old.found || !hills(x, z)), 6); if (got) return done(got, old.found, 2, true);
    for (const c of cand) if (c.h > SEA + 1 && c.h <= 58 && !taken(c.x, c.z) && dry(c.x, c.z) && !hills(c.x, c.z)) return done(c, true, 3, true);
    let best = null; for (const c of cand) if (c.h > SEA + 1 && (!best || c.h < best.h) && !taken(c.x, c.z) && dry(c.x, c.z)) best = c; if (best) return done(best, false, 4, true);
    /* 5: the nearest LOW land to where it stood, a good way out;  6: land near any of the two dozen places;  7: land anywhere round the start, low for choice (the start is on land, so there is some);  8: only then where it stood */
    const rings = (c, r0, r1, dr, n, test) => { for (let r = r0; r <= r1; r += dr) for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r * 0.011, x = Math.round(c.x + Math.cos(a) * r), z = Math.round(c.z + Math.sin(a) * r), h = world.colInfo(x, z).h; if (h <= SEA + 1 || taken(x, z)) continue; if (test(x, z, h)) return { x, z, h }; } return null; };
    const off = (x, z) => Math.hypot(x - sp.x, z - sp.z) >= 300; /* and never on top of the start: it was always a walk away (360 and more) */
    got = rings(old, 96, 480, 24, 24, (x, z, h) => h <= 58 && off(x, z) && dry(x, z) && !hills(x, z)); if (got) return done(got, true, 5, true);
    got = rings(old, 96, 480, 24, 24, (x, z, h) => h <= 58 && off(x, z) && dry(x, z)) || rings(old, 96, 480, 24, 24, (x, z, h) => h <= 58 && Math.hypot(x - sp.x, z - sp.z) >= 200 && dry(x, z)); if (got) return done(got, false, 5, true);
    for (let i = 0; i < cand.length; i += 3) { got = near(cand[i], (x, z) => dry(x, z), 12, 16); if (got) return done(got, false, 6, true); }
    got = rings(sp, 300, 1600, 50, 24, (x, z, h) => h <= 58 && dry(x, z)) || rings(sp, 300, 1600, 50, 24, (x, z) => dry(x, z)); if (got) return done(got, false, 7, true);
    return done(old, old.found, 8, false);
  }
  function sites() {
    if (SITES) return SITES; if (!onEarth()) return (SITES = []); if (!world.spawn) return [];
    const sp = world.spawn0 || world.spawn || { x: 0, z: 0 } /* v346: the found start, the same in every session (see World.findSpawn) */, s = world.seed || 1; let skyA = null, skyD = 560, pending = false; /* v168: in a game laid out by region, Highmere hangs 300 past the snow camp on the road you are already on, and Stormspire near it, not on the far side of the world.
       The story's places are only read here, never worked out: asking for them this early, before the start point has settled, laid the whole map out from the wrong spot. Until they exist the answer is not kept. */
    try { const cs = typeof Campaign !== 'undefined' && Campaign.C ? Campaign.C().sites : null; if (!cs || !cs.mine) pending = !!(G && G.questState && G.questState.ord === 2); else if (cs.regions && cs.skyA != null) { skyA = cs.skyA; if (cs.snow) skyD = Math.max(560, Math.hypot(cs.snow.x - sp.x, cs.snow.z - sp.z) + 300); } } catch (e) { pending = true; }
    const a0 = skyA != null ? skyA : U.hash3(3, 401, 7, s) * Math.PI * 2, fortOff = skyA != null ? 0.5 : 2.6, treeOff = skyA != null ? 0.3 : 4.4; /* the Skyroot too: on the road out, a little past the Lab */
    // keep every sky place well clear of high ground: no peak to glide from, only wings get you up there
    const clear = (x, z, y) => { for (let dx = -96; dx <= 96; dx += 12) for (let dz = -96; dz <= 96; dz += 12) { if (dx * dx + dz * dz > 96 * 96) continue; const h = world.colInfo(x + dx, z + dz).h; if (h > y - 24) return false; } return true; };
    const fit = (a, d, y) => { for (let t = 0; t < 14; t++) { const D = d + t * 70, x = Math.round(sp.x + Math.cos(a) * D), z = Math.round(sp.z + Math.sin(a) * D); if (clear(x, z, y)) return { x, z }; } return { x: Math.round(sp.x + Math.cos(a) * d), z: Math.round(sp.z + Math.sin(a) * d) }; };
    const out = [Object.assign({ id: 'highmere', kind: 'city', name: 'Highmere', y: 92, R: 26 }, fit(a0, skyD, 92)), Object.assign({ id: 'stormspire', kind: 'fort', name: 'Stormspire', y: 94, R: 35 }, fit(a0 + fortOff, 1350, 94))];
    for (let i = 0; i < 6; i++) { const a = a0 + 0.7 + i * 1.03 + U.hash3(i, 402, 1, s) * 0.4, d = 280 + i * 210 + U.hash3(i, 403, 2, s) * 90; const y = 88 + (i % 3) * 2; out.push(Object.assign({ id: 'isle' + i, kind: 'isle', name: ISLE_FOLK[i].name.split(' ').slice(-1)[0] + '\'s Cloud', folk: ISLE_FOLK[i], y, R: 9 + (i % 3) }, fit(a, d, y))); }
    // the Skyroot: a giant tree on low ground, with nothing high within reach of the cloud chain above it. Where it stands is worked out once for a game and then kept with it (rootSite, below)
    { const S0 = G && G.stats ? st() : {}, kept = S0.tree && S0.tree.v === 1 ? S0.tree : null;
      if (kept) out.push({ id: 'skyroot', kind: 'tree', name: 'the Skyroot', x: kept.x, z: kept.z, h: kept.h, y: kept.y, R: 12 });
      else { /* not kept until the towns are on the map as well as the story's places: the tree keeps clear of both */
        if (!pending) { try { if (typeof Village !== 'undefined' && Village.planReady && world.preset && world.preset.villages && !Village.planReady()) pending = true; } catch (e) { /* no plan to wait for */ } }
        const r = rootSite(sp, a0 + treeOff, pending); out.push({ id: 'skyroot', kind: 'tree', name: 'the Skyroot', x: r.x, z: r.z, h: r.h, y: r.y, R: 12 });
        if (!pending && G && G.stats) { S0.tree = { v: 1, x: r.x, z: r.z, h: r.h, y: r.y, rule: r.step }; if (r.was && !G.stats.bornV) { S0.treeWas = r.was; S0.treeMoved = 1; } /* only a game begun before v346 ever had a tree anywhere else */ } } }
    if (pending) return out; return (SITES = out);
  }
  // ---------- drawing ----------
  function layout(k) {
    /* v343: a layout is kept under the place it was laid out AT, not just its name. Until the story's places exist (the first minutes of a new game) the sky places are only pencilled in, and the first chunk made
       asked for their layouts there and then: the cloud, the fort's floor and the city's streets were then stamped where the pencil said, while the fort and the spire you see, and the people, went where the story put them.
       In the session a game was begun in, Highmere and Stormspire were models hanging in the air with nothing under them to stand on. */
    const lk = k.id + '@' + k.x + ',' + k.z; if (LAY.has(lk)) { const L0 = LAY.get(lk); if (L0.bridges && !k._bridges) { k._bridges = L0.bridges; k._spans = L0.spans; } return L0; } const buckets = new Map();
    const kept = k.kind === 'tree' ? new Map() : null, KP = (x, y, z) => ((x + 32768) * 65536 + (z + 32768)) * 256 + y; /* v355b: everything the tree's own layout has built, kept by place, so that a cut never takes a rung, a board or a lamp with it, and the cut through a wild sky island takes nothing of the Tangle's own */
    const hard = (q) => { const w0 = kept.get(q); return w0 != null && w0 !== B.CLOUD && w0 !== B.LEAVES && w0 !== B.FLOWERS; }; /* timber, a lamp, a chest: never cut. Cloud and leaves the tree's own layout put there are cut only where a bridge needs the room */
    const put = (x, y, z, id) => { if (y < 1 || y >= WH) return; if (kept) { if (id === B.AIR) kept.delete(KP(x, y, z)); else kept.set(KP(x, y, z), id); } const key = U.mod(Math.floor(x / CH), NCH) + ',' + U.mod(Math.floor(z / CH), NCH); let b = buckets.get(key); if (!b) buckets.set(key, b = []); b.push(U.mod(x, CH), y, U.mod(z, CH), id); };
    const X = k.x, Z = k.z, Y = k.y, R = k.R;
    // the cloud: a rounded slab, thicker in the middle, glowgrass on top
    if (k.kind !== 'tree') for (let dx = -R - 2; dx <= R + 2; dx++) for (let dz = -R - 2; dz <= R + 2; dz++) {
      const d = Math.hypot(dx, dz) + U.hash3(X + dx, 404, Z + dz, 9) * 2.2; if (d > R) continue;
      const th = Math.max(2, Math.round((1 - d / R) * (k.kind === 'city' ? 9 : 6)) + 1);
      for (let y = Y - th; y < Y; y++) put(X + dx, y, Z + dz, B.CLOUD); put(X + dx, Y, Z + dz, k.kind === 'fort' ? B.BASALT : B.CLOUD);
    }
    // a sky house: plaster walls on a stone footing with timber at the corners, framed windows with flower boxes, a slate roof pitched so the
    // gable faces the door, a lamp inside. (hx, hz) is the centre, the door opens toward (dirX, dirZ)
    const house = (hx, hz, dirX, dirZ, wallB, roofB) => {
      const alongX = dirX !== 0; const sgn = alongX ? dirX : dirZ; const A = (dx, dz) => alongX ? dx : dz, Bc = (dx, dz) => alongX ? dz : dx;
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        const x = hx + dx, z = hz + dz, a = A(dx, dz), bb = Bc(dx, dz); const inside = Math.abs(dx) <= 2 && Math.abs(dz) <= 2;
        for (let y = Y + 1; y <= Y + 8; y++) put(x, y, z, B.AIR);
        if (inside) {
          put(x, Y, z, B.MASONRY);
          const wall = Math.abs(dx) === 2 || Math.abs(dz) === 2, corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
          const win = (Math.abs(dx) === 2 && dz === 0) || (Math.abs(dz) === 2 && dx === 0); const doorway = a === 2 * sgn && bb === 0;
          for (let y = Y + 1; y <= Y + 3; y++) { let id = B.AIR; if (wall) { id = corner ? B.BEAM : wallB; if (win && y === Y + 2) id = B.GLASS; if (doorway) id = y === Y + 3 ? B.BEAM : B.AIR; } put(x, y, z, id); }
          if (Math.abs(a) === 2 && Math.abs(bb) <= 1) for (let y = Y + 4; y < Y + 3 + (3 - Math.abs(bb)); y++) put(x, y, z, bb === 0 && y === Y + 5 ? B.GLASS : wallB); // the gables, a little window in each
        }
        put(x, Y + 3 + (3 - Math.abs(bb)), z, roofB);
      }
      for (const [wa, wb] of [[0, 3], [0, -3]]) { const dx = alongX ? wa : wb, dz = alongX ? wb : wa; put(hx + dx, Y + 2, hz + dz, B.FLOWERBOX); }
      put(hx, Y + 3, hz, B.LAMP);
    };
    if (k.kind === 'city') {
      for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) if (Math.hypot(dx, dz) <= 6.5) put(X + dx, Y, Z + dz, B.COBBLE); // the plaza
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) <= 2.5) put(X + a, Y + 1, Z + b, (a || b) ? B.BASIN : B.FOUNTAIN); // the wind-fountain
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, r = 15; const hx = Math.round(X + Math.cos(a) * r), hz = Math.round(Z + Math.sin(a) * r); const dirX = Math.abs(Math.cos(a)) > 0.5 ? -Math.sign(Math.cos(a)) : 0, dirZ = dirX ? 0 : -Math.sign(Math.sin(a)); house(hx, hz, dirX, dirZ, i % 3 === 2 ? B.PLANKS : B.PLASTER, i % 2 ? B.SLATE : B.TILES); }
      // the spire: a round tower of dressed stone, ten high, a slate cap, banners, a lamp at the top; the ladder inside
      const sx = X, sz = Z - 10;
      for (let y = Y + 1; y <= Y + 10; y++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const d = Math.hypot(dx, dz); if (d > 2.6) continue; put(sx + dx, y, sz + dz, d > 1.6 ? ((y === Y + 4 || y === Y + 8) && (dx === 0 || dz === 0) ? B.GLASS : B.MASONRY) : B.AIR); }
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const m = Math.max(Math.abs(dx), Math.abs(dz)); if (Math.hypot(dx, dz) <= 3.6) put(sx + dx, Y + 11 + (3 - m), sz + dz, B.SLATE); } // the cap, a pyramid with eaves
      put(sx, Y + 1, sz + 2, B.AIR); put(sx, Y + 2, sz + 2, B.AIR); for (let y = Y + 1; y <= Y + 10; y++) put(sx, y, sz - 1, B.LADDER); put(sx, Y + 10, sz, B.AIR); put(sx, Y + 15, sz, B.LAMP);
      for (const [a, b] of [[3, 0], [-3, 0], [0, 3]]) put(sx + a, Y + 6, sz + b, B.BANNER);
      // the rail round the edge, lamps at intervals, flowers in the grass
      for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; const x = Math.round(X + Math.cos(a) * (R - 2)), z = Math.round(Z + Math.sin(a) * (R - 2)); if (Math.abs(x - X) < 3 && z > Z + R - 6) continue; put(x, Y + 1, z, i % 9 ? B.FENCE : B.LAMP); }
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) if (Math.hypot(dx, dz) < R - 4 && Math.hypot(dx, dz) > 8 && U.hash3(X + dx, 405, Z + dz, 3) < 0.06) put(X + dx, Y + 1, Z + dz, B.FLOWERS);
    } else if (k.kind === 'fort') { /* v312 Stormspire at twice the size (Dude, 20 Dec: nothing castle-wise smaller than a keep): walls 45 across, a tower half way along each side,
         barricades in the yard, the storm cells in its corners and along its sides. The sky has a ceiling nine blocks over this floor, so it is broad and stepped, not tall. */
      const F = B.FORTSTONE, W = 22;
      for (let d = -W; d <= W; d++) for (let y = Y + 1; y <= Y + 6; y++) { const slit = y === Y + 4 && d % 3 === 0 && Math.abs(d) < W - 2, foot = y === Y + 1; for (const [x, z] of [[X + d, Z - W], [X + d, Z + W], [X - W, Z + d], [X + W, Z + d]]) { if (z === Z - W && Math.abs(d) <= 1 && y <= Y + 3) continue; put(x, y, z, foot ? B.BASALT : slit ? B.EMBERLIGHT : F); if (y === Y + 6 && d % 2 === 0) put(x, Y + 7, z, F); } }
      for (const [a, b] of [[-W, -W], [W, -W], [-W, W], [W, W]]) { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { for (let y = Y + 1; y <= Y + 8; y++) put(X + a + i, y, Z + b + j, y === Y + 1 ? B.BASALT : F); if ((Math.abs(i) === 2 || Math.abs(j) === 2) && (i + j) % 2 === 0) put(X + a + i, Y + 9, Z + b + j, F); } put(X + a, Y + 9, Z + b, B.VOID); put(X + a - Math.sign(a) * 3, Y + 6, Z + b, B.BANNER); put(X + a, Y + 6, Z + b - Math.sign(b) * 3, B.BANNER); put(X + a - Math.sign(a) * 3, Y + 4, Z + b - Math.sign(b) * 3, B.EMBER); }
      for (const [a, b] of [[-W, 0], [W, 0], [0, W]]) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let y = Y + 1; y <= Y + 8; y++) put(X + a + i, y, Z + b + j, y === Y + 1 ? B.BASALT : F); put(X + a, Y + 9, Z + b, B.VOID); }
      for (const sx of [-1, 1]) { for (let i = 2; i <= 4; i++) for (let j = -W - 2; j <= -W; j++) for (let y = Y + 1; y <= Y + 8; y++) put(X + sx * i, y, Z + j, y === Y + 1 ? B.BASALT : F); put(X + sx * 3, Y + 9, Z - W - 1, B.VOID); put(X + sx * 3, Y + 4, Z - W - 3, B.EMBER); put(X + sx * 2, Y + 6, Z - W - 3, B.BANNER); }
      for (let d = -1; d <= 1; d++) { for (let j = -W - 2; j <= -W; j++) { for (let y = Y + 1; y <= Y + 3; y++) put(X + d, y, Z + j, B.AIR); for (let y = Y + 5; y <= Y + 7; y++) put(X + d, y, Z + j, F); put(X + d, Y, Z + j, B.BASALT); } put(X + d, Y + 4, Z - W - 1, B.IRONWALL); put(X + d, Y + 4, Z - W - 2, F); put(X + d, Y + 4, Z - W, F); }
      for (let z = Z - W + 1; z <= Z + 2; z++) put(X, Y, z, B.CORAL_R);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) put(X + i, Y + 1, Z + 4 + j, F); put(X, Y + 2, Z + 4, B.VOID);
      for (const [a, b] of [[-12, -8], [12, -8], [-12, 6], [12, 6]]) put(X + a, Y + 1, Z + b, B.FIREPIT);
      for (const [a, b, la, lb] of [[-10, -13, 4, 0], [7, -13, 4, 0], [-14, -5, 0, 4], [14, -5, 0, 4], [-8, 2, 3, 0], [6, 2, 3, 0], [-14, 6, 0, 3], [14, 6, 0, 3]]) for (let i = 0; i < Math.max(1, la); i++) for (let j = 0; j < Math.max(1, lb); j++) { put(X + a + i, Y + 1, Z + b + j, B.BASALT); put(X + a + i, Y + 2, Z + b + j, F); } /* low walls to put between you and the archers, and the lightning */
      { const K0 = W - 9; for (let a = -7; a <= 7; a++) for (let b = 0; b <= 8; b++) for (let y = Y + 1; y <= Y + 5; y++) put(X + a, y, Z + K0 + b, y === Y + 1 ? B.BASALT : F); // the keep: a broad base against the back wall
        for (let a = -8; a <= 8; a++) for (let b = -1; b <= 8; b++) if (Math.abs(a) === 8 || b === -1) { put(X + a, Y + 5, Z + K0 + b, F); if ((a + b) % 2 === 0) put(X + a, Y + 6, Z + K0 + b, F); }
        for (let a = -4; a <= 4; a++) for (let b = 2; b <= 7; b++) for (let y = Y + 6; y <= Y + 8; y++) put(X + a, y, Z + K0 + b, F);
        for (let a = -4; a <= 4; a++) for (let b = 2; b <= 7; b++) put(X + a, Y + 9, Z + K0 + b, (Math.abs(a) === 4 || b === 2 || b === 7) ? ((a + b) % 2 === 0 ? F : B.AIR) : B.VOID);
        for (const a of [-6, -3, 0, 3, 6]) put(X + a, Y + 4, Z + K0 - 1, B.EMBER); for (const a of [-2, 2]) put(X + a, Y + 7, Z + K0 + 1, B.EMBER);
        for (let yy = Y + 1; yy <= Y + 3; yy++) put(X, yy, Z + K0 - 1, yy === Y + 3 ? B.EMBER : B.BASALT); for (const a of [-4, 4]) put(X + a, Y + 3, Z + K0 - 1, B.BANNER); }
    } else if (k.kind === 'tree') {
      const H = k.h, T = Y, s = world.seed || 1;
      // the trunk, five wide with the corners off, and roots spreading at the foot
      /* v362: THE FOOT OF IT (Dude, 26 Dec: "the ladder still isn't fixed now. You got like 2 bits at the bottom and the gap"). Three things were wrong down here, on every world:
         the ladder began at the tree's base less one, whatever the ground did, so on level ground its two lowest rungs were let INTO the ground: a pit a block wide at the foot of the trunk, and in it two rungs
         which the mesher hung on the pit's east wall (the first wall it asks about), a quarter turn from the ladder over them. Those are the two bits and the gap;
         the "roots" were eight logs laid flat in the turf, one of them in the ladder's own place and one in front of it: square tiles with the end grain up, at the foot of a trunk that is drawn round with roots of its own;
         and the trunk's logs began two under the base, land or no land under them.
         Now the logs go down to the ground under each column of the trunk, there are no tiles, and the ladder stands on the ground it meets (see below) */
      const gAt = (dx, dz) => world.colInfo(X + dx, Z + dz).h;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; for (let y = Math.min(H - 2, gAt(dx, dz)); y <= T; y++) put(X + dx, y, Z + dz, B.LOG); }
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const gy = world.colInfo(X + dx, Z + dz).h; for (let y = gy + 1; y <= H + 6; y++) if (Math.abs(dx) + Math.abs(dz) > 2 && !(Math.abs(dx) <= 2 && Math.abs(dz) <= 2)) put(X + dx, y, Z + dz, B.AIR); } // clear the brush round the foot
      // branches at three heights, each a limb out from the trunk with a ball of leaves at the end
      /* (v345: one of the six limbs grew straight out over the ladder, through its shaft and through the rung at its height. A limb that would point within half a right angle of the ladder's side is turned off to the nearer side of it) */
      for (let i = 0; i < 6; i++) { const a = limbA(i), by = limbY(k, i); const L = 6 + (i % 3); const ux = Math.cos(a), uz = Math.sin(a); for (let d = 2; d <= L; d++) put(Math.round(X + ux * d), Math.round(by + d * 0.25), Math.round(Z + uz * d), B.LOG); const ex = Math.round(X + ux * L), ey = Math.round(by + L * 0.25), ez = Math.round(Z + uz * L); for (let dx = -3; dx <= 3; dx++) for (let dy = -2; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) if (Math.hypot(dx, dy * 1.2, dz) <= 3.2 && U.hash3(ex + dx, ey + dy, ez + dz, 7) > 0.15) put(ex + dx, ey + dy, ez + dz, B.LEAVES); }
      // the crown: a dome of leaves over the top, hollowed over the platform
      for (let dx = -10; dx <= 10; dx++) for (let dy = -3; dy <= 8; dy++) for (let dz = -10; dz <= 10; dz++) { const r = Math.hypot(dx / 10, (dy - 2) / 6, dz / 10); if (r > 1) continue; const flat = Math.hypot(dx, dz); if (dy >= 1 && dy <= 4 && flat <= 5.5) continue; if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && dy <= 0) continue; if (dx === 0 && dz >= 3 && dz <= 5 && dy <= 4) continue; if (r > 0.78 && U.hash3(X + dx, T + dy, Z + dz, 8) < 0.25) continue; put(X + dx, T + dy, Z + dz, B.LEAVES); }
      // the ladder up the south face, a plank perch every ten rungs. (v345: done AFTER the limbs and the crown, so that nothing grows back into the shaft or over a rung)
      /* v345: THE LADDER HAD NO MIDDLE. Each rung was put in and then the shaft was cleared round it, and the clearing (three wide, from the trunk's face outward) took the rung's own place with it: what a write says last is what stands.
         So on any Skyroot of real height there were three rungs at the foot and six under the deck with nothing between (t-skybtn, the day he asked to go there: 9 rungs of 24, and he hung at 2.3 up). It was not seen before because
         the test world's tree was a stump too short to have a shaft. The shaft is cleared first and the rung goes in last */
      /* v362: its lowest rung is the first block over the ground at the trunk's face. Where that ground stands two or more over the ground in front, the ladder is let down through it to one step up from where he stands;
         where the ground in front stands two or more over the ladder's foot, that is cut down to a step. Nothing is left growing in the three columns he comes in by */
      const g3 = gAt(0, 3), g4 = gAt(0, 4), foot = Math.min(g3, g4 + 1);
      for (let dz = 4; dz <= 5; dz++) for (let dx = -1; dx <= 1; dx++) { const top = Math.min(gAt(dx, dz), dx === 0 ? foot + dz - 3 : 999); for (let y = top + 1; y <= H + 6; y++) put(X + dx, y, Z + dz, B.AIR); }
      for (let y = foot + 1; y <= T + 2; y++) { for (let dx = -1; dx <= 1; dx++) for (let dz = 3; dz <= 5; dz++) if (y > H + 1 && y < T - 3) put(X + dx, y, Z + dz, B.AIR); put(X, y, Z + 3, B.LADDER); if ((y - H) % 10 === 0 && y > H + 1 && y < T - 3) { for (const dx of [-1, 1]) put(X + dx, y, Z + 3, B.PLANKS); put(X, y, Z + 4, B.PLANKS); for (const dx of [-1, 1]) put(X + dx, y, Z + 4, B.PLANKS); } }
      for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) { const d = Math.hypot(dx, dz); if (d > 5.2) continue; if (dx === 0 && dz === 3) continue; put(X + dx, T + 1, Z + dz, d > 4.4 ? B.FENCE : B.PLANKS); for (let y = T + 2; y <= T + 4; y++) put(X + dx, y, Z + dz, B.AIR); }
      put(X, T + 1, Z + 3, B.LADDER); put(X, T + 2, Z + 3, B.LADDER); put(X - 2, T + 2, Z - 2, B.LAMP); put(X + 2, T + 2, Z + 2, B.LAMP);
      // the Tangle: scraps of cloud strung out from the crown on rickety bridges, up and down, doubling back, with dead ends
      k._bridges = []; k._spans = []; const P = tangle(k), slabOf = new Map(); /* v357: the Tangle is a climb of moving bridges now (tangle.js). What is left here is the one fixed gangway from the deck out to its first landing, and the span code it is built with */
      /* ---- v355b THE BRIDGES RUN STRAIGHT, AND THE CLOUD IS CUT CLEAR OF THEM. Dude, 25 Dec 2026, from the Tangle with a photo: "the ladder, it's not aligned at the bottom ... when you get to the top ... I'm supposed to be
         walking through the clouds, but the clouds are blocking me there. So I can kind of mine them, but some I can't mine ... It should be a hole all the way through where the bridge is already."
         Two things were wrong. (1) The Tangle climbs to twelve over the crown, and the wild sky islands hang from 78 up: its top scraps and bridges run INTO them, and the way through was cut one block wide and three high,
         only over the boards themselves. In a trench that tight a step up cannot be taken unless he is dead centre (the hop asks for room for his whole body a block up, and finds the wall), the camera sits inside the cloud,
         and the "cloud" he could not mine was the next board, which is not his to break. (2) A bridge was a run of blocks from cloud to cloud, each a whole block north, south, east or west of the last: on any line that
         is not square to the world it jogged sideways a block every few boards, and the drawn bridge jogged with it.
         Now a bridge is a straight line (a span: where it starts, which way it runs, how long, how much it climbs). The boards are drawn along it, and a block lies under every cell any part of a board is over, each at the
         height of its own place along the run, so a step is a step the whole width of the bridge. And along every span the cloud and the leaves are cut clear: three and a half wide, four high over the boards, a block
         past each end. The cuts are all made first and the boards all laid after, so no cut takes a board; the tree's own timber is never cut (kept), and neither is the floor of a scrap the span does not end on. ---- */
      const HWB = 0.6, RCUT = 1.75;
      const plan = (A, Bp, ai, bi) => { const dx = Bp.x - A.x, dz = Bp.z - A.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, dy = Bp.y - A.y; let t0 = A.r - 1.3, t1 = L - Bp.r + 1.3; if (t1 - t0 < 2) { const m = (t0 + t1) / 2; t0 = m - 1; t1 = m + 1; } while (Math.abs(dy) / (t1 - t0) > 0.8 && t1 - t0 < L + 2) { t0 -= 0.5; t1 += 0.5; } /* never steeper than a block in a block and a quarter: a short span reaches further on to each cloud instead */
        const len = t1 - t0, x0 = A.x + ux * t0, z0 = A.z + uz * t0, y0 = A.y, tOf = (x, z) => (x - x0) * ux + (z - z0) * uz, yAt = (t) => Math.round(y0 + dy * U.clamp(t, 0, len) / len + (dy < 0 ? -1e-6 : 1e-6));
        const sup = new Map(); for (let t = 0; t <= len + 0.01; t += 0.2) for (let o = -HWB; o <= HWB + 0.01; o += 0.2) { const x = Math.round(x0 + ux * t - uz * o), z = Math.round(z0 + uz * t + ux * o), key = x + ',' + z; if (!sup.has(key)) sup.set(key, [x, yAt(tOf(x, z)), z]); }
        const mid = []; for (let t = 0; t <= len + 0.01; t += 0.5) { const x = Math.round(x0 + ux * t), z = Math.round(z0 + uz * t), c = sup.get(x + ',' + z), last = mid[mid.length - 1]; if (c && (!last || last[0] !== x || last[2] !== z)) mid.push(c.slice()); }
        return { x0, y0, z0, ux, uz, len, dy, ai, bi, sup: [...sup.values()], mid, tOf, yAt }; };
      const cutFor = (S) => { const seen = new Set(); for (let t = -1.2; t <= S.len + 1.21; t += 0.4) for (let o = -RCUT; o <= RCUT + 0.01; o += 0.35) { const x = Math.round(S.x0 + S.ux * t - S.uz * o), z = Math.round(S.z0 + S.uz * t + S.ux * o), key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); const tc = S.tOf(x, z), ya = S.yAt(tc - 1.5), yb = S.yAt(tc + 1.5);
          for (let y = Math.min(ya, yb) + 1; y <= Math.max(ya, yb) + 4; y++) { const q = KP(x, y, z); if (hard(q)) continue; const so = slabOf.get(q); if (so != null && so !== S.ai && so !== S.bi) continue; put(x, y, z, B.AIR); } } };
      const boards = (S) => { for (const [x, y, z] of S.sup) { if (!hard(KP(x, y, z))) put(x, y, z, B.ROPEBRIDGE); /* (where the tree's own boards already lie at this height, on the deck, they are the floor) */ for (let yy = y + 1; yy <= y + 3; yy++) if (!hard(KP(x, yy, z))) put(x, yy, z, B.AIR); } k._bridges.push(S.mid); k._spans.push({ x0: S.x0, y0: S.y0, z0: S.z0, ux: S.ux, uz: S.uz, len: S.len, dy: S.dy, sup: S.sup }); };
      // the gate in the crown's rail where the gangway leaves
      const first = { x: P.pieces[0].x, y: P.pieces[0].y, z: P.pieces[0].z, r: P.pieces[0].r + 0.8 /* the gangway's boards run half a block on to the landing's rim */ }; const ga = Math.atan2(first.z - Z, first.x - X); for (let d = 4.2; d <= 5.4; d += 0.2) for (let off = -0.8; off <= 0.81; off += 0.2) { const gx = Math.round(X + Math.cos(ga) * d - Math.sin(ga) * off), gz = Math.round(Z + Math.sin(ga) * d + Math.cos(ga) * off); if (kept.get(KP(gx, T + 1, gz)) === B.FENCE) put(gx, T + 1, gz, B.PLANKS); } /* v355b: the gap in the rail is as wide as the bridge that leaves by it (it was one post wide, and the bridge is not square to the deck) */
      for (let d = 4; d <= 12; d += 0.5) for (let off = -1.5; off <= 1.5; off += 0.5) for (let dy = 2; dy <= 4; dy++) { const lx = Math.round(X + Math.cos(ga) * d - Math.sin(ga) * off), lz = Math.round(Z + Math.sin(ga) * d + Math.cos(ga) * off); if (!hard(KP(lx, T + dy, lz))) put(lx, T + dy, lz, B.AIR); } // the way out through the leaves
      /* v346: THE WAY OUT OF THE CROWN HAD NO FLOOR. The way through the leaves was cut from the deck's own level (dy 1), so it took the deck's boards and the gate's with it, and beyond the rail there was nothing at all.
         The cut starts above the boards, and the gangway is laid after it so that nothing takes it away */
      Tangle.blocks(k, { put, hard, KP, kept }); /* Cloud Island, its stair and the top, and the wild cloud and the leaves cut clear of every landing and everything that moves */
      { const run = plan({ x: X, y: T + 1, z: Z, r: 5.5 }, first, -1, 0); cutFor(run); boards(run); }
    } else {
      house(X, Z, -1, 0, B.PLASTER, B.THATCH);
      for (const [a, b] of [[-6, -4], [-6, 4]]) put(X + a, Y + 1, Z + b, B.LAMP);
      for (let d = -4; d <= 4; d++) { put(X + 5, Y + 1, Z + d, B.FENCE); } for (let d = 1; d <= 4; d++) { put(X + d, Y + 1, Z - 4, B.FENCE); put(X + d, Y + 1, Z + 4, B.FENCE); }
      for (let dx = 1; dx <= 4; dx++) for (let dz = -3; dz <= 3; dz++) if (U.hash3(X + dx, 406, Z + dz, 4) < 0.5) put(X + dx, Y + 1, Z + dz, B.FLOWERS); // a flower garden behind
    }
    const L = { buckets, bridges: k._bridges || null, spans: k._spans || null }; LAY.set(lk, L); return L;
  }
  /* v362: how high each of the six limbs leaves the trunk. They were hung from the top down, sixteen under the deck and up, whatever the tree's height: a Skyroot in high country is only sixteen to twenty tall, and its lowest limb
     then lay along the ground at the foot (dude-7) or at head height (sliema-2), its ball of leaves down in the turf beside the ladder. The lowest is never under seven blocks over the base now; a short tree's limbs sit closer
     together. A tree of twenty-three and over is as it was. The blocks and the drawn limbs both ask here */
  function limbY(k, i) { const lo = Math.max(k.y - 16, k.h + 7), gap = Math.min(2.6, (k.y - 3 - lo) / 5); return lo + i * Math.max(0.6, gap); }
  /* which way each of the Skyroot's six limbs grows. One of them (the second) would point straight out over the ladder: it is turned off to the nearer side. The blocks (layout) and the drawn limbs (trunkMesh) both ask here, so they stay one tree */
  const limbA = (i) => { let a = i * 1.05 + 0.6; const off = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)); if (Math.abs(off) < 0.85) a = Math.PI / 2 + (off < 0 ? -1.1 : 1.1); return a; };
  function tangle(k) { return Tangle.plan(k); } /* v357: the plan of the Tangle is tangle.js's. pieces[] (the landings, then Cloud Island, then the top) and end (the top) are what the rest of this file goes by */
  function overlay(chunk) {
    if (!onEarth()) return; const key = U.mod(chunk.cx, NCH) + ',' + U.mod(chunk.cz, NCH);
    for (const k of sites()) { const ops = layout(k).buckets.get(key); if (!ops) continue; const bl = chunk.blocks; for (let i = 0; i < ops.length; i += 4) bl[(ops[i] * CH + ops[i + 2]) * WH + ops[i + 1]] = ops[i + 3]; }
  }
  const patched = new Set();
  function patchLoaded(k) {
    const pk = k.id + '@' + k.x + ',' + k.z + '@' + (world.seed || 0); if (patched.has(pk)) return; patched.add(pk); const L = layout(k); let any = false;
    for (const c of world.chunks.values()) { const key = U.mod(c.cx, NCH) + ',' + U.mod(c.cz, NCH); const ops = L.buckets.get(key); if (!ops) continue; const bl = c.blocks; for (let i = 0; i < ops.length; i += 4) bl[(ops[i] * CH + ops[i + 2]) * WH + ops[i + 1]] = ops[i + 3]; world.reapplyEdits(c); c.dirty = true; any = true; }
    if (any) G.meshPass(99);
  }
  // ---------- people ----------
  const dist = (k, p) => Math.hypot(k.x - p.x, k.z - p.z);
  function place(n, x, y, z) { n.x = x + 0.5; n.y = y + 1; n.z = z + 0.5; }
  function people(k) {
    if (k.kind === 'city') for (const f of CITY_FOLK) { if (Campaign.hasPerson(f.id)) continue; const n = Campaign.spawnPerson(f.id, f.name, f.job, k.x + f.dx, k.z + f.dz, f.col, []); place(n, k.x + f.dx, k.y, k.z + f.dz); }
    if (k.kind === 'isle' && !Campaign.hasPerson('sky_' + k.id)) { const n = Campaign.spawnPerson('sky_' + k.id, k.folk.name, 'skyfolk', k.x + 1, k.z + 3, { body: '#8a9ab8', belly: '#e8c39e', accent: '#e0e8ff' }, []); place(n, k.x + 1, k.y, k.z + 3); n.isle = k.id; }
    if (k.kind === 'tree' && typeof Ringfall !== 'undefined') Ringfall.person(k); /* v366: Hester Withy, on her cloud to the left of the Tangle's highest landing */
    if (k.kind === 'fort' && st().fortTaken && !Campaign.hasPerson('sky_freed')) { const n = Campaign.spawnPerson('sky_freed', 'Freed sky-guard', 'skyfreed', k.x + 2, k.z, { body: '#b8c4d8', belly: '#e0b896', accent: '#3a5a8a' }, []); place(n, k.x + 2, k.y, k.z); }
  }
  // ---------- the fortress ----------
  let boss = null;
  function wardenSpecies() { const pool = KIN.dex('earth').filter(sp => !sp.fusion && KIN.lives(sp, 'Sky') && (sp.rarity || 0) >= 2); const any = pool.length ? pool : KIN.dex('earth').filter(sp => !sp.fusion && (sp.rarity || 0) === 3); return any[Math.floor(U.hash3(5, 405, 5, world.seed || 1) * any.length)]; }
  function fortTick(k, p, d) {
    const s = st(); if (s.fortTaken) { if (Combat.forHold(k.id).length) Combat.clearHold(k.id); return; }
    if (d < 60 && Math.abs(p.y - k.y) < 20 && !Combat.forHold(k.id).length) { for (const [kind, ox, oz] of [['guard', -3, -6], ['guard', 3, -6], ['archer', -7, 6], ['archer', 7, 6], ['shield', 0, -3], ['lancer', -5, 0], ['brute', 5, 0], ['captain', 0, 1]]) Combat.spawn(kind, k.x + ox + 0.5, k.y + 1, k.z + oz + 0.5, k.id, 7); if (!s.fortSeen) { s.fortSeen = true; UI.toast('Stormspire. The Storm Warden\'s fortress, riding the clouds. His men are on the walls.', 'bad'); } }
    if (d > 160 && Combat.forHold(k.id).length) Combat.clearHold(k.id);
    if (d < 50 && Combat.forHold(k.id).length && Combat.standingIn(k.id) === 0 && (!boss || !Wild.list.includes(boss))) {
      const sp = wardenSpecies(); if (!sp) return; const lv = 76; /* after the last hold, before the Citadel */
      const e = Wild.makeEntity(sp, lv, k.x + 0.5, k.y + 1, k.z + 2.5, { senseR: 7 }); e.skyBoss = true; e.elite = true; e.speed = 0; Wild.list.push(e); boss = e;
      UI.toast('His warriors are down. The Storm Warden sends out his Kin.', 'bad');
    }
  }
  // ---------- the Skyroot and the Tangle ----------
  let tangleBoss = null;
  function tangleSpecies() { const pool = KIN.dex('earth').filter(sp => !sp.fusion && KIN.lives(sp, 'Sky') && (sp.rarity || 0) >= 1); const any = pool.length ? pool : KIN.dex('earth').filter(sp => !sp.fusion && (sp.rarity || 0) >= 2); return any[Math.floor(U.hash3(6, 412, 6, world.seed || 1) * any.length)]; }
  function treeTick(k, p, d) {
    const s = st(); const P = tangle(k); const end = P.pieces[P.end];
    if (!s.seen_skyroot && d < 70) { s.seen_skyroot = true; UI.toast('The Skyroot. A ladder runs up its trunk, and something is strung out from its crown.', 'good'); }
    if (!s.tangleSeen && Math.hypot(p.x - P.pieces[0].x, p.z - P.pieces[0].z) < 6 && Math.abs(p.y - P.pieces[0].y) < 4) { s.tangleSeen = true; }
    if (s.tangleDone) { if (!s.stormShown) stormSight(p, end); return; } /* v364: the nest is won, and from up here the Stormspire can be seen */
    const de = Math.hypot(p.x - end.x, p.z - end.z);
    if (de < 10 && Math.abs(p.y - end.y) < 6 && (!tangleBoss || !Wild.list.includes(tangleBoss))) {
      const sp = tangleSpecies(); if (!sp) return; const lv = 58;
      const e = Wild.makeEntity(sp, lv, end.x + 0.5, end.y + 1, end.z - 2.5, { senseR: 6 }); e.tangleBoss = true; e.elite = true; e.speed = 0; Wild.list.push(e); tangleBoss = e;
      UI.toast('Something has made its nest at the end of the Tangle, and it does not want company.', 'bad');
    }
  }
  function rootHint(n, v) {
    const k = sites().find(x => x.kind === 'tree'); if (!k) return false; const s = st(); if (s.rootTold) return false; s.rootTold = true;
    const dx = k.x - v.x, dz = k.z - v.z; const dist = Math.round(Math.hypot(dx, dz)); const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']; const dir = dirs[Math.round(((Math.atan2(dz, dx) / Math.PI) * 4 + 8)) % 8];
    Dialogue.show(n.name, ['Now the square is ours again, a thing I was keeping to myself. There is a tree out there taller than the hills, the Skyroot, about ' + dist + ' paces ' + dir + ' of here. Somebody nailed a ladder up it, long ago.', 'The ones who climbed it came back talking about bridges in the sky, scraps of cloud strung together, and something living at the far end. None of them went twice. I have marked it on your map; the ledger can wait until you are back.']);
    return true;
  }
  function onBattle(result, ent) {
    if (ent && ent.tangleBoss) { if (result !== 'won' && result !== 'caught') return; const s = st(); s.tangleDone = true; tangleBoss = null; G.shards += 1500; G.addTrainerXp(350); G.player.add('feather', 6); G.player.add('cloud', 12); UI.sfx('quest'); G.explain('The end of the Tangle', 'The nest is yours. 1500 shards, six Sky Feathers and an armful of cloudstone, and the long way back is a stroll now you know it.'); return; }
    if (result !== 'won' && result !== 'caught') return; const s = st(); s.fortTaken = true; boss = null; try { if (typeof Masts !== 'undefined') Masts.stormGone(); } catch (e) { /* the masts are not up in this world */ } G.shards += 3000; G.addTrainerXp(600); G.player.add('feather', 10); UI.sfx('quest');
    G.explain('Stormspire falls', 'The Storm Warden\'s Kin goes down and the storm over Stormspire tears open. With no storm there is no lightning: every rod on the fortress is cold for good, and his couriers have nothing left to patch. His sky-guards blink at the sun like men waking up. 3000 shards, and the sky over it is clear for good.');
  }
  /* ---- THE STORM ON THE HORIZON (v364) ----
     Dude, 26 Dec, on reaching the top of the Tangle: "where is the factory kind of thing ... I looked all around and I couldn't find it ... I found like the really cool kin ... But there was nothing after. So I'm
     not sure if that's where the factory thing is meant to be, you know, shooting down the energy to everything else." It is not there: what feeds the masts is the Stormspire, a long flight away. But he was right
     that the top of the Tangle owed him something, and right to look round for it. So:
     the Stormspire's storm can be SEEN, from anywhere on Earth with the horizon open, until it is taken: a thunderhead standing still on a bank of cloud in the direction it really lies, with the keep under it,
     lightning inside it, a bolt down on to the spire and, every few seconds, an arc thrown out over the horizon. It is part of the sky (render.js, the sky's own shader: `farStorm`), so the land hides it as it
     hides the sun, and it grows as he flies toward it; inside two hundred and sixty blocks the real fortress and its gloom take over.
     And the first time he stands at the top of the Tangle with the nest won, a film made of the game's own pictures turns him round to face it, says what it is, and marks it on his map (stormSight).
     The lightning's timing is worked out here and handed to the shader, which has no clock it can trust on a phone that only gives it sixteen-bit numbers. */
  let stormZoom = 1, sightN = 0; const FS = { v: [0, 0, 1, 0], f: [0, 0, 0, 0] }, hsh = (n, k) => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const fortSite = () => (SITES ? SITES.find(x => x.kind === 'fort') : null) || null;
  function stormFrom(x, z) { if (!onEarth() || !G || !G.stats) return null; const k = fortSite(); if (!k || st().fortTaken) return null; const dx = dW(k.x + 0.5, x), dz = dW(k.z + 0.5, z), d = Math.hypot(dx, dz); return d < 1 ? null : { bx: dx / d, bz: dz / d, d, W: U.clamp(150 / d, 0.07, 0.3) }; }
  function farStorm(cam) { let o = null; try { o = stormFrom(cam.x, cam.z); } catch (e) { o = null; } if (!o || o.d < 150) return null; const t = performance.now() / 1000;
    FS.v[0] = o.bx; FS.v[1] = o.bz; FS.v[2] = o.W * stormZoom; FS.v[3] = U.clamp((o.d - 150) / 110, 0, 1);
    const s1 = Math.floor(t / 0.11), f1 = t / 0.11 - s1; FS.f[0] = hsh(s1, 1) > 0.78 ? (0.45 + 0.55 * hsh(s1, 2)) * Math.pow(1 - f1, 1.4) : 0; FS.f[1] = hsh(Math.floor(t / 0.44), 3) * 1.6 - 0.8; /* a flicker inside the cloud, somewhere along it */
    const s2 = Math.floor(t / 1.9), u2 = t - s2 * 1.9; FS.f[2] = hsh(s2, 4) > 0.3 && u2 < 0.3 ? (u2 < 0.1 ? 1 - u2 * 7 : u2 < 0.14 ? 1 : 1 - (u2 - 0.14) / 0.16) : 0; /* the bolt on to the spire: it strikes, dims and strikes again */
    const s3 = Math.floor((t + 0.8) / 2.6), u3 = t + 0.8 - s3 * 2.6, a3 = u3 < 0.34 ? (u3 < 0.05 ? 1 : 1 - (u3 - 0.05) / 0.29) : 0; FS.f[3] = Math.floor(hsh(s3, 5) * 4) % 4 + Math.min(0.99, a3) * 0.99; /* and the arc thrown out over the horizon: which of four, and how bright */
    return FS; }
  const quietNow = () => { try { if (Battle.active || Dialogue.active() || UI.panelOpen || (typeof Cine !== 'undefined' && Cine.active()) || (typeof Taming !== 'undefined' && Taming.active) || (typeof Device !== 'undefined' && Device.open) || G.paused) return false; const ex = typeof document !== 'undefined' && document.getElementById('explain'); if (ex && !ex.classList.contains('hidden')) return false; /* the card that says what the nest paid is read first */ return true; } catch (e) { return false; } };
  /* the sight of it. Asked twice a second while he is near the tree with the nest won and this not yet shown */
  function stormSight(p, end, now) { const s = st(), o = stormFrom(p.x, p.z); if (!o) { if (fortSite() || s.fortTaken) s.stormShown = true; /* taken already: there is no storm to show */ return false; }
    if (!now) { if (!(Math.hypot(p.x - end.x, p.z - end.z) < 16 && Math.abs(p.y - end.y) < 7) || !p.onGround || p.gliding || p.flying || !quietNow()) { sightN = 0; return false; } if (++sightN < 2) return false; } sightN = 0;
    s.stormShown = true; s.fortSeen = true; /* on the map from now on, film watched to the end or not */ try { if (G.save) G.save(); } catch (e) {}
    const P0 = [p.x, p.y, p.z], bx = o.bx, bz = o.bz, sx = -bz, sz = bx, L = (a, b, k) => a + (b - a) * k, ease = (k) => U.smooth(U.clamp(k, 0, 1)); p.yaw = Math.atan2(-bx, -bz); /* he turns to face it */
    const done = () => { stormZoom = 1; try { UI.unlock('The Stormspire', 'Seen from the top of the Tangle, and marked on your map (\u26C8). It stands on the clouds a long way out, and no ladder goes to it.', { kicker: 'On the horizon' }); } catch (e) {} try { UI.toast('The Stormspire is on your map (\u26C8). Only a Kin that flies will get you there.', 'good'); } catch (e) {} };
    const ok = typeof Cine !== 'undefined' && Cine.play([
      { plain: true, secs: 4.6, sfx: 'glowrise', flash: ['From the top of the Tangle you can see a long way.'],
        shot: (t) => { const k = ease(t / 4.6), a = k * Math.PI, c = Math.cos(a), sn = Math.sin(a), dxx = bx * c - bz * sn, dzz = bx * sn + bz * c, r = L(4.6, 5.4, k), lk = ease((k - 0.62) / 0.38); /* it looks at him until it is nearly behind him, and only then out past him */
          return { cam: [P0[0] + dxx * r, P0[1] + L(2.0, 3.3, k), P0[2] + dzz * r], look: [L(P0[0], P0[0] + bx * 40, lk), L(P0[1] + 1.3, P0[1] + 3.3 + 40 * (0.03 + o.W), lk), L(P0[2], P0[2] + bz * 40, lk)] }; } },
      { plain: true, secs: 10.6, flash: ['Out past everything a storm stands on the clouds. It has not moved in your lifetime.', 'Every mast on Earth takes its lightning from there. That is the Stormspire.', 'No ladder goes to it. It wants wings.'],
        tick: (t) => { stormZoom = L(1, 2.3, ease(t / 6)); },
        shot: (t) => { const k = ease(t / 10.6), cam = [P0[0] - bx * L(5.4, 2.6, k) + sx * 0.9 * k, P0[1] + L(3.3, 4.6, k), P0[2] - bz * L(5.4, 2.6, k) + sz * 0.9 * k]; return { cam, look: [cam[0] + bx * 100, cam[1] + 100 * (0.03 + o.W * stormZoom * 1.05), cam[2] + bz * 100] }; } },
    ], done);
    if (!ok) done(); return true; }
  /* the menu's button: to the top of the Tangle with the nest won (it says so), and the film as soon as he is standing there */
  function designerStorm() { const s = st(); if (s.fortTaken) { UI.toast('Test: the Stormspire has fallen in this game, so there is no storm left to see.', 'bad'); return false; } const was = !!s.tangleDone; s.tangleDone = true; s.stormShown = false; sightN = 0; return was ? 'won' : 'set'; }
  function inFort(p) { const k = sites().find(x => x.kind === 'fort'); return !!(k && !st().fortTaken && dist(k, p) < 26 && Math.abs(p.y - k.y) < 10); }
  function gloom(px, pz) { if (!onEarth()) return 0; const k = sites().find(x => x.kind === 'fort'); if (!k || st().fortTaken) return 0; const d = Math.hypot(k.x - px, k.z - pz); return d > 220 ? 0 : Math.min(1, (220 - d) / 140); }
  // ---------- talk ----------
  function talk(n, say) {
    const s = st(); const P = G.player;
    if (n.job === 'skyfolk') {
      const k = sites().find(x => x.id === n.isle); const f = k.folk; const key = 'done_' + k.id;
      if (s[key]) return say([`${f.name} nods at you. The cloud is quiet.`]);
      const has = Object.keys(f.need).every(i => P.has(i, f.need[i]));
      if (!has) return say(f.say.concat(['(' + Object.keys(f.need).map(i => `${ITEMS[i].name} ${P.count(i)}/${f.need[i]}`).join(', ') + ')']));
      for (const i in f.need) P.take(i, f.need[i]); s[key] = true; G.shards += f.reward; G.addTrainerXp(80);
      return say(f.done, () => { UI.toast(`+${f.reward} Shards.`, 'good'); if (f.draught) { P.add('draught', 1); UI.toast('And a Sage\'s Draught, pressed into your hand.', 'good'); } if (f.egg) { const sp = KIN.dex('earth').filter(x => KIN.lives(x, 'Sky') && (x.rarity || 0) >= 2)[0]; if (sp) G.addEgg(sp, 'a cloud'); } });
    }
    if (n.job === 'ringer') return Ringfall.talk(n, say);
    if (n.job === 'skymayor') return say(s.fortTaken ? ['Highmere breathes again. The storm has gone from the east. You did that.', 'Every house up here has your name on its door, figuratively. Literally, if you like.'] : ['Welcome to Highmere, the only city above the weather. Mind the edge; the railings are mostly decorative.', 'Out past the far clouds the Storm Warden built Stormspire. His storm creeps closer every season. If someone took it, the whole sky would owe them.']);
    if (n.job === 'skyguard') return say(['Captain Ilse, Highmere watch. Small cloud islands drift all round here. Folk live on some of them, odd folk, and most of them want something.', 'Stormspire is the grey smudge you can see from the spire. Go well armed. Go with arrows.']);
    if (n.job === 'skytrader') {
      const n6 = P.count('feather'); if (n6 >= 3) { const take = n6 - (n6 % 3); P.take('feather', take); G.shards += take * 40; return say([`Sky Feathers! ${take} of them. ${take * 40} shards, and I am robbing myself.`]); }
      return say(['Fennick, windtrader. I buy Sky Feathers, forty shards apiece, in threes.', 'Come back with feathers.']);
    }
    if (n.job === 'skyfreed') return say(['He held us with a storm in our heads. It is gone. Thank you, whoever you are.']);
    return false;
  }
  // ---------- puffs: walking on cloud kicks up little wisps that drift and fade ----------
  const puffs = []; let puffT = 0;
  function stepPuffs(dt, p) {
    for (let i = puffs.length - 1; i >= 0; i--) { const f = puffs[i]; f.t += dt; f.x += f.vx * dt; f.y += 0.35 * dt; f.z += f.vz * dt; if (f.t > f.dur) puffs.splice(i, 1); }
    puffT -= dt; if (puffT > 0 || !p.onGround || p.mount || p.flying) return; const sp = Math.hypot(p.vx, p.vz); if (sp < 0.8) return;
    const under = G.world.getBlock(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)); if (under !== B.CLOUD && under !== B.GLOWGRASS) return;
    puffT = 0.16; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; puffs.push({ x: p.x + Math.cos(a) * 0.25, y: p.y + 0.05, z: p.z + Math.sin(a) * 0.25, vx: Math.cos(a) * 0.5 - p.vx * 0.15, vz: Math.sin(a) * 0.5 - p.vz * 0.15, t: 0, dur: 0.6 + Math.random() * 0.4, s: 0.5 + Math.random() * 0.5 }); }
  }
  function puffEntities() { if (!puffs.length) return []; const mesh = R.entityMesh('cloudpuff', (mb) => mb.blob(-0.5, -0.35, -0.5, 0.5, 0.35, 0.5, 1, [0.97, 0.98, 1.0], { n: 3, soft: 0.8, under: [0.86, 0.9, 0.98] })); return puffs.map(f => { const u = f.t / f.dur; return { x: f.x, y: f.y, z: f.z, yaw: 0, scale: f.s * (0.25 + u * 0.55), hover: 0, skyMul: 1, isFx: true, noOutline: true, alpha: (1 - u) * 0.85, mesh }; }); }
  // ---------- the loop ----------
  /* the bridges of the Tangle, drawn as what they are: one long sagging run of slats on two ropes, with hand ropes strung between leaning posts. The blocks underneath only hold you up */
  function bridgeMesh(k, i) { const S = k._spans[i], o = [Math.round(S.x0), 0, Math.round(S.z0)]; return R.entityMesh('skybr3:' + k.id + ':' + i + ':' + Math.round(S.len * 8) + ':' + S.dy + ':' + Math.round(Math.atan2(S.uz, S.ux) * 200), (mb) => { const wood = [0.62, 0.45, 0.25], wood2 = [0.5, 0.36, 0.2], rope = [0.78, 0.68, 0.46], post = [0.36, 0.26, 0.16];
      /* v355b: straight from end to end, as the span is (the blocks under it are laid to the boards now, not the boards to the blocks). The climb is even along it, and it sags a hand in the middle */
      const n = Math.max(3, Math.round(S.len) + 1); const pts = []; for (let j = 0; j < n; j++) { const u = j / (n - 1); pts.push([S.ux * S.len * u, S.dy * u + 1.03 - Math.sin(Math.PI * u) * 0.14, S.uz * S.len * u]); }
      const seg = (a, b, th, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz), L = Math.hypot(h, dy); if (L < 0.01) return; mb.push(); mb.translate(a[0], a[1], a[2]); mb.rotate(-Math.atan2(dy, h), Math.atan2(dx, dz), 0); mb.box(-th, -th, 0, th, th, L, col); mb.pop(); };
      const side = (j, s, up) => [pts[j][0] - S.uz * s, pts[j][1] + up, pts[j][2] + S.ux * s];
      for (let j = 0; j + 1 < n; j++) { const a = pts[j], b = pts[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz), L = Math.hypot(h, dy), m = Math.max(1, Math.round(L / 0.3));
        for (let t = 0; t < m; t++) { const u = (t + 0.5) / m, hh = U.hash3(o[0] + j, i * 7 + t, o[2], 5), w = 0.56 + hh * 0.1; mb.push(); mb.translate(a[0] + dx * u, a[1] + dy * u, a[2] + dz * u); mb.rotate(-Math.atan2(dy, h), Math.atan2(dx, dz) + (hh - 0.5) * 0.16, (hh - 0.5) * 0.08); mb.box(-w, -0.035, -0.115, w, 0.035, 0.115, hh > 0.5 ? wood : wood2); mb.pop(); }
        for (const s of [-0.5, 0.5]) seg(side(j, s, -0.06), side(j + 1, s, -0.06), 0.035, rope); } /* the two ropes the slats are tied to */
      let last = null; for (let j = 0; j < n; j += 2) { const jj = Math.min(n - 1, j), cur = [-1, 1].map(sg => { const foot = side(jj, sg * 0.62, -0.05), lean = (U.hash3(o[0] + jj, 3 + sg, o[2], 8) - 0.5) * 0.16, top = side(jj, sg * (0.66 + lean), 1.02); seg(foot, top, 0.045, post); return top; });
        if (last) for (const q of [0, 1]) { const a = last[q], b = cur[q], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2]; seg(a, mid, 0.022, rope); seg(mid, b, 0.022, rope); const lo = [mid[0], mid[1] - 0.4, mid[2]], la = [a[0], a[1] - 0.5, a[2]], lb = [b[0], b[1] - 0.5, b[2]]; seg(la, lo, 0.016, rope); seg(lo, lb, 0.016, rope); } last = cur; } }); }
  /* the Skyroot's trunk and limbs, drawn round. Under it is a five-wide stack of logs that holds the ladder and stops you walking through; over it, bark: sixteen faces, furrowed, swelling into buttress roots at the foot */
  function trunkMesh(k) { const hgt = k.y - (k.h - 2); return R.entityMesh('skytrunk5:' + k.id + ':' + hgt, (mb) => { const N = 16, base = [0.4, 0.29, 0.19], rad = (y) => 2.96 + Math.max(0, 1 - y / 7) * 0.0, sk = [1, 1, 1, 1];
      /* v345: THE LADDER IS IN A GROOVE. The bark is drawn 2.96 out from the middle and the ladder hangs on the logs' own face at 2.5: it was a third of a block INSIDE the bark, never seen, and whoever climbed it climbed inside the tree.
         The one ring corner on the ladder's side (south, i = N / 4) is drawn in at 2.3, which leaves a worn channel up the trunk with the rails standing clear in it */
      const ring = (y) => { const out = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, r = i === N / 4 ? 2.3 : rad(y) + (i % 2 ? 0.1 : 0); out.push([Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } return out; };
      const step = 3; for (let y = -3 /* v362: one band under the base, for ground that falls away on one side */; y < hgt; y += step) { const y1 = Math.min(hgt, y + step), A = ring(y), Bq = ring(y1); for (let i = 0; i < N; i++) { const j = (i + 1) % N, sh = 0.82 + 0.3 * U.hash3(i, Math.floor(y / step), 3, 77) * (i % 2 ? 1 : 0.7), c = [base[0] * sh, base[1] * sh, base[2] * sh]; mb.quad([[A[j][0], y, A[j][2]], [A[i][0], y, A[i][2]], [Bq[i][0], y1, Bq[i][2]], [Bq[j][0], y1, Bq[j][2]]], [c, c, c, c], sk, false, [[A[j][3], 0, A[j][4]], [A[i][3], 0, A[i][4]], [A[i][3], 0, A[i][4]], [A[j][3], 0, A[j][4]]]); } }
      const seg = (a, b, th, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz), L = Math.hypot(h, dy); for (const rz of [0, 0.785]) { mb.push(); mb.translate(a[0], a[1], a[2]); mb.rotate(-Math.atan2(dy, h), Math.atan2(dx, dz), rz); mb.box(-th, -th, 0, th, th, L, col); mb.pop(); } };
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; if (Math.abs(Math.sin(a) - 1) < 0.35) continue; /* not across the ladder */ const cx = Math.cos(a), sz = Math.sin(a), w = 0.78 + (i % 2) * 0.16, rc = [base[0] * 0.9, base[1] * 0.9, base[2] * 0.9], top = 5 + (i % 3) * 1.4; seg([cx * 2.2, top, sz * 2.2], [cx * 3.3, top * 0.38, sz * 3.3], w, rc); seg([cx * 3.1, top * 0.42, sz * 3.1], [cx * 4.4, 0.5, sz * 4.4], w * 0.8, rc); seg([cx * 4.2, 0.7, sz * 4.2], [cx * 6.2, -0.5, sz * 6.2], w * 0.58, rc); } /* buttress roots */
      const T = hgt; for (let i = 0; i < 6; i++) { const a = limbA(i), by = limbY(k, i) - (k.h - 2), L = 6 + (i % 3), ux = Math.cos(a), uz = Math.sin(a); seg([ux * 1.5, by + 0.9, uz * 1.5], [ux * (L + 0.6), by + L * 0.25 + 0.6, uz * (L + 0.6)], 0.74, [base[0] * 1.05, base[1] * 1.05, base[2] * 1.05]); } /* the six great limbs */
      for (let i = 0; i < 7; i++) { const a = i * 2.1 + 0.5, y = 4 + i * (hgt - 8) / 7; if (Math.abs(Math.sin(a) - 1) < 0.4) continue; mb.box(Math.cos(a) * 3.0 - 0.3, y - 0.3, Math.sin(a) * 3.0 - 0.3, Math.cos(a) * 3.0 + 0.3, y + 0.3, Math.sin(a) * 3.0 + 0.3, [base[0] * 0.7, base[1] * 0.7, base[2] * 0.7]); } }); } /* and a few knots */
  /* ---- the sky's stonework, drawn whole. The blocks stay underneath to stand on and bump into; these meshes are what you see: round towers,
     battered walls, witch-hat roofs. kit() is the handful of shapes they are all made from ---- */
  function kit(mb) { const sk = [1, 1, 1, 1], sh = (c, m) => [c[0] * m, c[1] * m, c[2] * m];
    const q = (p, c, em, n) => mb.quad(p, [c, c, c, c], sk, !!em, n);
    const circ = (cx, cz, r, N, rot) => { const out = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + (rot || 0); out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return out; };
    const rrect = (x0, z0, x1, z1, rad, seg) => { const out = [], cs = [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 1], [x0 + rad, z0 + rad, 2], [x1 - rad, z0 + rad, 3]];
      for (let c = 0; c < 4; c++) { const [cx, cz, qd] = cs[c]; for (let i = 0; i <= 2; i++) { const a = (qd + i / 2) * 1.5708; out.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]); }
        const a = out[out.length - 1], nx = cs[(c + 1) % 4], a1 = (nx[2]) * 1.5708, b = [nx[0] + Math.cos(a1) * rad, nx[1] + Math.sin(a1) * rad], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / (seg || 1.3)));
        for (let i = 1; i < m; i++) out.push([a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]); } return out; };
    const prism = (path, y0, y1, o0, o1, col, o) => { o = o || {}; const n = path.length, rows = Math.max(1, Math.round((y1 - y0) / (o.course || 0.8))), s = o.inside ? -1 : 1;
      const nrm = path.map((p, i) => { const a = path[(i + n - 1) % n], b = path[(i + 1) % n], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [tz / l, -tx / l]; });
      const P = (k, off, y) => [path[k][0] + nrm[k][0] * off, y, path[k][1] + nrm[k][1] * off], Nv = (k) => [nrm[k][0] * s, 0, nrm[k][1] * s];
      for (let r = 0; r < rows; r++) { const f0 = r / rows, f1 = (r + 1) / rows, ya = y0 + (y1 - y0) * f0, yb = y0 + (y1 - y0) * f1, oa = o0 + (o1 - o0) * f0, ob = o0 + (o1 - o0) * f1;
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (o.skip && o.skip(i, (ya + yb) / 2, path[i], path[j])) continue;
          q([P(j, oa, ya), P(i, oa, ya), P(i, ob, yb), P(j, ob, yb)], o.flat ? col : sh(col, 0.86 + 0.26 * U.hash3(i + (r % 2) * 31, r, o.seed || 1, 91)), o.em, [Nv(j), Nv(i), Nv(i), Nv(j)]); } } };
    const cap = (path, y, col, up) => { let cx = 0, cz = 0; for (const p of path) { cx += p[0]; cz += p[1]; } cx /= path.length; cz /= path.length; const nn = [0, up ? 1 : -1, 0]; for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length]; q([[a[0], y, a[1]], [b[0], y, b[1]], [cx, y, cz], [cx, y, cz]], col, false, [nn, nn, nn, nn]); } };
    const drum = (cx, cz, y0, y1, r0, r1, col, o) => { o = o || {}; prism(circ(cx, cz, r0, o.N || 14, o.rot), y0, y1, 0, r1 - r0, col, o); };
    const hat = (cx, cz, y0, re, h, col, N) => { drum(cx, cz, y0, y0 + h * 0.28, re, re * 0.5, col, { N, course: h * 0.14, seed: 7 }); drum(cx, cz, y0 + h * 0.28, y0 + h, re * 0.5, 0.03, col, { N, course: h * 0.18, seed: 9 }); cap(circ(cx, cz, re, N || 14), y0, sh(col, 0.55), false); };
    const slit = (x, y0, z, nx, nz, w, h, col) => { const tx = -nz * w, tz = nx * w, nn = [nx, 0, nz], N4 = [nn, nn, nn, nn]; q([[x - tx, y0, z - tz], [x + tx, y0, z + tz], [x + tx, y0 + h, z + tz], [x - tx, y0 + h, z - tz]], col, true, N4); q([[x - tx, y0 + h, z - tz], [x + tx, y0 + h, z + tz], [x, y0 + h + w * 1.7, z], [x, y0 + h + w * 1.7, z]], col, true, N4); };
    const gem = (cx, cy, cz, r, h, col) => { drum(cx, cz, cy - h, cy, 0.02, r, col, { N: 6, course: 9, flat: true, em: true }); drum(cx, cz, cy, cy + h, r, 0.02, col, { N: 6, course: 9, flat: true, em: true }); };
    const merlon = (x, y, z, hx, hz, h, col) => { mb.box(x - hx, y, z - hz, x + hx, y + h, z + hz, col); const up = [0, 1, 0], N4 = [up, up, up, up], c = sh(col, 1.08), A = [x, y + h + 0.28, z], C = [[x - hx, y + h, z - hz], [x + hx, y + h, z - hz], [x + hx, y + h, z + hz], [x - hx, y + h, z + hz]]; for (let i = 0; i < 4; i++) q([C[i], C[(i + 1) % 4], A, A], c, false, N4); };
    return { q, sh, circ, rrect, prism, cap, drum, hat, slit, gem, merlon }; }
  /* STORMSPIRE, DRAWN AS IT IS BUILT (v349). v312 doubled the fort's blocks to 45 across (walls, five-wide corner towers, a tower half way along three sides, a wider keep against the back wall, eight low walls in the yard)
     and left the DRAWING as it was: the old fort, 23 across, stood in the middle of the new yard as a second fort inside the first. You walked through its walls (it was the one thing left soft), the eight low walls and the
     front of the new keep were hidden with the old fort's blocks and so were solid and invisible, and the portal arch stood inside one of its corner towers. Found by looking (t-fortlook), on the way to making it solid.
     This drawing follows the blocks of layout() cell for cell: where a block is, stone is drawn, and where stone is drawn there is a block (to within the batter of a wall's foot, a seventh of a block). So it needs no
     entry in the book of solids: the blocks under it are what stop you, and they are hidden only from the eye (hideFor). The one thing drawn with nothing behind it is the spire on the keep, which starts above the
     highest block and cannot be reached. Its glow turns from ember to lamplight once the fort is yours */
  function fortMesh(k) { const taken = !!st().fortTaken; return R.entityMesh('skyfort2:' + (taken ? 1 : 0), (mb) => { const K = kit(mb), st1 = [0.36, 0.34, 0.45], dk = [0.23, 0.22, 0.3], roof = [0.27, 0.22, 0.42], iron = [0.15, 0.15, 0.18], glow = taken ? [1, 0.86, 0.5] : [1, 0.5, 0.14], storm = taken ? [1, 0.95, 0.7] : [0.78, 0.5, 1], W = 22;
      /* model space: a block at (dx, Y + n, dz) is the box dx - 0.5 .. dx + 0.5, n - 1 .. n, dz - 0.5 .. dz + 0.5 */
      const mass = (x0, z0, x1, z1, h, seed, rad) => { const P = K.rrect(x0, z0, x1, z1, rad == null ? 0.12 : rad, 1.4); K.prism(P, 0, 1.3, 0.14, 0, dk, { course: 0.65, seed }); K.prism(P, 1.3, h, 0, 0, st1, { course: 0.78, seed: seed + 5 }); K.cap(P, h, K.sh(st1, 0.8), true); }; /* from the floor: a battered dark foot, coursed stone, a paved top */
      const stone = (x0, z0, x1, z1, y0, y1, seed, col) => { const P = K.rrect(x0, z0, x1, z1, 0.08, 1.4); K.prism(P, y0, y1, 0, 0, col || st1, { course: 0.78, seed }); K.cap(P, y1, K.sh(col || st1, 0.8), true); K.cap(P, y0, K.sh(dk, 0.7), false); }; /* a block of it in the air: a lintel, a corbel */
      const mer = (x, y, z) => K.merlon(x, y, z, 0.5, 0.5, 0.86, st1);
      const lamp = (x, y, z) => { mb.box(x - 0.5, y, z - 0.5, x + 0.5, y + 0.14, z + 0.5, iron); mb.box(x - 0.5, y + 0.86, z - 0.5, x + 0.5, y + 1, z + 0.5, iron); for (const [ax, az] of [[-0.44, -0.44], [0.44, -0.44], [0.44, 0.44], [-0.44, 0.44]]) mb.box(x + ax - 0.06, y + 0.14, z + az - 0.06, x + ax + 0.06, y + 0.86, z + az + 0.06, iron); K.prism(K.rrect(x - 0.38, z - 0.38, x + 0.38, z + 0.38, 0.05, 1), y + 0.14, y + 0.86, 0, 0, glow, { flat: true, em: true, course: 9 }); }; /* an ember in an iron cage: the fort's lamps */
      /* the curtain walls: six high, a merlon on every second block, an ember slot every third at eye height. The towers and the gate stand in their line */
      const wallX = (z, x0, x1, seed) => { mass(x0 - 0.5, z - 0.5, x1 + 0.5, z + 0.5, 6, seed); for (let d = x0; d <= x1; d++) { if (d % 2 === 0) mer(d, 6, z); if (d % 3 === 0 && Math.abs(d) < W - 2) { K.slit(d, 3.06, z - 0.53, 0, -1, 0.14, 0.7, glow); K.slit(d, 3.06, z + 0.53, 0, 1, 0.14, 0.7, glow); } } };
      const wallZ = (x, z0, z1, seed) => { mass(x - 0.5, z0 - 0.5, x + 0.5, z1 + 0.5, 6, seed); for (let d = z0; d <= z1; d++) { if (d % 2 === 0) mer(x, 6, d); if (d % 3 === 0 && Math.abs(d) < W - 2) { K.slit(x - 0.53, 3.06, d, -1, 0, 0.14, 0.7, glow); K.slit(x + 0.53, 3.06, d, 1, 0, 0.14, 0.7, glow); } } };
      wallX(-W, -19, -5, 1); wallX(-W, 5, 19, 2); wallX(W, -19, -2, 3); wallX(W, 2, 19, 4); wallZ(-W, -19, -2, 5); wallZ(-W, 2, 19, 6); wallZ(W, -19, -2, 7); wallZ(W, 2, 19, 8);
      /* the corner towers: five square, eight high, crenels round the rim and a storm crystal in the middle of the roof */
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = sx * W, cz = sz * W, sd = 20 + sx * 3 + sz; mass(cx - 2.5, cz - 2.5, cx + 2.5, cz + 2.5, 8, sd, 0.4);
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((Math.abs(i) === 2 || Math.abs(j) === 2) && (i + j) % 2 === 0) mer(cx + i, 8, cz + j); K.gem(cx, 8.55, cz, 0.42, 0.5, storm);
        K.slit(cx, 4.6, cz + sz * 2.53, 0, sz, 0.15, 0.9, glow); K.slit(cx + sx * 2.53, 4.6, cz, sx, 0, 0.15, 0.9, glow); K.slit(cx - sx * 2.53, 5.2, cz, -sx, 0, 0.13, 0.8, glow); K.slit(cx, 5.2, cz - sz * 2.53, 0, -sz, 0.13, 0.8, glow);
        lamp(cx - sx * 3, 3, cz - sz * 3); mb.box(cx - sx * 2.5 - 0.05, 3.9, cz - sz * 2.5 - 0.05, cx - sx * 2.5 + 0.05, 4.0, cz - sz * 2.5 + 0.05, iron); /* the lamp at its inner corner */ }
      /* a tower half way along three sides, three square */
      for (const [cx, cz, sd] of [[-W, 0, 31], [W, 0, 32], [0, W, 33]]) { mass(cx - 1.5, cz - 1.5, cx + 1.5, cz + 1.5, 8, sd, 0.3); K.gem(cx, 8.55, cz, 0.42, 0.5, storm); const ox = Math.sign(cx), oz = Math.sign(cz); K.slit(cx + ox * 1.53 - oz * 0, 5, cz + oz * 1.53, ox, oz, 0.14, 0.9, glow); K.slit(cx - ox * 1.53, 5, cz - oz * 1.53, -ox, -oz, 0.14, 0.9, glow); }
      /* the gate: a tower either side, the way between them three wide and three high, the portcullis drawn up into the stone over it */
      for (const sx of [-1, 1]) { const cx = sx * 3, cz = -W - 1; mass(cx - 1.5, cz - 1.5, cx + 1.5, cz + 1.5, 8, 40 + sx, 0.3); K.gem(cx, 8.55, cz, 0.42, 0.5, storm); K.slit(cx, 5.4, cz - 1.53, 0, -1, 0.14, 0.9, glow); K.slit(cx, 5.4, cz + 1.53, 0, 1, 0.14, 0.9, glow); lamp(cx, 3, cz - 2); }
      stone(-1.5, -W - 2.5, 1.5, -W + 0.5, 4, 7, 45); stone(-1.5, -W - 2.5, 1.5, -W - 1.5, 3, 4, 46); stone(-1.5, -W - 0.5, 1.5, -W + 0.5, 3, 4, 47);
      for (let x = -1.3; x <= 1.31; x += 0.325) { mb.box(x - 0.05, 3.0, -W - 1.06, x + 0.05, 4.0, -W - 0.94, iron); mb.box(x - 0.035, 2.86, -W - 1.035, x + 0.035, 3.0, -W - 0.965, iron); } mb.box(-1.5, 3.35, -W - 1.05, 1.5, 3.45, -W - 0.95, iron); mb.box(-1.5, 3.75, -W - 1.05, 1.5, 3.85, -W - 0.95, iron);
      K.slit(0, 5, -W - 2.53, 0, -1, 0.15, 0.8, glow); K.slit(0, 5, -W + 0.53, 0, 1, 0.15, 0.8, glow);
      /* the eight low walls in the yard: two high, cover from the archers and the lightning */
      for (const [a, b, la, lb] of [[-10, -13, 4, 0], [7, -13, 4, 0], [-14, -5, 0, 4], [14, -5, 0, 4], [-8, 2, 3, 0], [6, 2, 3, 0], [-14, 6, 0, 3], [14, 6, 0, 3]]) { const x1 = a + Math.max(1, la) - 1, z1 = b + Math.max(1, lb) - 1, P = K.rrect(a - 0.5, b - 0.5, x1 + 0.5, z1 + 0.5, 0.1, 1.2); K.prism(P, 0, 1, 0.1, 0, dk, { course: 0.5, seed: 60 + a + b }); K.prism(P, 1, 2, 0, 0, st1, { course: 0.5, seed: 61 + a + b }); K.cap(P, 2, K.sh(st1, 0.82), true); }
      /* the dais, and the storm crystal on it */
      { const P = K.rrect(-1.5, 2.5, 1.5, 5.5, 0.25, 1); K.prism(P, 0, 1, 0.1, 0, dk, { course: 0.5, seed: 70 }); K.cap(P, 1, K.sh(st1, 0.85), true); K.gem(0, 1.5, 4, 0.42, 0.5, storm); }
      /* the keep, against the back wall: a broad base five high, a corbelled parapet round its front and sides, a block three higher set back on it, and the lamps on its face */
      { const K0 = W - 9; mass(-7.5, K0 - 0.5, 7.5, K0 + 8.5, 5, 80, 0.3);
        stone(-8.5, K0 - 1.5, 8.5, K0 - 0.5, 4, 5, 81, dk); stone(-8.5, K0 - 0.5, -7.5, K0 + 8.5, 4, 5, 82, dk); stone(7.5, K0 - 0.5, 8.5, K0 + 8.5, 4, 5, 83, dk);
        for (let a2 = -8; a2 <= 8; a2++) for (let b2 = -1; b2 <= 8; b2++) if ((Math.abs(a2) === 8 || b2 === -1) && (a2 + b2) % 2 === 0) mer(a2, 5, K0 + b2);
        stone(-4.5, K0 + 1.5, 4.5, K0 + 7.5, 5, 8, 84); for (let a2 = -4; a2 <= 4; a2++) for (let b2 = 2; b2 <= 7; b2++) if ((Math.abs(a2) === 4 || b2 === 2 || b2 === 7) && (a2 + b2) % 2 === 0) mer(a2, 8, K0 + b2);
        { const P = K.rrect(-3.5, K0 + 2.5, 3.5, K0 + 6.5, 0.1, 1.4), c = K.sh(storm, 0.5), up = [0, 1, 0]; K.prism(P, 8, 9, 0, 0, c, { flat: true, em: true, course: 9 }); K.q([[-3.5, 9, K0 + 2.5], [-3.5, 9, K0 + 6.5], [3.5, 9, K0 + 6.5], [3.5, 9, K0 + 2.5]], c, true, [up, up, up, up]); } /* the roof of it is void crystal: the storm is kept in here */
        for (const a2 of [-6, -3, 0, 3, 6]) lamp(a2, 3, K0 - 1); for (const a2 of [-2, 2]) lamp(a2, 6, K0 + 1);
        mb.box(-0.5, 0, K0 - 1.5, 0.5, 2, K0 - 0.5, dk); mb.box(-0.42, 0.1, K0 - 1.56, 0.42, 1.9, K0 - 1.5, iron); lamp(0, 2, K0 - 1); /* its door: shut iron in a stone jamb, a lamp over it */
        /* THE SPIRE: three stages up from the keep's roof to the storm light, and the one tall thing in the sky. Blocks cannot go this high (the world ends ten over this floor), so it is only drawn; it starts above everything you can stand on */
        const cx = 0, cz = K0 + 4.5; K.drum(cx, cz, 9, 12.4, 2.6, 2.35, st1, { seed: 50 }); K.drum(cx, cz, 12.4, 12.9, 2.35, 2.78, dk, { course: 0.5 }); K.cap(K.circ(cx, cz, 2.78, 14), 12.9, K.sh(st1, 0.75), true);
        K.drum(cx, cz, 12.9, 17.2, 2.0, 1.8, st1, { seed: 51 }); K.drum(cx, cz, 17.2, 17.7, 1.8, 2.2, dk, { course: 0.5 }); K.cap(K.circ(cx, cz, 2.2, 14), 17.7, K.sh(st1, 0.75), true);
        K.drum(cx, cz, 17.7, 21.2, 1.5, 1.35, st1, { seed: 52, N: 12 }); K.drum(cx, cz, 21.2, 21.6, 1.35, 1.78, dk, { course: 0.5, N: 12 }); K.cap(K.circ(cx, cz, 1.78, 12), 21.6, K.sh(st1, 0.75), true);
        for (let i = 0; i < 6; i++) { const a2 = i * 1.0472; mb.box(cx + Math.cos(a2) * 1.3 - 0.11, 21.6, cz + Math.sin(a2) * 1.3 - 0.11, cx + Math.cos(a2) * 1.3 + 0.11, 23.15, cz + Math.sin(a2) * 1.3 + 0.11, dk); } K.gem(cx, 22.4, cz, 0.62, 0.7, storm); /* the storm light in its lantern */
        K.hat(cx, cz, 23.1, 2.05, 5.2, roof); K.gem(cx, 28.6, cz, 0.22, 0.45, storm);
        for (let i = 0; i < 4; i++) { const a2 = i * 1.5708 + 0.785, ux = Math.cos(a2), uz = Math.sin(a2); K.slit(cx + ux * 2.5, 10.2, cz + uz * 2.5, ux, uz, 0.14, 1.0, glow); K.slit(cx + ux * 1.93, 14.4, cz + uz * 1.93, ux, uz, 0.14, 1.0, glow); K.slit(cx + ux * 1.46, 18.8, cz + uz * 1.46, ux, uz, 0.12, 0.9, glow); } } }); }
  /* Highmere's spire: a round tower of pale dressed stone, lit windows, a timber door, a slate hat with the lamp on its tip. Hollow, the ladder inside */
  function spireMesh(k) { return R.entityMesh('skyspire1', (mb) => { const K = kit(mb), stn = [0.76, 0.74, 0.7], foot = [0.56, 0.55, 0.53], slate = [0.3, 0.37, 0.52], wood = [0.42, 0.3, 0.18], warm = [1, 0.86, 0.5];
      const rot = Math.PI / 2 - 3.5 * 6.2832 / 16, door = (i, y) => i === 3 && y < 2.7;
      K.drum(0, 0, 0, 1.2, 3.15, 2.95, foot, { N: 16, rot, skip: door, course: 0.6, seed: 3 }); K.drum(0, 0, 1.2, 10.1, 2.95, 2.8, stn, { N: 16, rot, skip: door, course: 0.742, seed: 4 });
      const In = K.rrect(-1.5, -1.5, 1.5, 1.5, 0.3, 0.8); K.prism(In, 0, 10, 0, 0, K.sh(stn, 0.8), { inside: true, course: 0.9, seed: 5, skip: (i, y, p, q2) => y < 2.7 && p[1] > 1.45 && q2[1] > 1.45 && Math.abs(p[0] + q2[0]) < 0.3 }); K.cap(In, 10, K.sh(wood, 0.8), false);
      const up = [0, 1, 0]; for (const s of [-1, 1]) K.q([[s * 0.4, 0, 1.5], [s * 0.62, 0, 2.96], [s * 0.62, 2.68, 2.93], [s * 0.4, 2.68, 1.5]], wood, false); K.q([[-0.4, 2.68, 1.5], [0.4, 2.68, 1.5], [0.62, 2.68, 2.93], [-0.62, 2.68, 2.93]], K.sh(wood, 0.8), false, [up, up, up, up]);
      for (const s of [-1, 1]) mb.box(s * 0.7 - 0.11, 0, 2.86, s * 0.7 + 0.11, 2.8, 3.1, wood); mb.box(-0.86, 2.7, 2.84, 0.86, 2.98, 3.12, wood);
      for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const y of [3.1, 7.1]) { if (uz === 1 && y < 3.5) { K.slit(0, 3.4, 2.97, 0, 1, 0.26, 0.5, warm); continue; } K.slit(ux * 2.97, y, uz * 2.97, ux, uz, 0.28, 0.75, warm); K.slit(ux * 1.48, y, uz * 1.48, -ux, -uz, 0.28, 0.75, warm); }
      K.drum(0, 0, 9.6, 10.1, 2.82, 3.25, foot, { N: 16, rot, course: 0.5 }); K.hat(0, 0, 10.1, 3.8, 4.0, slate, 16); }); }
  const dW = (a, b) => { const W = NCH * CH; return U.mod(a - b + W / 2, W) - W / 2; };
  /* which blocks the renderer leaves undrawn because one of the meshes above stands in for them; null for a chunk nowhere near */
  function hideFor(ox, oz) { if (!world || !onEarth()) return null; let k = null; for (const s of sites()) if ((s.kind === 'city' || s.kind === 'fort') && Math.abs(dW(ox + CH / 2, s.x)) < (s.kind === 'fort' ? 28 : 18) + CH / 2 && Math.abs(dW(oz + CH / 2, s.z)) < (s.kind === 'fort' ? 28 : 18) + CH / 2) k = s; if (!k) return null;
    if (k.kind === 'city') return (x, y, z, id) => (id === B.MASONRY || id === B.GLASS || id === B.SLATE) && y > k.y && y <= k.y + 14 && Math.abs(dW(x, k.x)) <= 3 && Math.abs(dW(z, k.z - 10)) <= 3;
    /* v349: the fort's stone is hidden over its whole plan, because all of it is drawn now (fortMesh). It was hidden only over the old fort's plan, 29 by 29 in the middle of a yard 45 across, which hid the eight low walls and the keep's face and left the curtain walls as bare blocks */
    const F = B.FORTSTONE; return (x, y, z, id) => { if (y <= k.y || y > k.y + 10) return false; if (!(id === F || id === B.SLIT || id === B.EMBERLIGHT || id === B.IRONWALL || id === B.EMBER || id === B.BASALT || id === B.VOID)) return false; const dz = dW(z, k.z); return Math.abs(dW(x, k.x)) <= 25 && dz >= -26 && dz <= 25; }; }
  /* is this log part of the Skyroot? the renderer leaves those undrawn, the bark mesh stands in for them */
  /* under the Skyroot's crown the land's cover is looked for from below the deck (World recomputeTop): 0 anywhere else, and 0 until the sky's places are settled */
  /* v362: no tree of the land's own grows among the Skyroot's roots. They reach six blocks out from the middle of it, and ordinary trees were coming up through them: one stood a block inside the bark on one world,
     and on another one stood in the straight line to the ladder, three blocks short of it. Eight blocks round the middle are kept for the great tree alone (World.treeAt asks here). Only what is already known is used:
     this is asked for every column of every chunk, so the places are worked out here at most twice a second while they are not yet known (the first chunk of a session is made before anything else has asked),
     and only for the world the sky belongs to */
  let _bareT = -1e9; function rootBare(wx, wz, w) { if (w && w !== world) return false; if (!SITES) { const now = typeof performance !== 'undefined' ? performance.now() : 0; if (now - _bareT < 500) return false; _bareT = now; try { sites(); } catch (e) { /* too early */ } if (!SITES) return false; } if (_capS !== SITES) { _capS = SITES; _capK = SITES.find(x => x.kind === 'tree') || null; } const k = _capK; if (!k) return false; const dx = dW(wx, k.x), dz = dW(wz, k.z); return dx * dx + dz * dz <= 64; }
  let _capS = null, _capK = null; function skyCap(wx, wz) { if (!SITES) return 0; if (_capS !== SITES) { _capS = SITES; _capK = SITES.find(x => x.kind === 'tree') || null; } const k = _capK; if (!k) return 0; const dx = Math.abs(dW(wx, k.x)), dz = Math.abs(dW(wz, k.z)); return dx <= 7 && dz <= 7 ? k.y - 4 : 0; }
  function warmAt(x, z, y) { if (!SITES || !onEarth()) return false; const k = treeSite(); return !!k && y >= k.y - 3 && Math.hypot(dW(x, k.x + 0.5), dW(z, k.z + 0.5)) < 46; }
  let _rk = null, _rw = null; function skyrootLog(wx, y, wz) { if (!world) return false; if (_rw !== world) { _rw = world; _rk = sites().find(x => x.kind === 'tree') || null; } const k = _rk; if (!k || y < k.h - 3 || y > k.y + 1) return false; const dx = Math.abs(wx - k.x), dz = Math.abs(wz - k.z); return y >= k.y - 18 ? dx <= 10 && dz <= 10 : dx <= 4 && dz <= 4; }
  /* v343: the city's spire stops you as drawn (the sky places had no blocks under them in the session a game was begun in, see layout(); that is mended). The fort stays soft, and so, from v344, do the Skyroot's bark and bridges (see below) */
  let fortInBook = false;
  function entities() { const out = []; if (!onEarth() || !G) return out; for (const b of sites()) { if ((b.kind !== 'city' && b.kind !== 'fort') || dist(b, G.player) > 230) continue; if (b.kind === 'fort') out.push({ x: b.x + 0.5, y: b.y + 1, z: b.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: !fortInBook /* v349: drawn cell for cell over its own blocks, which are what stop you (see fortMesh): it has no need of the book. (A test puts it in, to compare the drawing with the blocks: t-fortsolid) */, noOutline: true, mesh: fortMesh(b) }); else out.push({ x: b.x + 0.5, y: b.y + 1, z: b.z - 9.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: spireMesh(b) }); }
    const k = sites().find(x => x.kind === 'tree'); if (!k || dist(k, G.player) > 260) return out; if (!k._bridges) layout(k); out.push({ x: k.x + 0.5, y: k.h - 2, z: k.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: true /* v344: soft again, see the bridges just below */, mesh: trunkMesh(k) }); if (dist(k, G.player) > 150) return out; /*B*/ (k._spans || []).forEach((S, i) => { out.push({ x: S.x0 + 0.5, y: S.y0, z: S.z0 + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: true, wide: S.len + 2, mesh: bridgeMesh(k, i) }); }); try { out.push(...Tangle.entities(k)); } catch (e) { if (!entities._tw) { entities._tw = 1; console.warn('tangle ents:', e.message); } } try { if (typeof Ringfall !== 'undefined') out.push(...Ringfall.entities(k)); } catch (e) { if (!entities._rw) { entities._rw = 1; console.warn('ringfall ents:', e.message); } } return out; }
  /* v344: THE SKYROOT'S BRIDGES AND BARK ARE SOFT AGAIN. v343 made them solid and shipped before the walk over them had been run (t-climb was queued, not run): with the bridge's own ropes and sagging boards in the book he dropped a block into the first bridge and stuck there, 51 steps in. With them soft he crosses in 100, as he always did: the boards he walks on are blocks. They stay soft until the bridge can be crossed and the ladder climbed with them solid. The city's spire stays solid (walked round, t-reach) */
  /* v346: THE TREE MOVED UNDER A PLAYER. Where the Skyroot stood in the water it now stands on land (rootSite), and whoever was up it or out on the Tangle when the game was last saved would wake in the air where it used to be,
     with the sea under him. The game remembers that the tree moved and where from (stats.sky.treeMoved, treeWas). Once, on the first tick after that: if he is near where it stood (within 200, which takes in the
     whole Tangle) and over the sea, in the water, in the air or falling, he is set down at its foot on dry land and told why; if he is standing on land there, he is only told which way it went.
     Anywhere else, nothing: he will find it where the map says */
  /* v355b: THE BRIDGES WERE RE-HUNG UNDER WHOEVER WAS ON THEM. They run straight now and the wild cloud round them is cut away, so the board (or the cloud he had dug into) that was under a player when the game was last
     saved may not be there. Asked once as a game opens, while he is still where the save left him (G.start): if he is up in the Tangle, on his own feet, with nothing to stand on within three blocks under him, he is set on the
     nearest scrap of cloud, or on the deck, and told why. Anybody standing on something is left alone */
  /* v357: THE TANGLE IS SMALLER ROUND THE TREE THAN IT WAS. The old chain wandered out as far as a hundred and eighty blocks; the new one goes once round the trunk, thirty out. Whoever saved a game at the far end of the
     old one is nowhere near a landing now, and the rule above (the nearest piece within sixty) would have left him to fall. So the first time a game is opened after this change (stats.sky.tg357 not yet set) he is set on
     the first landing however far out he was. After that the sixty holds, as before */
  function footCheck(p) { try { Tangle.resume(); } catch (e) {} let firstOpen = false; try { const S = st(); firstOpen = !S.tg357; S.tg357 = 1; } catch (e) {} if (!onEarth() || !p || p.flying || p.gliding || p.mount) return false; let k = null; try { k = sites().find(x => x.kind === 'tree'); } catch (e) { return false; } if (!k || dist(k, p) > 240 || p.y < k.y - 8) return false;
    const P = tangle(k); layout(k); world.ensureAround(Math.floor(p.x / CH), Math.floor(p.z / CH), 1, 99); try { Tangle.update(0, p, k); } catch (e) {} /* its clock is the saved one, and its landings and rafts are in the book of solid things before he is asked what he stands on */
    const under = (x, z) => { for (let d = 0; d <= 3; d++) { const b = world.getBlock(Math.floor(x), Math.floor(p.y - 0.05) - d, Math.floor(z)); if (b !== B.AIR && BLOCKS[b] && BLOCKS[b].solid !== false && !BLOCKS[b].fluid) return true; } return false; };
    for (const [ox, oz] of [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) if (under(p.x + ox, p.z + oz)) return false;
    try { if (Tangle.standing(p, k)) return false; } catch (e) {} /* stood on a landing, or on a raft or a bridge that is where it was when he saved */
    let best = { x: k.x, y: k.y + 1, z: k.z }, bd = Math.hypot(p.x - k.x - 0.5, p.z - k.z - 0.5, p.y - k.y - 2); for (const c of P.pieces) { const d = Math.hypot(p.x - c.x - 0.5, p.z - c.z - 0.5, p.y - c.y - 1); if (d < bd) { bd = d; best = c; } } let far = false; if (bd > 60) { if (!firstOpen) return false; best = P.pieces[0]; far = true; }
    world.ensureAround(Math.floor(best.x / CH), Math.floor(best.z / CH), 1, 99); p.x = best.x + 0.5; p.z = best.z + 0.5; p.y = best.y + 1.05; p.vx = p.vy = p.vz = 0; p.fallStart = null; p.onGround = true;
    setTimeout(() => { try { UI.toast(far ? 'The Tangle has been rebuilt: every bridge moves now, and it no longer runs out this far. You are on its first landing.' : 'The Tangle has been rebuilt: every bridge moves now. You were where a bridge used to be, so you are on the nearest landing.', 'good'); } catch (e) {} }, 1800); return true; }
  let rootChecked = false;
  function rootMoved(p) { rootChecked = true; let k = null; try { k = SITES.find(x => x.kind === 'tree'); } catch (e) { return; } const s = st(); if (s.treeMoved !== 1 || !s.treeWas || !k) return; s.treeMoved = 2;
    if (p.flying || p.gliding || p.mount || (typeof Battle !== 'undefined' && Battle.active)) return; if (Math.hypot(dW(p.x, s.treeWas[0]), dW(p.z, s.treeWas[1])) > 200) return;
    const stood = world.colInfo(s.treeWas[0], s.treeWas[1]).h <= SEA ? 'The Skyroot stood in the sea.' : 'The Skyroot stood at the water\'s edge.', far = Math.hypot(dW(k.x, s.treeWas[0]), dW(k.z, s.treeWas[1])); s.seen_skyroot = true; /* he was at it: it is on his map, wherever it has gone */
    /* by WHERE he is, not by how high: a game that opens with him in mid-air has him on the sea bed before this is first asked (found by t-rootsave3: 74 up at the load, 34 and under twelve blocks of water at the first tick,
       judged "standing on the ground", told which way the tree went, and drowned). Over the sea, in the water, in the air or falling: set down at the foot. Standing on land: told */
    const g0 = world.colInfo(Math.floor(p.x), Math.floor(p.z)).h, up = p.y - g0; if (g0 <= SEA || up >= 3 || p.inWater || p.vy < -1) { try { G.designerSkyroot('moved', `${stood} It grows on dry land now${far < 30 ? ', a few steps back from the water' : ''}, and you have been set down at its foot: the ladder is in front of you.`); } catch (e) { /* he drops into the sea, as he would have */ } return; }
    if (far < 30) return; /* it has only stepped back from the water: it is right there in front of him */ const dx = dW(k.x, p.x), dz = dW(k.z, p.z), dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    const t = `${stood} It grows on dry land now, ${Math.round(Math.hypot(dx, dz))} blocks to the ${dirs[((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) % 8) + 8) % 8]}. The map shows where.`; setTimeout(() => { try { G.explain('The Skyroot has moved', t); } catch (e) { UI.toast(t, 'good'); } }, 1500); }
  let _tsS = null, _tsK = null; const treeSite = () => { if (_tsS !== SITES) { _tsS = SITES; _tsK = SITES ? SITES.find(x => x.kind === 'tree') || null : null; } return _tsK; };
  function update(dt, p) {
    if (!onEarth()) return; if (!rootChecked && SITES) rootMoved(p); stepPuffs(dt, p);
    if (SITES) { const tk = treeSite(); if (tk) { try { Tangle.update(dt, p, tk); } catch (e) { if (!update._tw) { update._tw = 1; console.warn('tangle:', e.message); } } try { if (typeof Ringfall !== 'undefined') Ringfall.update(dt, p); } catch (e) { if (!update._rw) { update._rw = 1; console.warn('ringfall:', e.message); } } } } /* v357: the Tangle's bridges move every frame, and carry whoever stands on them */
    tick += dt; if (tick < 0.5) return; tick = 0;
    for (const k of sites()) {
      const d = dist(k, p); if (d > 170) continue;
      patchLoaded(k);
      if (d < 120) people(k);
      if (k.kind !== 'tree' && !st()['seen_' + k.id] && d < 60 && p.y > k.y - 12) { st()['seen_' + k.id] = true; if (k.kind === 'city') UI.toast('Highmere, the city in the clouds.', 'good'); else if (k.kind === 'isle') UI.toast(`A little cloud with a hut on it. Someone lives up here.`); }
      if (k.kind === 'fort') fortTick(k, p, d);
      if (k.kind === 'tree') treeTick(k, p, d);
    }
    if (!rootChecked && SITES) rootMoved(p);
  }
  function mapMarks() { if (!onEarth()) return []; return sites().filter(k => (k.kind === 'tree' && (st().rootTold || st().seen_skyroot)) || (k.kind === 'city' && G.questState && Quests.isDone && (Quests.isDone('glider'))) || st()['seen_' + k.id] || (k.kind === 'fort' && st().fortSeen)).map(k => ({ x: k.x, z: k.z, t: k.kind === 'tree' ? '🌳' : k.kind === 'city' ? '☁' : k.kind === 'fort' ? (st().fortTaken ? '♜' : '⛈') : '☁', name: k.name + (k.kind === 'fort' && !st().fortTaken ? ' (the Storm Warden)' : '') })); }
  return { init, sites, overlay, update, talk, onBattle, inFort, gloom, mapMarks, layout, tangle, rootHint, puffEntities, entities, skyrootLog, skyCap, rootBare, farStorm, stormFrom, designerStorm, _stormSight: (p) => { const k = treeSite(); if (!k) return false; const P = tangle(k); return stormSight(p, P.pieces[P.end], true); }, hideFor, kit, footCheck, warmAt, _fortBook: (on) => { fortInBook = !!on; }, rootCheck: (p) => { if (rootChecked || !onEarth()) return; try { sites(); } catch (e) { return; } if (SITES) rootMoved(p); }, _rootMemo: () => ROOTMEMO, _rootSite: (sp, ang, bare) => { ROOTMEMO = null; const r = rootSite(sp, ang, true, bare); ROOTMEMO = null; return r; } };
})();
