'use strict';
// Turn-based battle in the 3D scene with a bottom-sheet UI. Capture is a placed Cast Net with a timing bar, not a thrown ball.
const Battle = (() => {
  let G = null, active = false, busy = false, wildE = null, wild = null, mine = null, ambush = false, mineE = null, turn = 0;
  let camState = null; const fx = []; let stealth = false, focusOn = false, solo = false;
  /* v301 Power Up (Dude, 20 Dec): a gauge that fills one notch for every fight won. At twenty it is full, and in a fight the Power Up button lights. Press it and you
     lift the Link to the light: a column of gold comes down, your Kin is wrapped in a golden aura with lightning crawling over it, everything it does is a fifth
     stronger, the first blow against it does nothing, and every hit it lands comes with a guitar riff. It lasts that fight, and the gauge is emptied. */
  /* (Dude, 20 Dec) and it is part of the story a little: the Kinmaster forces power into his Kin; yours earns it. Once the Starwell on the Moon is lit, the doctor tunes
     your Link to it, and from then on the gauge fills in ten wins instead of twenty. */
  const surgeFull = () => (G && G.stats && G.stats.hub && G.stats.hub.lit) ? 10 : 20; let SURGE_N = 20; let surgeK = null, surgeShield = false, auraT = 0;
  /* (Dude, 20 Dec) you do not start with it: the first time you win a real game of Strata, the table fits a Surge Cell to your Link. So it pulls you to the card table, and the card table pulls you to catch more Kin */
  const surgeHas = () => !!(G && G.stats && (G.stats.surgeOwned || ((G.stats.linkdown || {}).won > 0)));
  const surgeN = () => { SURGE_N = surgeFull(); return (G && G.stats && G.stats.surgeN) || 0; }, surged = (k) => !!(k && surgeK === k);
  const el = {};
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  function q(id) { return document.getElementById(id); }
  function init(game) {
    G = game;
    el.root = q('battle'); el.wild = q('b-wild'); el.mine = q('b-mine'); el.log = q('b-log'); el.actions = q('b-actions'); el.snare = q('b-snare');
    el.snareGo = q('snare-go'); el.zone = el.snare.querySelector('.snare-zone'); el.marker = el.snare.querySelector('.snare-marker');
    el.net = q('snare-net'); netWire();
    // changed your mind (or pressed Net by accident): the net goes back in the bag and the fight carries on
    const cancel = q('snare-cancel'); const stop = (e) => { e.stopPropagation(); e.preventDefault(); cancelSnare(); };
    cancel.addEventListener('click', stop); cancel.addEventListener('touchstart', stop, { passive: false });
  }
  function buffs() { return { guard: false, focus: false, coil: false, dash: false, ail: null }; }
  function start(e, isAmbush, opts = {}) { if (typeof Masts !== 'undefined' && Masts.dead()) { if (!(performance.now() < (start._mt || 0))) { start._mt = performance.now() + 5000; UI.toast('Static. The Link will not open here: the mast is jamming it. Find the switch.', 'bad'); } return; } if (typeof Veil !== 'undefined') Veil.breakOff();
    if (e && e.isBoss && typeof First !== 'undefined' && First.gate && First.gate(e)) return; /* Keychain does not get up for one Kin */
    if (active) return;
    if (e && (e.thief || e.raider) && G.stats && !G.stats.truceTold && typeof G.explain === 'function') { G.stats.truceTold = true; G._afterBattle = () => G.explain('The Hearth Truce', "After the tyrants used Kin to flatten whole towns, every village swore no Kin would ever fight for real inside its walls again. Grudges, bets and who's the best Link in town all get settled on the Strata table instead, where only the echo on the cartridge can break. There's one exception, and everyone agrees on it: a Kin may fight in town to protect it. A thief in the flour store, raiders at the wall, a guard on the gate. That's a noble cause, and nobody will say a word."); }
    surgeK = null; surgeShield = false; auraT = 0;
    stunUsed = false; stunned = false; glowArm = !!(e && e.firstRival) || Math.random() < 0.1; lastMine = null; lull = 1; lullN = 0; sigAt.m = sigAt.w = -9; if (stunTimer) { clearInterval(stunTimer); stunTimer = null; }
    const party = G.healthyKin(); solo = false;
    /* sneaking up with every Kin knocked out: you're still allowed to try the link yourself. Nothing stands between you, so if it fails it bolts */
    /* and with no Kin at all (the very start, before you have chosen one): the same. You do not need a Kin to throw a net. The fight screen wants somebody on your side, so a stand-in that is never seen, never fights and is never kept takes the place */
    if (!party.length && opts.stealth) { solo = true; let st = G.activeKin() || G.kin[0]; if (!st) { st = KIN.create(e.kin.sp, 1); st.ghost = true; } party.push(st); }
    if (!party.length) { G.toast('All your Kin are down. Revive them at the Voodoo Hut or with a tonic.'); e.alert = 0; e.wait = 4; if (!e.chase) e.cool = 6; return; }
    if (e.chase) { Wild.disengage(e, 0); e.alert = 1; }
    if (e.dazed > 0) { e.dazed = 0; e.hover = e.model.hover; e.jawOpen = 0; }
    e.stunT = 0; e.flee = 0;
    active = true; busy = true; wildE = e; wild = e.kin; ambush = isAmbush; turn = 0; CDS = new WeakMap();
    if (e.woodKin) wild.hp = 1; /* a creature of the dark wood does not fight: one touch and it staggers, and then it is the net or nothing */
    wild.buffs = buffs(); wild.hp = Math.min(wild.hp, KIN.stats(wild).hp); if (G.seenDex) G.seenDex(wild.sp, "seen");
    mine = G.activeKin() || party[0]; mine.buffs = buffs(); if (el.mine) el.mine.style.visibility = mine.ghost ? 'hidden' : '';
    focusOn = typeof Npcs !== 'undefined' && Npcs.active('focus') && Npcs.useCharge('focus');
    G.onBattleStart(e);
    // own Kin stands between the player and the wild
    placeMine();
    el.root.classList.remove('hidden');
    el.snare.classList.add('hidden');
    el.log.innerHTML = '';
    refresh();
    const n = KIN.name(wild);
    log(e && e.duel && e.owner ? `${e.owner} sends out ${n}.` : isAmbush ? `You caught ${n} off guard!` : `${n} noticed you!`, isAmbush ? 'good' : 'bad'); /* v362: a challenger's Kin has not "noticed you": its person sent it out */
    if (wild.sp.mythic) log('The Heart stirs. This is the Mythic of the Core.', 'bad');
    if (wildE.isBoss) log(wildE.persona ? `${n}: "${wildE.persona.fight}"` : `${n} blocks the square.`, 'bad');
    if (wildE.hunter) log(`${n}. Lv ${KIN.lv(wild)}. Nothing has ever held it: drive it off.`, 'bad');
    if (wildE.isLegend) log(`${n}, the legend of this world. Lv ${KIN.lv(wild)}.`, 'bad');
    if (wildE.isApex) log(`${n}. Lv ${KIN.lv(wild)}. Run, or be very, very sure.`, 'bad');
    if (wildE.keepBoss) log(`${n}, the warlord of this hold. Lv ${KIN.lv(wild)}.`, 'bad');
    if (wildE.finalBoss) log(`${n}, left behind to hold you. Lv ${KIN.lv(wild)}. Beat it, or cage a legend.`, 'bad');
    camState = null;
    stealth = !!opts.stealth;
    if (stealth) { el.log.innerHTML = ''; log(solo ? (mine.ghost ? `${n} has not seen you. You have no Kin of your own yet, so this is down to you: one try, and if it fails it runs.` : `${n} has not seen you. Your Kin are all knocked out, so this is down to you: one try, and if it fails it runs.`) : `${n} has not seen you. Link it before it does.`, 'good'); renderActions(); busy = false; beginSnare(); return; }
    renderActions();
    busy = false;
  }
  /* the floor to stand on at about this height: the block under your feet, with two of air over it. Works under a roof, in a cave or a cellar, where looking down from the sky would find the ceiling instead */
  const TREEY = new Set([B.LEAVES, B.BERRYLEAF, B.NEEDLES, B.FROND, B.LOG, B.BIRCHLOG, B.PALMLOG, B.JLOG].filter(v => v != null)); /* never stand someone on a tree: they walk off the crown and fall */
  /* a place a person can safely stand: feet and head in open air (not water, not lava), something solid and not a tree under them, no lava or cactus beside them,
     and a clear walk to it from where they are, so a fight never drops you through a mine wall, off a sky island, into the core's lava or onto a tree */
  const HAZ = new Set([B.LAVA, B.CACTUS, B.FIREPIT].filter(v => v != null));
  function standable(x, y, z) { const w = G.world, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); const f = w.getBlock(X, Y, Z), h = w.getBlock(X, Y + 1, Z), u = w.getBlock(X, Y - 1, Z);
    if (isSolid(f) || isSolid(h) || f === B.WATER || HAZ.has(f) || HAZ.has(h) || HAZ.has(u) || TREEY.has(f) || TREEY.has(h)) return false; if (!isSolid(u) || TREEY.has(u)) return false;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (HAZ.has(w.getBlock(X + a, Y, Z + b)) || HAZ.has(w.getBlock(X + a, Y - 1, Z + b))) return false; return true; }
  function clearWalk(x0, y0, z0, x1, y1, z1) { const w = G.world, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3); for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; if (isSolid(w.getBlock(Math.floor(x), Math.floor(y + 1.2), Math.floor(z)))) return false; } return true; }
  function nearestStand(x, y, z) { for (let dy = 0; dy < 48; dy++) if (standable(x, Math.floor(y) - dy, z)) return { x, y: Math.floor(y) - dy, z }; /* left in the air: straight down to the ground under you */
    for (let r = 0; r <= 6; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; for (const dy of [0, 1, -1, 2, -2, -3, 3, -4]) { const X = Math.floor(x) + dx + 0.5, Y = Math.floor(y) + dy, Z = Math.floor(z) + dz + 0.5; if (standable(X, Y, Z)) return { x: X, y: Y, z: Z }; } } return null; }
  function floorAt(x, z, y0) { const w = G.world, X = Math.floor(x), Z = Math.floor(z), Y = Math.floor(y0); for (const y of [Y, Y + 1, Y - 1, Y + 2, Y - 2, Y - 3]) { const a = w.getBlock(X, y, Z), b = w.getBlock(X, y + 1, Z), c = w.getBlock(X, y - 1, Z); if (!isSolid(a) && a !== B.WATER && !isSolid(b) && isSolid(c) && !TREEY.has(c) && !TREEY.has(a) && !TREEY.has(b)) return y - 1; } return null; }
  /* the Lost World's leaves are not blocks: the plants and crowns there are drawn whole from each tree's place, so nothing that reads blocks can tell a frond is in the way.
     This says whether a point is inside the leaves of one, near enough: the paddles of a banana plant, the crown of a tree fern, the canopy of a great tree (the same sizes the mesher draws) */
  const jtCache = new Map();
  function jtree(x, z) { const key = (x & 65535) * 65536 + (z & 65535); let t = jtCache.get(key); if (t !== undefined) return t; const w = G.world, info = w.colInfo(U.mod(x, WORLD_W), U.mod(z, WORLD_W)); t = null; if (info.lost) { const tr = w.treeAt(x, z, info); if (tr && tr.type === 'jungle') t = { s: tr.size, H: tr.height, gy: info.h + 1 }; } if (jtCache.size > 30000) jtCache.clear(); jtCache.set(key, t); return t; }
  function inFronds(x, y, z, m = 0) { const w = G.world; const L = w.lost; if (!L || G.worldId !== 'earth') return false; const X = Math.floor(x), Z = Math.floor(z); { const ddx = ((x - L.x) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2, ddz = ((z - L.z) % WORLD_W + WORLD_W * 1.5) % WORLD_W - WORLD_W / 2; if (ddx * ddx + ddz * ddz > (L.inner + 2) * (L.inner + 2)) return false; } /* only ever asked inside the valley */
    for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) { const t = jtree(X + a, Z + b); if (!t) continue; const d = Math.hypot(X + a + 0.5 - x, Z + b + 0.5 - z);
      if (t.s === 'banana') { if (d < 2.7 + m && y > t.gy + t.H * 0.5 - 2.6 - m && y < t.gy + t.H * 0.5 + 3 + m) return true; }
      else if (t.s === 'fern') { if (d < 4.6 + m && y > t.gy + t.H - 3 - m && y < t.gy + t.H + 2.2 + m) return true; }
      else { const R = t.s === 'giant' ? 10 : t.s === 'big' ? 7.4 : 5; if (d < R + m && y > t.gy + t.H * 0.74 - 1.5 - m) return true; } }
    return false; }
  /* v330 (Dude, on two fight screenshots: "you've got a tree in between them both. On both fights"). The trees are drawn as their own shapes now, a fat trunk and a crown, wider than the one column of blocks they stand on,
     so asking the blocks alone let a trunk stand right between the lens and the fighters. Every tree near a sight line is asked for by its real girth and crown. */
  const atCache = new Map(); function anyTree(x, z) { const key = (x & 65535) * 65536 + (z & 65535); let t = atCache.get(key); if (t !== undefined) return t; t = null; try { const w = G.world, info = w.colInfo(U.mod(x, WORLD_W), U.mod(z, WORLD_W)), tr = w.treeAt(x, z, info); if (tr) t = { H: tr.height || 6, gy: info.h + 1 }; } catch (e) {} if (atCache.size > 30000) atCache.clear(); atCache.set(key, t); return t; }
  function inTree(x, y, z) { const X = Math.floor(x), Z = Math.floor(z); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const t = anyTree(X + a, Z + b); if (!t || y > t.gy + t.H + 2.5 || y < t.gy - 1) continue; const d = Math.hypot(X + a + 0.5 - x, Z + b + 0.5 - z); if (d < 1.15 || (d < 3.2 && y > t.gy + t.H * 0.5)) return true; } return false; }
  /* is the way from one point to another open: no block of any kind in it, leaves included */
  function sight(x0, y0, z0, x1, y1, z1) { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz), n = Math.ceil(L / 0.45); for (let i = 1; i < n; i++) { const u = i / n, b = G.world.getBlock(Math.floor(x0 + dx * u), Math.floor(y0 + dy * u), Math.floor(z0 + dz * u)); if (b !== B.AIR && b !== B.WATER && (isSolid(b) || isLeaf(b) || b === B.LOG)) return false; if (i % 2 === 0 && (inFronds(x0 + dx * u, y0 + dy * u, z0 + dz * u) || inTree(x0 + dx * u, y0 + dy * u, z0 + dz * u))) return false; } return true; } /* flowers and grass tufts are not in the way */
  let camPick = null, preSpot = null;
  /* where the lens goes for a given pair, side and height, and whether it sees both of them whole from there */
  function camAt(mx, my, mz, mh, wh, sg, lift) { const dx = wildE.x - mx, dz = wildE.z - mz, d = Math.hypot(dx, dz) || 1, bx = -dx / d, bz = -dz / d, sx = -bz, sz = bx, big = Math.max(mh, wh), back = 2.1 + big * 0.65 + d * 0.18, out = 2.5 + big * 0.42 + d * 0.1, up = Math.max(1.5, mh * 0.8) + 0.9 + big * 0.3; return [mx + bx * back + sx * out * sg, my + up * lift, mz + bz * back + sz * out * sg]; }
  function camSees(c, mx, my, mz, mh, wh) { const w = G.world; if (isSolid(w.getBlock(Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2])))) return false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 0; d++) if (isLeaf(w.getBlock(Math.floor(c[0]) + a, Math.floor(c[1]) + d, Math.floor(c[2]) + b))) return false; /* never in or against a bush or a crown: the whole view went green */ if (inFronds(c[0], c[1], c[2], 1)) return false; if (w.groundY(Math.floor(c[0]), Math.floor(c[2]), Math.floor(c[1])) > my + 1.2) return false; /* not perched over a roof or a bank that stands higher than the fighters: the near edge of it would hide them */
    /* v330 and the ground between the two of them is open too: no trunk standing in the middle of the fight, and none between the lens and the space they fight across */
    { const ax = mx, az = mz, bx = wildE.x, bz = wildE.z, L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / 0.7)); for (let i = 0; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, X = Math.floor(x), Z = Math.floor(z); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { if (anyTree(X + a, Z + b) && Math.hypot(X + a + 0.5 - x, Z + b + 0.5 - z) < 2.6) return false; } }
      if (!sight(c[0], c[1], c[2], (ax + bx) / 2, (my + wildE.y) / 2 + 0.6, (az + bz) / 2)) return false; }
    return sight(c[0], c[1], c[2], mx, my + 0.35, mz) && sight(c[0], c[1], c[2], mx, my + mh * 0.9, mz) && sight(c[0], c[1], c[2], wildE.x, wildE.y + wh * 0.25, wildE.z) && sight(c[0], c[1], c[2], wildE.x, wildE.y + wh * 0.9, wildE.z); }
  function placeMine() {
    const m = KIN.model(mine.sp, mine.stage);
    const p = G.player;
    const dx = wildE.x - p.x, dz = wildE.z - p.z, d = Math.hypot(dx, dz) || 1;
    /* your Kin squares up a set distance from the other one, on open ground, wherever the two of you happened to be: far enough apart that both are seen whole. Of the places tried round it, the one nearest you with clear ground and a clear line wins */
    const wm = wildE.model, S = U.clamp(3.2 + 0.9 * ((m.height || 1) + (wm.height || 1) * (wildE.scale || 1)), 4.5, 10), a0 = Math.atan2(-dx, -dz); let px = wildE.x - dx / d * S, pz = wildE.z - dz / d * S, found = false; const spots = [];
    for (const da of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.0, -2.0, 3.14]) { const x = wildE.x + Math.sin(a0 + da) * S, z = wildE.z + Math.cos(a0 + da) * S, g0 = floorAt(x, z, wildE.y); if (g0 == null) continue; const b1 = G.world.getBlock(Math.floor(x), g0 + 1, Math.floor(z)), b2 = G.world.getBlock(Math.floor(x), g0 + 2, Math.floor(z)); if (b1 !== B.AIR || b2 !== B.AIR) continue; if (!sight(x, g0 + 1.6, z, wildE.x, wildE.y + 0.8, wildE.z)) continue; spots.push([x, g0 + 1, z]); }
    { const mh0 = (m.height || 1), wh0 = (wm.height || 1) * (wildE.scale || 1); camPick = null; /* the spot and the view are chosen together: the first place to stand from which a low lens sees both fighters whole. Only if no place has that does the lens climb */
      for (const lifts of [[1, 1.35, 0.7, 0.45], [1.8, 2.4]]) { for (const sp of spots) { for (const lift of lifts) { for (const sg of [1, -1]) { if (camSees(camAt(sp[0], sp[1], sp[2], mh0, wh0, sg, lift), sp[0], sp[1], sp[2], mh0, wh0)) { camPick = { w: wildE, sg, lift, fixed: true }; px = sp[0]; pz = sp[2]; found = true; break; } } if (camPick) break; } if (camPick) break; } if (camPick) break; }
      if (!camPick || camPick.lift > 1.4) { /* nowhere round it gives a clean low view (a crowded square, thick wood): the two of them move to the nearest open patch and face off there */
        const w = G.world, flat = (x, z, g) => { const h = floorAt(x, z, g + 1); if (h == null || Math.abs(h - g) > 1) return false; for (let y = h + 1; y <= h + 3; y++) { const b = w.getBlock(Math.floor(x), y, Math.floor(z)); if (b !== B.AIR && (isSolid(b) || isLeaf(b) || b === B.LOG)) return false; } return true; };
        let done = false; for (const r of [0, 3, 6, 9, 12, 15]) { if (done) break; for (let k = 0; k < (r ? 8 : 1); k++) { const a = k / 8 * 6.283 + r * 0.2, cx0 = wildE.x + Math.sin(a) * r, cz0 = wildE.z + Math.cos(a) * r, g = floorAt(cx0, cz0, wildE.y); if (g == null) continue; let ok = flat(cx0, cz0, g); for (let q = 0; q < 10 && ok; q++) ok = flat(cx0 + Math.sin(q * 0.6283) * (S * 0.5 + 1), cz0 + Math.cos(q * 0.6283) * (S * 0.5 + 1), g); if (!ok) continue;
            for (const ua of [a0, a0 + 1.57, a0 + 0.78, a0 - 0.78]) { const ux = Math.sin(ua), uz = Math.cos(ua), wx = cx0 - ux * S * 0.5, wz = cz0 - uz * S * 0.5, mx = cx0 + ux * S * 0.5, mz = cz0 + uz * S * 0.5, ox = wildE.x, oy = wildE.y, oz = wildE.z; wildE.x = wx; wildE.z = wz; wildE.y = g + 1; let hit = null; for (const lift of [1, 1.35]) { for (const sg of [1, -1]) if (camSees(camAt(mx, g + 1, mz, mh0, wh0, sg, lift), mx, g + 1, mz, mh0, wh0)) { hit = { sg, lift }; break; } if (hit) break; }
              if (hit) { camPick = { w: wildE, sg: hit.sg, lift: hit.lift, fixed: true }; px = mx; pz = mz; found = true; done = true; if (wildE.home) { wildE.home.x = wx; wildE.home.z = wz; } break; } wildE.x = ox; wildE.y = oy; wildE.z = oz; }
            if (done) break; } } }
      if (!camPick && spots.length) { px = spots[0][0]; pz = spots[0][2]; found = true; } }
    const gyF = floorAt(px, pz, wildE.y), gy = gyF != null ? gyF : G.world.groundY(Math.floor(px), Math.floor(pz), Math.floor(Math.max(wildE.y, p.y)) + 3);
    mineE = { x: px, y: Math.max(gy + 1, wildE.y - 2), z: pz, yaw: Math.atan2(wildE.x - px, wildE.z - pz), model: m, scale: 1, hover: m.hover, mesh: R.entityMesh(KIN.meshKey(mine.sp, mine.stage) + KIN.wearKey(mine.wear), (mb) => KIN.buildMesh(mb, KIN.dress(m, mine.wear))), skyMul: wildE.skyMul }; if (mine.ghost) mineE.scale = 0.0001; /* nobody is standing there */
    wildE.yaw = Math.atan2(px - wildE.x, pz - wildE.z);
  }
  function elemBadges(k) {
    return KIN.dominant(k.sp.elem, 2).map(e => `<span class="badge" style="background:${ELEM_COLOR[e]}">${e}</span>`).join('');
  }
  function fillCard(card, k, showXp) {
    const st = KIN.stats(k);
    const rar = KIN.RARITY[k.sp.rarity || 0];
    { // a small portrait on the card, redrawn only when the Kin on it changes
      let cv = card.querySelector('canvas.bpic'); if (!cv) { cv = document.createElement('canvas'); cv.className = 'bpic'; cv.width = cv.height = 56; card.insertBefore(cv, card.firstChild); }
      const gn = k === wild && wildE && wildE.glb && wildE.glb.name, key = gn ? 'glb:' + gn : (k.id || k.sp.seed) + ':' + k.stage; /* a tyrant in his own body gets his own face on the card */
      if (cv.dataset.k !== key) { let ok = false; if (gn && typeof GLB !== 'undefined') try { ok = GLB.portrait(cv, gn, 56); } catch (e) {} if (ok || !gn) cv.dataset.k = key; if (!ok) try { KIN.portrait(cv, k.sp, k.stage, 56); } catch (e) {} }
    }
    card.querySelector('.nm').innerHTML = KIN.name(k) + (k.sp.mythic ? ' ✦' : '') + ((k.sp.rarity || 0) > 0 ? ` <span class="rar r${k.sp.rarity}">${rar.name}</span>` : '');
    card.querySelector('.lv').textContent = 'Lv ' + KIN.lv(k); /* v354: the shown level, as everywhere else. The card alone was printing the inner 1-200 strength, so a fight read 'Lv 134' on the card and 'Lv 39' in the line under it */
    const f = card.querySelector('.hpfill'); const frac = Math.max(0, k.hp / st.hp);
    f.style.width = (frac * 100) + '%'; f.style.background = frac > 0.5 ? '#5ad66a' : frac > 0.22 ? '#f0c040' : '#f05040';
    card.querySelector('.elems').innerHTML = elemBadges(k) + `<span class="hpnum">${Math.max(0, Math.round(k.hp))}/${st.hp}</span>`;
    if (showXp) { const xf = card.querySelector('.xpfill'); if (xf) xf.style.width = (100 * KIN.xpProgress(k).t) + '%'; }
  }
  // ---- lasting hurts: some moves leave something behind that goes on working after the blow. Burn, frostbite, poison and curse take a share of
  // health at the end of every turn; shock sometimes costs a turn. One at a time, and it wears off.
  const AIL = { burn: { name: 'Burn', word: 'is burning', pct: 0.09, turns: 3, col: [1, 0.5, 0.15], tag: '#ff7a2a' }, frost: { name: 'Frostbite', word: 'is frostbitten', pct: 0.08, turns: 3, col: [0.7, 0.95, 1], tag: '#7fd8f5' },
    poison: { name: 'Poison', word: 'is poisoned', pct: 0.05, grow: 0.03, turns: 4, col: [0.6, 0.85, 0.2], tag: '#8fc93a' }, shock: { name: 'Shock', word: 'is jolted', pct: 0, skip: 0.3, turns: 3, col: [1, 0.9, 0.3], tag: '#e8c800' }, curse: { name: 'Curse', word: 'is cursed', pct: 0.08, turns: 3, col: [0.65, 0.35, 1], tag: '#a65cff' } };
  function ailFx(e, a) { if (!e || !e.model) return; const C = ctr(e, 0.3), h = (e.model.height || 1) * (e.scale || 1); for (let i = 0; i < 12; i++) { const o = [rnd(0.5), 0, rnd(0.5)]; Pt(i * 0.03, 0.6, i % 3 ? a.col : WHITE, a === AIL.frost ? 'cube' : a === AIL.shock ? 'shard' : 'ball', (u) => [C[0] + o[0] + Math.sin(u * 8 + i) * 0.1, C[1] + u * h * 1.1, C[2] + o[2], 0.14 * (1 - u), u * 5]); } }
  async function ailTick() { for (const [k, e, isMine] of [[wild, wildE, false], [mine, mineE, true]]) { const st = k && k.buffs && k.buffs.ail; if (!st || k.hp <= 0) continue; const a = AIL[st.type];
      if (a.pct) { const d = Math.max(1, Math.round(KIN.stats(k).hp * (a.pct + (a.grow || 0) * st.n))); k.hp = Math.max(0, k.hp - d); ailFx(e, a); if (e) e.hitT = 0.2; log(`${KIN.name(k)} ${a.word}: ${d} damage.`, isMine ? 'bad' : 'good'); G.sfx('hit'); refresh(); await sleep(550); }
      st.n++; if (--st.turns <= 0) { k.buffs.ail = null; log(`${KIN.name(k)} shakes off the ${a.name.toLowerCase()}.`); refresh(); await sleep(300); } } }
  function ailTag(card, k) { const old = card.querySelector('.ailtag'); if (old) old.remove(); const st = k && k.buffs && k.buffs.ail; if (!st) return; const a = AIL[st.type]; const t = document.createElement('span'); t.className = 'ailtag'; t.textContent = a.name; t.style.background = a.tag; card.style.position = card.style.position || 'relative'; card.appendChild(t); }
  function refresh() { fillCard(el.wild, wild, false); fillCard(el.mine, mine, true); ailTag(el.wild, wild); ailTag(el.mine, mine); }
  function log(msg, cls) {
    const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; el.log.appendChild(d);
    while (el.log.children.length > 4) el.log.removeChild(el.log.firstChild);
    el.log.scrollTop = el.log.scrollHeight;
  }
  // which net this Kin takes: the high flyers only a Flight Net thrown from the air, the water Kin none at all (that is the rod's job)
  function snareRule(E = wildE, K = wild) { /* v150: asked of any Kin, not only the one in the fight, so the world can know before a fight starts whether a Link is even possible */
    const p = G.player;
    if (K && K.sp && K.sp.dino) return { list: [], why: 'It was never woven. Nothing unwoven goes on a cartridge' }; /* v113: no dinosaur can be linked, ever */
    if (E && E.rust) return { list: [], why: 'It is torn on to a Black Link cartridge. Yours cannot take it' };
    if (E && E.duel) return { list: [], why: 'It is somebody\'s partner. You do not link another person\'s Kin' };
    if (E && E.hunter) return { list: [], why: 'Nothing has ever held the Duneshrike. Drive it off' }; /* v354: the one that hunts the worm's road. There is one of it and it is nobody's */
    if (E && E.isBoss) return { list: [], why: 'A tyrant cannot be linked. Beat him and he runs' };
    if (E && E.finalBoss) return { list: [], why: 'Not this one. This one you end' }; if (E && E.kmLast) return { list: [], why: 'Not this one. It is his to keep' }; if (E && E.pit) return { list: [], why: 'No linking in the Pit. Its beasts belong to the Pit' }; // the last fight only; the Kinmaster's own Kin and his warlords' can be caught
    if (E && E.aquatic && !E.isApex) return { list: [], why: 'Water Kin slip any cage. Fish them with a rod.' };
    if (E && E.high) { const air = p.gliding || p.mountMode === 'air'; if (!air) return { list: [], why: 'Only from the air' }; return { list: p.has('snare_sky') ? ['snare_sky'] : [], why: 'Needs a Sky Cartridge' }; }
    return { list: ['snare2', 'snare'].filter(s => p.has(s)), why: 'No cartridges' };
  }
  function cantLink(e) { if (!e || !e.kin) return ''; const r = snareRule(e, e.kin); return r.list.length || r.why === 'No cartridges' ? '' : r.why; }
  function renderActions() {
    fxArtFor(mine); fxArtFor(wild);
    const mv = KIN.moves(mine);
    const rule = snareRule(); const snares = rule.list;
    const bagFull = false; // a full party sends new catches to storage
    let html = '';
    mv.forEach((m, i) => {
      const eff = m.kind === 'util' ? null : KIN.effectiveness(m.elem, wild);
      const tag = eff == null ? '' : eff > 1.25 ? '<i class="eff good">strong</i>' : eff < 0.8 ? '<i class="eff bad">weak</i>' : '';
      const col = m.kind === 'util' ? '#8899aa' : ELEM_COLOR[m.elem];
      const rest = m.sig ? sigWait('m') : cdWait(mine, m, false), restWord = m.sig ? 'Gathering' : 'Resting'; /* the turn counter moves on before the next choice, so this is how many more turns */
      html += `<button class="act move ${m.sig ? 'sig' : m.tech ? 'tech' : ''}" data-i="${i}" style="--c:${col}" ${rest ? 'disabled' : ''}><b>${m.name}${m.sig ? ' ★' : m.tech ? ' ✦' : ''}</b><small>${rest ? restWord + ': ' + rest + (rest === 1 ? ' more turn' : ' more turns') : m.kind === 'util' ? m.desc : m.kind + ' · ' + m.power + (m.desc ? ' · ' + m.desc : '')}</small>${rest ? '' : tag}</button>`;
    });
    if (surgeHas()) { const n = surgeN(), on = surged(mine), full = n >= SURGE_N; html += `<button class="act surge${full && !on ? ' ready' : ''}${on ? ' on' : ''}" data-a="surge" style="--c:#ffcc33" ${full && !on && !surgeK ? '' : 'disabled'}><b>${on ? 'Powered up' : 'Power Up'}</b><small>${on ? 'gold for the rest of this fight' : full ? (surgeK ? 'already used this fight' : 'gauge full · lift it to the light') : n + ' / ' + SURGE_N + ' wins'}</small><i class="surgebar"><i style="width:${Math.min(100, n / SURGE_N * 100)}%"></i></i></button>`; }
    const snareLabel = snares.length ? `${ITEMS[snares[0]].name} ×${G.player.count(snares[0])}` : rule.why;
    html += `<button class="act snare" data-a="snare" ${(!snares.length || bagFull) ? 'disabled' : ''}><b>Link</b><small>${bagFull ? 'Bag full (20). Fuse first.' : snareLabel}</small></button>`;
    const th = G.player.count('tonic_heal');
    html += `<button class="act" data-a="tonic" ${th ? '' : 'disabled'}><b>Tonic</b><small>${th ? 'Heal Tonic ×' + th + ' · costs the turn' : 'no Heal Tonic'}</small></button>`;
    { const dr = draughtOf(), boss = bossKin(), full = lullN >= 2; html += `<button class="act" data-a="draught" ${dr && !boss && !full ? '' : 'disabled'}><b>Draught</b><small>${boss ? 'it will not take one' : full ? 'it has had two' : dr ? ITEMS[dr].name + ' ×' + G.player.count(dr) + ' · easier to link' : 'none · craft under Tonics'}</small></button>`; }
    html += `<button class="act" data-a="swap"><b>Swap</b><small>${G.healthyKin().length - 1} ready</small></button>`;
    html += `<button class="act" data-a="run"><b>Run</b><small>leave</small></button>`;
    el.actions.innerHTML = html;
    el.actions.querySelectorAll('button').forEach(b => b.addEventListener('click', onAction));
  }
  function onAction(ev) {
    if (busy || !active) return;
    const b = ev.currentTarget;
    if (b.dataset.i != null) { const mvv = KIN.moves(mine)[+b.dataset.i]; if (mvv.sig) { if (sigWait('m')) return; sigAt.m = turn + 1; } else if (cdWait(mine, mvv, false)) return; doTurn({ type: 'move', move: mvv }); }
    else if (b.dataset.a === 'surge') powerUp();
    else if (b.dataset.a === 'snare') beginSnare();
    else if (b.dataset.a === 'tonic') doTurn({ type: 'tonic' });
    else if (b.dataset.a === 'draught') doTurn({ type: 'draught' });
    else if (b.dataset.a === 'swap') showSwap();
    else if (b.dataset.a === 'run') doTurn({ type: 'run' });
  }
  function airStats(k) { const s = KIN.stats(k), aw = KIN.awayOf(k); if (aw.spd >= 1) return s; return Object.assign({}, s, { spd: Math.max(1, Math.round(s.spd * aw.spd)), agi: Math.max(1, Math.round(s.agi * (0.5 + aw.spd / 2))) }); }
  function dodgeChance(att, def) { const sa = airStats(att), sd = airStats(def); let agi = sd.agi * (def.buffs.coil ? 1.4 : 1) * (surged(def) ? 1.2 : 1); const base = U.clamp(0.04 + (agi - sa.agi) / (agi + sa.agi) * 0.3, 0.02, 0.4); if (def.sp && def.sp.veil) return Math.max(base, (typeof R !== 'undefined' && R.nightOf && R.nightOf() > 0.5) ? 0.5 : 0.33); /* v187: Veilwisp is hit about two times in three, one in two at night */ return base; }
  function damage(att, def, move) {
    const sa = airStats(att), sd = airStats(def);
    const A = (move.kind === 'phys' ? sa.atk : sa.pow) * (att.buffs.focus ? 1.25 : 1);
    const D = move.kind === 'phys' ? sd.def : (sd.pow + sd.def) / 2; /* a guard stat now: a Guardian shrugs off blows, a Striker feels every one */
    const eff = KIN.effectiveness(move.elem, def);
    const quick = U.clamp((sa.spd - sd.spd) / (sa.spd + sd.spd), -0.25, 0.25); /* the quicker Kin lands its blows better: speed was worth almost nothing before, and the fast elements lost four fights in five */
    let dmg = A * (move.power / 100) * 0.8 * (1 + quick * 0.7) * (A / (A + 0.5 * D)) * eff * (0.85 + Math.random() * 0.15); /* blows a little lighter: fights were over in three turns, before a burn or a poison could matter */
    if (att === mine && focusOn) dmg *= 1.25; // the Amulet of Focus
    if (surged(att)) dmg *= 1.2; if (surged(def)) dmg /= 1.2; /* Power Up: a fifth harder, a fifth tougher */
    const crit = Math.random() < (move.crit ? 0.3 : 0.06); if (crit) dmg *= 1.6;
    const oldD = !!(def.sp && def.sp.dino), oldA = !!(att.sp && att.sp.dino), ancient = (att.sp && att.sp.ancient) || (def.sp && def.sp.ancient);
    if (oldA && !oldD && !ancient) dmg *= att.sp.apex ? 0.25 : 0.45; /* and the other way: an unwoven jaw closes on something that is partly not there. A grown Tyrannorex cannot bully its way through the woven world. The first Kin the Loom ever made, Umbrarch among them, are old enough to be half real, and take it full */
    { const aw = KIN.awayOf(att); if (aw.hit < 1) { dmg *= aw.hit; /* the wrong air: see AIR in kin.js */
        const here = G.worldId || 'earth'; if (G.stats && !(G.stats.airTold || {})[here] && typeof G.explain === 'function') { (G.stats.airTold = G.stats.airTold || {})[here] = 1; const T = { moon: ['Weightless', "Every Kin is woven for the world it was born on. Up here there's almost no pull. Kin from Earth and Halo can't get their footing: their blows land half as hard, and Halo Kin, built for a heavy world, have nothing to push against and slow to a crawl. Moon Kin are at home. Catch and raise Kin from the world you're on."], halo: ['Heavy air', "Halo's air is thick and its pull drags at everything. Kin from Earth hit half as hard and move half as fast. Moon Kin, grown with no weight on them, have no muscle for it: they're close to worthless here. Halo Kin are at home. Catch and raise Kin from the world you're on."], earth: ['Far from home', "Kin from the Moon and Halo are out of their air on Earth: they hit half as hard and move slower. Earth's own Kin are at home."] }[here]; setTimeout(() => G.explain(T[0], T[1]), 1200); } } }
    if (oldD && !oldA && !ancient) { dmg *= def.sp.apex ? 0.45 : 0.7; /* a Kin is woven, written out of the Loom; the beasts of the Lost World never were. A woven blow lands on them like rain on slate, and the oldest barely feel it */
      if (G.stats && !G.stats.oldTold && typeof G.explain === 'function') { G.stats.oldTold = true; setTimeout(() => G.explain('Older than the Loom', 'Every Kin is woven: written out of the Loom, the way a Link writes it onto a cartridge. The beasts of the Lost World never were. Woven blows hit them far softer, and the Tyrannorex hardly feels them. It cuts both ways: their teeth and horns pass half through a Kin, so they cannot rule the woven world either. Only the very first Kin, the ancient ones, are old enough to meet them blow for blow.'), 1200); } }
    if (move.unravel) { def.buffs.guard = def.buffs.guard2 = def.buffs.focus = def.buffs.coil = def.buffs.dash = false; } /* Frayling's Unravel: every brace, focus, coil and dash the other side had set up is gone */
    if (def.buffs.guard && !move.pierce) { dmg *= 0.5; if (def.buffs.guard2) def.buffs.guard2 = false; else def.buffs.guard = false; }
    return { dmg: Math.max(1, Math.round(dmg)), eff, crit };
  }
  async function useMove(att, def, move, attIsMine) {
    const an = KIN.name(att), dn = KIN.name(def);
    if (att.buffs.ail && att.buffs.ail.type === 'shock' && Math.random() < AIL.shock.skip) { ailFx(attIsMine ? mineE : wildE, AIL.shock); log(`${an} is jolted and cannot move!`, attIsMine ? 'bad' : 'good'); G.sfx('miss'); await sleep(700); return; }
    if (move.kind === 'util') {
      if (UTIL_REST[move.name]) cdOf(att).at[move.name] = turn;
      switch (move.name) {
        case 'Guard': att.buffs.guard = true; log(`${an} braces itself.`); break;
        case 'Focus': att.buffs.focus = true; log(`${an} focuses. Attack and Power rise.`); break;
        case 'Coil': att.buffs.coil = true; log(`${an} coils, ready to slip away.`); break;
        case 'Dash': att.buffs.dash = true; log(`${an} dashes. It will strike first.`); break;
        case 'Mend': { const st = KIN.stats(att); const h = healAmt(att, 0.3); att.hp = Math.min(st.hp, att.hp + h); log(`${an} mends ${h} health.`, 'good'); break; }
        case 'Regrowth': { const st = KIN.stats(att); const h = healAmt(att, 0.5); att.hp = Math.min(st.hp, att.hp + h); log(`${an} regrows ${h} health.`, 'good'); break; }
        case 'Bulwark': att.buffs.guard = true; att.buffs.guard2 = true; log(`${an} raises a bulwark: the next two hits are halved.`); break;
        case 'Tailwind': att.buffs.dash = true; att.buffs.coil = true; log(`${an} rides a tailwind.`); break;
      }
      { const src = attIsMine ? mineE : wildE; if (src) playUtil(src, move); }
      G.sfx('util'); refresh(); await sleep(800); return;
    }
    const src = attIsMine ? mineE : wildE, target = attIsMine ? wildE : mineE; if (attIsMine) lastMine = move;
    if (Math.random() > move.acc || Math.random() < dodgeChance(att, def)) { log(def.sp && def.sp.veil ? `${an} uses ${move.name}… ${dn} flickers out of sight, and it hits nothing!` : `${an} uses ${move.name}… ${dn} slips aside!`); if (src && target) { const T = playMove(src, target, move, false); await sleep(T * 1000); } G.sfx('miss'); await sleep(450); return; }
    if (src && target) { const T = playMove(src, target, move, true); await sleep(T * 1000); } /* the blow lands when the picture says it does */
    const r = damage(att, def, move);
    if (surged(def) && surgeShield) { surgeShield = false; r.dmg = 0; r.crit = false; r.shield = true; if (target) goldBurst(target); }
    if (surged(att) && typeof UI !== 'undefined' && UI.riff) UI.riff('hit');
    def.hp = Math.max(0, def.hp - r.dmg);
    { const k = attIsMine ? att : def, slot = attIsMine ? 'weapon' : 'armor'; const id = k.equip && k.equip[slot]; if (id && ITEMS[id] && ITEMS[id].relic) Relics.wear(id, (attIsMine ? 0.008 : 0.011) * (wildE && (wildE.isBoss || wildE.isLegend || wildE.isApex) ? 2 : 1)); } // relics wear as they work
    if (move.drain) { const st = KIN.stats(att); const h = Math.round(r.dmg / 3); att.hp = Math.min(st.hp, att.hp + h); }
    let ailMsg = ''; if (move.ail && !r.shield && def.hp > 0 && !def.buffs.ail && Math.random() < (move.ailP || 0.45)) { def.buffs.ail = { type: move.ail, turns: AIL[move.ail].turns, n: 0 }; ailMsg = ` ${dn} ${AIL[move.ail].word}!`; }
    const card = attIsMine ? el.wild : el.mine;
    card.classList.add('shake'); setTimeout(() => card.classList.remove('shake'), 400);
    if (target) target.hitT = r.crit ? 0.55 : 0.35; shakeT = Math.max(shakeT, move.sig ? 0.65 : move.tech ? 0.5 : r.crit || r.eff > 1.25 ? 0.4 : 0.22);
    { card.style.position = card.style.position || 'relative'; const pop = document.createElement('div'); pop.className = 'dmgpop' + (r.crit ? ' crit' : ''); pop.textContent = r.shield ? 'shield' : '-' + r.dmg; card.appendChild(pop); setTimeout(() => pop.remove(), 950); }
    if (r.shield) log(`${an} uses ${move.name}, and the gold around ${dn} swallows the blow whole!`, 'good'); else log(`${an} uses ${move.name}: ${r.dmg} damage${r.crit ? ', critical!' : ''}${r.eff > 1.25 ? ' It hits hard!' : r.eff < 0.8 ? ' It barely lands.' : ''}${ailMsg}`, attIsMine ? 'good' : 'bad');
    if (!soundDone && !surged(att)) G.sfx(r.eff > 1.25 ? 'hit2' : 'hit'); refresh(); await sleep(700);
  }
  function goldBurst(e) { const C = ctr(e, 0.5); burst(C, GOLD, 22, 1.8, 0, 'shard', 0.16); ringOut(C, GOLD2, 18, 1.6, 0, 0.45, 0.15); }
  /* v317 THE GLOW, in the scene: light is drawn in to your Kin from all round, a white column comes down on it, and it goes off: three rings out across the grass and a burst. The other one shakes. */
  /* v320 the catch, seen in the world and not only on the device (Dude: the catch moment; the full film only for a first catch of its kind, a rare, a shiny or a great one; everything else gets the short one).
     The Link's beam reaches it, rings of light wind in round it and lift it off the ground turning, it breaks into light from the feet up and the light runs back down the beam into your hand. */
  let filmCam = null, filmClock = 0; const waitF = async (sec) => { const t0 = filmClock, w0 = performance.now(); while (filmClock - t0 < sec && performance.now() - w0 < (sec * 6000 + 500) * (window.__filmSlow || 1)) await sleep(16); }; /* the film runs on the game's clock, so on a slow phone the lights and the moves stay together */
  async function catchFilm(full) { const f = wildE, P = G.player; if (!f || !f.model) return; const s0 = f.scale || 1, y0 = f.y, yaw0 = f.yaw || 0, wh = (f.model.height || 1) * s0, TEAL = [0.45, 1.0, 0.9], COL = full ? GOLD2 : TEAL;
    let dx = f.x - P.x, dz = f.z - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; const sd = [-dz, dx], hand = [P.x + dx * 0.4, P.y + 1.3, P.z + dz * 0.4], mid = (k) => [f.x, f.y + wh * k, f.z];
    const tick = async (T, fn) => { const t0 = filmClock, w0 = performance.now(); for (;;) { const u = Math.min(1, Math.max((filmClock - t0) / T, (performance.now() - w0) / ((T * 6000 + 500) * (window.__filmSlow || 1)))); fn(u); if (u >= 1) break; await sleep(16); } };
    let lookU = 0; try { if (full) filmCam = () => [f.x + (hand[0] - f.x) * lookU, y0 + wh * 0.5 + 0.2 + (hand[1] - y0 - wh * 0.5 - 0.2) * lookU, f.z + (hand[2] - f.z) * lookU, 0.34 * (1 - lookU)];
      /* the beam */
      for (let i = 0; i < (full ? 46 : 24); i++) Pt(i * 0.022, 0.32, i % 2 ? WHITE : TEAL, 'ball', (u) => { const C = mid(0.5); return [hand[0] + (C[0] - hand[0]) * u, hand[1] + (C[1] - hand[1]) * u + Math.sin(u * 3.14) * 0.25, hand[2] + (C[2] - hand[2]) * u, 0.1, 0]; });
      UI.sfx('caught'); await waitF(full ? 0.62 : 0.3);
      /* the rings wind in and it lifts, turning faster */
      const T1 = full ? 1.7 : 0.7, NR = full ? 4 : 2; for (let j = 0; j < NR; j++) for (let i = 0; i < 14; i++) Pt(j * 0.12, T1 - j * 0.12, i % 3 ? COL : WHITE, 'ball', (u) => { const a = i / 14 * 6.283 + u * (5 + j) * (j % 2 ? 1 : -1), r = Math.max(0.3, wh * 0.85) * (1 - 0.55 * u), C = mid(0.15 + 0.7 * (j + 0.5) / NR); return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a * 2 + j) * 0.05, C[2] + Math.sin(a) * r, 0.075, 0]; });
      if (full) try { if (UI.riff) UI.riff('hit'); } catch (er) {}
      await tick(T1, (u) => { const e = u * u * (3 - 2 * u); f.y = y0 + e * (0.35 + wh * 0.25); f.yaw = yaw0 + e * e * (full ? 9.5 : 5); });
      /* it breaks into light and the light runs home down the beam */
      const N = full ? 60 : 26; for (let i = 0; i < N; i++) { const o = [rnd(wh * 0.45), Math.random() * wh, rnd(wh * 0.45)], dl = i / N * 0.45, bx = f.x + o[0], by = f.y + o[1], bz = f.z + o[2]; Pt(dl, 0.55, i % 3 === 0 ? WHITE : i % 3 === 1 ? COL : TEAL, 'ball', (u) => { const k = u * u; return [bx + (hand[0] - bx) * k, by + (hand[1] - by) * k + Math.sin(u * 3.14) * 0.5, bz + (hand[2] - bz) * k, 0.13 * (1 - u * 0.6), 0]; }); }
      await tick(0.5, (u) => { f.scale = s0 * Math.max(0.001, 1 - u * u); f.yaw += 0.35; });
      f.scale = 0.001; await tick(0.43, (u) => { lookU = u * u * (3 - 2 * u); });
      /* into the hand: a burst and a ring */
      shakeT = Math.max(shakeT, full ? 0.8 : 0.35); try { UI.sfx('quest'); if (full && UI.riff) UI.riff('surge'); } catch (er) {}
      for (let i = 0; i < (full ? 40 : 18); i++) { const a = Math.random() * 6.283, b = rnd(1.2), r = 0.7 + Math.random() * (full ? 1.3 : 0.7); Pt(0, 0.6, i % 2 ? WHITE : COL, 'ball', (u) => { const k = 1 - (1 - u) * (1 - u); return [hand[0] + Math.cos(a) * Math.cos(b) * r * k, hand[1] + Math.sin(b) * r * k, hand[2] + Math.sin(a) * Math.cos(b) * r * k, 0.1 * (1 - u), 0]; }); }
      for (let i = 0; i < 20; i++) Pt(0.05, 0.5, COL, 'ball', (u) => { const a = i / 20 * 6.283, r = 0.2 + u * (full ? 1.7 : 1.0); return [hand[0] + Math.cos(a) * r, hand[1], hand[2] + Math.sin(a) * r, 0.07 * (1 - u), 0]; });
      await waitF(full ? 0.9 : 0.45);
    } finally { filmCam = null; } }
  /* ---- v338 THE GLOW, STAGED ----
     Dude, 23 Dec, after the first fight with Rook: "when [it] does the whole lightning thing, it illuminates, that wasn't really taken into account ... it just kind of made the full rumble a bit, but then the game was
     already over, so it was a bit too late. So there needs to be a pause from when you press that last attack button and it's gonna kill it. At that point it needs to go in slow motion, zoom around it maybe a bit,
     and it kind of maybe jumps up ... and it goes all illuminated, and then this kind of power thing happens. Then it goes back into the normal gameplay."
     It used to happen after the blows of a turn had been traded, as a puff of lights over a fight that was already decided. Now it IS the last blow. The moment you press an attack that could finish the other one:
       the panel drops away, the bars come in, the music sinks and everything alive slows to a third of its speed;
       the camera leaves its post and goes the whole way round your Kin, closing in low as it passes the front of it;
       your Kin gathers itself, leaps, turns once in the air and hangs there, going white as light streams in to it from every side and a column of it comes down from the sky;
       it faces the other one, a ball of light swells in front of it, and it lets go: a lance of light with lightning running along it, at full speed again, a white screen, the ground shaking;
       the other one is thrown back (Rook's bolts for the trees; a wild one goes down), and yours comes gently back to the grass with the last of the light falling off it.
     It runs frame by frame on the fight's own clock (glowStep, called from tick), so a slow phone sees every part of it in order, and a test can step it. */
  const GT = { crouch: 0.45, rise: 1.75, orbit: 2.9, aim: 3.3, fire: 3.75, down: 4.2, land: 5.0, end: 5.4 };
  let glowSeq = null, glowEl = null;
  const glowMesh = (kind, col, k) => { const c = col.map(v => Math.round(v * (k == null ? 1 : k) * 20) / 20); return R.entityMesh('glow:' + kind + ':' + c.join(','), (mb) => { if (kind === 'beam') mb.tube([[0, 0, 0], [0, 0, 1]], [0.5, 0.5], c, { segs: 12, cap0: 'flat', cap1: 'flat', emis: true }); /* a round shaft of light, one long on +z */ else { const ps = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.2832; ps.push([Math.cos(a), 0, Math.sin(a)]); } mb.tube(ps, ps.map(() => 0.04), c, { segs: 5, cap0: 'none', cap1: 'none', emis: true }); } }); };
  /* a box one long on +z, stood at o and laid along d (a unit vector): L long, w thick */
  const beamM = (o, d, L, w) => { let ux = 0, uy = 1, uz = 0; if (Math.abs(d[1]) > 0.95) { ux = 1; uy = 0; } let rx = uy * d[2] - uz * d[1], ry = uz * d[0] - ux * d[2], rz = ux * d[1] - uy * d[0]; const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl; const vx = d[1] * rz - d[2] * ry, vy = d[2] * rx - d[0] * rz, vz = d[0] * ry - d[1] * rx; return new Float32Array([rx * w, ry * w, rz * w, 0, vx * w, vy * w, vz * w, 0, d[0] * L, d[1] * L, d[2] * L, 0, o[0], o[1], o[2], 1]); };
  /* v341 (Dude, from his phone: "you need to zoom out even more or change the angle a lot ... I just kind of see a little bit of Wishlop, but I can't see at all the other one").
     The glow's cameras were placed for a wide screen, and I had only ever looked at them on one. He holds the phone upright: a picture 40 degrees across and 75 tall, against 118 across on its side. The blow was shot from the
     side with the two of them one at each edge of a wide frame, so on his screen there was a beam crossing an empty field. Every glow camera is now placed by what this screen can actually hold. */
  function segClear(A, Bp, P, r) { const ax = Bp[0] - A[0], ay = Bp[1] - A[1], az = Bp[2] - A[2], L2 = ax * ax + ay * ay + az * az || 1, t = Math.min(1, Math.max(0, ((P[0] - A[0]) * ax + (P[1] - A[1]) * ay + (P[2] - A[2]) * az) / L2)); return Math.hypot(P[0] - A[0] - ax * t, P[1] - A[1] - ay * t, P[2] - A[2] - az * t) >= r; }
  function frameOf() { let a = 1.78; try { a = window.innerWidth / Math.max(1, window.innerHeight); } catch (er) {} const tanV = Math.tan(((G && G.mobile ? 75 : 70) * Math.PI / 180) / 2); return { aspect: a, tanV, tanH: tanV * a, limX: 0.84, limY: 0.70 }; } /* limY: the black bars take a tenth top and bottom, and a little air inside them */
  function glowUi(on, keepPanel, words) { try {
      if (!glowEl) { glowEl = document.createElement('div'); glowEl.id = 'glowfx'; glowEl.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none';
        glowEl.innerHTML = '<div data-k="vig" style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,rgba(6,8,22,0) 0,rgba(6,8,22,0) 22%,rgba(6,8,22,.5) 58%,rgba(4,5,16,.88) 100%);opacity:0;transition:opacity .5s"></div><div data-k="top" style="position:absolute;left:0;right:0;top:0;height:10vh;background:#000;transform:translateY(-100%);transition:transform .4s"></div><div data-k="bot" style="position:absolute;left:0;right:0;bottom:0;height:10vh;background:#000;transform:translateY(100%);transition:transform .4s;display:flex;align-items:center;justify-content:center;color:#eafffb;font:700 italic 15px/1.2 Georgia,serif;letter-spacing:.02em;text-shadow:0 0 8px rgba(120,255,235,.8)"></div><div data-k="fl" style="position:absolute;inset:0;background:#fff;opacity:0"></div>'; document.body.appendChild(glowEl); }
      const q = (k) => glowEl.querySelector('[data-k="' + k + '"]'); q('vig').style.opacity = on ? '1' : '0'; q('top').style.transform = on ? 'translateY(0)' : 'translateY(-100%)'; q('bot').style.transform = on ? 'translateY(0)' : 'translateY(100%)'; if (words != null) q('bot').textContent = words;
      if (on) document.body.classList.add('cine-on'); else if (!(typeof Cine !== 'undefined' && Cine.active())) document.body.classList.remove('cine-on');
      if (on) { el.root.style.transition = 'transform .35s ease, opacity .3s'; el.root.style.transform = 'translateY(105%)'; el.root.style.opacity = '0'; el.root.style.pointerEvents = 'none'; } else if (!keepPanel) { el.root.style.transform = ''; el.root.style.opacity = ''; el.root.style.pointerEvents = ''; el.root.style.transition = ''; } } catch (er) {} }
  function glowFlash(a) { try { const fl = glowEl && glowEl.querySelector('[data-k="fl"]'); if (!fl) return; fl.style.transition = 'none'; fl.style.opacity = String(a); requestAnimationFrame(() => requestAnimationFrame(() => { fl.style.transition = 'opacity .65s ease-out'; fl.style.opacity = '0'; })); } catch (er) {} }
  function glowReset(keepPanel) { const S = glowSeq; glowSeq = null; try { if (S && S.f) S.f.noDim = false; } catch (er) {} try { if (R.setTimeScale) R.setTimeScale(1); if (R.setDim) R.setDim(0); } catch (er) {} if (G) { G.hushMusic = false; if (S) G.hideMe = S.hide0; } glowUi(false, keepPanel); if (S) { try { S.e.x = S.bx; S.e.y = S.by; S.e.z = S.bz; S.e.yaw = Math.atan2(S.dx, S.dz); S.e.scale = S.s0; S.e.shine = 0; } catch (er) {} const d = S.done; S.done = null; if (d) d(); } }
  function glowMoment() { return new Promise((resolve) => {
      const e = mineE, f = wildE; if (!active || !e || !e.model || !f || !f.model || (mine && mine.ghost) || glowSeq) { resolve(); return; }
      const h = (e.model.height || 1) * (e.scale || 1), wh = (f.model.height || 1) * (f.scale || 1); let dx = f.x - e.x, dz = f.z - e.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      const c0 = camState || { x: e.x - dx * 4 + dz * 3, y: e.y + 2.6, z: e.z - dz * 4 - dx * 3 }, th0 = Math.atan2(c0.x - e.x, c0.z - e.z), r0 = Math.max(2.6, Math.hypot(c0.x - e.x, c0.z - e.z)), y0 = c0.y - e.y;
      let dl = Math.atan2(dx, dz) - th0; while (dl > Math.PI) dl -= 2 * Math.PI; while (dl < -Math.PI) dl += 2 * Math.PI; /* it goes round by way of the front of your Kin, so its face is seen first */
      glowSeq = { t: 0, e, f, bx: e.x, by: e.y, bz: e.z, yaw0: e.yaw, s0: e.scale || 1, fx0: f.x, fy0: f.y, fz0: f.z, h, wh, dx, dz, d, H: U.clamp(1.2 + h * 0.8, 1.6, 3.4), th0, r0, y0, sg: dl < 0 ? -1 : 1, rc: (() => { const FR = frameOf(), half = Math.max(0.6, h * 0.7), fit = Math.max((half + 0.3) / (FR.tanH * 0.86), (h * 0.5 + 0.45) / (FR.tanV * FR.limY)); return Math.max(1.4, Math.min(U.clamp(Math.max(h * 1.55, fit), 1.4, 9), Math.max(1.4, d - 1.0 - wh * 0.6))); })(), /* as near as it can be and still be seen whole, side on, on this screen; and never so far out that the lens goes through the other one as it passes the front */ hide0: !!G.hideMe, cam: null, camK: 10, lastCam: null, lift: 0, spawnT: 0, auraT: 0, forkT: 0, forks: [], rings: [], did: {}, bolt: !!f.firstRival, kbD: 0, done: resolve };
      { const S = glowSeq, tx = f.x + dx * 1.5, tz = f.z + dz * 1.5; S.kbD = standable(tx, Math.floor(f.y + 0.05), tz) || standable(tx, Math.floor(f.y + 0.05) + 1, tz) ? 1.5 : 0; } /* it is only thrown back if there is ground to be thrown on to */
      try { f.noDim = true; } catch (er) {} /* the world goes dark round your Kin, but not the one it is about to hit: that has to be seen waiting for it */
      glowUi(true, false, KIN.name(mine) + ' is glowing.'); try { if (R.setTimeScale) R.setTimeScale(0.3); } catch (er) {} G.hushMusic = true; try { Music.duck(true); } catch (er) {} UI.sfx('slowdown');
      glowFlash(0.4); G.hideMe = true; /* for these few seconds it is your Kin's picture and nobody else's: you step out of it under the first flash and are back under the last */
      glowSeq.rings.push({ t0: 0, dur: 1.1, R: Math.max(1.6, h * 1.8), col: [0.5, 1.0, 0.93], at: 'spot', x: e.x, y: e.y + 0.08, z: e.z });
    }); }
  function glowStep(dt) { const S = glowSeq; if (!S) return; const e = S.e, f = S.f; if (!active || e !== mineE || f !== wildE) { glowReset(); return; }
    S.t += dt; const t = S.t, T = GT, cl = (u) => Math.min(1, Math.max(0, u)), sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, once = (k, c, fn) => { if (c && !S.did[k]) { S.did[k] = 1; try { fn(); } catch (er) { console.warn('glow ' + k + ':', er.message); } } }, TEAL = [0.6, 1.0, 0.95];
    /* the leap: it gathers itself, goes up fast and slows as it climbs, hangs, kicks as it lets go, and comes down gently */
    let lift = 0, sc = 1;
    if (t < T.crouch) sc = 1 - 0.1 * Math.sin(Math.PI * t / T.crouch);
    else if (t < T.rise) lift = S.H * (1 - Math.pow(1 - (t - T.crouch) / (T.rise - T.crouch), 3));
    else if (t < T.down) lift = S.H + Math.sin((t - T.rise) * 2.4) * 0.07 + (t > T.fire ? 0.3 * Math.exp(-(t - T.fire) * 7) : 0);
    else if (t < T.land) lift = S.H * (1 - sm((t - T.down) / (T.land - T.down)));
    else lift = Math.abs(Math.sin((t - T.land) * 14)) * 0.09 * Math.exp(-(t - T.land) * 9);
    S.lift = lift; const rec = t > T.fire ? 0.4 * Math.exp(-(t - T.fire) * 5) : 0; /* what it lets go pushes it back a little */
    e.x = S.bx - S.dx * rec; e.z = S.bz - S.dz * rec; e.y = S.by + lift; e.scale = S.s0 * sc;
    const face = Math.atan2(S.dx, S.dz); e.yaw = t < T.crouch ? S.yaw0 : t < T.rise ? S.yaw0 + S.sg * 2 * Math.PI * (1 - Math.pow(1 - (t - T.crouch) / (T.rise - T.crouch), 2.2)) : face; /* once round as it goes up */
    e.shine = t < T.rise ? 0.38 * cl(t / T.rise) : t < T.fire ? 0.38 + 0.42 * cl((t - T.rise) / 0.9) + Math.sin(t * 17) * 0.05 : t < T.down ? 1 - 0.35 * cl((t - T.fire) / 0.4) : Math.max(0, 0.65 * (1 - (t - T.down) / (T.land - T.down)));
    try { if (R.setDim) R.setDim(t < T.fire ? cl(t / 0.7) : t < T.fire + 0.12 ? 0.15 : Math.max(0, 0.55 * (1 - (t - T.fire) / (T.land - T.fire)))); } catch (er) {} /* the world goes dark round it as it lights, comes up white on the blow, and eases back */
    /* the camera goes all the way round it, in close and low as it passes the front, and is back where it started in time for the blow */
    if (t < T.orbit) { const u = sm(t / T.orbit), bump = Math.pow(Math.sin(Math.PI * cl(t / T.orbit)), 0.8), th = S.th0 + S.sg * 2 * Math.PI * u, lookY = S.by + S.h * 0.55 + lift * 0.85; let best = null;
      for (const [rk, up] of [[1, 0], [1, 1.0], [0.8, 0.6], [0.62, 1.3], [0.45, 1.9]]) { const r = (S.r0 + (S.rc - S.r0) * bump) * rk, x = S.bx + Math.sin(th) * r, z = S.bz + Math.cos(th) * r, y = S.by + S.y0 + (1.15 + lift * 0.4 - S.y0) * bump + up; if (!isSolid(G.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))) && sight(x, y, z, S.bx, lookY, S.bz)) { best = [x, y, z]; break; } }
      if (best) S.lastCam = best; const c = best || S.lastCam; S.cam = c ? [c[0], c[1], c[2], S.bx, lookY, S.bz] : null; S.camK = 10; }
    else if (t < (S.sideEnd != null ? S.sideEnd : T.down + 0.4)) { /* then it draws off to where the two of them and the blow between them are all in the picture, so the blow is seen going across the picture from one to the other, and what it does to the other one */
      if (S.side === undefined) { S.side = null; S.tried = []; const FR = frameOf(), mx = (S.bx + S.fx0) / 2, mz = (S.bz + S.fz0) / 2, from = S.lastCam || [S.bx, S.by, S.bz], nx = -S.dz, nz = S.dx;
        const kinT = [S.bx, S.by + S.H + S.h * 0.5, S.bz], foeT = [S.fx0, S.fy0 + S.wh * 0.5, S.fz0], rk = Math.max(0.6, S.h * 0.75), rf = Math.max(0.45, S.wh * 0.65), sd = Math.sign(Math.sin(S.th0) * nx + Math.cos(S.th0) * nz) || 1; /* sd: the side of the line the fight's own camera stands on */
        /* can it be seen from there? The last stretch of the line is let off: a Kin hanging beside a tree is "in the tree" by the fight's rough reckoning of a crown (a drum 3.2 across), and was being refused from every side when
           anyone standing in the open could see it plainly. (Played through, this is exactly what the fight with Rook does: it is always under those trees.) What matters is that nothing stands between the lens and the pair. */
        const sees = (c, T, slack) => { const ax = T[0] - c[0], ay = T[1] - c[1], az = T[2] - c[2], L = Math.hypot(ax, ay, az); if (L <= slack + 0.6) return true; const k = (L - slack) / L; return sight(c[0], c[1], c[2], c[0] + ax * k, c[1] + ay * k, c[2] + az * k); };
        /* and who is standing about. A fight in the open has nobody near it, but the one that matters most has two: Rook behind his Kin and Maren beside you. Somebody on the line to either of the pair, or filling the lens,
           counts against a place; it does not rule it out, because a picture with a head in it beats no picture. */
        let folk = []; try { folk = Village.peopleNear(mx, mz, 16); } catch (er) {} try { if (!S.hide0 && G.player) folk.push({ x: G.player.x, z: G.player.z }); } catch (er) {}
        const inWay = (c, T, end) => { const ax = T[0] - c[0], az = T[2] - c[2], L = Math.hypot(ax, az) || 1; for (const p of folk) { const u = ((p.x - c[0]) * ax + (p.z - c[2]) * az) / L; if (u < 0.4 || u > L - end) continue; if (Math.abs((p.x - c[0]) * az - (p.z - c[2]) * ax) / L < 0.72) return 1; } return 0; };
        const crowd = (c, fw) => { let k = inWay(c, kinT, 0.5) * 1.3 + inWay(c, foeT, 0.25) * 1.3; const LL = Math.hypot(fw[0], fw[2]) || 1; for (const p of folk) { const px = p.x - c[0], pz = p.z - c[2], d = Math.hypot(px, pz); if (d < 2.7 && (px * fw[0] + pz * fw[2]) / LL > d * 0.72) { k += 0.9; break; } } return k; };
        /* where the two of them fall on THIS screen from a lens at c pointed between them: null unless both are in the picture whole, clear of the bars and the edges */
        const view = (c) => { const vk = [kinT[0] - c[0], kinT[1] - c[1], kinT[2] - c[2]], vf = [foeT[0] - c[0], foeT[1] - c[1], foeT[2] - c[2]], lk = Math.hypot(vk[0], vk[1], vk[2]), lf = Math.hypot(vf[0], vf[1], vf[2]); if (lk < Math.max(1.9, rk * 2.5) || lf < Math.max(1.7, rf * 2.6)) return null;
          let fx = vk[0] / lk + vf[0] / lf, fy = vk[1] / lk + vf[1] / lf, fz = vk[2] / lk + vf[2] / lf; const fl = Math.hypot(fx, fy, fz); if (fl < 0.5) return null; fx /= fl; fy /= fl; fz /= fl; const rl = Math.hypot(fx, fz); if (rl < 0.45) return null; /* never straight down on them */
          const rx = -fz / rl, rz = fx / rl, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
          const pr = (v, r) => { const z = v[0] * fx + v[1] * fy + v[2] * fz; if (z < 0.8) return null; const X = (v[0] * rx + v[2] * rz) / (z * FR.tanH), Y = (v[0] * ux + v[1] * uy + v[2] * uz) / (z * FR.tanV); return [X, Y, z, Math.abs(X) + r / (z * FR.tanH) <= FR.limX && Math.abs(Y) + r / (z * FR.tanV) <= FR.limY]; };
          const pk = pr(vk, rk), pf = pr(vf, rf); if (!pk || !pf || !pk[3] || !pf[3]) return null; return { f: [fx, fy, fz], pk, pf, pr }; };
        /* every place round the pair, near and far, low and high, is given marks for what the picture would be: how big the smaller of the two is in it, how far the blow travels across it, whether your Kin's face is in it,
           whether the lens can get back to the fight's own post down the same side afterwards. On a wide screen that comes out side on, as it was. Upright, it comes out from beyond the other one and above it: yours at the
           top of the picture, lit, the other at the bottom, and the blow coming down the screen between them. */
        const cands = []; for (let a = -(S.d / 2 + 6); a <= S.d / 2 + 6.01; a += 0.75) for (let b = -7; b <= 7.01; b += 0.7) { const x = mx + S.dx * a + nx * b, z = mz + S.dz * a + nz * b, fl = floorAt(x, z, S.by); if (fl == null) continue;
            for (const up of [0.8, 1.4, 2.0, 2.7, 3.5, 4.4]) { const y = Math.max(S.by, fl + 1) + up; if (y - S.by > 6) continue; const c = [x, y, z], V = view(c); if (!V) continue;
              const app = Math.min(rk / V.pk[2], rf / V.pf[2]), lance = Math.hypot((V.pk[0] - V.pf[0]) * FR.aspect, V.pk[1] - V.pf[1]), face = ((x - S.bx) * S.dx + (z - S.bz) * S.dz) > 0.6 ? 1 : 0, same = b * sd >= 1.3 ? 1 : 0, steep = Math.max(0, Math.asin(Math.max(-1, Math.min(1, -V.f[1]))) - 0.6);
              cands.push([x, y, z, app * 9 + Math.min(lance, 1.15) + face * 0.22 + same * 0.3 - steep * 1.2 - Math.max(0, y - S.by - 3.4) * 0.14 - crowd(c, V.f) * 0.45 - Math.hypot(x - from[0], z - from[2]) * 0.01, V]); } }
        cands.sort((p, q) => q[3] - p[3]); S.nCand = cands.length;
        for (let i = 0; i < cands.length && i < 220; i++) { const c = cands[i], why = isSolid(G.world.getBlock(Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2]))) ? 'solid' : inTree(c[0], c[1], c[2]) ? 'tree' : !sees(c, kinT, 1.8) ? 'kin' : !sees(c, foeT, 0.7) ? 'foe' : ''; if (S.tried.length < 40) S.tried.push([+c[0].toFixed(1), +c[1].toFixed(1), +c[2].toFixed(1), +c[3].toFixed(2), why]);
          if (!why) { const V = c[4], F2 = V.pr([S.fx0 + S.dx * (S.kbD || 0) - c[0], foeT[1] - c[1], S.fz0 + S.dz * (S.kbD || 0) - c[2]], 0); S.side = [c[0], c[1], c[2], c[0] + V.f[0] * 6, c[1] + V.f[1] * 6, c[2] + V.f[2] * 6]; S.shot = { score: +c[3].toFixed(2), kin: V.pk.slice(0, 3).map(v => +v.toFixed(2)), foe: V.pf.slice(0, 3).map(v => +v.toFixed(2)), aspect: +FR.aspect.toFixed(2) };
            S.sideEnd = F2 && Math.abs(F2[0]) <= 0.95 && Math.abs(F2[1]) <= 0.82 ? T.down + 0.4 : T.fire + 0.5; /* if the other one is knocked out of this picture, the lens starts back for the fight's own post sooner, to see where it goes */
            /* how it gets there. The best place is often beyond the other one, and the straight line to it from where the turn ended runs through your Kin: played on an upright screen the lens flew through the column of light
               and spent the half second of the aim looking at nothing. If the way is not open, it is a cut, under a pulse of light. */
            S.cut = !(segClear(from, c, kinT, rk + 1.3) && segClear(from, c, foeT, rf + 1.0)) || Math.hypot(c[0] - from[0], c[1] - from[1], c[2] - from[2]) > 7; if (S.cut) glowFlash(0.32); break; } } }
      S.cam = S.side; S.camK = 4.5; }
    else { S.cam = null; S.ret = 2.6; if (!S.back) { S.back = 1; G.hideMe = S.hide0; } /* you are back in the picture when the view is the fight's own again: seen from beyond the other one you stood in front of your own Kin as it let go */ } /* and back to the fight's own post, at a pace you can follow: it may have the length of the fight to travel */
    /* light drawn in to it from all round */
    if (t > 0.15 && t < T.aim) { S.spawnT -= dt; while (S.spawnT <= 0) { S.spawnT += 0.04; const a = Math.random() * 6.283, b = (Math.random() - 0.25) * 1.5, r = 3 + Math.random() * 2.4, o = [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]; Pt(0, 0.8, Math.random() < 0.35 ? TEAL : WHITE, 'ball', (u) => { const k = 1 - u * u, C = ctr(e, 0.5); return [C[0] + o[0] * k, C[1] + o[1] * k, C[2] + o[2] * k, 0.05 + 0.1 * u, 0]; }); } }
    /* and once it hangs, it burns: tongues of white and sea-green licking up it, lightning crawling over it */
    if (t > T.rise - 0.35 && t < T.down) { S.auraT -= dt; while (S.auraT <= 0) { S.auraT += 0.022; const a = Math.random() * 6.283, w = Math.max(0.45, S.h * 0.45), rr = w * (0.7 + Math.random() * 0.4), x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr, yy = Math.random() * S.h * 0.7, tall = S.h * (0.5 + Math.random() * 0.6);
        Pt(0, 0.45 + Math.random() * 0.2, Math.random() < 0.4 ? WHITE : Math.random() < 0.55 ? TEAL : GOLD2, 'flame', (u) => [e.x + x0 * (1 - u * 0.7), e.y + yy + u * tall, e.z + z0 * (1 - u * 0.7), w * 0.3 * (1 - u * 0.7) + 0.04, 0]);
        if (Math.random() < 0.15) { let q = [e.x + Math.cos(a) * w * 0.8, e.y + Math.random() * S.h, e.z + Math.sin(a) * w * 0.8]; for (let k = 0; k < 5; k++) { q = [q[0] + rnd(0.3), q[1] + rnd(0.35), q[2] + rnd(0.3)]; const qq = q, kk = k; Pt(k * 0.012, 0.16, k % 2 ? WHITE : [0.8, 1, 1], 'shard', (u) => [qq[0], qq[1], qq[2], 0.13 * (1 - u * 0.5), kk * 1.7]); } } } }
    once('rise', t >= T.crouch, () => { UI.sfx('glowrise'); burst(ctr(e, 0.1), TEAL, 14, 1.4, 0, 'ball', 0.1); });
    if (t >= T.rise - 0.2 && t < T.fire - 0.15) { S.ringT = (S.ringT || 0) - dt; if (S.ringT <= 0) { S.ringT = 0.27; S.ringN = (S.ringN || 0) + 1; S.rings.push({ t0: t, dur: 0.95, R: Math.max(0.7, S.h * 0.85), col: [WHITE, TEAL, GOLD2][S.ringN % 3], at: 'climb' }); } } /* rings of light going up the column round it, one after another */
    once('riff', t >= 2.2, () => { try { if (UI.riff) UI.riff('surge'); } catch (er) {} });
    /* it turns on the other one, and something swells in front of it */
    const orb = [e.x + S.dx * (0.5 + S.h * 0.32), e.y + S.h * 0.6, e.z + S.dz * (0.5 + S.h * 0.32)];
    once('aim', t >= T.aim, () => { UI.sfx('charge'); const D = T.fire - T.aim; Pt(0, D, WHITE, 'ball', (u) => { const o = [e.x + S.dx * (0.5 + S.h * 0.32), e.y + S.h * 0.6, e.z + S.dz * (0.5 + S.h * 0.32)]; return [o[0], o[1], o[2], 0.08 + 0.34 * u * u + Math.sin(u * 40) * 0.02, u * 9]; }); Pt(0, D, TEAL, 'ball', (u) => { const o = [e.x + S.dx * (0.5 + S.h * 0.32), e.y + S.h * 0.6, e.z + S.dz * (0.5 + S.h * 0.32)]; return [o[0], o[1], o[2], 0.14 + 0.5 * u * u, 0]; });
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, b = rnd(1.3), r = 1.0 + Math.random() * 0.9, v = [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]; Pt(i * 0.012, 0.3, i % 2 ? WHITE : GOLD2, 'shard', (u) => { const o = [e.x + S.dx * (0.5 + S.h * 0.32), e.y + S.h * 0.6, e.z + S.dz * (0.5 + S.h * 0.32)], k = 1 - u; return [o[0] + v[0] * k, o[1] + v[1] * k, o[2] + v[2] * k, 0.1 * (0.4 + u), a]; }); } });
    /* and it lets go */
    once('fire', t >= T.fire, () => { S.fired = true; S.fireT = t; S.orb = orb.slice(); S.hitAt = ctr(f, 0.5); try { if (R.setTimeScale) R.setTimeScale(1); } catch (er) {} G.hushMusic = false; try { Music.duck(false); } catch (er) {}
      UI.sfx('zap'); UI.sfx('lance'); glowFlash(0.9); shakeT = Math.max(shakeT, 1.15); const dv = [S.hitAt[0] - S.orb[0], S.hitAt[1] - S.orb[1], S.hitAt[2] - S.orb[2]], L = Math.hypot(dv[0], dv[1], dv[2]) || 1; S.dn = [dv[0] / L, dv[1] / L, dv[2] / L];
      for (const [fr, d0] of [[0.1, 0], [0.36, 0.05], [0.62, 0.1]]) S.rings.push({ t0: t + d0, dur: 0.4, R: 1.7, col: fr < 0.3 ? WHITE : TEAL, at: 'lance', o: lerp3(S.orb, S.hitAt, fr) }); }); /* three rings thrown off along the lance, square to it */
    if (S.fired && t < S.fireT + 0.42) { S.forkT -= dt; if (S.forkT <= 0) { S.forkT = 0.05; S.forks = []; for (let j = 0; j < 3; j++) { const F = [S.orb]; for (let i = 1; i < 7; i++) { const u = i / 7, p = lerp3(S.orb, S.hitAt, u), w = Math.sin(u * Math.PI) * 0.55; F.push([p[0] + rnd(w), p[1] + rnd(w), p[2] + rnd(w)]); } F.push(S.hitAt); S.forks.push(F); } } }
    once('hit', S.fired && t >= S.fireT + 0.04, () => { const C = S.hitAt, gnd = [f.x, S.fy0 + 0.08, f.z]; UI.sfx('rumble'); G.slowT = Math.max(G.slowT || 0, 0.22); /* the world holds its breath on the blow */ f.hitT = 0.9;
      burst(C, WHITE, 44, 3.6, 0, 'shard', 0.22); burst(C, GOLD2, 26, 2.6, 0.03, 'ball', 0.16); burst(C, TEAL, 20, 2.0, 0.06, 'ball', 0.13);
      for (const [R0, d0, c] of [[2.6, 0, WHITE], [4.6, 0.1, TEAL], [6.8, 0.2, GOLD2]]) S.rings.push({ t0: t + d0, dur: 0.75 + d0 * 1.5, R: R0, col: c, at: 'spot', x: gnd[0], y: gnd[1], z: gnd[2] });
      for (let i = 0; i < 30; i++) { const o = [rnd(S.wh * 0.4 + 0.2), rnd(S.wh * 0.4 + 0.2)]; Pt(i * 0.012, 0.6, i % 3 ? WHITE : GOLD2, 'ball', (u) => [gnd[0] + o[0], gnd[1] + u * (S.wh * 1.6 + 2.5), gnd[2] + o[1], 0.2 * (1 - u), 0]); }
      const left = S.bolt ? 1 : 0, dm = Math.max(1, Math.round(wild.hp - left)); wild.hp = left; refresh(); try { UI.floater(f.x, f.y + S.wh + 0.5, f.z, '-' + dm, 'crit'); } catch (er) {} glowUi(true, false, ''); });
    /* the other one: thrown back by it; Rook's finds its feet and bolts, a wild one goes down */
    if (S.did.hit) { const tk = t - S.fireT - 0.04, kb = S.kbD * (1 - Math.pow(1 - cl(tk / 0.4), 2.2)), hop = S.kbD ? Math.sin(cl(tk / 0.4) * Math.PI) * 0.55 : 0; let x = S.fx0 + S.dx * kb, z = S.fz0 + S.dz * kb, y = S.fy0 + hop;
      if (S.bolt && tk > 0.6) { const u = cl((tk - 0.6) / 0.95), run = 7.5 * u * u, nx = S.fx0 + S.dx * (S.kbD + run), nz = S.fz0 + S.dz * (S.kbD + run), g = floorAt(nx, nz, S.fy0); if (g != null && Math.abs(g + 1 - S.fy0) < 2.5 && standable(nx, g + 1, nz)) { x = nx; z = nz; y = g + 1; S.ranTo = [x, y, z]; } else if (S.ranTo) { x = S.ranTo[0]; y = S.ranTo[1]; z = S.ranTo[2]; } f.yaw = Math.atan2(S.dx, S.dz); /* it turns its back on you and goes */ }
      f.x = x; f.z = z; f.y = y; once('down', !S.bolt && tk > 0.45, () => faintFx(f)); }
    once('descend', t >= T.down, () => { glowUi(false, true); for (let i = 0; i < 24; i++) { const o = [rnd(S.h * 0.5), Math.random() * S.h, rnd(S.h * 0.5)]; Pt(i * 0.03, 0.7, i % 2 ? WHITE : TEAL, 'ball', (u) => [e.x + o[0], e.y + o[1] - u * 0.9, e.z + o[2], 0.08 * (1 - u), 0]); } });
    once('land', t >= T.land, () => { UI.sfx('thunk'); S.rings.push({ t0: t, dur: 0.5, R: 1.6, col: [0.7, 0.95, 0.9], at: 'spot', x: S.bx, y: S.by + 0.06, z: S.bz }); burst([S.bx, S.by + 0.1, S.bz], [0.86, 0.82, 0.68], 10, 1.1, 0, 'ball', 0.09); });
    if (t >= T.end) { glowReset(true); } }
  function glowEnts() { const S = glowSeq, out = []; if (!S) return out; const t = S.t, T = GT, e = S.e, TEAL = [0.5, 1.0, 0.93], add = (o) => out.push(Object.assign({ yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, additive: true, alpha: 0 }, o));
    /* the column of light that comes down on it while it hangs */
    if (t > T.rise - 0.3 && t < T.down) { const k = Math.min(1, (t - T.rise + 0.3) / 0.5) * (t > T.fire ? Math.max(0, 1 - (t - T.fire) / 0.3) : 1), w = Math.max(0.55, S.h * 0.6) * (0.85 + 0.15 * Math.sin(t * 11)), o = [e.x, e.y - 0.15, e.z];
      if (k > 0.05) { add({ x: e.x, y: e.y, z: e.z, M: beamM(o, [0, 1, 0], 22, w * 2.4), mesh: glowMesh('beam', TEAL, 0.1 * k) }); add({ x: e.x, y: e.y, z: e.z, M: beamM(o, [0, 1, 0], 22, w * 1.5), mesh: glowMesh('beam', TEAL, 0.15 * k) }); add({ x: e.x, y: e.y, z: e.z, M: beamM(o, [0, 1, 0], 22, w * 0.7), mesh: glowMesh('beam', WHITE, 0.2 * k) }); } }
    /* rings of light going out, from it in the air and across the ground */
    for (const r of S.rings) { const u = (t - r.t0) / r.dur; if (u < 0 || u >= 1) continue; const grow = 1 - Math.pow(1 - u, 2.4), mesh = glowMesh('ring', r.col, Math.max(0.1, Math.pow(1 - u, 1.3)));
      if (r.at === 'climb') add({ x: e.x, y: e.y - 0.1 + u * (S.h + 3.4), z: e.z, scale: r.R * (1.05 - 0.3 * u), mesh }); /* up the column */
      else if (r.at === 'lance') { const n = S.dn || [0, 1, 0], R1 = Math.max(0.05, r.R * grow); let ax = n[1] * 0 - n[2] * 1, ay = n[2] * 0 - n[0] * 0, az = n[0] * 1 - n[1] * 0; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al; const bx = n[1] * az - n[2] * ay, by2 = n[2] * ax - n[0] * az, bz = n[0] * ay - n[1] * ax; add({ x: r.o[0], y: r.o[1], z: r.o[2], M: new Float32Array([ax * R1, ay * R1, az * R1, 0, n[0] * R1, n[1] * R1, n[2] * R1, 0, bx * R1, by2 * R1, bz * R1, 0, r.o[0], r.o[1], r.o[2], 1]), mesh }); } /* stood square to the lance */
      else add({ x: r.x, y: r.y, z: r.z, scale: Math.max(0.05, r.R * grow), mesh }); }
    /* the lance: a white core in a sea-green sheath in a wide gold haze, with lightning running along it */
    if (S.fired && t < S.fireT + 0.42) { const u = (t - S.fireT) / 0.42, A = S.orb, Bq = S.hitAt, dv = [Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]], L = Math.hypot(dv[0], dv[1], dv[2]) || 1, dn = [dv[0] / L, dv[1] / L, dv[2] / L], fl = 0.85 + 0.15 * Math.sin(t * 90), k = u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.5), mid = { x: (A[0] + Bq[0]) / 2, y: (A[1] + Bq[1]) / 2, z: (A[2] + Bq[2]) / 2 };
      add(Object.assign({ M: beamM(A, dn, L, 1.5 * fl), mesh: glowMesh('beam', GOLD2, 0.3 * k) }, mid)); add(Object.assign({ M: beamM(A, dn, L, 0.75 * fl), mesh: glowMesh('beam', TEAL, 0.75 * k) }, mid)); add(Object.assign({ M: beamM(A, dn, L, 0.08 + 0.24 * k), mesh: glowMesh('beam', WHITE, Math.max(0.3, k)), alpha: 0.95 * k }, mid));
      { const g0 = [S.f.x, S.fy0 - 0.2, S.f.z], w = (0.5 + S.wh * 0.5) * k; add({ x: g0[0], y: g0[1], z: g0[2], M: beamM(g0, [0, 1, 0], 16, w * 1.6), mesh: glowMesh('beam', GOLD2, 0.35 * k) }); add({ x: g0[0], y: g0[1], z: g0[2], M: beamM(g0, [0, 1, 0], 16, w * 0.6), mesh: glowMesh('beam', WHITE, 0.8 * k) }); } /* and where it lands, light goes straight up */
      for (const F of S.forks) for (let i = 0; i + 1 < F.length; i++) { const a = F[i], b = F[i + 1], sv = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], sl = Math.hypot(sv[0], sv[1], sv[2]) || 1; add({ x: a[0], y: a[1], z: a[2], M: beamM(a, [sv[0] / sl, sv[1] / sl, sv[2] / sl], sl, 0.075), mesh: glowMesh('beam', WHITE, Math.max(0.3, k)) }); } }
    return out; }
  /* an attack that could finish the other one, pressed while the glow is waiting in your Kin: that is its cue */
  function glowPending() { return !!(glowArm && mine && mine.hp > 0 && mine.sp && (mine.sp.wish || mine.sp.wishOf) && wild && mineE && wildE && !mine.ghost); }
  function glowReady(mv) { if (!glowPending() || !mv || mv.kind === 'util' || !mv.power) return false; let best = 0; for (let i = 0; i < 6; i++) best = Math.max(best, calcDamage(mine, wild, mv).dmg || 0); if (wild.hp <= best * 1.1) return true;
    /* or it is the other way about, as it is against Rook, whose Kin has the better of yours from the first blow: if what is coming back this turn would leave yours on its last legs, it does not wait to be hit.
       (Played through, the fight with Rook goes two exchanges and then this: yours at half, his next bite worth a quarter of it.) */
    let worst = 0; try { for (const m of KIN.moves(wild)) { if (m.kind === 'util' || !m.power) continue; for (let i = 0; i < 8; i++) worst = Math.max(worst, calcDamage(wild, mine, m).dmg || 0); } } catch (er) {} if (mine.hp - worst <= KIN.stats(mine).hp * 0.3) return true;
    return !!(wildE && wildE.firstRival && turn >= 3); } /* and against Rook it never comes later than your third blow: two exchanges to see that his has the better of yours, and then this */
  async function powerUp() {
    if (busy || !active || surgeK || !surgeHas() || surgeN() < SURGE_N || !mine) return; busy = true; G.stats.surgeN = 0; surgeK = mine; surgeShield = true; auraT = 0; renderActions();
    const P = G.player, top = [P.x, P.y + 2.3, P.z];
    if (typeof UI !== 'undefined' && UI.riff) UI.riff('surge');
    /* you lift the Link: a bead of light on top of your hand, then a column of gold comes down out of the sky onto it */
    for (let i = 0; i < 10; i++) Pt(i * 0.03, 0.6, i % 2 ? GOLD2 : WHITE, 'ball', (u) => [top[0] + Math.cos(i + u * 6) * 0.25 * (1 - u), top[1] + u * 0.3, top[2] + Math.sin(i + u * 6) * 0.25 * (1 - u), 0.12 * (1 - u * 0.5), 0]);
    for (let i = 0; i < 26; i++) { const o = [rnd(0.18), rnd(0.18)]; Pt(0.25 + i * 0.012, 0.5, i % 3 ? GOLD : WHITE, 'ball', (u) => [top[0] + o[0], top[1] + 14 * (1 - u), top[2] + o[1], 0.22, 0]); }
    shakeT = Math.max(shakeT, 0.5); await sleep(700);
    /* and it runs from your hand to your Kin */
    if (mineE) { const C = ctr(mineE, 0.5); for (let i = 0; i < 70; i++) Pt(i * 0.006, 0.4, i % 3 ? GOLD : WHITE, 'ball', (u) => { const q = lerp3(top, C, u); return [q[0] + Math.sin(u * 9 + i) * 0.08, q[1] + Math.sin(u * Math.PI) * 0.8, q[2] + Math.cos(u * 9 + i) * 0.08, 0.11 * (1 - u * 0.4), 0]; }); }
    await sleep(500); if (mineE) { goldBurst(mineE); ringOut(ctr(mineE, 0.05), GOLD, 24, 2.4, 0, 0.6, 0.18); } shakeT = Math.max(shakeT, 0.7);
    log(`${KIN.name(mine)} powers up! Gold all over it: everything a fifth stronger, and the first blow against it will do nothing.`, 'good');
    if (G.stats && !G.stats.surgeTold && typeof G.explain === 'function') { G.stats.surgeTold = true; setTimeout(() => G.explain('Power Up', 'Every fight you win fills your Link a notch. At twenty it is full, and in a fight you can lift it to the light. Your Kin turns gold for the rest of that fight: a fifth stronger in everything, and the first blow against it does nothing. Using it empties the gauge, so pick your moment.'), 900); }
    await sleep(600); busy = false; renderActions(); refresh();
  }
  // A signature attack is thrown, then has to gather again: two turns before it can be used a second time, for you and for the wild one. Otherwise it
  // is simply the best move every turn and the rest of a legendary's moves never get seen.
  /* v145, healing and guarding need a rest (Dude, 11 Dec: a Kin that mends 30% every time you hit it cannot be beaten, 'you just lose').
     A heal cannot be used again for three turns (Regrowth four), a Guard not on the very next turn, a Bulwark not for three. And each heal in one fight restores less than the last: full, two thirds, two fifths, then a quarter. The same rules bind your Kin and the wild one. */
  let CDS = new WeakMap(); const UTIL_REST = { Mend: 3, Regrowth: 4, Guard: 1, Bulwark: 3 }, HEAL_FADE = [1, 0.66, 0.4, 0.25];
  const cdOf = (k) => { let c = CDS.get(k); if (!c) { c = { at: {}, heals: 0 }; CDS.set(k, c); } return c; };
  const cdWait = (k, m, isWild) => { const r = UTIL_REST[m.name]; if (!r || !k) return 0; const last = cdOf(k).at[m.name]; return last == null ? 0 : Math.max(0, r - (turn - last) + (isWild ? 1 : 0)); };
  const healAmt = (k, frac) => { const c = cdOf(k), f = HEAL_FADE[Math.min(c.heals, HEAL_FADE.length - 1)]; c.heals++; return Math.round(KIN.stats(k).hp * frac * f); };
  const sigAt = { m: -9, w: -9 }, SIG_REST = 2; const sigWait = (who) => Math.max(0, SIG_REST - (turn - sigAt[who]) + (who === 'w' ? 1 : 0)); /* yours is asked between turns, the wild one's during its turn: both come to two turns of rest */
  function wildChoose() {
    const mv = KIN.moves(wild).filter(m => !m.sig || !sigWait('w')); const st = KIN.stats(wild);
    const ut = mv.find(m => m.kind === 'util' && !cdWait(wild, m, true)), isHeal = ut && /Mend|Regrowth/.test(ut.name); /* it cannot reach for a move that is resting, and it does not waste a heal at full health */
    if (ut && isHeal && wild.hp < st.hp * 0.35 && Math.random() < 0.5) return ut;
    if (ut && !(isHeal && wild.hp > st.hp * 0.8) && Math.random() < 0.15) return ut;
    const score = (m) => m.kind === 'util' ? 0 : m.power * KIN.effectiveness(m.elem, mine);
    const atk = mv.filter(m => m.kind !== 'util').sort((a, b) => score(b) - score(a));
    const pick = Math.random() < 0.75 ? atk[0] : atk[1]; if (pick.sig) sigAt.w = turn; return pick;
  }
  async function doTurn(action) {
    busy = true; turn++;
    el.actions.querySelectorAll('button').forEach(b => b.disabled = true);
    if (action.type === 'run') {
      const sm = airStats(mine), sw = airStats(wild);
      const tw = (wildE && !wildE.isBoss && wildE.model) ? (wildE.model.temper || 0) % 5 : 0; /* a shy one lets you go nearly every time, a drowsy one cannot be bothered to stop you, a cross one takes it personally */
      const p = (wild.sp.mythic || wild.sp.legend) ? 0.9 : U.clamp(0.45 + (sm.spd - sw.spd) / 120 + (tw === 1 ? 0.45 : tw === 4 ? 0.25 : tw === 2 ? -0.22 : 0), tw === 2 ? 0.12 : 0.2, 0.97);
      if (Math.random() < p) { log(tw === 1 ? `You back away. ${KIN.name(wild)} is glad to see you go.` : 'You slip away.'); await sleep(500); end('ran'); return; }
      log(tw === 2 ? `${KIN.name(wild)} is not finished with you!` : `${KIN.name(wild)} blocks your escape!`, 'bad'); await sleep(500);
      await useMove(wild, mine, wildChoose(), false);
      return afterTurn();
    }
    if (action.type === 'tonic') {
      if (!G.player.take('tonic_heal', 1)) { busy = false; renderActions(); return; }
      const st = KIN.stats(mine); const h = Math.round(st.hp * 0.6); mine.hp = Math.min(st.hp, mine.hp + h);
      log(`${KIN.name(mine)} drinks a Heal Tonic: +${h}.`, 'good'); G.sfx('util'); refresh(); await sleep(600);
      await useMove(wild, mine, wildChoose(), false);
      return afterTurn();
    }
    if (action.type === 'draught') { /* something for the wild one to drink: it settles, and a net holds it better for the rest of the fight */
      const it = draughtOf(); if (!it || bossKin() || lullN >= 2 || !G.player.take(it, 1)) { busy = false; renderActions(); return; }
      const m = ITEMS[it].lull; lull = lullN ? Math.max(lull, m) + 0.25 : m; lullN++;
      if (wildE) arriveFx(wildE, 'Bloom');
      log(`${KIN.name(mine)} sets down a ${ITEMS[it].name}. ${KIN.name(wild)} sniffs at it, and drinks. ${m >= 2 ? 'Its head sinks. It is fighting to stay on its feet.' : 'It is calmer.'}`, 'good'); G.sfx('util'); refresh(); await sleep(900);
      await useMove(wild, mine, wildChoose(), false);
      return afterTurn();
    }
    if (action.type === 'swap') {
      mine = action.kin; mine.buffs = buffs(); placeMine(); if (mineE) arriveFx(mineE, KIN.dominant(mine.sp.elem, 1)[0]); refresh(); log(`Go, ${KIN.name(mine)}!`, 'good'); await sleep(500);
      await useMove(wild, mine, wildChoose(), false);
      return afterTurn();
    }
    if (action.move && glowReady(action.move)) { /* v338: the glow takes the place of the blow that would have ended it */ glowArm = false; log(`${KIN.name(mine)} is glowing.`, 'good'); await glowMoment();
      if (!active) return; if (wildE && wildE.firstRival) { await sleep(350); return end('glow'); } wild.hp = 0; stunUsed = true; log(`Whatever that was, ${KIN.name(wild)} wants no more of it.`, 'good'); refresh(); return afterTurn(); }
    const myMove = action.move, theirMove = wildChoose();
    const sm = airStats(mine), sw = airStats(wild);
    let meFirst = (turn === 1 && ambush) || mine.buffs.dash || (!wild.buffs.dash && (sm.spd > sw.spd || (sm.spd === sw.spd && Math.random() < 0.5)));
    mine.buffs.dash = false; wild.buffs.dash = false;
    const order = meFirst ? [[mine, wild, myMove, true], [wild, mine, theirMove, false]] : [[wild, mine, theirMove, false], [mine, wild, myMove, true]];
    for (const [a, d, m, isMine] of order) {
      if (a.hp <= 0) continue;
      await useMove(a, d, m, isMine);
      if (d.hp <= 0) break;
    }
    afterTurn();
  }
  async function afterTurn() {
    await ailTick();
    refresh();
    /* v181, THE GLOW: the egg's Kin, when it is nearly down or about to finish the fight, sometimes lights up and does something nothing else can. Always in the fight with Rook;
       about one fight in ten otherwise; never on purpose (Dude, 12 Dec 2026: 'it just does it kind of spontaneously, it's random ... there's no way to tame that') */
    if (glowArm && mine && (mine.sp.wish || mine.sp.wishOf) && mineE && wildE && (mine.hp <= KIN.stats(mine).hp * 0.3 || wild.hp <= 0)) { /* v338: nearly down, it does it to save itself. (When it is the other one that is nearly down, the glow waits for you to press the blow: see doTurn.) */
      glowArm = false; if (mine.hp <= 0) mine.hp = 1; if (wild.hp <= 0) wild.hp = 1; refresh(); log(`${KIN.name(mine)} is glowing.`, 'good');
      await glowMoment(); if (!active) return;
      if (wildE && wildE.firstRival) { await sleep(350); return end('glow'); }
      wild.hp = 0; stunUsed = true; log(`Whatever that was, ${KIN.name(wild)} wants no more of it.`, 'good'); refresh();
    }
    // the net moment: as soon as one more of your Kin's strongest attack would finish it (however much life it has left), it is out of it for a
    // few seconds. A blow that finishes it outright from above that line staggers it instead, so the moment is never skipped
    if (wildE && wildE.hunter && wild.hp <= 0) return breakOff(); /* v354: no stagger, no net, no last blow: when it has had enough it goes */
    if (!stunUsed && !glowPending() && mine.hp > 0 && !(wildE && wildE.hunter) && (wild.hp <= 0 || wild.hp <= strongestHit())) { stunUsed = true; if (wild.hp <= 0) wild.hp = 1; refresh(); return stunWindow(); }
    if (wild.hp <= 0) {
      log(`${KIN.name(wild)} is defeated!`, 'good'); faintFx(wildE); G.sfx('win'); await sleep(600); return end('won');
    }
    if (mine.hp <= 0) {
      log(`${KIN.name(mine)} is down!`, 'bad'); faintFx(mineE); G.sfx('down'); await sleep(700);
      const next = G.healthyKin();
      if (!next.length) { log('All your Kin are down…', 'bad'); await sleep(900); return end('lost'); }
      busy = false; showSwap(true); return;
    }
    busy = false; renderActions();
  }
  function showSwap(forced) {
    const party = G.healthyKin().filter(k => k !== mine);
    if (!party.length) { if (!forced) G.toast('No other Kin ready.'); return; }
    let html = '<div class="swaplist">' + (forced ? '<p>Choose your next Kin</p>' : '<p>Swap to…</p>');
    party.forEach((k, i) => { const st = KIN.stats(k); html += `<button class="act swapk" data-i="${G.kin.indexOf(k)}"><b>${KIN.name(k)}</b><small>Lv ${KIN.lv(k)} · ${Math.round(k.hp)}/${st.hp}</small></button>`; });
    if (!forced) html += '<button class="act" data-a="back"><b>Back</b></button>';
    html += '</div>';
    el.actions.innerHTML = html;
    el.actions.querySelectorAll('button').forEach(b => b.addEventListener('click', (ev) => {
      if (busy) return;
      const bb = ev.currentTarget;
      if (bb.dataset.a === 'back') return renderActions();
      const k = G.kin[+bb.dataset.i];
      if (forced) { mine = k; mine.buffs = buffs(); placeMine(); refresh(); log(`Go, ${KIN.name(mine)}!`, 'good'); renderActions(); }
      else doTurn({ type: 'swap', kin: k });
    }));
  }
  // ---- net mini-game ----
  let snareState = null;
  const bossKin = () => !!(wildE && (wildE.isBoss || wildE.kinmaster || wildE.keepBoss || wildE.citadelFirst));
  function catchChance() {
    const st = KIN.stats(wild); const frac = wild.hp / st.hp;
    const item = snareRule().list[0] || 'snare';
    let c = stealth ? ITEMS[item].snare * (wildE && wildE.alert < 0.5 ? 0.6 : 0.45) : ITEMS[item].snare * (1 - frac * 0.8);
    if (wild.level > mine.level + 3) c *= 0.75;
    if ((stunned || (stunUsed && wild.hp <= strongestHit())) && !bossKin()) c *= 1.8; // stunned: much easier to hold (a boss's Kin does not give you that)
    // the level gap: a little above you is fair, 20% above is a long shot, twice your level and nothing holds it
    const grip = 2 * Math.max(1, G.trainerLevel || 1); // net strength: twice your trainer level, not your Kin's level
    if (wildE && wildE.woodKin) c *= 1.4;
    if (wildE && wildE.grown) c *= 0.6; /* a grown one met in the wild is wary: harder to hold */
    if (wildE && wildE.fray) c *= 0.55; /* the signal keeps slipping: it was never quite finished, and the Link has less to take hold of */
    const gap = wildE && wildE.woodKin ? Math.min(1, wild.level / grip) : wild.level / grip; /* the wood's creatures are never too strong to hold: getting close enough is the whole difficulty */
    if (gap >= 2) return { chance: 0, item, gap, grip, hopeless: true };
    if (gap > 1.2) c *= 0.55 * Math.pow((2 - gap) / 0.8, 3);
    else if (gap > 1) c *= 1 - (gap - 1) * 2.25;
    if (ambush && !stealth) c *= 1.25;
    c *= KIN.RARITY[wild.sp.rarity || 0].catch;
    if (bossKin()) c *= 0.3; // a tyrant's, a warlord's or the Kinmaster's own: very hard to hold, never quite impossible
    if (typeof Npcs !== 'undefined' && Npcs.active('hunter')) c *= 1.5; // the Hunter's Amulet
    if (G.buffMul) c *= G.buffMul('luck');
    if (wild.sp.mythic || wild.sp.legend) c = frac < 0.15 ? Math.min(c, 0.5) : Math.min(c, 0.12);
    c *= lull; /* after the cap on the great ones: a draught is the way past it */
    return { chance: U.clamp(c, gap > 1.2 ? 0.002 : 0.04, 0.95), item, gap, grip };
  }
  let stunUsed = false, stunTimer = null, lastMine = null, glowArm = false;
  /* a draught given to the wild one: how much better a net holds it for the rest of this fight, and how many doses it has had */
  let lull = 1, lullN = 0;
  const draughtOf = () => G.player.count('draught_sleep') && !(lullN && lull >= 2.2) ? 'draught_sleep' : G.player.count('draught_calm') ? 'draught_calm' : G.player.count('draught_sleep') ? 'draught_sleep' : null;
  // what your Kin's hardest move would do to it, without a lucky crit (the best of a few rolls)
  function strongestHit() {
    let best = 0; for (const m of KIN.moves(mine)) { if (m.kind === 'util' || !m.power) continue; for (let i = 0; i < 4; i++) { const r = calcDamage(mine, wild, m); if (!r.crit) best = Math.max(best, r.dmg); } }
    return best;
  }
  /* v354 (Dude, 25 Dec: "you can't catch it ... you kind of fight it off and it just escapes"). The Duneshrike is never put on the sand. Its head goes up, it screams, and the fight is over: yours, and it is still on its feet.
     What it does next is the village's business (Village.shrikeBeaten, by way of G.onBattleEnd) */
  async function breakOff() { busy = true; wild.hp = 1; refresh(); log(`${KIN.name(wild)} has had enough. It breaks off!`, 'good'); if (wildE) { wildE.jawOpen = 1; const an = wildE._an || (wildE._an = Anim.fresh(wildE, performance.now())); an.nod = -0.5; } UI.sfx('shriek'); if (wildE) wildE._cried = performance.now(); shakeT = Math.max(shakeT, 0.45); await sleep(950); if (!active) return; if (wildE) { wildE.jawOpen = 0; if (wildE._an) wildE._an.nod = 0; } return end('won'); }
  function stunWindow() {
    log(`${KIN.name(wild)} staggers, stunned! Link it now, or let it fall.`, 'good'); G.sfx('win'); if (G.knockout) G.knockout();
    stunned = true; let left = 4.0;
    const rule = snareRule(); const can = rule.list.length > 0; const cc = can ? catchChance() : null;
    const what = !can ? rule.why : cc.hopeless ? `far stronger than your Link (Lv ${KIN.lv(wild)}). You can try` : `${ITEMS[rule.list[0]].name} · about ${Math.max(1, Math.round(Math.min(1, cc.chance * (bossKin() ? 1 : 1.8)) * 100))}%${bossKin() ? ' · one chance' : ''}`;
    el.actions.innerHTML = `<button class="act snare stun" data-a="stunsnare" ${can ? '' : 'disabled'}><b>Link it!</b><small>${what} · <span id="stun-left">4</span>s</small><i class="stunbar"><i id="stun-fill"></i></i></button><button class="act" data-a="finish"><b>Finish it</b><small>win the fight</small></button>`;
    const fill = document.getElementById('stun-fill');
    const done = (snare) => { if (!stunned) return; stunned = false; clearInterval(stunTimer); stunTimer = null; if (snare) { busy = false; beginSnare(); } else finishBlow(); };
    el.actions.querySelector('[data-a="stunsnare"]').addEventListener('click', () => done(true));
    el.actions.querySelector('[data-a="finish"]').addEventListener('click', () => done(false));
    stunTimer = setInterval(() => { left -= 0.1; if (fill) fill.style.width = Math.max(0, left / 4 * 100) + '%'; const s = document.getElementById('stun-left'); if (s) s.textContent = Math.max(0, Math.ceil(left)); if (left <= 0) done(false); }, 100);
  }
  let stunned = false;
  // "Finish it" (or the net moment running out): your Kin strikes the last blow where you can see it, with the move it last used, and then the
  // wild one falls. It used to drop with nothing happening at all.
  async function finishBlow() {
    busy = true; el.actions.querySelectorAll('button').forEach(b => b.disabled = true);
    const mv = KIN.moves(mine).filter(m => m.kind !== 'util' && m.power);
    let move = lastMine ? mv.find(m => m.name === lastMine.name) || null : null;
    if (!move) { let best = -1; for (const m of mv) { const d = calcDamage(mine, wild, m).dmg; if (d > best) { best = d; move = m; } } }
    const left = Math.max(1, Math.round(wild.hp));
    if (move && mineE && wildE) {
      log(`${KIN.name(mine)} uses ${move.name}!`, 'good');
      const T = playMove(mineE, wildE, move, true); await sleep(T * 1000);
      el.wild.classList.add('shake'); setTimeout(() => el.wild.classList.remove('shake'), 400);
      wildE.hitT = 0.55; shakeT = Math.max(shakeT, 0.4);
      { el.wild.style.position = el.wild.style.position || 'relative'; const pop = document.createElement('div'); pop.className = 'dmgpop crit'; pop.textContent = '-' + left; el.wild.appendChild(pop); setTimeout(() => pop.remove(), 950); }
      if (!soundDone) G.sfx('hit2');
    }
    wild.hp = 0; refresh(); await sleep(move ? 550 : 0);
    log(`${KIN.name(wild)} is defeated!`, 'good'); faintFx(wildE); G.sfx('win'); await sleep(600); end('won');
  }
  function beginSnare() {
    if (!snareRule().list.length) { log(snareRule().why + '.', 'bad'); renderActions(); busy = false; return; }
    const { chance, item, gap, grip, hopeless } = catchChance();
    if (!G.player.take(item, 1)) return;
    if (typeof Npcs !== 'undefined' && Npcs.active('hunter')) Npcs.useCharge('hunter');
    if (typeof Device !== 'undefined' && typeof Cards !== 'undefined' && !(typeof window !== 'undefined' && window.__noDevice)) return deviceCatch(item, chance, hopeless);
    busy = true;
    el.actions.querySelectorAll('button').forEach(b => b.disabled = true);
    const st = KIN.stats(wild);
    const rar = wild.sp.rarity || 0;
    const width = hopeless ? 0.006 : Math.max(gap > 1.2 ? 0.008 : 0.02, chance * 0.9 * [1, 0.9, 0.75, 0.5, 0.5][rar]);
    const left = 0.05 + Math.random() * (0.9 - width);
    let period = U.clamp(2.3 - st.agi / 110, 0.75, 2.3) * [1, 0.95, 0.85, 0.65, 0.45][rar];
    if (gap > 1.2) period *= U.clamp(1 - (gap - 1.2) * 0.9, 0.25, 1); // a strong Kin fights the cage: the marker races
    if (hopeless) period = 0.08;
    snareState = { item, width, left, period: bossKin() ? period * 0.8 : period, hopeless, t0: performance.now(), done: false, hits: 0, need: Math.max(bossKin() ? 2 : 1, rar >= 4 ? 3 : rar === 3 ? 2 : 1) };
    netStart();
    el.snare.classList.remove('hidden'); el.root.classList.add('snaring'); el.root.scrollTop = 0;
    const pct = chance === 0 ? '0%' : chance < 0.01 ? 'under 1%' : Math.round(chance * 100) + '%';
    log(`You shake out a ${ITEMS[item].name}${stealth ? ', quietly' : ''}. Swing it open and throw. Catch chance ${pct} with a good throw.`);
    if (hopeless) log(`${KIN.name(wild)} is more than twice your link strength (${grip}, twice your trainer level). No cartridge made will hold it. Beat it, or come back stronger.`, 'bad');
    else if (gap > 1.2) log(`${KIN.name(wild)} is far above your link strength (${grip}). It will fight the beam hard.`, 'bad');
    G.sfx('snare');
    requestAnimationFrame(snareFrame);
  }
  /* catching with the Kin-Link instead of a thrown net: the same catch chance underneath, but the three things the device has to do are yours to do, and doing them well is what a good throw was */
  async function deviceCatch(item, chance, hopeless) {
    busy = true; el.actions.querySelectorAll('button').forEach(b => b.disabled = true);
    const st = KIN.stats(wild), rar = wild.sp.rarity || 0;
    { const hp0 = wild.hp / st.hp; log(`You raise the Kin-Link${stealth ? ', quietly' : ''}. ${hopeless ? 'It is far stronger than your Link. Try if you like: it will shove back harder than you can pull.' : (() => { const hq = Math.min(0.97, chance * 1.8 + 0.12 + 0.08 * (wild._linkTries || 0)); return `Lock on, and draw it in. Get it all the way down the beam and it is yours. ${hq > 0.8 ? 'This one has little fight left in it.' : hq > 0.5 ? 'It will drag back when it fights.' : hq > 0.3 ? 'It is strong: it will drag a long way back each time it fights.' : 'It is too strong to hold like this: it will drag back further than you can pull.'}${hp0 > 0.5 ? ' Its health is high: wear it down first and it gets much easier.' : ''}`; })()}`); } G.sfx('snare');
    const ring = (G.player.has('lariat') ? 1.5 : 1) * (typeof Wood !== 'undefined' && Wood.has('spider') ? 1.3 : 1) * ((G.stats.caught || 0) < 1 ? 1.2 : 1); /* the lariat wire and Bobbinlegs widen the lock ring, as they widened the net */
    let pHoldAt = 0; const tries0 = wild._linkTries || 0, holdFor = (q) => hopeless ? 0.02 : U.clamp(chance * (0.6 + 1.2 * q) + 0.12 * q * q + 0.08 * tries0, 0.03, 0.97); /* nothing is refused: you may always try, the way you may throw a ball at anything. Far too strong just means it will get out */
    /* No dice after the pull (10 Dec 2026). He drew one all the way in, clean, and it 'went free' on a hidden roll, and could not see why. Now what used to be the odds is the fight itself: hold (the old chance with a perfect pull) sets how far it drags back up the beam each time it surges. Get it into the Link and it is caught. The one exception is a Kin far too strong to link at all */
    const r = await Device.capture({ kin: wild, rar, hpFrac: wild.hp / st.hp, agi: st.agi, lull, chance, ring, seal: G.player.has('seal'), hold: holdFor(1), temper: (wildE && wildE.model && wildE.model.temper) || 0,
      decide: (q) => { pHoldAt = holdFor(q); if (typeof window !== 'undefined' && window.__netRoll != null) return window.__netRoll < pHoldAt; return true; } }); /* the hold is decided the moment the pull is done, so the device shows the truth: SIGNAL HELD or PULLED FREE */
    /* doing the device well matters a lot: a clean lock and pull nearly doubles the odds and adds a flat edge on top, and every link it has
       already fought off this battle has tired it (+8% each) */
    const tries = tries0, pHold = pHoldAt, held = !!(r.ok && r.held);
    if (held) {
      const dl = R.state.dayLight != null ? R.state.dayLight : 1, hud = (document.getElementById('where') || {}).textContent || '', place = hud.split(' · y ')[0].split(' · ').filter(x => x && !/fps|wild/.test(x)).slice(-2).join(', ');
      wild.card = Cards.roll(wild, { time: dl > 0.75 ? 'day' : dl < 0.3 ? 'night' : 'dusk', where: `Caught in ${place || 'the wild'}, day ${(G.dayCount || 0) + 1}` });
      log(`The signal holds. ${KIN.name(wild)} is yours!`, 'good'); G.sfx('caught');
      { const sp0 = wild.sp && wild.sp.dexAs != null ? (KIN.bySeed(wild.sp.dexAs) || wild.sp) : wild.sp, first = !(G.stats.dex && sp0 && G.stats.dex[sp0.seed] === 'caught'); wild._riffOn = first || rar >= 2 || !!wild.shiny; try { await catchFilm(wild._riffOn); } catch (er) {} }
      { /* kept, or let go. The ones the story hangs on (a legend, the two great beasts of the Lost World, the Mythic, the eight of the dark wood, a Veil Kin) and anything caught for somebody are simply kept */
        const forStory = !!(wild.sp.mythic || wild.sp.legend || wild.sp.apex || wild.sp.wood || wild.sp.veil || (wildE && (wildE.isApex || wildE.isLegend || wildE.epGuard || wildE.lairQuest || wildE.nightQuest || wildE.sideFight || wildE.favQ || wildE.rookArc || wildE.fray)));
        const pick = await Device.result(true, wild, null, !forStory, { riff: !!wild._riffOn }); delete wild._riffOn; if (pick === 'discard') wild._letGo = true; }
      return end('caught');
    }
    wild._linkTries = tries + 1;
    const hpF = wild.hp / st.hp, why = !r.ok ? '' : hopeless ? ' It is far too strong for your link: level up first.' : hpF > 0.5 ? ` It still has ${Math.round(hpF * 100)}% of its health and the strength to pull free. Wear it down first, under a third is best.` : wild.level > mine.level + 3 ? ' It is above your Kin\'s level and pulled free. Wear it down a little more, or try again: each try tires it.' : ' Unlucky. Each try tires it, so the next link holds better.';
    await Device.result(false, wild, r.ok ? `The link was made, but it would not hold (about ${Math.round(pHold * 100)}% this time).${why}` : r.failed === 'pull' ? (r.why === 'drag' ? 'It dragged itself back out of the beam. It is too strong like this: wear it down first.' : 'The beam snapped.') : 'It slipped the ' + (r.failed || 'lock') + '.');
    if (bossKin()) { log(`${KIN.name(wild)} tears free of the beam, and the effort finishes it. It falls. One chance, and it is gone.`, 'bad'); G.sfx('miss'); wild.hp = 0; refresh(); await sleep(1100); return end('won'); }
    G.player.add(item, 1); // a missed catch does not use the net up, as before
    log(r.ok ? `The link is made, and ${KIN.name(wild)} wrenches out of it! (The hold was about ${Math.round(pHold * 100)}%.)${why} You keep the cartridge.` : `${KIN.name(wild)} breaks the beam${stealth ? ' and turns on you' : ''}.`, 'bad'); stealth = false;
    if (solo) { log(`With no Kin of yours awake to stand in its way, ${KIN.name(wild)} bolts into the wild.`, 'bad'); await sleep(900); if (wildE) { wildE.flee = 3; wildE.alert = 1; } return end('ran'); }
    await sleep(400); await useMove(wild, mine, wildChoose(), false); afterTurn();
  }
  function cancelSnare() {
    if (!snareState || snareState.done) return;
    netHome(); snareState.done = true; G.player.add(snareState.item, 1); snareState = null;
    el.snare.classList.add('hidden'); el.root.classList.remove('snaring');
    log('You pick the net back up.'); busy = false; if (solo) return end('ran'); renderActions();
  }
  // ---- the cast net, thrown the way it is thrown from a boat at dusk: gathered in the hand, swung to get the weights flying, let go, and it opens in the air into a great wheel of mesh and comes down over what you threw it at.
  // It is drawn over the world itself, so the Kin you are after is the real one standing in front of you, and it will not keep still. Swing to open it (more swing, wider net, and it sits heavier), flick to throw, and the moment it lands swirl the other way to draw the cord
  let NW = 390, NH = 780, HOME = [195, 630], NDPR = 1;
  const ROPE = '#9a6a38', TWINE = '#241a12', ROPE_HI = '#d9b178'; // the rim and the hand line are brown rope with the twist showing; the mesh is thin dark twine
  function netFit() { const c = el.net; NDPR = Math.min(2, window.devicePixelRatio || 1); NW = window.innerWidth; NH = window.innerHeight; c.width = Math.round(NW * NDPR); c.height = Math.round(NH * NDPR); HOME = [NW / 2, NH - Math.min(190, NH * 0.24)]; }
  function netWire() { const c = el.net; if (!c) return; const at = (ev) => [ev.clientX, ev.clientY, performance.now()];
    c.addEventListener('pointerdown', (ev) => { const n = snareState && snareState.net; if (n && n.phase === 'close') { ev.preventDefault(); try { c.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ } n.lastC = null; n.lastP = null; return; } if (!n || n.phase !== 'aim') return; ev.preventDefault(); try { c.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ } n.down = true; n.trail = [at(ev)]; n.lastA = null; n.hand = [ev.clientX, ev.clientY]; });
    c.addEventListener('pointermove', (ev) => { const n = snareState && snareState.net; if (n && n.phase === 'close') { const p = at(ev); if (!n.lastP) { n.lastP = p; return; } const dx = p[0] - n.lastP[0], dy = p[1] - n.lastP[1]; if (dx * dx + dy * dy < 36) return; const hd = Math.atan2(dy, dx); n.lastP = p; if (n.lastC != null) { let d = hd - n.lastC; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 2.2 && d * n.cdir > 0) n.tight = Math.min(1, n.tight + Math.abs(d) / (Math.PI * 2)); } n.lastC = hd; return; } /* drawing it shut: what counts is the finger going round, wherever on the screen it does it. The turn is read off how the stroke bends, not off a centre you would have to find. One full turn the other way from the swing */
      /* drawing it shut: only turns the other way from the swing count, a turn and a half of them */
      if (!n || !n.down || n.phase !== 'aim') return; const p = at(ev); n.trail.push(p); if (n.trail.length > 12) n.trail.shift(); const a = Math.atan2(p[1] - HOME[1], p[0] - HOME[0]); if (n.lastA != null) { let d = a - n.lastA; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 1.2) { n.turn += d; n.spin = Math.min(1, n.spin + Math.abs(d) / (Math.PI * 2.4)); } } n.lastA = a; n.hand = [p[0], p[1]]; });
    const up = (ev) => { const n = snareState && snareState.net; if (n && n.phase === 'close') { n.lastC = null; n.lastP = null; return; } if (!n || !n.down || n.phase !== 'aim') return; n.down = false; const T = n.trail, last = T[T.length - 1]; let first = T[0]; for (const q of T) if (last[2] - q[2] <= 110) { first = q; break; } const dt = Math.max(16, last[2] - first[2]) / 1000, vx = (last[0] - first[0]) / dt, vy = (last[1] - first[1]) / dt;
      if (ev.type === 'pointercancel') { n.hand = null; return; } // the phone took the touch away: that is not a throw
      if (vy > -260 || T.length < 3) { n.hand = null; return; } // not a throw: it has to go away from you with some snap in it
      if (n.spin < 0.3) { n.hand = null; n.warn = performance.now() + 1600; return; } // and a net that has not been swung open is not thrown at all: it would only fall in a heap. Lifting your finger early costs nothing
      // how far it goes is read off how hard you flicked, and gently: an easy flick falls short of the Kin, an ordinary one lands on it, and the hardest you can manage carries only half a body past. The same flick lands in the same place every time. Which way it goes is the way you flicked
      const sp = Math.hypot(vx, vy), f = U.clamp((sp - 380) / 2600, 0, 1), near = n.kfy + (last[1] - n.kfy) * 0.5, far = n.kfy - n.kpx * 0.75, y1 = f < 0.3 ? near + (n.kfy - near) * (f / 0.3) : f < 0.75 ? n.kfy : n.kfy + (far - n.kfy) * ((f - 0.75) / 0.25), x1 = U.clamp(last[0] + vx / Math.max(200, -vy) * (last[1] - y1), 20, NW - 20); n.phase = 'fly'; n.fly = { x0: last[0], y0: last[1], x1, y1, u: 0, bend: Math.sign(n.turn || 1) * n.spin * NW * 0.09 }; G.sfx('snare'); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); }
  // where the Kin is on the screen, and how big
  /* a big one is taken by the head: the net goes over its eyes and the hush does the rest, so the net is the same size for a long-neck as for a fox and the throw has to find the head */
  /* where the lens stands to watch a net thrown, for a given side, and what it looks at */
  function netLens(ex, ez, b) { const wh = (wildE.model.height || 1) * (wildE.scale || 1), hd = netHead(wildE); if (hd) { const Dh = 5.5 + wh * 0.55; return { c: [b.x - ex * Dh, hd.y - wh * 0.22, b.z - ez * Dh], t: [hd.x, hd.y - wh * 0.12, hd.z] }; } const D = 3.6 + wh * 1.9; return { c: [b.x - ex * D, wildE.y + wh * 0.55 + 1.1, b.z - ez * D], t: [b.x, wildE.y + wh * 0.5, b.z] }; }
  function netClear(ex, ez) { const o = netLens(ex, ez, { x: wildE.x, z: wildE.z }), c = o.c, w = G.world; if (isSolid(w.getBlock(Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2])))) return false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) if (isLeaf(w.getBlock(Math.floor(c[0]) + a, Math.floor(c[1]) + d, Math.floor(c[2]) + b))) return false; if (inFronds(c[0], c[1], c[2], 1)) return false; return sight(c[0], c[1], c[2], o.t[0], o.t[1], o.t[2]); }
  function netHead(e) { const hb = e.model.bones && e.model.bones[1], sc = e.scale || 1, hh = (e.model.height || 1) * sc; if (!hb || !hb.piv || hh < 3.2) return null; const pv = hb.piv, sy = Math.sin(e.yaw || 0), cy = Math.cos(e.yaw || 0), fz = pv[2] * sc, fx = pv[0] * sc;
    return { x: e.x + sy * fz + cy * fx, y: e.y + (e.hover || 0) + Math.min(hh, pv[1] * sc + 0.3), z: e.z + cy * fz - sy * fx, r: U.clamp(hh * 0.16, 0.7, 1.3) }; }
  function netKin(n) { const e = wildE, hd = netHead(e); if (hd) { const a = R.project(hd.x, hd.y, hd.z), b = R.project(hd.x, hd.y + hd.r, hd.z); n.head = true; if (a && a.on && b) { n.kx = a.x; n.ky = a.y; n.kpx = U.clamp(Math.abs(a.y - b.y) * 2, 36, NH * 0.3); n.kfy = a.y + n.kpx * 0.15; } return; }
    const hh = (e.model.height || 1) * (e.scale || 1), a = R.project(e.x, e.y + (e.hover || 0) + hh * 0.5, e.z), b = R.project(e.x, e.y + (e.hover || 0) + hh, e.z), f = R.project(e.x, e.y, e.z); if (a && a.on && b) { n.kx = a.x; n.ky = a.y; n.kpx = U.clamp(Math.abs(a.y - b.y) * 2, 36, NH * 0.4); n.kfy = f ? f.y : a.y + n.kpx * 0.5; } }
  function netStart() { const st = snareState, rar = wild.sp.rarity || 0; netFit(); { const ex = document.getElementById('explain'); if (ex) ex.classList.add('hidden'); } const p = G.player; let dx = wildE.x - p.x, dz = wildE.z - p.z, dl = Math.hypot(dx, dz) || 1;
    // where you throw from: a fixed few paces off, wherever you happened to be standing. Looked for all the way round, starting from your own side, until there is a clear line to the Kin with no trunk or wall in it
    if (!(st.net && st.net.base)) { const wh0 = (wildE.model.height || 1) * (wildE.scale || 1), D0 = 3.6 + wh0 * 1.9, a0 = Math.atan2(dz, dx), w = G.world; let best = a0; for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { const a = a0 + da; const clear = netClear(Math.cos(a), Math.sin(a)); /* judged from the very spot the lens will stand on, looking at what it will look at: a big one is watched from below its head, not from the middle of its flank, and a frond in front of the lens used to pass */ if (clear) { best = a; break; } } dx = Math.cos(best); dz = Math.sin(best); dl = 1; st.camDir = [dx, dz]; } else if (st.camDir) { dx = st.camDir[0]; dz = st.camDir[1]; dl = 1; }
    st.net = { phase: 'aim', spin: 0, turn: 0, down: false, trail: [], hand: null, t: Math.random() * 9, kx: NW / 2, ky: NH * 0.35, kpx: 80, kfy: NH * 0.4, diff: st.hopeless ? 0.08 : U.clamp(0.8 + st.width * 1.2, 0.8, 1.25), speed: 0.24 + rar * 0.07, jit: rar * 0.12, last: performance.now(), res: null, resT: 0, base: (st.net && st.net.base) || { x: wildE.x, z: wildE.z }, lat: [-dz / dl, dx / dl], reach: 0.27 + rar * 0.2 }; /* it shifts from foot to foot more than it runs: a common Kin hardly moves, and only the rarest give you any trouble */ netKin(st.net); }
  function netHome() { const n = snareState && snareState.net; if (n && n.base && wildE) { wildE.x = n.base.x; wildE.z = n.base.z; } }
  // the net itself: a wheel of mesh seen at a slant. r its radius on the screen, k how flat it lies (1 face on, 0.3 lying on the ground), wave how much the rim is still rippling
  // a length of rope: brown, with the lay of it showing as pale slanting ticks
  function ropeLine(g, pts, w, close) { const path = () => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (close) g.closePath(); }; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = 'rgba(20,12,6,.75)'; g.lineWidth = w + 2.4; path(); g.stroke(); g.strokeStyle = ROPE; g.lineWidth = w; path(); g.stroke();
    g.strokeStyle = ROPE_HI; g.lineWidth = Math.max(1, w * 0.3); let acc = 0; const step = Math.max(5, w * 1.5), N = pts.length + (close ? 0 : -1); for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; while (acc < L) { const px = a[0] + ux * acc, py = a[1] + uy * acc, h = w * 0.42; g.beginPath(); g.moveTo(px - ux * h - uy * h, py - uy * h + ux * h); g.lineTo(px + ux * h + uy * h, py + uy * h - ux * h); g.stroke(); acc += step; } acc -= L; } }
  function netWheel(g, x, y, r, k, rot, col, wave) { const N = 32, rim = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + rot, w = 1 + (wave || 0) * Math.sin(a * 5 + rot * 3) * 0.07; rim.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r * k * w]); }
    const path = (pts, close) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (close) g.closePath(); };
    g.lineJoin = 'round'; g.strokeStyle = col && col !== ROPE ? col : TWINE; g.lineWidth = Math.max(0.9, r * 0.007);
    for (let i = 0; i < N; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(rim[i][0], rim[i][1]); g.stroke(); } // thin dark twine out from the middle
    const rings = Math.max(5, Math.min(11, Math.round(r / 16))); for (let j = 1; j < rings; j++) { const f = j / rings; path(rim.map(q => [x + (q[0] - x) * f, y + (q[1] - y) * f]), true); g.stroke(); } // and round and round across it: the mesh
    ropeLine(g, rim, Math.max(3, r * 0.045), true); // the rim is the heavy rope the weights hang from
    for (let i = 0; i < N; i += 2) { g.fillStyle = '#3d4046'; g.beginPath(); g.arc(rim[i][0], rim[i][1], Math.max(2.5, r * 0.04), 0, 6.3); g.fill(); g.fillStyle = '#a9aeb6'; g.beginPath(); g.arc(rim[i][0] - 1, rim[i][1] - 1, Math.max(1, r * 0.015), 0, 6.3); g.fill(); } } // lead weights
  /* how wide the net lands. Half what it was: the throw has to be pointed at the Kin now. Your very first catch gets a wider one, so the first lesson is the swing and the flick and not the aim */
  function netR(n) { return Math.max(n.kpx, 80) * (0.8 + 0.85 * n.spin) * n.diff * ((G.stats.caught || 0) < 1 ? 1.2 : 1) * (G.player.has('lariat') ? 1.5 : 1) * (typeof Wood !== 'undefined' && Wood.has('spider') ? 1.3 : 1); } /* never smaller than the Kin itself, and near twice its size swung fully open */
  function netDraw(n) { const g = el.net.getContext('2d'); g.setTransform(NDPR, 0, 0, NDPR, 0, 0); g.clearRect(0, 0, NW, NH); g.textAlign = 'center'; const open = 0.42 + 0.58 * n.spin, farR = netR(n);
    const say = (t, y, c, sz) => { g.font = `800 ${sz || 20}px system-ui,sans-serif`; g.lineWidth = 5; g.strokeStyle = 'rgba(20,16,26,.8)'; g.strokeText(t, NW / 2, y); g.fillStyle = c || '#fff'; g.fillText(t, NW / 2, y); };
    const cord = (x, y) => { const pts = [], cx = (HOME[0] + x) / 2 + 30, cy = (NH + y) / 2 + 60; for (let i = 0; i <= 14; i++) { const u = i / 14, v = 1 - u; pts.push([v * v * HOME[0] + 2 * v * u * cx + u * u * x, v * v * (NH + 10) + 2 * v * u * cy + u * u * y]); } ropeLine(g, pts, 4.5, false); };
    if (n.phase === 'aim' || n.phase === 'fly') { const rr = (farR + n.kpx * 0.4) * 0.9, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260); g.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * pulse})`; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.ellipse(n.kx, n.kfy, rr, rr * 0.3, 0, 0, 6.3); g.stroke(); g.setLineDash([]); } // a ring on the ground round the Kin: land the middle of the net anywhere inside it. It grows as the net opens
    if (n.phase === 'aim') { // gathered in the hand, the weights hanging; swung, they fly out and the mouth of it starts to open
      const h = n.hand || [HOME[0], HOME[1] + 20], sw = n.hand ? Math.atan2(h[1] - HOME[1], h[0] - HOME[0]) : Math.PI / 2, len = 54 + 96 * n.spin, bx = h[0] + Math.cos(sw) * len * (n.hand ? 1 : 0), by = h[1] + (n.hand ? Math.sin(sw) * len : len), r = 24 + 104 * n.spin;
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 8; g.beginPath(); g.arc(HOME[0], HOME[1], 74, 0, 6.3); g.stroke(); g.strokeStyle = n.spin >= 0.98 ? '#7fe0c0' : '#ffd45a'; g.beginPath(); g.arc(HOME[0], HOME[1], 74, -Math.PI / 2, -Math.PI / 2 + 6.2832 * n.spin); g.stroke();
      cord(h[0], h[1]); for (const pass of [1]) { g.strokeStyle = TWINE; g.lineWidth = 1.4; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + n.turn; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.7); g.stroke(); } }
      netWheel(g, bx, by, r, 0.7, n.turn, ROPE, 1); g.fillStyle = '#e8b890'; g.beginPath(); g.arc(h[0], h[1], 13, 0, 6.3); g.fill(); g.strokeStyle = '#2a1a12'; g.lineWidth = 2.5; g.stroke();
      const warn = n.warn && performance.now() < n.warn; if (n.spin < 0.3) { const t = performance.now() / 600, a0 = t % 6.2832; g.strokeStyle = warn ? '#ff8a70' : 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.beginPath(); g.arc(HOME[0], HOME[1], 52, a0, a0 + 4.2); g.stroke(); const ea = a0 + 4.2, ex = HOME[0] + Math.cos(ea) * 52, ey = HOME[1] + Math.sin(ea) * 52, ta = ea + Math.PI / 2; g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(ex + Math.cos(ta) * 16, ey + Math.sin(ta) * 16); g.lineTo(ex + Math.cos(ta + 2.5) * 13, ey + Math.sin(ta + 2.5) * 13); g.lineTo(ex + Math.cos(ta - 2.5) * 13, ey + Math.sin(ta - 2.5) * 13); g.fill(); } // a turning arrow, to show what to do with your finger
      say(warn ? 'Swing it round in circles first!' : n.spin < 0.3 ? 'Hold and draw circles here to swing the net' : n.spin < 0.98 ? (n.head ? 'Keep circling, then flick it up at its head' : 'Keep circling, then flick it up at the Kin') : (n.head ? 'Wide open. Over its head!' : 'Wide open. Flick it up!'), HOME[1] - 96, warn ? '#ff8a70' : n.spin >= 0.98 ? '#7fe0c0' : '#fff', 17); }
    else if (n.phase === 'fly') { const f = n.fly, u = f.u, e2 = 1 - (1 - u) * (1 - u), x = f.x0 + (f.x1 - f.x0) * e2 + Math.sin(u * Math.PI) * f.bend, y = f.y0 + (f.y1 - f.y0) * e2 - Math.sin(u * Math.PI) * NH * 0.1, bloom = Math.min(1, u * 2.4), near = 1 + (1 - u) * 1.5, r = (farR * 0.7 + farR * 0.3 * bloom * bloom) * near, /* it leaves the hand already open and stays open all the way */ k = 0.95 - 0.62 * e2;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(f.x0 + (f.x1 - f.x0) * e2, f.y0 + (f.y1 - f.y0) * e2 + farR * 0.3 * u, r * 0.9 * u, r * 0.28 * u, 0, 0, 6.3); g.fill(); // its shadow, running along the ground under it and growing
      cord(x, y); netWheel(g, x, y, r, k, n.turn + u * 5 * Math.sign(n.turn || 1), ROPE, 1 - u * 0.5); }
    else { const f = n.fly, okc = n.res === 'ok', closing = n.phase === 'close', tight = closing ? n.tight : okc ? 1 : 0, missed = n.res === 'miss', r = (farR * (1 - 0.6 * tight) + n.kpx * 0.22 * tight), gx = missed ? f.x1 : n.kx, gy = missed ? f.y1 : n.kfy, top = missed ? gy : n.ky - n.kpx * 0.55;
      cord(gx, top); if (missed) netWheel(g, gx, gy, farR, 0.3, n.turn, 'rgba(239,227,192,.85)', 0.4); else { // over it: the rim on the ground all round, the mesh hung from the Kin's back
        if (tight > 0.02 && n.res !== 'loose') { /* the hush taking hold: a soft light gathers in the weave as you draw it shut, with motes rising off it */ const cyy = (top + gy) / 2, R0 = Math.max(r, n.kpx * 0.5) * 1.5, gl = g.createRadialGradient(gx, cyy, 2, gx, cyy, R0), al = Math.min(1, tight) * (okc ? 1 : 0.85); gl.addColorStop(0, `rgba(225,244,255,${al})`); gl.addColorStop(0.45, `rgba(150,210,255,${al * 0.55})`); gl.addColorStop(1, 'rgba(150,210,255,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.beginPath(); g.arc(gx, cyy, R0, 0, 6.3); g.fill(); g.globalCompositeOperation = 'source-over';
          const tt = performance.now() / 1000; g.fillStyle = `rgba(235,248,255,${0.35 + 0.5 * tight})`; for (let i = 0; i < 9; i++) { const ph = (tt * 0.6 + i * 0.37) % 1, a = i * 2.4 + tt * 0.5, mx = gx + Math.cos(a) * r * (0.35 + 0.5 * ((i * 7) % 5) / 5), my = gy - ph * (gy - top + 26) ; g.globalAlpha = (1 - ph) * tight; g.beginPath(); g.arc(mx, my, 2.4 + (i % 3) * 1.1, 0, 6.3); g.fill(); } g.globalAlpha = 1; }
        const col = n.res === 'loose' ? '#b0402a' : TWINE; for (const pass of [1]) { g.strokeStyle = col; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + n.turn + tight * 3 * (n.cdir || 1), ex = gx + Math.cos(a) * r, ey = gy + Math.sin(a) * r * 0.3; g.beginPath(); g.moveTo(gx, top); g.quadraticCurveTo(gx + Math.cos(a) * r * 0.9, top + (ey - top) * 0.25, ex, ey); g.stroke(); }
          for (const fr of [0.4, 0.75]) { g.beginPath(); g.ellipse(gx, top + (gy - top) * fr, r * (0.55 + 0.42 * fr), r * 0.3 * (0.5 + 0.5 * fr), 0, 0, 6.3); g.stroke(); } { const rimp = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832; rimp.push([gx + Math.cos(a) * r, gy + Math.sin(a) * r * 0.3]); } ropeLine(g, rimp, Math.max(3.5, farR * 0.04), true); } }
        g.fillStyle = '#6f747c'; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + n.turn + tight * 3 * (n.cdir || 1); g.beginPath(); g.arc(gx + Math.cos(a) * r, gy + Math.sin(a) * r * 0.3, Math.max(2.5, farR * 0.035), 0, 6.3); g.fill(); } }
      if (closing) { const rr = r + 26; g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 10; g.beginPath(); g.ellipse(gx, gy, rr, rr * 0.3, 0, 0, 6.3); g.stroke(); g.strokeStyle = '#ff8a70'; g.beginPath(); g.ellipse(gx, gy, rr, rr * 0.3, 0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * n.esc); g.stroke(); // how long before it is out from under
        const cx = NW / 2, cy = HOME[1] + 10, ccw = n.cdir < 0; g.strokeStyle = 'rgba(20,16,26,.7)'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, 50, ccw ? 0.6 : Math.PI - 0.6, ccw ? Math.PI + 0.9 : -0.9, ccw); g.stroke(); g.strokeStyle = '#ffd45a'; g.lineWidth = 9; g.stroke(); const ea = ccw ? Math.PI + 0.9 : -0.9, ex = cx + Math.cos(ea) * 50, ey = cy + Math.sin(ea) * 50, ta = ea + (ccw ? -1 : 1) * Math.PI / 2; g.fillStyle = '#ffd45a'; g.beginPath(); g.moveTo(ex + Math.cos(ta) * 22, ey + Math.sin(ta) * 22); g.lineTo(ex + Math.cos(ta + 2.5) * 18, ey + Math.sin(ta + 2.5) * 18); g.lineTo(ex + Math.cos(ta - 2.5) * 18, ey + Math.sin(ta - 2.5) * 18); g.fill();
        say(n.centre > 0.66 ? 'Dead centre! Now the other way' : n.centre < 0.3 ? 'Caught the edge! Other way, quick!' : 'Now the other way, fast!', HOME[1] - 76, '#ffd45a', 20); }
      else say(okc ? 'Got it!' : n.res === 'loose' ? 'Too slow: it got out from under!' : 'Missed!', NH * 0.2, okc ? '#7fe0c0' : '#ff8a70', 28); } }
  function snareFrame() {
    if (!snareState) return; const n = snareState.net; if (!n) return; const now = performance.now(), dt = Math.min(0.05, (now - n.last) / 1000); n.last = now;
    if (snareState.done && n.phase === 'aim') return; if (!snareState.done && n.phase === 'done') { netStart(); snareState.net.diff *= 0.92; return requestAnimationFrame(snareFrame); } // it tears at the net: another over the top, and it is quicker now
    if (n.phase === 'aim' || n.phase === 'fly') { n.t += dt * n.speed; const o = Math.sin(n.t * 6.2832) * n.reach + Math.sin(n.t * 6.2832 * 3.3 + 1) * n.reach * n.jit * 0.4; wildE.x = n.base.x + n.lat[0] * o; wildE.z = n.base.z + n.lat[1] * o; wildE.yaw = Math.atan2(n.lat[0] * Math.cos(n.t * 6.2832), n.lat[1] * Math.cos(n.t * 6.2832)); } // it runs back and forth across in front of you, the real one, in the world
    else if (n.phase === 'close') { const o = Math.sin(now / 28) * 0.05 * (1 - n.tight); wildE.x += n.lat[0] * o; wildE.z += n.lat[1] * o; }
    netKin(n);
    if (n.phase === 'aim' && !n.down) n.spin = Math.max(0, n.spin - dt * 0.25); // it closes again if you stop swinging
    if (n.phase === 'fly') { n.fly.u += dt / 0.6; if (n.fly.u >= 1) { n.fly.u = 1; const farR = netR(n), d = Math.hypot(n.fly.x1 - n.kx, (n.fly.y1 - (n.ky + n.kfy) / 2) * 1.15), reach = farR + n.kpx * 0.4, centre = U.clamp(1 - d / reach, 0, 1); /* if the net so much as touches the Kin it is in it. How near the middle it landed decides how long you get to draw it shut: dead centre is easy, a caught edge is a scramble */
        const on = !snareState.hopeless && d < reach; if (on) { n.centre = centre; n.phase = 'close'; n.tight = 0; n.esc = 0; n.cdir = -Math.sign(n.turn || 1); n.lastC = null; n.fly.x1 = n.kx; n.fly.y1 = n.kfy; n.lastP = null; n.window = U.clamp(2.3 - (wild.sp.rarity || 0) * 0.18 - (1 - n.spin) * 0.35, 1.3, 2.4) * (snareState.hits ? 0.9 : 1) * (0.62 + 0.6 * centre); if (G.player.has('seal')) n.window *= 1.2; /* the old weavers' knot */ } else { n.phase = 'land'; n.res = 'miss'; n.resT = 0.7; } } }
    else if (n.phase === 'close') { n.esc += dt / n.window; if (n.tight >= 1) { n.phase = 'land'; n.res = 'ok'; n.resT = 0.6; /* drawn shut. Whether it HOLDS is the catch chance, which until now was only ever printed: every net that closed kept its Kin, a fresh Tyrannorex included. A net thrown wide open and landed dead centre holds better than one that caught an edge. Only the last net over a strong one is put to it */
        if (snareState.hits + 1 >= snareState.need) { const q = 0.5 * (n.centre || 0) + 0.5 * U.clamp(n.spin || 0, 0, 1), pHold = U.clamp(catchChance().chance * (0.8 + 0.5 * q), 0.02, 0.97), roll = (typeof window !== 'undefined' && window.__netRoll != null) ? window.__netRoll : Math.random(); snareState.pHold = pHold; if (roll >= pHold) { n.res = 'burst'; n.resT = 0.9; } } } else if (n.esc >= 1) { n.phase = 'land'; n.res = 'loose'; n.resT = 0.75; } } // over it, and open: it has this long to get out from under, and you have this long to draw the cord. A net that was thrown wide open sits heavier and gives you longer
    else if (n.phase === 'land') { n.resT -= dt; if (n.resT <= 0) { n.phase = 'done'; netDraw(n); if (n.res !== 'ok') netHome(); el.net.getContext('2d').clearRect(0, 0, el.net.width, el.net.height); onSnareGo(n.res === 'ok'); return; } }
    netDraw(n); requestAnimationFrame(snareFrame);
  }
  async function onSnareGo(hit) {
    if (!snareState || snareState.done) return;
    snareState.done = true;
    const ok = hit === true;
    el.snare.classList.add('hidden'); el.root.classList.remove('snaring');
    if (ok) {
      snareState.hits++;
      if (snareState.hits < snareState.need) {
        log(`The net holds… ${KIN.name(wild)} tears at it! Another over the top. (${snareState.hits}/${snareState.need})`, 'good'); G.sfx('snare');
        snareState.left = 0.05 + Math.random() * (0.9 - snareState.width); snareState.period *= 0.85; snareState.t0 = performance.now(); snareState.done = false;
        el.zone.style.left = (snareState.left * 100) + '%';
        el.snare.classList.remove('hidden'); el.root.classList.add('snaring'); requestAnimationFrame(snareFrame); return;
      }
      log(`The net draws tight. ${KIN.name(wild)} is yours!`, 'good'); G.sfx('caught');
      await sleep(900); return end('caught');
    }
    if (bossKin()) { log(`${KIN.name(wild)} tears the net apart, and the effort finishes it. It falls. One chance, and it is gone.`, 'bad'); G.sfx('miss'); snareState = null; wild.hp = 0; refresh(); await sleep(1100); return end('won'); } // one try at a boss's Kin
    const burst = snareState.net && snareState.net.res === 'burst';
    G.player.add(snareState.item, 1); // a net is not lost by missing with it: you haul it back in by the hand line. It only leaves your bag with a Kin in it
    log(burst ? `The cord draws tight, and ${KIN.name(wild)} heaves the whole net off its back! ${lullN ? 'Wear it down further.' : 'Wear it down, or give it a draught.'}` : stealth ? `${KIN.name(wild)} gets clear and turns on you! You haul the net back in.` : `${KIN.name(wild)} gets clear. You haul the net back in.`, 'bad'); G.sfx('miss'); stealth = false;
    await sleep(500);
    await useMove(wild, mine, wildChoose(), false);
    snareState = null;
    afterTurn();
  }
  function end(result) {
    glowReset(); /* v338: whatever state the glow left the screen in, the fight's end puts it right */
    try { if (mine && typeof Lost !== 'undefined' && Lost.fought) Lost.fought(mine, result); } catch (er) {} /* v332 a young Tyrannorex grows on its fights */
    if (G._afterBattle) { const f = G._afterBattle; G._afterBattle = null; setTimeout(f, 1200); } /* a lesson that came up mid-fight waits until the fight is over */
    stunned = false; if (stunTimer) { clearInterval(stunTimer); stunTimer = null; }
    stealth = false;
    if (camState) { G.player.yaw = camState.yaw; G.player.pitch = Math.max(-0.3, Math.min(0.1, camState.pitch)); }
    for (const L of lunges) { L.e.x = L.bx; L.e.z = L.bz; L.e.y = L.by; } lunges.length = 0; for (const F of faints) { F.e.scale = F.s0; F.e._fainting = false; } faints.length = 0; shakeT = 0;
    active = false; busy = false; snareState = null; camState = null; filmCam = null; fx.length = 0; spr.length = 0;
    el.root.classList.add('hidden'); el.root.classList.remove('snaring');
    if (mine && mine.equip && mine.equip.charm && ITEMS[mine.equip.charm] && ITEMS[mine.equip.charm].relic) Relics.wear(mine.equip.charm, 0.01);
    if (result === 'won' && G.stats && surgeHas()) { const was = surgeN(); G.stats.surgeN = Math.min(SURGE_N, was + 1); if (was < SURGE_N && G.stats.surgeN >= SURGE_N) setTimeout(() => { UI.sfx('gemBig'); UI.toast('Your Link is full of light. Power Up is ready for your next fight.', 'good'); }, 1600); }
    surgeK = null; surgeShield = false;
    if (result === 'won' && wildE && wildE.high) { G.player.add('feather', 2); UI.toast('Two Sky Feathers drift down.', 'good'); }
    G.onBattleEnd(result, wildE, wild, (mine && mine.ghost ? null : mine), ambush); G.battleEndT = performance.now(); if (G.kinFocus === wildE) { G.kinFocus = null; G.kinFocusT = 0; } /* the fight's over: its name bar goes */
    if (preSpot) { const P = G.player, w = G.world; let open = true; if (!standable(P.x, P.y + 0.05, P.z)) open = false; for (let y = Math.floor(P.y) + 2; y <= Math.floor(P.y) + 6; y++) if (w.getBlock(Math.floor(P.x), y, Math.floor(P.z)) !== B.AIR) open = false; if (!open) { P.x = preSpot.x; P.y = preSpot.y; P.z = preSpot.z; P.yaw = preSpot.yaw; P.vx = P.vy = P.vz = 0; } preSpot = null; }
    { const P = G.player; if (!P.mount && !P.flying && !standable(P.x, P.y + 0.05, P.z)) { const ok = nearestStand(P.x, P.y, P.z); if (ok) { P.x = ok.x; P.y = ok.y + 0.02; P.z = ok.z; P.vx = P.vy = P.vz = 0; } } } /* wherever the fight left you, you end it standing somewhere safe */ camPick = null; /* if the fight left you under a roof you are put back where you stood */
    wildE = null; mineE = null;
  }
  // ---- attacks you can watch. Every element throws something of its own, a physical move is a lunge and a slash,
  // a technique is the same thing bigger, and a move that helps its user wraps it in an aura. A particle is { t, dur, col, shape, fn(u) -> [x, y, z, size, yaw] }.
  let shakeT = 0; const lunges = [];
  const rnd = (a) => (Math.random() - 0.5) * 2 * a, mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const GOLD = [1, 0.8, 0.2], GOLD2 = [1, 0.93, 0.55];
  const WHITE = [1, 1, 1], lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  /* a Kin that is beaten does not just vanish: it sinks and shrinks while light leaves it; one that is sent out arrives in a ring of its own colour */
  const faints = [];
  function faintFx(e) { if (!e || !e.model || e._fainting) return; e._fainting = true; faints.push({ e, t: 0, s0: e.scale || 1 }); const C = ctr(e, 0.5); burst(C, WHITE, 18, 1.6, 0, 'ball', 0.14); for (let i = 0; i < 14; i++) { const o = [rnd(0.6), 0, rnd(0.6)]; Pt(0.1 + Math.random() * 0.4, 0.9, i % 2 ? WHITE : [0.8, 0.9, 1], 'ball', (u) => [C[0] + o[0] * (1 - u * 0.5), C[1] - 0.3 + u * 2.6, C[2] + o[2] * (1 - u * 0.5), 0.12 * (1 - u), 0]); } }
  function arriveFx(e, elem) { if (!e || !e.model) return; const col = U.hexToRgb(ELEM_COLOR[elem] || '#ffffff'), C = ctr(e, 0.1); ringOut(C, col, 16, 1.6, 0, 0.45, 0.16); ringOut([C[0], C[1] + 0.5, C[2]], WHITE, 12, 1.1, 0.08, 0.4, 0.12); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; Pt(0, 0.5, i % 2 ? col : WHITE, 'ball', (u) => [C[0] + Math.cos(a + u * 4) * 0.8 * (1 - u), C[1] + u * 1.8, C[2] + Math.sin(a + u * 4) * 0.8 * (1 - u), 0.14 * (1 - u * 0.6), 0]); } }
  /* ---- painted effects: a flipbook from a file in place of the balls and cubes (render.js draws them), and a recorded sound in place of the bleep ----
     Sp(delay, dur, name, fn, fps) : fn(u) gives [x, y, z, size]; with fps the frames loop at that rate, without they play once across dur.
     The first element done this way is Flame, as a trial (Alexander, 23 Nov 2026): the timing is the old effect's own. */
  const spr = []; let artAsked = false;
  function Sp(delay, dur, name, fn, fps) { if (spr.length < 60) spr.push({ t: -delay, dur, name, fn, fps: fps || 0 }); }
  // the painted effects: flipbooks made as animated pictures on black (tools/art/gif_atlas.py). name: [columns, rows, frames, how solid]
  const ATL = { flame_ball: [4, 3, 12, 0], flame_burst: [4, 4, 16, 0], tide_ball: [4, 3, 12, 0.9], tide_burst: [4, 4, 16, 0.9], bloom_ball: [4, 3, 12, 1.6], bloom_burst: [4, 4, 16, 1.6], stone_burst: [4, 4, 16, 2.4],
    gale_ball: [4, 3, 12, 0.5], gale_burst: [4, 4, 16, 0.6], frost_ball: [4, 3, 12, 1], frost_burst: [4, 4, 16, 0.8], spark_bolt: [4, 3, 12, 0], spark_burst: [4, 4, 16, 0], light_pillar: [4, 3, 12, 0], light_burst: [4, 4, 16, 0], void_ball: [4, 3, 12, 1.4], void_burst: [4, 4, 16, 1] };
  const ART = { Flame: ['flame_ball', 'flame_burst'], Tide: ['tide_ball', 'tide_burst'], Bloom: ['bloom_ball', 'bloom_burst'], Stone: ['stone_burst'], Gale: ['gale_ball', 'gale_burst'], Frost: ['frost_ball', 'frost_burst'], Spark: ['spark_bolt', 'spark_burst'], Light: ['light_pillar', 'light_burst'], Void: ['void_ball', 'void_burst'] };
  function fxSprites() { if (!spr.length) return null; const out = [];
    for (const f of spr) { if (f.t < 0 || !R.spriteReady(f.name)) continue; const u = Math.min(1, f.t / f.dur), p = f.fn(u); if (!(p[3] > 0.01)) continue; const n = ATL[f.name][2];
      out.push({ name: f.name, x: p[0], y: p[1], z: p[2], size: p[3], frame: f.fps ? (f.t * f.fps) % n : u * (n - 0.01), alpha: p[4] == null ? 1 : p[4] }); } return out; }
  // an element's pictures and sounds are fetched the first time a Kin that can use it is in a fight, so they are there by the time it attacks
  const asked = new Set();
  function fxArt(elem) { if (!elem || !ART[elem] || asked.has(elem) || typeof R === 'undefined' || !R.spriteAtlas) return; asked.add(elem);
    for (const n of ART[elem]) R.spriteAtlas(n, 'assets/fx_' + n + '.jpg', ATL[n][0], ATL[n][1], ATL[n][2], ATL[n][3]);
    const e = elem.toLowerCase(); if (UI.preload) UI.preload(['fx_' + e + '_cast', 'fx_' + e + '_hit']); }
  function fxArtFor(k) { if (!k) return; try { for (const m of KIN.moves(k)) if (m.kind !== 'util') { fxArt(m.elem); if (m.sig) sigArt(m.sig); } } catch (err) { /* a Kin with no moves yet */ } }
  const artReady = (elem) => typeof R !== 'undefined' && R.spriteReady && G.fxArt !== false && !!ART[elem] && ART[elem].every(n => R.spriteReady(n));
  let soundDone = false; /* the last effect played its own recorded sound: the caller's bleep is not wanted on top */
  function fxSound(elem, T) { const e = elem.toLowerCase(), a1 = UI.sample && UI.sample('fx_' + e + '_cast', 0, 0.45), a2 = UI.sample && UI.sample('fx_' + e + '_hit', T, 0.6); soundDone = !!(a1 || a2); }
  const fly = (name, S, D, T, big, s0, s1, arc, fps) => Sp(0, T, name, (u) => { const p = lerp3(S, D, u); return [p[0], p[1] + Math.sin(u * Math.PI) * arc, p[2], (s0 + (s1 - s0) * u) * big]; }, fps || 18);
  // Signature attacks: a legendary's own move, with two painted flipbooks of its own (a: the thing itself, b: what it does where it lands) and one
  // recorded sound. id (the body it wears): [how it is staged, how solid a is, how solid b is]. Frames: a loop is 12, a play-once is 16.
  const SIGFX = { l_core: ['drop', 1.2, 0, 0.05], l_sky: ['rise', 0.8, 0.8, 0.3], l_amber: ['close', 1.6, 1.4, 1.35, 1.15], lm_crater: ['fall', 0, 0, 1.1], lm_core: ['close', 1.4, 1, 0.4], lm_sky: ['pair', 0.3, 0, 1.5], lh_core: ['rise', 0.4, 1.6, 0.3],
    lh_sky: ['drop', 1, 0, 0.3], lw_selenaut: ['volley', 1, 0, 0.05], lw_ring: ['close', 0, 0, 0.03], x_mantle: ['rise', 0.6, 1.8, 0.8], x_rex: ['close', 0, 0.3, 0.5, 0.5], x_mosa: ['pool', 1.6, 1, 0.03] }; /* then: the moment in its sound that belongs on the hit, and (some) its own time to land */
  /*FSIGFX-START (written by tools/art/sig_data.py from tools/art/sigs/*.json: do not edit by hand)*/
  Object.assign(SIGFX, {
    f_e0: ['rise', 1, 0.7, 0.1], f_e1: ['fly', 0.6, 0.42, 0.4], f_e2: ['rise', 0.8, 0.56, 0.1], f_e3: ['drop', 0.5, 0.35, 1.8],
    f_e3d: ['close', 1.8, 1.26, 1], f_e4: ['drop', 1.4, 0.98, 0.4], f_e5: ['close', 1.2, 0.84, 0.3], f_e6: ['fly', 1.4, 0.98, 0.2],
    f_e7: ['rise', 0, 0, 0.23], f_e8: ['volley', 1.6, 1.12, 1], f_e9: ['rise', 0, 0, 0.1], f_e9d: ['fall', 1.6, 1.12, 0.7],
    f_e10: ['fly', 1, 0.7, 0.2], f_e11: ['close', 0, 0, 0.9], f_e12: ['drop', 1, 0.7, 0.1], f_e13: ['pair', 1, 0.7, 0.7],
    f_e14: ['rise', 1.6, 1.12, 0], f_e15: ['drop', 0, 0, 1.1], f_e15d: ['volley', 1.4, 0.98, 1.9], f_e16: ['volley', 1.6, 1.12, 0.33],
    f_e17: ['close', 1.2, 0.84, 1.6], f_e18: ['drop', 1.6, 1.12, 0.5], f_e19: ['fall', 0.8, 0.56, 1.9], f_e20: ['pool', 1.2, 0.84, 1.3],
    f_e21: ['close', 0.8, 0.56, 1.7], f_e22: ['rise', 0, 0, 1.2], f_e22d: ['pool', 1.8, 1.26, 0], f_e23: ['drop', 0.4, 0.28, 0.83],
    f_e24: ['fall', 1.4, 0.98, 1.4], f_e25: ['close', 1.2, 0.84, 0], f_e26: ['drop', 1.4, 0.98, 0.7], f_e27: ['rise', 1.2, 0.84, 0.6],
    f_e28: ['rise', 0.4, 0.28, 1.4], f_e28d: ['drop', 1.6, 1.12, 0.1], f_e29: ['drop', 1.2, 0.84, 0.4], f_m0: ['drop', 1.2, 0.84, 1.8],
    f_m1: ['pool', 1, 0.7, 1.9], f_m2: ['fall', 1.4, 0.98, 0], f_m3: ['fly', 0.4, 0.28, 0], f_m3d: ['close', 1.6, 1.12, 1.2],
    f_m4: ['volley', 1.2, 0.84, 1], f_m5: ['rise', 0.8, 0.56, 0.9], f_m6: ['volley', 0, 0, 0], f_m7: ['drop', 0.6, 0.42, 1.6],
    f_m8: ['fly', 0, 0, 1.4], f_m9: ['close', 0.8, 0.56, 0.5], f_m9d: ['pool', 1.8, 1.26, 1.7], f_m10: ['fly', 1.2, 0.84, 1.4],
    f_m11: ['close', 1, 0.7, 1.6], f_m12: ['pair', 0.4, 0.28, 0], f_m13: ['pair', 0.6, 0.42, 1.6], f_m14: ['fall', 0.4, 0.28, 0.1],
    f_m15: ['close', 1, 0.7, 0.23], f_m15d: ['drop', 1.6, 1.12, 0.1], f_m16: ['drop', 1.2, 0.84, 0.9], f_m17: ['close', 1, 0.7, 0.63],
    f_m18: ['rise', 0, 0, 1.73], f_m19: ['drop', 1, 0.7, 0.5], f_m20: ['pool', 1.4, 0.98, 0.1], f_m21: ['pair', 0.4, 0.28, 1.6],
    f_m22: ['rise', 0.8, 0.56, 1.9], f_m22d: ['drop', 1.6, 1.12, 1.2], f_m23: ['fly', 0.4, 0.28, 1.2], f_m24: ['volley', 0.8, 0.56, 0.2],
    f_m25: ['close', 1.6, 1.12, 0.5], f_m26: ['rise', 0.8, 0.56, 0.6], f_m27: ['fall', 1.4, 0.98, 0.3], f_m28: ['pair', 0, 0, 0.4],
    f_m28d: ['pair', 1.4, 0.98, 0.13], f_m29: ['volley', 1, 0.7, 0], f_h0: ['rise', 1.2, 0.84, 0], f_h1: ['fly', 1.6, 1.12, 0],
    f_h2: ['pool', 1, 0.7, 1.8], f_h3: ['drop', 0.6, 0.42, 0.6], f_h3d: ['pool', 1.8, 1.26, 0], f_h4: ['rise', 0.8, 0.56, 0.53],
    f_h5: ['fly', 1, 0.7, 1.6], f_h6: ['drop', 1.2, 0.84, 0], f_h7: ['fly', 0.8, 0.56, 0.4], f_h8: ['close', 0.8, 0.56, 0.13],
    f_h9: ['drop', 0.6, 0.42, 0], f_h9d: ['close', 1.6, 1.12, 0.6], f_h10: ['close', 1.4, 0.98, 1], f_h11: ['pair', 0.4, 0.28, 0.4],
    f_h12: ['rise', 0.4, 0.28, 0], f_h13: ['drop', 1, 0.7, 0.1], f_h14: ['pool', 0.8, 0.56, 0], f_h15: ['drop', 0, 0, 0],
    f_h15d: ['drop', 1.4, 0.98, 0.4], f_h16: ['rise', 1.4, 0.98, 0.3], f_h17: ['fly', 0, 0, 1.4], f_h18: ['close', 0.4, 0.28, 0],
    f_h19: ['volley', 0, 0, 0], f_h20: ['rise', 1, 0.7, 1.53], f_h21: ['fall', 1.2, 0.84, 1.1], f_h22: ['pair', 0, 0, 0.23],
    f_h22d: ['pair', 1.4, 0.98, 0], f_h23: ['drop', 0.4, 0.28, 1.9], f_h24: ['drop', 0.6, 0.42, 0.03], f_h25: ['pool', 1.6, 1.12, 0.4],
    f_h26: ['rise', 0.6, 0.42, 1.6], f_h27: ['rise', 1.2, 0.84, 1.8], f_h28: ['fly', 0.8, 0.56, 1.7], f_h28d: ['pool', 1.8, 1.26, 0.2],
    f_h29: ['close', 1.4, 0.98, 0.2], x_tyr_liz: ['close', 1.4, 0.98, 0.6], x_tyr_toad: ['shout', 0.8, 0.56, 0.4], x_tyrant: ['close', 1.6, 1.12, 0],
    x_tyr_moon: ['drop', 0.8, 0.56, 1.9], x_tyr_halo: ['fly', 1.4, 0.98, 1.8], x_tyr_sea: ['close', 1.4, 0.98, 0], x_vexmaw: ['close', 1.2, 0.84, 0],
    x_gravemaw: ['rise', 0.6, 0.42, 1.7], x_warden: ['rise', 1.6, 1.12, 0], x_warlord: ['drop', 1.4, 0.98, 1.9], x_splice: ['fly', 0.8, 0.56, 0.2] });
  /*FSIGFX-END*/
  const SIGOWN = { l_core: 1, l_sky: 1, l_amber: 1, lm_crater: 1, lm_core: 1, lm_sky: 1, lh_core: 1, lh_sky: 1, lw_selenaut: 1, lw_ring: 1, x_mantle: 1, x_rex: 1, x_mosa: 1 }; /* the first thirteen keep their separate pictures and their place in sounds.json; everything since is one bundle a Kin */
  const SIGLOOP = { fly: 1, fall: 1, pair: 1, volley: 1, pool: 1 };
  function sigArt(id) { const g = SIGFX[id]; if (!g || asked.has('sig:' + id) || typeof R === 'undefined' || !R.spriteAtlas) return; asked.add('sig:' + id);
    const a = 'sig_' + id + '_a', b = 'sig_' + id + '_b', loop = SIGLOOP[g[0]]; ATL[a] = [4, loop ? 3 : 4, loop ? 12 : 16, g[1]]; ATL[b] = [4, 4, 16, g[2]];
    if (!SIGOWN[id]) { /* a fused Kin's: one small file holding both pictures and the sound (tools/art/sig_pack.py), so a fight fetches only its own */
      const f = 'assets/sig_' + id + '.json', url = (typeof window !== 'undefined' && window.STRATAKIN_ASSETS && window.STRATAKIN_ASSETS[f]) || f;
      fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { R.spriteAtlas(a, d.a, 4, ATL[a][1], ATL[a][2], g[1]); R.spriteAtlas(b, d.b, 4, 4, 16, g[2]); if (d.s && UI.sampleData) UI.sampleData('sig_' + id, d.s); }).catch(err => { asked.delete('sig:' + id); console.warn('signature ' + id + ': ' + (err && err.message)); }); return; }
    R.spriteAtlas(a, 'assets/' + a + '.jpg', 4, ATL[a][1], ATL[a][2], g[1]); R.spriteAtlas(b, 'assets/' + b + '.jpg', 4, 4, 16, g[2]); if (UI.preload) UI.preload(['sig_' + id]); }
  const sigReady = (id) => !!SIGFX[id] && typeof R !== 'undefined' && R.spriteReady && G.fxArt !== false && R.spriteReady('sig_' + id + '_a') && R.spriteReady('sig_' + id + '_b');
  const tail = (u) => u > 0.82 ? (1 - u) / 0.18 : 1; /* a picture that plays once thins out at the end, whatever its last frame holds */
  const STAGE = { // each returns the moment it lands
    drop(a, b, S, D, T) { T = T || 0.36; Sp(0, 0.8, a, (u) => [D[0], D[1] + 1.75, D[2], 2.3, tail(u)]); Sp(T, 0.9, b, () => [D[0], D[1] + 0.1, D[2], 2]); return T; }, /* it comes down on them from above */
    rise(a, b, S, D, T) { T = T || 0.3; Sp(0, 0.95, a, (u) => [D[0], D[1] + 1.75, D[2], 2.3, tail(u)]); Sp(T + 0.2, 0.9, b, () => [D[0], D[1] + 0.2, D[2], 2]); return T; }, /* it comes up from under them */
    close(a, b, S, D, T) { T = T || 0.6; Sp(0, T + 0.04, a, () => [D[0], D[1] + 0.25, D[2], 2.1]); Sp(T, 0.9, b, () => [D[0], D[1] + 0.25, D[2], 2.2]); return T; }, /* it shuts round them */
    shout(a, b, S, D, T) { T = T || 0.55; Sp(0, 0.8, a, (u) => [S[0], S[1] + 0.5, S[2], 1.3 + 0.9 * u, tail(u)]); Sp(T, 0.9, b, () => [D[0], D[1] + 0.2, D[2], 2.2]); return T; }, /* it comes out of the attacker, and is felt over there */
    fly(a, b, S, D, T) { T = T || 0.5; Sp(0, T, a, (u) => { const p = lerp3(S, D, u); return [p[0], p[1] + 0.2 + Math.sin(u * Math.PI) * 0.5, p[2], 0.7 + 0.35 * u]; }, 18); Sp(T, 0.9, b, () => [D[0], D[1] + 0.2, D[2], 2.1]); return T; }, /* thrown across */
    fall(a, b, S, D, T) { T = T || 0.55; const H = 7; Sp(0, T, a, (u) => [D[0], D[1] + 1.45 + H * (1 - u) * (1 - u), D[2], 1.7], 20); Sp(T, 0.9, b, () => [D[0], D[1] + 0.2, D[2], 2.3]); return T; }, /* out of the sky, tail up */
    pair(a, b, S, D, T) { T = T || 0.55; const dx = D[0] - S[0], dz = D[2] - S[2], L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
      for (const sd of [-1, 1]) Sp(0, T, a, (u) => { const p = lerp3(S, D, u), w = Math.sin(u * Math.PI) * 1.5 * sd; return [p[0] + px * w, p[1] + 0.3 + Math.sin(u * Math.PI) * 0.4, p[2] + pz * w, 0.75 + 0.2 * u]; }, 24);
      Sp(T, 0.9, b, () => [D[0], D[1] + 0.2, D[2], 2]); return T; }, /* two of them, round either side, crossing on the target */
    volley(a, b, S, D, T) { T = T || 0.45; for (let i = 0; i < 3; i++) { const o = [(i - 1) * 1.1, 1.6 + (i % 2) * 0.5, (i - 1) * 0.4], d = i * 0.17, e = [(i - 1) * 0.3, 0, 0];
        Sp(d, T, a, (u) => { const from = [S[0] + o[0], S[1] + o[1], S[2] + o[2]], p = lerp3(from, D, u * u); return [p[0] + e[0], p[1] + Math.sin(u * Math.PI) * 0.5, p[2], 0.5]; }, 12);
        Sp(d + T, 0.6, b, () => [D[0] + e[0], D[1] + 0.2, D[2], 1.25 + i * 0.25]); } return T; }, /* three, one after another */
    pool(a, b, S, D, T) { T = T || 0.7; Sp(0, T + 0.25, a, (u) => [D[0], D[1] - 0.25, D[2], 0.5 + 1.5 * Math.min(1, u * 1.6), u > 0.8 ? (1 - u) * 5 : 1], 14); Sp(T, 0.95, b, (u) => [D[0], D[1] + 1.75, D[2], 2.3, tail(u)]); return T; }, /* it opens under them, then goes up */
  };
  function sigPlay(id, S, D, col) { const g = SIGFX[id], T = STAGE[g[0]]('sig_' + id + '_a', 'sig_' + id + '_b', S, D, g[4]);
    burst(D, col, 14, 2.4, T, 'ball', 0.12); burst(D, WHITE, 8, 1.8, T + 0.05, 'cube', 0.09); ringOut([D[0], D[1] - 0.5, D[2]], col, 16, 2.4, T, 0.5, 0.13);
    let d = T - (g[3] || 0); if (d < -0.7) d = 0; /* its loud moment is right at the end: play it from the start rather than cut most of it away */
    soundDone = !!(UI.sample && UI.sample('sig_' + id, Math.max(0, d), 0.7, Math.max(0, -d))); return T; } /* the sound is slid so its big moment falls on the hit */
  const PAINT = {
    Flame(S, D, k, col) { const T = 0.42, big = Math.sqrt(k), hot = [1, 0.85, 0.3];
      fly('flame_ball', S, D, T, big, 0.34, 0.54, 0.3); /* the fireball, turning as it flies */
      for (let i = 0; i < 6; i++) { const o = [rnd(0.2), rnd(0.2), rnd(0.2)], at = Math.min(1, 0.1 + i * 0.13); Pt(0.05 + i * 0.05, 0.3, i % 2 ? col : hot, 'ball', (u) => { const p = lerp3(S, D, at); return [p[0] + o[0], p[1] + o[1] + Math.sin(at * Math.PI) * 0.3 - u * 0.3, p[2] + o[2], 0.1 * (1 - u), u * 6]; }); } /* a few sparks dropped along the way */
      Sp(T, 0.78, 'flame_burst', () => [D[0], D[1] + 0.1, D[2], 1.5 * big]); /* and it bursts on what it hits */
      for (let i = 0; i < 8 * k; i++) { const a = Math.random() * 6.28, r = 0.2 + Math.random() * 0.5; Pt(T + 0.1 + Math.random() * 0.25, 0.6, i % 2 ? hot : col, 'ball', (u) => [D[0] + Math.cos(a) * r * (0.4 + u), D[1] - 0.2 + u * 1.8, D[2] + Math.sin(a) * r * (0.4 + u), 0.12 * (1 - u), a]); } /* embers going up */
      return T; },
    Tide(S, D, k, col) { const T = 0.5, big = Math.sqrt(k), foam = [0.9, 0.97, 1];
      fly('tide_ball', S, D, T, big, 0.4, 0.6, 0.45, 16); /* a ball of water with a wave rolling round it */
      for (let i = 0; i < 7; i++) { const o = [rnd(0.2), rnd(0.15), rnd(0.2)], at = Math.min(1, 0.1 + i * 0.12); Pt(0.04 + i * 0.05, 0.4, i % 2 ? col : foam, 'ball', (u) => { const p = lerp3(S, D, at); return [p[0] + o[0], p[1] + o[1] + Math.sin(at * Math.PI) * 0.45 - u * u * 1.2, p[2] + o[2], 0.09 * (1 - u), 0]; }); } /* drops falling off it */
      Sp(T, 0.85, 'tide_burst', () => [D[0], D[1] + 0.25, D[2], 1.6 * big]); ringOut([D[0], D[1] - 0.5, D[2]], foam, 12, 1.7 * k, T, 0.5, 0.12); burst(D, foam, 8 * k, 1.6, T, 'ball', 0.1); return T; },
    Bloom(S, D, k, col) { const T = 0.5, big = Math.sqrt(k), petal = [1, 0.6, 0.8];
      Sp(0, T, 'bloom_ball', (u) => { const p = lerp3(S, D, u), r = 0.25 * Math.sin(u * Math.PI); return [p[0] + Math.cos(u * 9) * r, p[1] + Math.sin(u * 9) * r + 0.1, p[2] + Math.sin(u * 9) * r * 0.5, (0.44 + 0.22 * u) * big]; }, 16); /* a whorl of leaves, corkscrewing over */
      for (let i = 0; i < 6; i++) { const o = [rnd(0.25), rnd(0.2), rnd(0.25)], at = Math.min(1, 0.12 + i * 0.13); Pt(0.05 + i * 0.06, 0.5, i % 2 ? petal : col, 'cube', (u) => { const p = lerp3(S, D, at); return [p[0] + o[0], p[1] + o[1] - u * 0.5, p[2] + o[2], 0.08 * (1 - u), u * 7]; }); }
      Sp(T, 0.85, 'bloom_burst', () => [D[0], D[1] + 0.1, D[2], 1.55 * big]); burst(D, petal, 10 * k, 1.5, T + 0.08, 'cube', 0.09); return T; },
    Stone(S, D, k, col) { const T = ELFX.Stone(S, D, k, col), big = Math.sqrt(k); /* the rocks stay blocks, like the world: paint is the dust and the shatter */
      Sp(T - 0.03, 0.8, 'stone_burst', () => [D[0], D[1] + 0.05, D[2], 1.6 * big]); return T; },
    Gale(S, D, k, col) { const T = 0.34, big = Math.sqrt(k);
      fly('gale_ball', S, D, T, big, 0.4, 0.62, 0.1, 22); for (let i = 0; i < 5; i++) { const o = rnd(0.4); Pt(i * 0.04, 0.26, WHITE, 'shard', (u) => { const p = lerp3(S, D, u); return [p[0], p[1] + o + Math.sin(u * 6 + i) * 0.12, p[2], 0.16, Math.atan2(D[0] - S[0], D[2] - S[2])]; }); }
      Sp(T, 0.9, 'gale_burst', () => [D[0], D[1] + 0.75, D[2], 1.75 * big]); /* and a whirlwind stands up where it lands */
      for (let i = 0; i < 12 * k; i++) { const a0 = Math.random() * 6.28, h0 = Math.random(); Pt(T + Math.random() * 0.2, 0.7, i % 3 ? col : WHITE, 'shard', (u) => { const h = (h0 + u * 0.8) % 1, r = (0.3 + h * 0.8) * big; return [D[0] + Math.cos(a0 + u * 14) * r, D[1] - 0.6 + h * 2.4, D[2] + Math.sin(a0 + u * 14) * r, 0.1 * (1 - u * 0.6), a0 + u * 14]; }); } return T; },
    Frost(S, D, k, col) { const T = 0.36, big = Math.sqrt(k);
      fly('frost_ball', S, D, T, big, 0.44, 0.64, 0.12, 14); for (let i = 0; i < 6; i++) { const o = [rnd(0.2), rnd(0.2), rnd(0.2)], at = Math.min(1, 0.1 + i * 0.14); Pt(0.03 + i * 0.045, 0.35, i % 2 ? col : WHITE, 'cube', (u) => { const p = lerp3(S, D, at); return [p[0] + o[0], p[1] + o[1] - u * 0.4, p[2] + o[2], 0.07 * (1 - u), u * 5]; }); } /* frost shed along the way */
      Sp(T, 0.85, 'frost_burst', () => [D[0], D[1] + 0.1, D[2], 1.6 * big]); burst(D, WHITE, 10 * k, 1.4, T, 'cube', 0.08); return T; },
    Spark(S, D, k, col) { const T = 0.3, big = Math.sqrt(k);
      for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; Pt(Math.random() * 0.2, 0.2, col, 'shard', (u) => [S[0] + Math.cos(a) * 0.7 * (1 - u), S[1] + rnd(0.5), S[2] + Math.sin(a) * 0.7 * (1 - u), 0.12, a]); } /* charge gathers */
      Sp(T - 0.1, 0.55, 'spark_bolt', () => [D[0], D[1] + 2.0, D[2], 2.6 * big, 0.85]); /* the bolt comes down out of the sky */
      Sp(T + 0.02, 0.7, 'spark_burst', () => [D[0], D[1] + 0.1, D[2], 1.45 * big]); ringOut([D[0], D[1] - 0.5, D[2]], WHITE, 10, 1.3, T, 0.25, 0.1); burst(D, col, 8 * k, 2.2, T + 0.02, 'shard', 0.1); return T; },
    Light(S, D, k, col) { const T = 0.32, big = Math.sqrt(k);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; Pt(0, 0.3, col, 'ball', (u) => [S[0] + Math.cos(a + u * 4) * 0.6 * (1 - u), S[1] + u * 1.2, S[2] + Math.sin(a + u * 4) * 0.6 * (1 - u), 0.12, a]); }
      Sp(T - 0.12, 0.7, 'light_pillar', () => [D[0], D[1] + 2.0, D[2], 2.6 * big, 0.65]); /* a pillar of light drops on it */
      Sp(T + 0.05, 0.8, 'light_burst', () => [D[0], D[1] + 0.1, D[2], 1.3 * big, 0.85]);
      for (let i = 0; i < 10 * k; i++) { const o = [rnd(0.8), 0, rnd(0.8)]; Pt(T + Math.random() * 0.3, 0.6, WHITE, 'cube', (u) => [D[0] + o[0], D[1] - 0.4 + u * 2.2, D[2] + o[2], 0.07 * (1 - u), u * 5]); } return T; },
    Void(S, D, k, col) { const T = 0.5, big = Math.sqrt(k), dark = [0.06, 0.02, 0.1];
      for (let i = 0; i < 10 * k; i++) { const a = Math.random() * 6.28, b = Math.random() * 3.14 - 1.57, r = 2.2; const o = [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r * 0.7 + 0.4, Math.sin(a) * Math.cos(b) * r]; Pt(Math.random() * 0.15, 0.42, col, 'ball', (u) => [D[0] + o[0] * (1 - u), D[1] + o[1] * (1 - u), D[2] + o[2] * (1 - u), 0.09 * (1 - u * 0.5), 0]); } /* the dark is drawn in from all round */
      Sp(0, T + 0.06, 'void_ball', (u) => [D[0], D[1] + 0.1, D[2], (0.3 + 1.0 * Math.sin(u * Math.PI * 0.6)) * big], 16); /* a hole opens on the target itself */
      Pt(0.06, T, dark, 'ball', (u) => [D[0], D[1] + 0.1, D[2], 0.62 * big * Math.sin(u * Math.PI * 0.6), 0]);
      Sp(T, 0.8, 'void_burst', () => [D[0], D[1] + 0.1, D[2], 1.7 * big]); burst(D, col, 8 * k, 1.6, T + 0.3, 'cube', 0.1); return T; },
  };
  function Pt(delay, dur, col, shape, fn) { if (fx.length < 700) fx.push({ t: -delay, dur, col, shape, fn }); }
  function ctr(e, k) { return [e.x, e.y + (e.model.height || 1) * (e.scale || 1) * k, e.z]; }
  function burst(c, col, n, sp, delay, shape, size) { for (let i = 0; i < n; i++) { const v = [rnd(sp), Math.random() * sp * 1.2, rnd(sp)], sz = (size || 0.14) * (0.6 + Math.random() * 0.8), cc = Math.random() < 0.3 ? mixc(col, WHITE, 0.6) : col; Pt(delay, 0.4 + Math.random() * 0.25, cc, shape || 'cube', (u) => [c[0] + v[0] * u, c[1] + v[1] * u - 2.2 * u * u, c[2] + v[2] * u, sz * (1 - u), u * 9]); } }
  function ringOut(c, col, n, rad, delay, dur, size) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; Pt(delay, dur, col, 'ball', (u) => { const r = rad * (1 - (1 - u) * (1 - u)); return [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r, (size || 0.16) * (1 - u * 0.8), a]; }); } }
  // A contact move sends the attacker to its target and back in half a second. On a small Kin that is a dart; on a tyrant the size of a hay cart it
  // was a body teleporting across the square and back (Alexander: "they just kind of jump from one place to another"). The big ones now put their
  // weight into ONE heavy step towards you, slower, hardly leaving the ground: the strike's own effect still lands on the target.
  const heavy = (e) => !!e && (e.isBoss || e.isLegend || e.isApex || e.keepBoss || e.finalBoss || e.kinmaster || e.citadelFirst || e.isWarden || e.isLabBoss || ((e.model && e.model.height) || 1) * (e.scale || 1) > 2.6);
  function lunge(e, to, dist, dur, hop) { if (heavy(e)) { dist = Math.min(dist, 1.5); dur = Math.max(dur, 0.6) * 1.3; hop = (hop || 0) * 0.25; }
    const dx = to.x - e.x, dz = to.z - e.z, d = Math.hypot(dx, dz) || 1; lunges.push({ e, t: 0, dur, hop: hop || 0, bx: e.x, bz: e.z, by: e.y, dx: dx / d * Math.min(dist, d - 0.6), dz: dz / d * Math.min(dist, d - 0.6) }); }
  const ELFX = {
    Flame(S, D, k, col) { const hot = [1, 0.85, 0.3]; for (let i = 0; i < 14 * k; i++) { const o = [rnd(0.25), rnd(0.25), rnd(0.25)], sz = 0.14 + i * 0.012; Pt(i * 0.022, 0.36, i % 3 ? col : hot, 'ball', (u) => { const p = lerp3(S, D, u); return [p[0] + o[0] * u * 2, p[1] + o[1] * u * 2 + Math.sin(u * Math.PI) * 0.3, p[2] + o[2] * u * 2, sz * (0.6 + u), u * 6]; }); }
      const T = 0.42; burst(D, col, 16 * k, 1.8, T, 'ball', 0.2); for (let i = 0; i < 12 * k; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.5; Pt(T + Math.random() * 0.25, 0.55, i % 2 ? hot : col, 'ball', (u) => [D[0] + Math.cos(a + u * 3) * r * (1 - u), D[1] - 0.4 + u * 2.4, D[2] + Math.sin(a + u * 3) * r * (1 - u), 0.3 * (1 - u), a]); } return T; },
    Tide(S, D, k, col) { const foam = [0.9, 0.97, 1], dx = D[0] - S[0], dz = D[2] - S[2], d = Math.hypot(dx, dz) || 1, sx = -dz / d, sz = dx / d; /* a wave rolls along the ground and breaks on the target */
      for (let i = 0; i < 22 * k; i++) { const lat = rnd(1.1), ph = Math.random() * 0.12, top = Math.random() < 0.3; Pt(ph, 0.5, top ? foam : col, 'ball', (u) => { const p = lerp3(S, D, u), w = 1 - Math.abs(lat) / 1.3; return [p[0] + sx * lat * (1 - u * 0.5), D[1] - 0.5 + (0.3 + 0.9 * u) * w * (top ? 1.15 : 0.8) + Math.sin(u * 9 + lat * 3) * 0.1, p[2] + sz * lat * (1 - u * 0.5), 0.2 + 0.25 * u, u * 3]; }); }
      const T = 0.52; burst(D, col, 14 * k, 2.2, T, 'ball', 0.2); burst(D, foam, 8 * k, 1.4, T, 'ball', 0.12); ringOut([D[0], D[1] - 0.5, D[2]], foam, 14, 1.8 * k, T, 0.5, 0.14); return T; },
    Bloom(S, D, k, col) { const petal = [1, 0.6, 0.8]; for (let i = 0; i < 16 * k; i++) { const a0 = i * 0.8; Pt(i * 0.02, 0.5, i % 4 === 0 ? petal : col, 'shard', (u) => { const p = lerp3(S, D, u), r = 0.45 * Math.sin(u * Math.PI); return [p[0] + Math.cos(a0 + u * 10) * r, p[1] + Math.sin(a0 + u * 10) * r, p[2] + Math.sin(a0 + u * 7) * r * 0.5, 0.16, a0 + u * 14]; }); }
      const T = 0.5; for (let i = 0; i < 7 * k; i++) { const a = i / 7 * 6.28, r = 0.55; Pt(T + i * 0.02, 0.7, mixc(col, [0.2, 0.4, 0.1], 0.3), 'shard', (u) => { const g = Math.min(1, u * 3); return [D[0] + Math.cos(a) * r * (1 - g * 0.5), D[1] - 0.7 + g * 1.1, D[2] + Math.sin(a) * r * (1 - g * 0.5), 0.3 * (u < 0.75 ? 1 : (1 - u) * 4), a]; }); } /* vines come up round it */
      burst(D, petal, 12 * k, 1.5, T + 0.1, 'cube', 0.1); return T; },
    Stone(S, D, k, col) { const dark = mixc(col, [0.2, 0.16, 0.12], 0.4); for (let i = 0; i < 5 * k; i++) { const o = [rnd(0.8), 0, rnd(0.8)], sz = 0.28 + Math.random() * 0.2, dl = i * 0.05; /* rocks tear out of the ground, hang, and are thrown */
        Pt(dl, 0.32, i % 2 ? col : dark, 'cube', (u) => [S[0] + o[0], S[1] - 0.8 + u * 1.9, S[2] + o[2], sz, u * 2]); Pt(dl + 0.32, 0.36, i % 2 ? col : dark, 'cube', (u) => { const p = lerp3([S[0] + o[0], S[1] + 1.1, S[2] + o[2]], D, u); return [p[0], p[1] + Math.sin(u * Math.PI) * 0.9, p[2], sz, 2 + u * 8]; }); }
      const T = 0.72; burst(D, col, 14 * k, 2, T, 'cube', 0.2); ringOut([D[0], D[1] - 0.5, D[2]], [0.75, 0.7, 0.62], 12, 1.5 * k, T, 0.45, 0.2); return T; },
    Gale(S, D, k, col) { for (let i = 0; i < 6 * k; i++) { const o = rnd(0.5); Pt(i * 0.04, 0.3, WHITE, 'shard', (u) => { const p = lerp3(S, D, u); return [p[0], p[1] + o + Math.sin(u * 6 + i) * 0.15, p[2], 0.22, Math.atan2(D[0] - S[0], D[2] - S[2])]; }); }
      const T = 0.34; for (let i = 0; i < 30 * k; i++) { const a0 = Math.random() * 6.28, h0 = Math.random(); Pt(T + Math.random() * 0.2, 0.75, i % 3 ? col : WHITE, i % 2 ? 'shard' : 'ball', (u) => { const h = (h0 + u * 0.8) % 1, r = (0.3 + h * 0.9) * k; return [D[0] + Math.cos(a0 + u * 14) * r, D[1] - 0.6 + h * 2.6, D[2] + Math.sin(a0 + u * 14) * r, 0.14 * Math.sin(u * Math.PI) + 0.03, a0 + u * 14]; }); } /* a twister stands up on the spot */ return T; },
    Frost(S, D, k, col) { const yaw = Math.atan2(D[0] - S[0], D[2] - S[2]); for (let i = 0; i < 9 * k; i++) { const o = [rnd(0.35), rnd(0.35), rnd(0.35)]; Pt(i * 0.03, 0.22, i % 2 ? col : WHITE, 'shard', (u) => { const p = lerp3(S, D, u); return [p[0] + o[0], p[1] + o[1], p[2] + o[2], 0.3, yaw]; }); }
      const T = 0.36; for (let i = 0; i < 8 * k; i++) { const a = i / 8 * 6.28, r = 0.25 + (i % 2) * 0.4, hh = 0.9 + (i % 3) * 0.4; for (let j = 0; j < 4; j++) Pt(T + i * 0.015, 0.8, j === 3 ? WHITE : col, 'cube', (u) => { const g = Math.min(1, u * 5); return [D[0] + Math.cos(a) * r, D[1] - 0.7 + j * 0.28 * hh * g, D[2] + Math.sin(a) * r, (0.3 - j * 0.06) * (u < 0.8 ? 1 : (1 - u) * 5), a]; }); } /* ice stands up out of the ground and holds a moment */
      burst(D, WHITE, 10 * k, 1.4, T, 'cube', 0.08); return T; },
    Spark(S, D, k, col) { for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; Pt(Math.random() * 0.2, 0.2, col, 'shard', (u) => [S[0] + Math.cos(a) * 0.7 * (1 - u), S[1] + rnd(0.5), S[2] + Math.sin(a) * 0.7 * (1 - u), 0.12, a]); } /* charge gathers */
      const T = 0.3; for (let f = 0; f < 2 + (k > 1 ? 1 : 0); f++) { let x = D[0] + rnd(0.6), z = D[2] + rnd(0.6); const n = 16; for (let i = 0; i < n; i++) { const u0 = i / (n - 1), y = D[1] + 8 * (1 - u0); x += (D[0] - x) * 0.25 + rnd(0.45) * (1 - u0); z += (D[2] - z) * 0.25 + rnd(0.45) * (1 - u0); const px = x, pz = z; Pt(T + f * 0.11, 0.1, f % 2 ? WHITE : col, 'ball', () => [px, y, pz, 0.34 * k, 0]); } } /* a bolt comes down, twice */
      burst(D, col, 16 * k, 2.4, T + 0.02, 'shard', 0.14); ringOut([D[0], D[1] - 0.5, D[2]], WHITE, 10, 1.3, T, 0.25, 0.12); return T; },
    Void(S, D, k, col) { const dark = [0.12, 0.05, 0.2]; for (let i = 0; i < 20 * k; i++) { const a = Math.random() * 6.28, b = Math.random() * 3.14 - 1.57, r = 2.2; const o = [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r * 0.7 + 0.4, Math.sin(a) * Math.cos(b) * r]; Pt(Math.random() * 0.15, 0.42, i % 3 ? col : dark, 'ball', (u) => { const q = 1 - u * u; return [D[0] + o[0] * q, D[1] + o[1] * q, D[2] + o[2] * q, 0.12 + 0.16 * u, a]; }); } /* the dark falls inward */
      const T = 0.5; Pt(T - 0.08, 0.3, dark, 'ball', (u) => [D[0], D[1], D[2], 1.3 * k * Math.sin(u * Math.PI), 0]); ringOut(D, col, 16, 2.2 * k, T, 0.4, 0.18); burst(D, col, 10 * k, 1.6, T, 'cube', 0.12); return T; },
    Light(S, D, k, col) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; Pt(0, 0.3, col, 'ball', (u) => [S[0] + Math.cos(a + u * 4) * 0.6 * (1 - u), S[1] + u * 1.2, S[2] + Math.sin(a + u * 4) * 0.6 * (1 - u), 0.12, a]); }
      const T = 0.32; for (let i = 0; i < 16; i++) { const y = i * 0.55; Pt(T - 0.04 + (15 - i) * 0.004, 0.42, i % 2 ? WHITE : col, 'ball', (u) => [D[0], D[1] - 0.5 + y, D[2], (0.75 * k - i * 0.012) * (1 - u * u), 0]); } /* a pillar of light drops on it */
      ringOut([D[0], D[1] - 0.5, D[2]], col, 16, 1.9 * k, T, 0.45, 0.16); for (let i = 0; i < 12 * k; i++) { const o = [rnd(0.8), 0, rnd(0.8)]; Pt(T + Math.random() * 0.3, 0.6, WHITE, 'cube', (u) => [D[0] + o[0], D[1] - 0.4 + u * 2.2, D[2] + o[2], 0.08 * (1 - u), u * 5]); } return T; },
  };
  // what an element's thrown things are made of
  const ESHAPE = { Flame: 'ball', Tide: 'ball', Bloom: 'shard', Stone: 'cube', Gale: 'shard', Frost: 'shard', Spark: 'shard', Void: 'ball', Light: 'ball' };
  // thrown pictures any element can use, in its own colour and stuff: a ray, a fall from the sky, one slow great orb, quick shots, spikes running along the ground, a drifting cloud, a ring that closes in
  const GEN = {
    beam(S, D, k, col, sh, el) { const n = 26, jag = el === 'Spark' ? 0.28 : 0; for (let i = 0; i < n; i++) { const q = i / (n - 1), o = [rnd(jag), rnd(jag), rnd(jag)]; Pt(q * 0.14, 0.42, i % 3 === 0 ? WHITE : col, 'ball', (u) => { const p = lerp3(S, D, q); return [p[0] + o[0], p[1] + o[1], p[2] + o[2], (0.2 + 0.1 * Math.sin(u * 30 + i)) * k * (u < 0.7 ? 1 : (1 - u) / 0.3), 0]; }); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; Pt(0, 0.2, col, sh, (u) => [S[0] + Math.cos(a) * 0.6 * (1 - u), S[1] + Math.sin(a) * 0.6 * (1 - u), S[2], 0.12, a]); }
      const T = 0.18; burst(D, col, 14 * k, 2, T, sh, 0.14); ringOut(D, WHITE, 10, 1.2 * k, T, 0.3, 0.1); return T; },
    rain(S, D, k, col, sh) { const T = 0.38; for (let i = 0; i < 14 * k; i++) { const o = [rnd(1.3), 0, rnd(1.3)], dl = 0.1 + Math.random() * 0.55, sz = 0.2 + Math.random() * 0.16, land = [D[0] + o[0], D[1] - 0.5, D[2] + o[2]]; Pt(dl, 0.28, i % 4 === 0 ? WHITE : col, sh, (u) => [land[0] + (1 - u) * 1.2, land[1] + (1 - u) * 7, land[2], sz, u * 4]); burst(land, col, 3, 1, dl + 0.28, 'cube', 0.08); }
      for (let i = 0; i < 6; i++) Pt(0, 0.3, col, sh, (u) => [S[0] + rnd(0.2), S[1] + u * 5, S[2] + rnd(0.2), 0.16 * (1 - u), 0]); /* it goes up before it comes down */ return T; },
    orb(S, D, k, col, sh) { const T = 0.62; Pt(0, T, col, 'ball', (u) => { const p = lerp3(S, D, u * u); return [p[0], p[1] + Math.sin(u * Math.PI) * 0.4, p[2], (0.35 + 0.5 * u) * k, 0]; }); Pt(0, T, WHITE, 'ball', (u) => { const p = lerp3(S, D, u * u); return [p[0], p[1] + Math.sin(u * Math.PI) * 0.4, p[2], (0.18 + 0.2 * u) * k, 0]; });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; Pt(0, T, i % 2 ? col : WHITE, sh, (u) => { const p = lerp3(S, D, u * u), r = 0.5 + 0.3 * u; return [p[0] + Math.cos(a + u * 16) * r, p[1] + Math.sin(u * Math.PI) * 0.4 + Math.sin(a + u * 16) * r, p[2], 0.1, a + u * 16]; }); }
      burst(D, col, 26 * k, 2.8, T, sh, 0.2); ringOut(D, WHITE, 16, 2.2 * k, T, 0.4, 0.16); ringOut([D[0], D[1] - 0.5, D[2]], col, 16, 2.6 * k, T + 0.05, 0.5, 0.14); return T; },
    volley(S, D, k, col, sh) { const yaw = Math.atan2(D[0] - S[0], D[2] - S[2]), n = Math.round(6 * k); for (let i = 0; i < n; i++) { const o = [rnd(0.35), rnd(0.35), rnd(0.35)], dl = i * 0.085, to = [D[0] + o[0], D[1] + o[1], D[2] + o[2]]; Pt(dl, 0.17, i % 2 ? col : mixc(col, WHITE, 0.5), sh, (u) => { const p = lerp3(S, to, u); return [p[0], p[1], p[2], 0.3, yaw]; }); Pt(dl, 0.17, WHITE, 'ball', (u) => { const p = lerp3(S, to, Math.max(0, u - 0.15)); return [p[0], p[1], p[2], 0.1, 0]; }); burst(to, col, 4, 1.2, dl + 0.17, 'cube', 0.09); } return 0.17; },
    ground(S, D, k, col, sh) { const n = 9, g = D[1] - 0.6; for (let i = 0; i <= n; i++) { const q = i / n, p = lerp3(S, D, q), dl = q * 0.38, last = i === n, hh = last ? 1.9 * k : 0.5 + q * 0.5; for (let j = 0; j < (last ? 7 : 2); j++) { const o = last ? [rnd(0.5), 0, rnd(0.5)] : [rnd(0.2), 0, rnd(0.2)]; Pt(dl + j * 0.01, last ? 0.7 : 0.4, j % 3 === 2 ? mixc(col, WHITE, 0.5) : col, sh === 'ball' ? 'cube' : sh, (u) => { const up = Math.min(1, u * 4); return [p[0] + o[0], g + up * hh * (0.5 + 0.5 * ((j * 7) % 3) / 2), p[2] + o[2], (last ? 0.34 : 0.22) * (u < 0.7 ? 1 : (1 - u) / 0.3), j]; }); } }
      const T = 0.4; ringOut([D[0], g + 0.1, D[2]], col, 12, 1.6 * k, T, 0.4, 0.14); burst(D, col, 10 * k, 1.6, T + 0.05, 'cube', 0.12); return T; },
    cloud(S, D, k, col, sh) { for (let i = 0; i < 26 * k; i++) { const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.9, h = rnd(0.7), dl = Math.random() * 0.2; Pt(dl, 1.1, i % 3 === 0 ? mixc(col, WHITE, 0.6) : col, i % 4 === 0 ? sh : 'ball', (u) => { const q = Math.min(1, u * 2.2), p = lerp3(S, D, q), sw = Math.max(0, u * 2.2 - 1); return [p[0] + Math.cos(a + sw * 5) * r * q, p[1] + h * q + Math.sin(u * 9 + a) * 0.1, p[2] + Math.sin(a + sw * 5) * r * q, (0.2 + 0.25 * q) * (u < 0.75 ? 1 : (1 - u) * 4), a]; }); } return 0.5; },
    ringin(S, D, k, col, sh) { const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.28; Pt(0, 0.5, i % 2 ? col : mixc(col, WHITE, 0.5), sh, (u) => { const r = 2.6 * k * (1 - u * u) + 0.1; return [D[0] + Math.cos(a + u * 7) * r, D[1] - 0.3 + Math.sin(u * Math.PI) * 0.5, D[2] + Math.sin(a + u * 7) * r, 0.24, a + u * 7 + 1.57]; }); }
      for (let i = 0; i < 6; i++) Pt(0, 0.25, col, sh, (u) => { const p = lerp3(S, D, u); return [p[0], p[1] + 1.5 * Math.sin(u * Math.PI), p[2], 0.14, 0]; });
      const T = 0.5; for (let i = 0; i < 14 * k; i++) { const o = [rnd(0.4), 0, rnd(0.4)]; Pt(T + Math.random() * 0.1, 0.5, i % 2 ? col : WHITE, sh, (u) => [D[0] + o[0], D[1] - 0.5 + u * 3, D[2] + o[2], 0.24 * (1 - u), u * 8]); } return T; },
    erupt(S, D, k, col, sh) { GEN.ground(S, D, 1.3, col, 'cube'); const T = 0.42; for (let i = 0; i < 26; i++) { const v = [rnd(1.6), 3.5 + Math.random() * 3, rnd(1.6)], sz = 0.2 + Math.random() * 0.2; Pt(T + Math.random() * 0.25, 0.9, i % 3 ? col : [1, 0.9, 0.35], 'ball', (u) => [D[0] + v[0] * u, D[1] - 0.6 + v[1] * u - 4.2 * u * u, D[2] + v[2] * u, sz * (1 - u * 0.6), u * 6]); } return T; },
    nova(S, D, k, col, sh) { Pt(0, 0.45, WHITE, 'ball', (u) => [D[0], D[1] + 2.5 * (1 - u), D[2], 0.2 + u * 0.5, 0]); const T = 0.45; Pt(T, 0.35, WHITE, 'ball', (u) => [D[0], D[1], D[2], 2.4 * Math.sin(u * Math.PI), 0]); for (let r = 0; r < 3; r++) ringOut([D[0], D[1] - 0.4 + r * 0.5, D[2]], r % 2 ? WHITE : col, 20, 3 + r, T + r * 0.07, 0.5, 0.2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; for (let j = 1; j < 6; j++) Pt(T + j * 0.02, 0.4, col, 'shard', (u) => [D[0] + Math.cos(a) * j * 0.5, D[1] + Math.sin(a * 2) * 0.3, D[2] + Math.sin(a) * j * 0.5, 0.2 * (1 - u), -a + 1.57]); } return T; },
  };
  // strikes: what the attacker does when it closes in. Each returns the seconds until it lands
  const PHYS = {
    slash(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.5); const T = 0.2, ya = Math.atan2(D[0] - S[0], D[2] - S[2]) + Math.PI / 2, ex = Math.sin(ya), ez = Math.cos(ya);
      for (let c = 0; c < 3 * k; c++) { const ang = -0.7 + (c % 3) * 0.7 + rnd(0.2); for (let i = 0; i < 9; i++) { const q = i / 8 - 0.5; Pt(T + c * 0.05 + i * 0.006, 0.22, i % 3 === 1 ? WHITE : col, 'shard', (u) => [D[0] + ex * q * 1.5 * Math.cos(ang), D[1] + q * 1.5 * Math.sin(ang) + 0.1, D[2] + ez * q * 1.5 * Math.cos(ang), 0.22 * (1 - u), ya]); } } return T + 0.05; },
    claw(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.5); const T = 0.2, ya = Math.atan2(D[0] - S[0], D[2] - S[2]) + Math.PI / 2, ex = Math.sin(ya), ez = Math.cos(ya); /* three rakes, side by side, top to bottom */
      for (let c = 0; c < 3; c++) for (let i = 0; i < 10; i++) { const q = i / 9; Pt(T + i * 0.012, 0.3, i > 6 ? WHITE : col, 'shard', (u) => [D[0] + ex * ((c - 1) * 0.36 + q * 0.3 - 0.15), D[1] + 0.8 - q * 1.5, D[2] + ez * ((c - 1) * 0.36 + q * 0.3 - 0.15), 0.26 * k * (1 - u), ya]); } return T + 0.1; },
    bite(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.55); const T = 0.3, ya = Math.atan2(D[0] - S[0], D[2] - S[2]) + Math.PI / 2, ex = Math.sin(ya), ez = Math.cos(ya); /* two rows of fangs close on it */
      for (const jaw of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 0.24; Pt(0.12, 0.34, i % 2 ? WHITE : mixc(col, WHITE, 0.5), 'cube', (u) => { const c = Math.min(1, u / 0.5), open = 1.1 * (1 - c * c) + 0.08; return [D[0] + ex * q, D[1] + jaw * open, D[2] + ez * q, (0.26 - Math.abs(q) * 0.1) * k * (u < 0.8 ? 1 : (1 - u) * 5), 0]; }); } return T; },
    rush(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.42); const T = 0.16; for (let i = 0; i < 16; i++) { const o = [rnd(0.35), rnd(0.35), rnd(0.35)]; Pt(i * 0.01, 0.3, i % 2 ? col : WHITE, 'shard', (u) => { const p = lerp3(S, D, Math.min(1, i / 16 + u * 0.3)); return [p[0] + o[0], p[1] + o[1], p[2] + o[2], 0.2 * (1 - u), Math.atan2(D[0] - S[0], D[2] - S[2])]; }); } /* streaks behind it */
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; for (let j = 1; j < 4; j++) Pt(T + j * 0.02, 0.25, j === 1 ? WHITE : col, 'shard', (u) => [D[0] + Math.cos(a) * j * 0.3, D[1] + Math.sin(a) * j * 0.3, D[2], 0.2 * k * (1 - u), a]); } return T; },
    slam(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.7, 2.2); const T = 0.3, g = [D[0], D[1] - 0.55, D[2]]; ringOut(g, col, 18, 2.4 * k, T, 0.45, 0.2); ringOut(g, WHITE, 12, 1.5 * k, T + 0.05, 0.35, 0.12); for (let i = 0; i < 10 * k; i++) { const o = [rnd(1), 0, rnd(1)]; Pt(T, 0.5, i % 2 ? col : [0.55, 0.5, 0.45], 'cube', (u) => [g[0] + o[0], g[1] + Math.sin(u * Math.PI) * 1.3, g[2] + o[2], 0.22 * (1 - u), u * 6]); } return T; },
    dive(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.75, 3.4); const T = 0.34; for (let i = 0; i < 14; i++) Pt(0.12 + i * 0.012, 0.3, i % 2 ? col : WHITE, 'shard', (u) => [D[0] + rnd(0.2), D[1] + 3.2 * (1 - i / 14) + 0.3, D[2] + rnd(0.2), 0.24 * (1 - u), 0]); burst(D, WHITE, 8 * k, 2.2, T, 'shard', 0.14); ringOut([D[0], D[1] - 0.5, D[2]], col, 14, 2 * k, T, 0.4, 0.16); return T; },
    flurry(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.8); for (let h = 0; h < 5; h++) { const c = [D[0] + rnd(0.5), D[1] + rnd(0.6), D[2] + rnd(0.5)], dl = 0.2 + h * 0.09; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; Pt(dl, 0.16, i % 2 ? WHITE : col, 'shard', (u) => [c[0] + Math.cos(a) * u * 0.5, c[1] + Math.sin(a) * u * 0.5, c[2], 0.2 * k * (1 - u), a]); } } return 0.56; },
    tail(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.6); const T = 0.28, base = Math.atan2(D[2] - S[2], D[0] - S[0]) + Math.PI; for (let i = 0; i < 18; i++) { const a = base - 1.5 + i / 17 * 3; Pt(0.18 + i * 0.007, 0.25, i % 3 ? col : WHITE, 'shard', (u) => [D[0] + Math.cos(a) * 1.0, D[1] - 0.2 + Math.sin(i / 17 * Math.PI) * 0.25, D[2] + Math.sin(a) * 1.0, 0.28 * k * (1 - u), -a]); } return T; },
    drill(src, dst, S, D, k, col, hit) { lunge(src, dst, hit ? 99 : 1.2, 0.7); for (let i = 0; i < 24; i++) { const q = i / 24; Pt(0.1 + q * 0.3, 0.25, i % 3 ? col : WHITE, 'shard', (u) => { const p = lerp3(S, D, 0.5 + q * 0.5), r = 0.6 * (1 - q); return [p[0] + Math.cos(q * 20 + u * 6) * r, p[1] + Math.sin(q * 20 + u * 6) * r, p[2], 0.18 * k * (1 - u), q * 20]; }); } return 0.42; },
  };
  // plays a move and returns the seconds until it lands. hit = false: it goes wide and nothing bursts on the target
  function playMove(src, dst, move, hit) {
    fxArt(move.elem); soundDone = false;
    const col = U.hexToRgb(ELEM_COLOR[move.elem] || '#ffffff'), k = move.sig ? 1.8 : move.tech ? 1.6 : move.grown ? 1.2 : 1; const S = ctr(src, 0.6); let D = ctr(dst, 0.5);
    /* v331 (Dude: the effect "goes literally to the side of him or behind him, it's annoying"). Two causes. A miss was drawn by aiming the whole effect a pace and a half to one side of the target, so it looked like bad aim, not a dodge:
       now every attack goes at the target, and on a miss it is the target that steps out of the way and back. And an effect centred in the middle of a body was half buried in it and read as behind: it is brought forward to the side of the body the lens is on. */
    if (camState) { const cx = camState.x - D[0], cy = camState.y - D[1], cz = camState.z - D[2], cl = Math.hypot(cx, cy, cz) || 1, fw = Math.min(0.9, Math.max(0.3, ((dst.model && dst.model.height) || 1) * (dst.scale || 1) * 0.32)); D = [D[0] + cx / cl * fw, D[1] + cy / cl * fw * 0.4, D[2] + cz / cl * fw]; }
    if (!hit) { const dx = D[0] - S[0], dz = D[2] - S[2], d = Math.hypot(dx, dz) || 1, sx = -dz / d * 1.5, sz = dx / d * 1.5, ox = dst.x, oz = dst.z; (async () => { try { await sleep(120); for (let i = 1; i <= 7; i++) { dst.x = ox + sx * i / 7; dst.z = oz + sz * i / 7; await sleep(22); } await sleep(900); for (let i = 6; i >= 0; i--) { dst.x = ox + sx * i / 7; dst.z = oz + sz * i / 7; await sleep(28); } } catch (e) {} dst.x = ox; dst.z = oz; })(); }
    if (move.kind === 'phys') { const T = (PHYS[move.fx] || PHYS.slash)(src, dst, S, D, k, col, hit);
      for (let i = 0; i < 8; i++) Pt(i * 0.015, 0.25, i % 2 ? col : WHITE, 'ball', (u) => { const p = lerp3(S, D, Math.min(1, 0.1 + i * 0.09)); return [p[0], p[1] + rnd(0.1), p[2], 0.18 * (1 - u), 0]; });
      if (hit) { burst(D, col, 12 * k, 1.8, T, ESHAPE[move.elem] || 'cube', 0.14); ringOut([D[0], D[1] - 0.4, D[2]], WHITE, 10, 1.2, T, 0.25, 0.1); }
      return T; }
    lunge(src, dst, 0.35, 0.3); const g = move.fx && move.fx !== 'own' ? GEN[move.fx] : null;
    if (move.sig) { sigArt(move.sig); if (sigReady(move.sig)) return sigPlay(move.sig, S, D, col); } /* a signature attack: its own picture and sound */
    if (PAINT[move.elem] && artReady(move.elem)) { const T = PAINT[move.elem](S, D, k, col); fxSound(move.elem, T); return T; } /* in paint, with its own recorded sound */
    return g ? g(S, D, k, col, ESHAPE[move.elem] || 'ball', move.elem) : (ELFX[move.elem] || ELFX.Light)(S, D, k, col);
  }
  function playUtil(src, move) { /* an aura climbs round the user: green for healing, stone for a guard, white wind for speed */
    const heal = /Mend|Regrowth/.test(move.name), guard = /Guard|Bulwark/.test(move.name), col = heal ? [0.5, 1, 0.5] : guard ? [0.75, 0.85, 1] : /Focus/.test(move.name) ? [1, 0.6, 0.3] : [0.9, 1, 1]; const C = ctr(src, 0.1), h = (src.model.height || 1) * (src.scale || 1);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 4, d = i * 0.012; Pt(d, 0.75, i % 3 ? col : WHITE, guard ? 'cube' : 'ball', (u) => [C[0] + Math.cos(a + u * (guard ? 1.5 : 5)) * (0.5 + h * 0.3), C[1] + (guard ? (i % 6) / 6 * h * 1.1 : u * h * 1.4), C[2] + Math.sin(a + u * (guard ? 1.5 : 5)) * (0.5 + h * 0.3), 0.13 * Math.sin(u * Math.PI) + 0.02, a]); }
    if (heal) for (let i = 0; i < 8; i++) { const o = [rnd(0.5), 0, rnd(0.5)]; Pt(0.2 + i * 0.05, 0.6, [0.7, 1, 0.7], 'cube', (u) => [C[0] + o[0], C[1] + 0.3 + u * h * 1.2, C[2] + o[2], 0.12 * (1 - u), 0]); }
  }
  function spawnFx(src, dst, elem) { if (!src || !dst || !src.model || !dst.model) return; const col = U.hexToRgb(ELEM_COLOR[elem] || '#ffffff'); (ELFX[elem] || ELFX.Light)(ctr(src, 0.6), ctr(dst, 0.5), 0.7, col); } // skirmishes in the open use the same pictures, a little smaller
  const FXMESH = { cube: (mb, c) => mb.box(-0.08, -0.08, -0.08, 0.08, 0.08, 0.08, c, 1, true), ball: (mb, c) => mb.blob(-0.085, -0.085, -0.085, 0.085, 0.085, 0.085, 1, c, { emis: true, n: 3 }), shard: (mb, c) => mb.blob(-0.035, -0.035, -0.2, 0.035, 0.035, 0.2, 1, c, { emis: true, n: 2 }), flame: (mb, c) => mb.blob(-0.06, -0.05, -0.06, 0.06, 0.32, 0.06, 1, c, { emis: true, n: 3 }) }; /* flame: a tall tongue of light, for the Power Up aura */
  function fxEntities() {
    const out = [];
    for (const f of fx) {
      if (f.t < 0) continue; const u = Math.min(1, f.t / f.dur), p = f.fn(u); if (!(p[3] > 0.004)) continue;
      const key = 'fx:' + f.shape + f.col.map(c => Math.round(c * 12)).join(',');
      out.push({ x: p[0], y: p[1], z: p[2], yaw: p[4] || 0, scale: p[3] * 6, hover: 0, skyMul: 1, isFx: true, mesh: R.entityMesh(key, (mb) => FXMESH[f.shape](mb, f.col)) });
    }
    if (glowSeq) out.push(...glowEnts());
    return out;
  }
  // ---- camera: behind your Kin, looking across at the wild one ----
  /* you step out of the picture's middle: behind your Kin, on the side away from the lens, under open sky. Where you stood is remembered and you are put back there when it is over */
  function stepAside(me, bx, bz, side) { if (!mineE) return; const P = G.player, w = G.world; if (!preSpot) preSpot = { x: P.x, y: P.y, z: P.z, yaw: P.yaw }; let indoor = false; for (let y = Math.floor(me.y) + 2; y <= Math.floor(me.y) + 8; y++) if (isSolid(w.getBlock(Math.floor(me.x), y, Math.floor(me.z)))) indoor = true;
    for (const [bk, sd] of [[2.0, 1.7], [2.8, 1.2], [1.4, 2.4], [3.4, 0.4], [4.2, 1.6]]) { const x = me.x + bx * bk - side[0] * sd * camPick.sg, z = me.z + bz * bk - side[1] * sd * camPick.sg, g0 = floorAt(x, z, me.y); if (g0 == null) continue; let open = true; for (let y = g0 + 1; y <= g0 + (indoor ? 2 : 7); y++) if (w.getBlock(Math.floor(x), y, Math.floor(z)) !== B.AIR) { open = false; break; } if (!open) continue; if (!standable(x, g0 + 1, z) || !clearWalk(P.x, P.y, P.z, x, g0 + 1, z)) continue; P.x = x; P.z = z; P.y = g0 + 1.02; P.vx = P.vy = P.vz = 0; P.yaw = Math.atan2(-(wildE.x - x), -(wildE.z - z)); return; } }
  function camera(dt, mobile) {
    if (!wildE) return null;
    const gs = glowSeq, me = gs && mineE ? { x: gs.bx, y: gs.by, z: gs.bz, model: mineE.model, scale: gs.s0 } : (mineE || { x: G.player.x, y: G.player.y, z: G.player.z, model: { height: 1.8, scale: 1 } }); /* while it glows your Kin is up in the air: the camera's own post is worked out from where it stood */
    const dx = wildE.x - me.x, dz = wildE.z - me.z, d = Math.hypot(dx, dz) || 1;
    const bx = -dx / d, bz = -dz / d; // back direction
    const side = [-bz, bx];
    const mh = (me.model.height || 1) * (me.scale || 1), wh = (wildE.model.height || 1) * (wildE.scale || 1); /* a model's height already has its size in it: multiplying by model.scale again put the middle of a big one (a Tyrannorex) forty blocks up, and the view went to the sky */
    let cx = me.x + bx * 1.4 + side[0] * 2.8, cz = me.z + bz * 1.4 + side[1] * 2.8, cy = me.y + Math.max(1.2, mh * 0.7) + 0.6;
    { /* pulled back and up so both of them are in the picture whole, on whichever side has nothing in the way: no trunk, no leaves between the lens and either one. The choice is made once and kept, so the view does not hop about */
      const big = Math.max(mh, wh), back = 2.1 + big * 0.65 + d * 0.18, out = 2.5 + big * 0.42 + d * 0.1, up = Math.max(1.5, mh * 0.8) + 0.9 + big * 0.3;
      if (camPick && camPick.w === wildE && camPick.fixed && !camPick.placed) { camPick.placed = true; stepAside(me, bx, bz, side); }
      if (!camPick || camPick.w !== wildE) { let best = null; for (const lift of [1, 1.35, 1.8, 2.4]) { for (const sg of [1, -1]) { const x = me.x + bx * back + side[0] * out * sg, z = me.z + bz * back + side[1] * out * sg, y = me.y + up * lift; if (isSolid(G.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)))) continue; if (sight(x, y, z, me.x, me.y + mh * 0.6, me.z) && sight(x, y, z, wildE.x, wildE.y + wh * 0.6, wildE.z)) { best = { sg, lift }; break; } } if (best) break; } camPick = Object.assign({ w: wildE }, best || { sg: 1, lift: 2.4 });
        stepAside(me, bx, bz, side); }
      { const c = camAt(me.x, me.y, me.z, (me.model.height || 1) * (me.scale || 1), (wildE.model.height || 1) * (wildE.scale || 1), camPick.sg, camPick.lift); cx = c[0]; cy = c[1]; cz = c[2]; if (!camPick.fixed) { /* no clean spot was found (a low cellar, a tight cave): come in along the line to your Kin until the lens is in the open and can see it */ for (let t = 1; t >= 0.25; t -= 0.08) { const x = me.x + (c[0] - me.x) * t, y = me.y + mh * 0.7 + (c[1] - me.y - mh * 0.7) * t, z = me.z + (c[2] - me.z) * t; if (!isSolid(G.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))) && sight(x, y, z, me.x, me.y + mh * 0.6, me.z)) { cx = x; cy = y; cz = z; break; } } } } } /* the very spot that was checked when the place was chosen */
    // keep the camera out of blocks
    for (let i = 0; i < 6 && isSolid(G.world.getBlock(Math.floor(cx), Math.floor(cy), Math.floor(cz))); i++) { cx -= bx * 0.4; cz -= bz * 0.4; cy += 0.3; }
    const lx = (me.x + wildE.x) / 2, lz = (me.z + wildE.z) / 2, ly = (me.y + mh * 0.5 + wildE.y + wh * 0.5) / 2 + (gs ? gs.lift * 0.4 : 0);
    const ddx = lx - cx, ddz = lz - cz, ddy = ly - cy;
    let yaw = Math.atan2(-ddx, -ddz), pitch = Math.atan2(ddy, Math.hypot(ddx, ddz)) - (mobile && !gs ? 0.37 : 0.08); /* on a phone the lower half is the move panel: look further down so your own Kin clears it */
    if (mobile && !gs && !filmCam && !(snareState && snareState.net && snareState.net.base)) { /* v354: and a foe far taller than your Kin (the Duneshrike stands six blocks) had its head off the top of an upright screen, where only the upper half is open.
         What has to fit in that half is everything from your Kin's feet to the top of the other one. If it does not, the lens steps back along its own line until it does; then it looks up just enough to bring the top of the tall one under the hearts,
         and never so far that your own Kin goes down behind the panel */
      const fit = () => [Math.atan2(wildE.y + wh + 0.25 - cy, Math.hypot(wildE.x - cx, wildE.z - cz) || 1), Math.atan2(me.y + mh * 0.15 - cy, Math.hypot(me.x - cx, me.z - cz) || 1)]; let [aT, aM] = fit(), moved = false;
      for (let i = 0; i < 8 && aT - aM > 0.5; i++) { const nx = cx + (cx - lx) * 0.1, nz = cz + (cz - lz) * 0.1, ny = cy + 0.18; if (isSolid(G.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz)))) break; cx = nx; cz = nz; cy = ny; moved = true; [aT, aM] = fit(); }
      if (moved) pitch = Math.atan2(ly - cy, Math.hypot(lx - cx, lz - cz)) - 0.37;
      const lo = aT - 0.58, hi = aM - 0.05; if (pitch < lo) pitch = lo <= hi ? lo : Math.max(pitch, (lo + hi) / 2); }
    // throwing the net, you stand square in front of it and it fills the upper part of the view: your own eyes, a few paces back, looking a little down
    if (snareState && snareState.net && snareState.net.base) { const b = snareState.net.base, cd = snareState.camDir || [1, 0], ex = cd[0], ez = cd[1], el2 = 1, D = 3.6 + wh * 1.9; cx = b.x - ex / el2 * D; cz = b.z - ez / el2 * D; cy = wildE.y + wh * 0.55 + 1.1; const hd0 = netHead(wildE); if (hd0) { const Dh = 5.5 + wh * 0.55; cx = b.x - ex * Dh; cz = b.z - ez * Dh; cy = hd0.y - wh * 0.22; } /* a big one: stand closer and look up at the head */
      for (let i = 0; i < 6 && isSolid(G.world.getBlock(Math.floor(cx), Math.floor(cy), Math.floor(cz))); i++) cy += 0.4;
      const hd1 = netHead(wildE), tx = (hd1 ? hd1.x : b.x) - cx, tz = (hd1 ? hd1.z : b.z) - cz, ty = hd1 ? hd1.y - wh * 0.12 - cy : wildE.y - wh * 0.9 - cy; yaw = Math.atan2(-tx, -tz); pitch = Math.atan2(ty, Math.hypot(tx, tz)); }
    if (filmCam) { const F = filmCam(), ox = cx, oy = cy, oz = cz; cx += (F[0] - cx) * F[3]; cz += (F[2] - cz) * F[3]; if (isSolid(G.world.getBlock(Math.floor(cx), Math.floor(cy), Math.floor(cz)))) { cx = ox; cy = oy; cz = oz; } const tx = F[0] - cx, ty = F[1] - cy, tz = F[2] - cz; yaw = Math.atan2(-tx, -tz); pitch = Math.atan2(ty, Math.hypot(tx, tz)) - (mobile ? 0.3 : 0.05); } /* the film: the same safe spot, drawn in a third of the way and looking at the one being caught, then at your hand */
    if (gs && gs.cam) { const F = gs.cam; cx = F[0]; cy = F[1]; cz = F[2]; const tx = F[3] - cx, ty = F[4] - cy, tz = F[5] - cz; yaw = Math.atan2(-tx, -tz); pitch = Math.atan2(ty, Math.hypot(tx, tz)); } /* v338 the glow: the camera has left its post and is going round your Kin */
    if (!camState) { const e = G.player.eye(); camState = { x: e.x, y: e.y, z: e.z, yaw: G.player.yaw, pitch: G.player.pitch }; }
    let snap = false; if (gs && gs.cam && gs.cut) { gs.cut = false; snap = true; }
    if (gs && !gs.cam && gs.ret && !gs.retDone) { gs.retDone = 1; /* going back to the fight's own post: the same rule, a walk if the way is open and a cut if it is not */ try { const hm = (mineE && mineE.model && mineE.model.height || 1) * (gs.s0 || 1), A = [camState.x, camState.y, camState.z], Bp = [cx, cy, cz]; if (!segClear(A, Bp, [mineE.x, mineE.y + hm * 0.5, mineE.z], Math.max(0.6, hm * 0.75) + 1.3) || !segClear(A, Bp, [wildE.x, wildE.y + wh * 0.5, wildE.z], Math.max(0.45, wh * 0.65) + 1.0) || Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]) > 7) snap = true; } catch (er) {} }
    const k = snap ? 1 : Math.min(1, dt * (gs && gs.cam ? gs.camK : gs && gs.ret ? gs.ret : filmCam ? 2.2 : 5));
    camState.x += (cx - camState.x) * k; camState.y += (cy - camState.y) * k; camState.z += (cz - camState.z) * k;
    let kL = k; if (gs && gs.cam && !snap) { /* while the glow has the camera it looks at its subject from wherever the lens has got to, so the subject stays in the picture while the lens is on its way: the turn of the head used to trail the move */ const F = gs.cam, tx = F[3] - camState.x, ty = F[4] - camState.y, tz = F[5] - camState.z; yaw = Math.atan2(-tx, -tz); pitch = Math.atan2(ty, Math.hypot(tx, tz)); kL = Math.min(1, dt * 14); }
    let dy = yaw - camState.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    camState.yaw += dy * kL; camState.pitch += (pitch - camState.pitch) * kL;
    const sk = shakeT > 0 ? shakeT * 0.55 : 0; /* a hit shakes the view */
    /* v335 (Dude, from his phone, the first fight: "when I do some attacks, the whole ground will go transparent"). A hit shook the lens half a block any way, down included, and a lens that sat low on a slope went under the turf:
       from underneath the ground is not drawn, so it vanished for as long as the shake lasted. The shake only ever lifts now, and the lens is held above the real ground under it whatever else happens. */
    let ox = camState.x + rnd(sk), oy = camState.y + Math.abs(rnd(sk)), oz = camState.z + rnd(sk); try { const gy = G.world.groundY(Math.floor(ox), Math.floor(oz), Math.floor(oy) + 6); if (gy != null && oy < gy + 2.1) { oy = gy + 2.1; if (camState.y < gy + 2.0) camState.y = gy + 2.0; } } catch (er) {}
    return { x: ox, y: oy, z: oz, yaw: camState.yaw + rnd(sk * 0.05), pitch: camState.pitch + rnd(sk * 0.05) };
  }
  function tick(dt) {
    const fdt = G.fxHold != null ? 0 : dt; /* a test can stop the pictures to look at them: Battle.fxAt(seconds) */
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += fdt; if (f.t > f.dur) fx.splice(i, 1); }
    for (let i = spr.length - 1; i >= 0; i--) { const f = spr[i]; f.t += fdt; if (f.t > f.dur) spr.splice(i, 1); }
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    filmClock += dt; if (glowSeq) glowStep(dt);
    for (let i = faints.length - 1; i >= 0; i--) { const F = faints[i]; F.t += dt; const u = Math.min(1, F.t / 0.7); F.e.scale = F.s0 * (1 - u * u * 0.85); if (u >= 1) faints.splice(i, 1); }
    for (let i = lunges.length - 1; i >= 0; i--) { const L = lunges[i]; L.t += dt; const u = Math.min(1, L.t / L.dur), q = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65, e2 = q * q * (3 - 2 * q); L.e.x = L.bx + L.dx * e2; L.e.z = L.bz + L.dz * e2; if (L.hop) L.e.y = L.by + L.hop * Math.sin(Math.min(1, u / 0.4) * Math.PI); if (u >= 1) { L.e.x = L.bx; L.e.z = L.bz; L.e.y = L.by; lunges.splice(i, 1); } }
    if (!active) return;
    if (surgeK && mineE && mineE.model && fdt > 0) { /* the aura: gold flames licking up all round it, white at their tips, and now and then lightning crawling over it */
      auraT += dt; const h = (mineE.model.height || 1) * (mineE.scale || 1), w = Math.max(0.5, h * 0.45);
      while (auraT > 0.018) { auraT -= 0.018; const a = Math.random() * 6.283, rr = w * (0.75 + Math.random() * 0.35), x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr, y0 = Math.random() * h * 0.6, tall = h * (0.6 + Math.random() * 0.6), cx = mineE.x, cy = mineE.y, cz = mineE.z; Pt(0, 0.5 + Math.random() * 0.25, Math.random() < 0.3 ? WHITE : Math.random() < 0.5 ? GOLD : GOLD2, 'flame', (u) => [cx + x0 * (1 - u * 0.75), cy + y0 + u * tall, cz + z0 * (1 - u * 0.75), w * 0.32 * (1 - u * 0.7) + 0.04, 0]);
        if (Math.random() < 0.16) { const b0 = [cx + Math.cos(a) * w * 0.8, cy + Math.random() * h, cz + Math.sin(a) * w * 0.8], seg = []; let q = b0; for (let k = 0; k < 5; k++) { q = [q[0] + rnd(0.35), q[1] + rnd(0.4), q[2] + rnd(0.35)]; seg.push(q); } seg.forEach((q, k) => Pt(k * 0.012, 0.18, k % 2 ? WHITE : [1, 1, 0.55], 'shard', (u) => [q[0], q[1], q[2], 0.14 * (1 - u * 0.5), k * 1.7])); } } }
    if (mineE && mineE.hitT > 0) mineE.hitT -= dt;
    if (wildE && wildE.hitT > 0) wildE.hitT -= dt;
  }
  function abort() { if (!active) return; const e = wildE; end('ran'); if (e) e.cool = 60; } // test hook: walk away from a fight
  // the same arithmetic for fights in the open: the live skirmish between your Kin and a wild one uses the battle's numbers
  function calcDamage(att, def, move) { att.buffs = att.buffs || buffs(); def.buffs = def.buffs || buffs(); return damage(att, def, move); }
  function dodges(att, def) { att.buffs = att.buffs || buffs(); def.buffs = def.buffs || buffs(); return Math.random() > (move0(att).acc || 0.95) || Math.random() < dodgeChance(att, def); }
  function move0(k) { return KIN.moves(k)[0]; }
  function fxAt(elem, t, k) { fx.length = 0; spr.length = 0; G.fxHold = null; if (elem == null) return; playMove(mineE, wildE, SIGFX[elem] ? { elem: 'Light', kind: 'spec', sig: elem } : { elem, kind: 'spec', tech: k === true }, true); for (const L of [fx, spr]) for (let i = L.length - 1; i >= 0; i--) { L[i].t += t; if (L[i].t > L[i].dur) L.splice(i, 1); } G.fxHold = 1; } /* test: an element's attack, stopped t seconds in */
  function fxTest(elem, kind, tech, hit) { if (!mineE || !wildE) return -1; return kind === 'util' ? (playUtil(mineE, { name: elem }), 0) : playMove(mineE, wildE, { elem, kind, tech: tech === true, fx: typeof tech === 'string' ? tech : undefined }, hit !== false); } // test hook
  return { line: () => (active && mineE && wildE ? [mineE.x, mineE.z, wildE.x, wildE.z] : null), /* where the two of them are squared up, for anyone who has to keep out from between */ _glowSeq: () => glowSeq, _sight: (...a) => sight(...a), _armGlow: () => { glowArm = true; }, _glowNow: () => glowMoment(), _glowT: () => (glowSeq ? glowSeq.t : -1), _glowReady: (i) => { try { return glowReady(KIN.moves(mine).filter(m => m.kind !== 'util' && m.power)[i || 0]); } catch (e) { return String(e); } }, _catchFilm: (f) => catchFilm(f), get surge() { return { on: !!surgeK, mine: surged(mine), shield: surgeShield, n: surgeN(), busy, active }; }, cantLink, _cd: { wait: cdWait, heal: healAmt, use: (k, n) => { cdOf(k).at[n] = turn; }, tick: () => ++turn, pick: () => wildChoose() }, get bossFight() { return !!(active && wildE && (bossKin() || wildE.finalBoss || wildE.isLegend || wildE.isApex || wildE.isMythic || wildE.isWarden || wildE.isLabBoss)); }, get net() { return snareState && snareState.net; }, fxTest, init, start, _end: (r) => end(r), tick, camera, fxEntities, fxSprites, artReady, sigReady, sigArt, fxAt, get fxSound() { return soundDone; }, spawnFx, calcDamage, dodges, abort, get active() { return active; }, get mineEntity() { return mineE; }, get wildEntity() { return wildE; } };
})();
