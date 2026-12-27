'use strict';
// The Black Citadel: where the whole Binding Crystal leads. It rises far out on Earth once all twelve Holds are free.
// A gauntlet that asks for everything you have learned, in order:
//   a chasm you can only glide across, from a launch tower  ·  a thorn gate only a Flame Kin burns
//   the outer court and his best warriors  ·  a dead gate only a Spark Kin wakes  ·  a long flooded hall (bring the bulb)
//   a rubble wall only a Stone Kin breaks  ·  the archery hall: three targets high on the walls open the last gate
//   the stair, and his captains  ·  the throne, where the Kinmaster fights with two Kin, one after the other
const Citadel = (() => {
  let G = null, tick = 0;
  const L = 86; // length, west to east
  function init(game) { G = game; rustN = null; }
  const C = () => { if (!G.stats.citadel) G.stats.citadel = {}; return G.stats.citadel; };
  function onEarth() { return G.world && G.world.preset.id === 'earth'; }
  function site() {
    if (!onEarth()) return null; const c = C(); if (c.site) return c.site;
    const w = G.world; let base = U.hash3(3, 1, 4, w.seed + 0xC17) * Math.PI * 2; let pending = false; try { const cs = Campaign.C().sites; if (!cs || !cs.mine) pending = !!(G.questState && G.questState.ord === 2); else if (cs.regions && cs.skyA != null) base = cs.skyA + 0.25; } catch (e) {} /* v168: the Black Citadel stands at the end of the same road, past the snow and the sky city */
    for (let t = 0; t < 400; t++) {
      const a = base + t * 0.37, r = 1500 + (t % 12) * 40;
      const x = Math.round(w.spawn.x + Math.cos(a) * r), z = Math.round(w.spawn.z + Math.sin(a) * r);
      let ok = true, sum = 0, n = 0;
      for (let dx = -6; dx <= L + 6 && ok; dx += 6) for (let dz = -14; dz <= 14; dz += 7) { const ci = w.colInfo(x + dx, z + dz); if (ci.h <= SEA + 2 || ci.lost || ci.lostRim || ci.h > 76) ok = false; sum += ci.h; n++; }
      if (!ok) continue;
      if (Keeps.sites().some(k => Math.hypot(k.x - x, k.z - z) < 200)) continue;
      const found = { x, z, y: Math.max(SEA + 3, Math.round(sum / n)) }; if (pending) return found; /* asked before the story's places exist: answered, not kept, so it is not fixed in the wrong direction */ c.site = found; return c.site;
    }
    c.site = { x: w.spawn.x + 1600, z: w.spawn.z, y: SEA + 6 }; return c.site;
  }
  function open() { return !!C().open; }
  function begin() { C().open = true; const s = site(); G.pin = { x: s.x, z: s.z }; UI.toast('The crystal pulls east and west at once, then settles. A pin on your map: the Black Citadel.', 'bad'); }
  // ---------------- the build ----------------
  function stamp() {
    const s = site(), w = G.world; const X = s.x, Z = s.z, y0 = s.y; const set = (x, y, z, b) => w.setBlock(X + x, y0 + y, Z + z, b);
    const box = (x0, x1, z0, z1, ya, yb, b) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = ya; y <= yb; y++) set(x, y, z, b); };
    for (let cx = -1; cx <= Math.ceil(L / CH) + 1; cx++) w.ensureAround(Math.floor((X + cx * CH) / CH), Math.floor(Z / CH), 2, 99);
    const F = B.FORTSTONE;
    // ground: flatten the whole footprint, clear the sky above it
    for (let x = -8; x <= L + 7; x++) for (let z = -19; z <= 19; z++) { for (let y = -5; y < 0; y++) if (!isSolid(w.getBlock(X + x, y0 + y, Z + z))) set(x, y, z, B.STONE); set(x, 0, z, Math.abs(z) <= 11 && x >= 17 ? B.BASALT : B.GRAVEL); for (let y = 1; y <= 22; y++) if (w.getBlock(X + x, y0 + y, Z + z) !== B.AIR) set(x, y, z, B.AIR); }
    // 1. a chasm all the way round, nine wide at the front; the launch tower faces it
    const pit = (x, z) => { for (let y = -14; y <= 0; y++) set(x, y, z, y <= -12 ? B.WATER : B.AIR); set(x, -15, z, B.STONE); };
    for (let x = 5; x <= 13; x++) for (let z = -18; z <= 18; z++) pit(x, z);
    for (let x = 5; x <= L + 6; x++) for (const zs of [[13, 18], [-18, -13]]) for (let z = zs[0]; z <= zs[1]; z++) pit(x, z);
    for (let x = L + 2; x <= L + 6; x++) for (let z = -18; z <= 18; z++) pit(x, z);
    // the whole keep is walled: twelve high all round, and the dead ground between halls filled solid
    box(17, L, -12, -12, 1, 12, F); box(17, L, 12, 12, 1, 12, F); box(L, L + 1, -12, 12, 1, 12, F);
    box(36, 59, -11, -4, 1, 12, F); box(36, 59, 4, 11, 1, 12, F); box(61, L, -11, -11, 1, 12, F); box(61, L, 11, 11, 1, 12, F);
    box(0, 4, -2, 2, 1, 9, F); box(1, 3, -1, 1, 1, 9, B.AIR); for (let y = 1; y <= 10; y++) set(2, y, -1, B.LADDER); box(0, 5, -2, 2, 10, 10, B.PLANKS); set(5, 11, 0, B.TORCH);
    // 2. the outer wall and the thorn gate
    box(17, 18, -12, 12, 1, 11, F); box(17, 18, -1, 1, 1, 3, B.THORN); for (let z = -12; z <= 12; z += 2) set(17, 12, z, F);
    for (const z of [-12, 12]) { box(16, 19, z - 1, z + 1, 1, 14, F); set(17, 15, z, B.VOID); set(17, 16, z, B.TORCH); }
    // 3. the outer court: side walls, torches; his best stand here
    box(17, 34, -12, -12, 1, 9, F); box(17, 34, 12, 12, 1, 9, F); for (let x = 20; x <= 32; x += 4) { set(x, 5, -11, B.TORCH); set(x, 5, 11, B.TORCH); }
    // 4. the inner wall and the dead gate
    box(34, 35, -12, 12, 1, 11, F); box(34, 35, -1, 1, 1, 3, B.DEADGATE);
    // 5. the flooded hall: a low corridor full of water, twenty-four blocks of it
    box(36, 59, -3, 3, 0, 6, F); box(36, 59, -2, 2, 1, 4, B.WATER); for (let x = 38; x <= 58; x += 5) set(x, 5, 0, B.MOONGLOW);
    // 6. the rubble wall
    box(60, 60, -3, 3, 1, 5, F); box(60, 60, -1, 1, 1, 3, B.RUBBLE);
    // 7. the archery hall: high walls, three targets near the top, the gate stays shut until all three are hit
    box(61, 72, -10, -10, 1, 12, F); box(61, 72, 10, 10, 1, 12, F); box(61, 61, -10, 10, 1, 12, F); box(61, 61, -1, 1, 1, 3, B.AIR);
    box(72, 73, -10, 10, 1, 12, F); box(72, 73, -1, 1, 1, 3, F);
    set(66, 9, -9, B.TARGET); set(66, 9, 9, B.TARGET); set(71, 10, 0, B.TARGET); for (const [x, z] of [[64, -9], [64, 9], [69, -9], [69, 9]]) set(x, 6, z, B.TORCH);
    // 8. the stair and the throne room
    box(74, L, -10, -10, 1, 14, F); box(74, L, 10, 10, 1, 14, F); box(L, L, -10, 10, 1, 14, F);
    for (let i = 0; i < 4; i++) box(74 + i, 74 + i, -3, 3, 1, i + 1, F);
    box(78, L - 1, -9, 9, 0, 4, F); for (let x = 78; x <= L - 1; x++) set(x, 5, 0, B.CORAL_R);
    box(L - 3, L - 2, -1, 1, 5, 5, B.GOLD); box(L - 1, L - 1, -1, 1, 5, 9, B.GOLD); set(L - 2, 10, 0, B.VOID);
    for (let x = 79; x <= L - 2; x += 4) for (const z of [-8, 8]) { box(x, x, z, z, 5, 13, F); set(x, 10, z + (z < 0 ? 1 : -1), B.TORCH); }
    // a glass-fronted cell beside the throne: someone is kept here
    box(80, 84, 5, 9, 5, 9, F); box(81, 83, 6, 8, 5, 8, B.AIR); box(81, 83, 5, 5, 5, 7, B.GLASS); set(82, 8, 7, B.MOONGLOW);
    G.meshPass(99);
    C().stamped = true; C().cell = { x: X + 82, y: y0 + 5, z: Z + 7 };
    c().throne = { x: X + L - 3, y: y0 + 6, z: Z }; c().court = { x: X + 26, y: y0 + 1, z: Z }; c().stair = { x: X + 82, y: y0 + 5, z: Z };
  }
  // The Citadel's outside, dressed to be seen from far off: merlons along every wall head, ember slots, turrets with spires where the
  // cross-walls meet the sides, a gatehouse over the thorn gate, and a great tower raised on the back wall over the throne. All of it
  // stands on or above the walls; the rooms inside are untouched.
  function dress() {
    const s = site(), w = G.world; const X = s.x, Z = s.z, y0 = s.y; const set = (x, y, z, b) => w.setBlock(X + x, y0 + y, Z + z, b); const F = B.FORTSTONE;
    for (let cx = -1; cx <= Math.ceil(L / CH) + 1; cx++) w.ensureAround(Math.floor((X + cx * CH) / CH), Math.floor(Z / CH), 2, 99);
    for (let x = 17; x <= L + 1; x++) for (const z of [-12, 12]) { const top = x <= 34 ? 12 : 12; for (let y = 10; y <= 12; y++) set(x, y, z, F); if (x % 2 === 0) set(x, 13, z, F); if (x % 4 === 0 && x > 20) set(x, 8, z, B.EMBER); set(x, 1, z, B.BASALT); }
    for (let z = -12; z <= 12; z++) { set(17, 1, z, Math.abs(z) <= 1 ? B.THORN : B.BASALT); if (Math.abs(z) > 3 && z % 3 === 0) set(17, 7, z, B.EMBER); if (z % 2 === 0) set(L + 1, 13, z, F); }
    // turrets on the wall line at each cross-wall, and taller ones at the four corners
    const turret = (x, z, h, big) => { const inz = -Math.sign(z); for (let a = -1; a <= 1; a++) for (let b = 0; b <= 1; b++) { for (let y = 13; y <= h; y++) set(x + a, y, z + b * inz, F); if ((a + b) % 2 === 0) set(x + a, h + 1, z + b * inz, F); }
      for (let a = -1; a <= 1; a++) for (let b = 0; b <= 1; b++) set(x + a, h + 2, z + b * inz, B.SLATE); set(x, h + 3, z, B.SLATE); set(x, h + 4, z, B.VOID); set(x, h - 1, z, B.EMBER); if (big) set(x, h - 4, z, B.EMBER); };
    for (const z of [-12, 12]) { turret(18, z, 20, true); turret(35, z, 16); turret(60, z, 16); turret(73, z, 17); turret(L, z, 22, true); }
    // the gatehouse: stone bridged over the thorn gate, ember eyes, banners down the front
    for (let z = -3; z <= 3; z++) for (let x = 17; x <= 18; x++) { for (let y = 12; y <= 15; y++) set(x, y, z, F); if (z % 2 !== 0) set(x, 16, z, F); }
    set(17, 14, -2, B.EMBERLIGHT); set(17, 14, 2, B.EMBERLIGHT); set(17, 9, 0, B.EMBERLIGHT); for (const z of [-5, -3, 3, 5]) set(16, 8, z, B.BANNER); for (const z of [-9, 9]) set(16, 9, z, B.BANNER);
    // the great tower: the back wall raised in steps to a spire over the throne
    for (const [hw, y0s, y1s] of [[9, 13, 17], [6, 18, 23], [3, 24, 30]]) { for (let z = -hw; z <= hw; z++) for (let x = L; x <= L + 1; x++) { for (let y = y0s; y <= y1s; y++) set(x, y, z, F); if (z % 2 === 0) set(x, y1s + 1, z, F); } for (const z of [-hw + 1, hw - 1, 0]) set(L, y1s - 2, z, B.EMBER); }
    for (let z = -3; z <= 3; z++) for (let x = L - 1; x <= L + 2; x++) set(x, 31 + Math.min(3 - Math.abs(z), 2), z, B.SLATE); set(L, 34, 0, B.VOID); set(L, 35, 0, B.VOID);
    for (const z of [-6, 6]) set(L - 1, 12, z, B.BANNER);
    G.meshPass(99);
  }
  const c = C;
  // ---------------- running it ----------------
  let km = null;
  function update(dt, p) {
    if (!onEarth() || !open() || G.stats.lightReturned) return; tick += dt; if (tick < 0.5) return; tick = 0;
    const s = site(); const d = Math.hypot(s.x + 40 - p.x, s.z - p.z);
    if (!C().stamped && d < 170) stamp();
    if (C().stamped && !C().dressed && d < 170) { C().dressed = true; dress(); }
    if (!C().stamped) return;
    try { heistTick(p); } catch (e) { if (!update._w) { update._w = 1; console.warn('heist:', e.message); } }
    // the two waves of his warriors
    if (d < 120) {
      if (!C().wave1 && !Combat.forHold('cit1').length) spawnWave('cit1', C().court, [['captain', -4, -5], ['captain', 4, 5], ['shield', 0, -2], ['shield', 0, 2], ['brute', 3, -6], ['lancer', -3, 6], ['archer', -6, 8], ['hexer', 6, -8]]);
      if (!C().wave2 && !Combat.forHold('cit2').length) spawnWave('cit2', C().stair, [['captain', 0, -4], ['captain', 0, 4], ['hexer', 2, -7], ['hexer', 2, 7], ['brute', -2, 0]]);
      if (!C().wave1 && Combat.forHold('cit1').length && Combat.standingIn('cit1') === 0) { C().wave1 = true; UI.toast('The outer court is quiet. On to the dead gate.', 'good'); const st = C().stair, at = { x: st.x, y: st.y, z: st.z, h: 2, d: 7 }; Cine.play([{ say: ['Captain Ravel, on the stair', 'The outer court is down. All of it. One of them, and a handful of Kin that follow because they want to.'], at, secs: 20, mood: 'dread' }, { say: ['Captain Morn', 'Then we hold the stair. He said nobody sees the second floor.'], secs: 20 }, { say: ['Captain Ravel', 'He said that about the first.'], secs: 20 }]); } /* you hear them before you see them */
      if (!C().wave2 && Combat.forHold('cit2').length && Combat.standingIn('cit2') === 0) { C().wave2 = true; UI.toast('His captains are down. The lever is beside the throne.', 'good'); const t = C().throne, at = { x: t.x - 2, y: t.y, z: t.z, h: 2, d: 6 }; Cine.play([{ say: ['Captain Ravel', 'Go on up, then. I am done standing in front of him. I think I have been done for years.'], secs: 20, mood: 'memory' }, { say: ['The Kinmaster, from the throne', 'Let them up. I am tired of hearing about this one second hand.'], at, secs: 20, mood: 'dread' }]); }
      if (C().cell && !C().profFree && !Campaign.hasPerson('prof_cell')) { const cl = C().cell; const n = Campaign.spawnPerson('prof_cell', 'Professor Aldous Finch', 'professor', cl.x, cl.z, { body: '#e8e8e0', belly: '#c9a87a', accent: '#4a8ad0', eye: '#222222' }, ['scientist', 'professor']); n.y = cl.y; n.yaw = Math.PI; }
      if (C().wave2 && (C().masterOff || !C().jamSaid) && !km && !Campaign.hasPerson('km_final')) { const t = C().throne; km = Campaign.spawnPerson('km_final', 'The Kinmaster', 'kinmaster_final', t.x - 2, t.z, { body: '#3a1a4a', belly: '#c9b48a', accent: '#b026ff', dark: '#120818', eye: '#ff3a3a' }, ['crown', 'mask']); km.y = t.y; km.yaw = -Math.PI / 2; }
    } else if (d > 200) { Combat.clearHold('cit1'); Combat.clearHold('cit2'); }
  }
  /* v316 THE HEIST (Dude, 20 Dec: the antennas tie it all together; the last one is his own, and "it's just you"). The master mast stands on the Citadel's back tower and its dead ground
     covers the whole place, so the gauntlet is run on foot: no Kin burns the thorns, wakes the gate or breaks the rubble. A torch does for the thorns, a pick for the rubble, and the
     dead gate opens to Sump's Black Link once you have let the Rustcoats out of the cage in the outer court (or to a captain's key if Crale never caught them). He talks at you over the
     speakers the whole way up. At the throne, the lever: throw it and every mast on Earth dies, your Kin come back, and only then does he come down to fight. */
  const jamAt = () => { const s = site(); return { x: s.x + 40, z: s.z }; };
  function jammed() { if (!G || !onEarth() || !open() || !C().stamped || C().masterOff || G.stats.lightReturned) return false; const j = jamAt(), p = G.player; return Math.hypot(p.x - j.x, p.z - j.z) < 150; }
  function speak(id, line) { const c = C(); c.spk = c.spk || {}; if (c.spk[id]) return; c.spk[id] = 1; UI.sfx('zap'); UI.toast('📢 The Kinmaster, over the speakers: "' + line + '"', 'bad'); }
  function flood(hit) { const w = G.world, seen = new Set(), q = [[hit.x, hit.y, hit.z]]; let n = 0; while (q.length && n < 80) { const [x, y, z] = q.pop(), key = x + ',' + y + ',' + z; if (seen.has(key)) continue; seen.add(key); if (w.getBlock(x, y, z) !== hit.id) continue; w.setBlock(x, y, z, B.AIR); n++; for (const [a, b, c2] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) q.push([x + a, y + b, z + c2]); } G.meshPass(99); }
  function heistGate(hit) { if (!jammed()) return false; const P = G.player, c = C();
    if (hit.id === B.THORN) { if (!P.has('torch')) { UI.toast('Black thorn, thick as your arm. No Kin can come out here to burn it. Fire would do it: a torch.', 'bad'); return true; } flood(hit); UI.sfx('fuse'); UI.toast('You put the torch to the thorns. They go up like paper and fall away from the gate.', 'good'); speak('thorn', 'That gate cost more than your village. I am writing it down.'); return true; }
    if (hit.id === B.DEADGATE) { if (!c.link) { UI.toast(c.wave1 ? 'Dead iron, and no Kin to wake it. Somebody in that cage knows his locks.' : 'Dead iron, and no Kin to wake it. Not with his men at your back.', 'bad'); return true; } flood(hit); UI.sfx('break'); UI.toast(c.rustFree ? 'Sump\'s Black Link bites the lock. The dead gate shudders, wakes, and grinds open.' : 'The captain\'s key turns. The dead gate grinds open.', 'good'); speak('gate', 'Who gave you that? No. Do not tell me. I will find out and it will be worse for them.'); return true; }
    if (hit.id === B.RUBBLE) { const pick = [...P.inv.keys()].find(k => k.startsWith('pick')); if (!pick) { UI.toast('A wall of rubble, and no Kin to break it. A pick would.', 'bad'); return true; } flood(hit); UI.sfx('break'); UI.toast('You go at it with the pick until it slumps and you can climb through.', 'good'); speak('rubble', 'I had that wall put there on purpose. It was a nice wall.'); return true; }
    return false; }
  const cageAt = () => { const s = site(); return { x: s.x + 32, y: s.y + 1, z: s.z + 9 }; };
  function cageBlocks(b) { const q = cageAt(), w = G.world; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { for (let y = 0; y <= 1; y++) if (dx || dz) w.setBlock(q.x + dx, q.y + y, q.z + dz, b); w.setBlock(q.x + dx, q.y + 2, q.z + dz, b === B.AIR ? B.AIR : B.IRONWALL); } G.meshPass(99); }
  let rustN = null;
  function rustTalk() { const c = C(); if (!c.wave1) return Dialogue.show('The Rustcoats', ['Sump: Do not look at us. Look at THEM. Behind you.', 'Brindle: We will still be here. That is rather the point of a cage.']);
    if (c.rustFree) return Dialogue.show('The Rustcoats', ['Brindle: We are going out the way you came in. Slowly.', 'Sump: If you see Crale, hit him once for the cart.']);
    Dialogue.show('The Rustcoats', ['Sump: You came. Brindle said you would. I said you would have more sense.', 'Brindle: Crale burned the cart. He burned my good crowbar. He is upstairs somewhere being pleased with himself.', 'Sump: The dead gate. No Kin is going to wake it for you in here. But I built my Link to open things that are not mine.', 'Brindle: Take it. It has opened worse. Then pull his big lever, and we will call it even for the cart.'], () => { c.rustFree = true; c.link = true; if (G.stats.rust) G.stats.rust.freed = true; UI.sfx('quest'); UI.toast('Sump\'s Black Link. It will open the dead gate.', 'good'); speak('rust', 'Take them. They ate too much anyway.'); }); }
  function heistTick(p) { const c = C(), s = site(), j = jammed(), rx = p.x - s.x;
    if (j && !c.jamSaid) { c.jamSaid = true; UI.sfx('zap'); G.explain('The master mast', 'The biggest mast of all stands on the Citadel\'s back tower, and its dead ground covers everything. No Kin in here: not to fight, and not to burn, wake or break anything for you. A torch, a pick, your bow and your blade. The lever that kills it is at the throne.'); speak('in', 'Oh, it is you. On foot. How brave. How stupid. My mast does not care which.'); }
    if (!j) return;
    if (p.mount && !p.mount.borrowed) p.mount = null;
    const caught = !!(G.stats.rust && G.stats.rust.caught);
    if (caught && !c.cageUp) { c.cageUp = true; cageBlocks(B.IRONWALL); }
    if (caught && !c.rustFree && !rustN && Math.hypot(p.x - s.x - 26, p.z - s.z) < 60) { const q = cageAt(); rustN = []; for (let i = 0; i < 2; i++) { try { const n = Village.makeNpc(975 + i, 'traveller', q.x - 0.2 + i * 0.4, q.z, (i ? 'Brindle' : 'Sump') + ' of the Rustcoats', null, q.y, 'citcage', 'land', false); n.wander = false; n.tag = 'In his cage'; n.yaw = -Math.PI / 2; n.onTalk = rustTalk; Village.addLoose(n); rustN.push(n); } catch (e) {} } }
    if (c.wave1 && !c.cageOpen) { c.cageOpen = true; if (caught) { cageBlocks(B.AIR); UI.toast('The cage in the corner of the court drops its lock. Two people in rust-red coats are trying to look as if they were never in it.', 'good'); } else c.link = true; speak('court', 'Ravel! RAVEL. Why is my court quiet? ...Do not answer that.'); }
    if (rx > 37 && rx < 58 && Math.abs(p.z - s.z) < 4) speak('water', 'Mind the water. I had it put in specially. It is very cold. I checked.');
    if (rx > 62 && rx < 72) speak('range', 'Three targets. Nobody hits three. I did not hit three, and I built it.');
    if ((c.targets || []).length >= 3) speak('range2', '...Beginner\'s luck. Three times.');
    if (c.wave2) { speak('stair', 'Fine. FINE. Come up. Touch nothing. Especially not the lever.'); const t = c.throne; if (t && Math.hypot(p.x - (t.x - 3.5), p.z - (t.z - 5)) < 1.9 && Math.abs(p.y - t.y) < 3 && !Dialogue.active()) masterOff(); } }
  function masterOff() { const c = C(); if (c.masterOff) return; c.masterOff = true; G.shake = 1.4; UI.sfx('quest'); try { const w = Masts.power(); w.storm = 0; w.lava = 0; } catch (e) {} try { UI.riff && UI.riff('hit'); } catch (e) {}
    Dialogue.show('The lever', ['It is as long as your arm and it does not want to move. You put your whole weight on it.', 'Somewhere above you the biggest mast on Earth winds down like a held breath let go.', 'The static drains out of the air. On your belt, the Link goes warm. And then your Kin are out, all of them, all at once, because nothing is holding them in.'], () => { UI.toast('Every mast on Earth is dead. Your Kin are with you again.', 'good'); speak('off', 'You pulled it. You actually. Do you know how long that took to TUNE? Stay there. I am coming down.'); }); }
  function leverMesh(off) { return R.entityMesh('citlever1:' + (off ? 1 : 0), (mb) => { const K = Sky.kit(mb), I = [0.2, 0.2, 0.26], I2 = [0.32, 0.31, 0.38]; mb.box(-0.9, 0, -0.6, 0.9, 1.3, 0.6, I2); mb.box(-0.75, 1.3, -0.45, 0.75, 1.42, 0.45, I); for (let i = 0; i < 4; i++) mb.blob(-0.6 + i * 0.4 - 0.08, 1.42, 0.2, -0.6 + i * 0.4 + 0.08, 1.56, 0.36, 1, off ? [0.3, 0.9, 0.5] : [0.8, 0.3, 1], { emis: true, n: 2 }); const a = off ? 0.9 : -0.5; for (let k = 0; k < 6; k++) { const t = k / 6, x = Math.sin(a) * t * 1.6, y = 1.4 + Math.cos(a) * t * 1.6; mb.box(x - 0.07, y, -0.07, x + 0.07, y + 0.3, 0.07, [0.7, 0.7, 0.76]); } mb.blob(Math.sin(a) * 1.6 - 0.16, 1.4 + Math.cos(a) * 1.6, -0.16, Math.sin(a) * 1.6 + 0.16, 1.4 + Math.cos(a) * 1.6 + 0.32, 0.16, 1, off ? [0.3, 0.9, 0.5] : [1, 0.25, 0.2], { emis: true, n: 3 }); }); }
  function mastMesh(off) { return R.entityMesh('citmast1:' + (off ? 1 : 0), (mb) => { const K = Sky.kit(mb), I = [0.2, 0.2, 0.26], I2 = [0.32, 0.31, 0.38], H = 30; for (let i = 0; i < 10; i++) { const y0 = i * 3, r = 2.6 - i * 0.2; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.drum(sx * r, sz * r, y0, y0 + 3.02, 0.3, 0.28, I, { N: 5, course: 3 }); K.drum(0, 0, y0, y0 + 3.02, 0.6, 0.55, I2, { N: 8, course: 2 }); mb.box(-r, y0 + 1.4, -r - 0.08, r, y0 + 1.6, -r + 0.08, I2); mb.box(-r, y0 + 1.4, r - 0.08, r, y0 + 1.6, r + 0.08, I2); mb.box(-r - 0.08, y0 + 1.4, -r, -r + 0.08, y0 + 1.6, r, I2); mb.box(r - 0.08, y0 + 1.4, -r, r + 0.08, y0 + 1.6, r, I2); if (i % 2) K.drum(0, 0, y0 + 1.2, y0 + 1.8, r * 0.8, r * 0.8, off ? [0.16, 0.15, 0.18] : [0.72, 0.3, 1.0], { N: 12, course: 9, flat: true, em: !off }); } mb.box(-0.12, H, -0.12, 0.12, H + 3, 0.12, I2); K.gem(0, H + 3.3, 0, 1.0, 1.3, off ? [0.16, 0.15, 0.18] : [1, 0.25, 0.2]); }); }
  function entities() { if (!G || !onEarth() || !open() || !C().stamped) return []; const s = site(), p = G.player; if (Math.hypot(p.x - s.x - 40, p.z - s.z) > 330) return []; const c = C(), out = [{ x: s.x + L - 0.5, y: s.y + 15, z: s.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, farFog: 160, wide: 180, mesh: mastMesh(!!c.masterOff || !!G.stats.lightReturned) }];
    if (c.throne) out.push({ x: c.throne.x - 3.5, y: c.throne.y, z: c.throne.z - 5, yaw: 0, scale: 1, hover: 0, skyMul: 1.1, isStatue: true, mesh: leverMesh(!!c.masterOff) }); return out; }
  function spawnWave(id, at, plan) { for (const [kind, ox, oz] of plan) Combat.spawn(kind, at.x + ox + 0.5, at.y, at.z + oz + 0.5, id, 7); }
  // the targets in the archery hall
  function onTarget(hit) {
    if (!open() || !C().stamped) return false; const s = site(); if (Math.hypot(hit.x - s.x - 66, hit.z - s.z) > 16) return false;
    const k = hit.x + ',' + hit.y + ',' + hit.z; const hits = C().targets || (C().targets = []); if (hits.includes(k)) { UI.toast('Already hit.'); return true; }
    hits.push(k); G.world.setBlock(hit.x, hit.y, hit.z, B.FORTSTONE); UI.sfx('hit'); G.meshPass(99);
    if (hits.length >= 3) { const X = s.x, Z = s.z, y0 = s.y; for (let x = 72; x <= 73; x++) for (let z = -1; z <= 1; z++) for (let y = 1; y <= 3; y++) G.world.setBlock(X + x, y0 + y, Z + z, B.AIR); G.meshPass(99); UI.sfx('quest'); UI.toast('Three for three. Somewhere in the wall a counterweight drops, and the last gate grinds open.', 'good'); }
    else UI.toast(`Target ${hits.length} of 3.`);
    return true;
  }
  // the end of it: two Kin, one after the other
  function talk(n, say) {
    return Cine.tell('The Kinmaster', n, { 2: [{ flash: ['Isla rode before she could walk.', 'The seabed dropped in the night. The city went with it.', 'Skerry came back to the ring. Isla did not.', 'So he bent the Concord until it stopped asking.'], mood: 'memory' }] }, ['So. You put my crystal back together. Do you know how long it took me to break it?', 'Twelve holds. Twelve. Even the one in the Core. And every one of those fools I bound, free again, singing about you in their villages.', 'They will have told you about Isla, under the sea. They tell everyone. They never say what it is to trust a thing, and have it turn over in its sleep.', 'No more puzzles, no more warlords. Just me, and what I have left.'], () => {
      const t = C().throne; const lv = 92; /* his first comes out ten under this, at 82 */
      const first = KIN.species(U.combine(0x0BAD, 2), ['Void'], 0, { primary: 'Flame', shape: 'quadruped', total: 680, rarity: 4 }); first.names = ['Gravemaw', 'Gravemaw', 'Gravemaw']; first.noFuse = true; first.sigId = 'x_gravemaw'; first.colors = { body: '#2a0a10', belly: '#ff5a1f', accent: '#ff9f2a', dark: '#120408', eye: '#ffe08a' };
      const e1 = Wild.makeEntity(first, lv - 10, t.x - 5 + 0.5, t.y, t.z + 0.5, { senseR: 12, elite: true }); e1.citadelFirst = true; e1.kinmaster = false; Wild.list.push(e1);
      Battle.start(e1, false);
    });
  }
  function onBattle(e, result) {
    if (!e.citadelFirst || (result !== 'won' && result !== 'caught')) return;
    const t = C().throne; const lv = 88; /* the top of Earth's ladder: you leave for the Moon with Kin near 90 */
    setTimeout(() => Cine.tell('The Kinmaster', km || { x: t.x - 2, y: t.y, z: t.z }, { 1: [{ orbit: { x: t.x - 2, y: t.y, z: t.z, r: [5, 9], h: [1.5, -1], a: [-1.2, -0.3], ly: 9 }, secs: 5, glow: 'violet', shake: 1.2, sfx: 'hurt', title: 'A black ship tears out through the roof' }] }, ['Gravemaw... no matter. You want to end me? Earth is yours. Have it. It was always too small.', 'VEXMAW. Hold them here. I have a whole sky to take.'], () => {
      { const i = Campaign.removePerson('km_final'); km = null; }
      UI.toast('He runs for the back of the hall. Engines scream: a black ship tears out through the roof and is gone, up, toward the Moon. Vexmaw stays.', 'bad'); G.shake = 1.2;
      const sp = Campaign.kinmasterSp(); const e2 = Wild.makeEntity(sp, lv, t.x - 5 + 0.5, t.y, t.z + 0.5, { senseR: 12, elite: true }); e2.finalBoss = true; Wild.list.push(e2);
      Battle.start(e2, false);
    }), 900);
  }
  // the professor: built the Kinmaster's ships at knifepoint. Freed, he goes to Garrick's forge and finishes his own.
  const NEEDS = { iron: 14, gold: 4, diamond: 3, void: 4, ember: 6, glass: 8 };
  /* v320 (Dude: yes to Finch as the Link's inventor): he knows his own work turned inside out, and he retunes yours so that dead ground reaches a fifth less far (masts.js ring).
     v367: said by Finch where Finch is. It was said by a "Professor Finch" camped at the Lost World gate, who could be met while this one was still behind glass here, and who asked
     you to bring down a master mast that was already down by the time anybody could have let him out. He says it at Garrick's forge, in place of "still short" or of his goodbye, so it
     never holds up the Starlark; and if you flew without hearing it, at the Starwell on the Moon (hub.js). where: 'forge' or 'well'. */
  function finchLink(where) { if (G.stats.finchLink) return null; G.stats.finchLink = 1; try { UI.sfx('gift'); UI.toast('Finch retuned your Kin-Link. Dead ground reaches a fifth less far for you now.', 'good'); } catch (e) { /* no sound yet */ }
    return ['Stop. Hold your Link up. No, the back of it. ... Yes. Thought so.', 'You have been inside his rings. I can hear it in the coil. It is still ringing, poor thing.', 'I am going to tell you something the Society asked me not to. I made that. The Link. Thirty years ago, in a shed, to find out whether a person and a Kin could hear each other. They could. I wrote it all down, because I was young and thought writing things down was safe.', 'The notes went from my desk the winter the Garrows started selling Links with their ring stamped on them. I told myself that was the worst of it. A stolen patent. One learns to live with a stolen patent.', 'Those masts are my coil wound backwards. What holds on, turned inside out, cuts. He did not invent a thing. He read my handwriting and did the opposite.',
      'Give it here. ... There. I have wound yours a little tighter than his masts expect. It will hold on a fifth further in than it did. It is not much. It is what a man can do with a penknife ' + (where === 'well' ? 'and a lamp he does not understand.' : 'at somebody else\'s forge.'),
      where === 'well' ? 'He has one standing out on the dust here, and another on Halo, off the same notes. It will help you at both.' : 'He put one up on the Moon and one on Halo, off the same notes. It will help you there.']; }
  function talkProf(n, say) {
    const c = C(), P = G.player;
    if (n.id === 'prof_cell') {
      if (!G.stats.lightReturned) return say(['Behind you! Never mind me. Deal with him first, and then, please, the door.']);
      return say(['You did it. You actually did it. And he got away in the Nightwing, the ship I built him. Of course he did.', 'Aldous Finch. I made ships, once, for the observatory. He took me five years ago and I have been making them for him ever since.', 'He means to rule the Moon, and from the Moon everything above it. He will not stop there.', 'But I kept something back. A prototype, the Starlark, half finished in pieces he never knew were mine. Get me out of here and to a real forge, Garrick\'s at the Mining Camp, and I will finish it. Then you can go after him.'], () => {
        c.profFree = true; Campaign.removePerson('prof_cell'); UI.sfx('quest'); UI.toast('Professor Finch is free. He sets off for the Mining Camp.', 'good'); G.pin = null; });
    }
    if (G.stats.finchTest) { delete G.stats.finchTest; G.stats.finchLink = 0; const L = finchLink('forge'); return say(L, () => { if (!c.profFree) { Campaign.removePerson('prof_camp'); UI.toast('Test over. In the story he says this at this forge, once you have let him out of the Citadel.', 'good'); } }); } /* the designer's button: here and now, whatever the story has reached */
    if (P.has('ship')) return say(finchLink('forge') || ['The Starlark flies sweeter than anything I built for him. Bring her back in one piece.', 'He will be on the Moon. Find out what he is doing up there.']);
    const miss = Object.keys(NEEDS).filter(k => P.count(k) < NEEDS[k]);
    if (!c.profMet) { c.profMet = true; return say(['Garrick has let me have the back of his forge. Look: the Starlark. Not much yet, is she?', 'She needs a proper hull and a heart that will not melt. Here is what I need:', Object.keys(NEEDS).map(k => `${NEEDS[k]} ${ITEMS[k].name}`).join(', ') + '.', 'Bring it all at once and I will have her flying by nightfall, and a Space Suit cut to your size.']); }
    if (miss.length) { const L = finchLink('forge'), short = 'Still short: ' + miss.map(k => `${ITEMS[k].name} ${P.count(k)}/${NEEDS[k]}`).join(', ') + '.'; return say(L ? L.concat(['Now. The Starlark. ' + short]) : [short]); }
    return say(['That is all of it. Stand back.', 'There. The Starlark. And a suit, because the Moon has no air and I am not burying you.'], () => { for (const k in NEEDS) P.take(k, NEEDS[k]); P.add('ship', 1); if (!P.has('spacesuit')) P.add('spacesuit', 1); c.lark = true; UI.sfx('quest'); G.explain('The Starlark', 'Professor Finch\'s prototype, finished. Select the ship and tap it under open sky to board, hold ▲ to climb. Above the clouds, the world lets go of you and asks where to. The Kinmaster went to the Moon.'); });
  }
  function inside(p) { if (!open() || !C().stamped) return false; const s = site(); return p.x > s.x + 16 && p.x < s.x + L + 1 && Math.abs(p.z - s.z) < 13; }
  function gloom(px, pz) { if (!open() || G.stats.lightReturned) return 0; const s = site(); const d = Math.hypot(s.x + 40 - px, s.z - pz); return 1 - U.clamp((d - 100) / 160, 0, 1); }
  function mapMarks() { return open() && !G.stats.lightReturned ? [{ x: site().x + 40, z: site().z, t: '☠', name: 'The Black Citadel' }] : []; }
  return { jammed, heistGate, entities, init, site, begin, open, update, onTarget, talk, talkProf, finchLink, onBattle, inside, gloom, mapMarks, NEEDS, C };
})();
