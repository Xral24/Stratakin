/* THE RUST YARD (v188). Dude, 13 Dec 2026: "certain missions where being invisible is really, really useful ... something that you could try doing time and time again, you just can't do it
   because there are too many ... then you hear of this thing and you're able to catch it, then you can do it in discreet mode".
   What the Rustcoats take goes here: a palisade yard out past Maren's village, with a fire on its watchtower you can see at night. The Kin are caged along the back wall, behind a gate
   held by one lock. The keys hang on a post in the lit middle of the yard, and Grist, who runs the yard, sits beside them and does not look away. Four men walk the yard.
   Get seen and you are thrown out of the gate; there are far too many of them to fight. Every time you come back you can try again, and Grist says a little more than he means to.
   With Veilwisp you can walk straight past all of them: take the keys from beside Grist, open the lock, and every Kin in the yard runs for home.
   State: G.stats.yard = { at, built, tries, keys, done, told }. Only in games begun with the v3 opening, and only once the Rustcoats have shown themselves. */
const Yard = (() => {
  let G = null, men = [], grist = null, tick = 0, cageKin = [], openT = 0, caughtUntil = 0, beacon = null;
  const S = () => G.stats.yard || (G.stats.yard = { tries: 0 });
  const W = () => G.world;
  const rustSeen = () => { const r = G.stats.rust; return !!(r && (r.wins + r.losses) > 0); };
  const on = () => !!(G && G.stats && G.stats.first && G.stats.first.v === 3 && G.worldId === 'earth' && rustSeen());
  function init(g) { G = g; men = []; grist = null; tick = 0; cageKin = []; openT = 0; caughtUntil = 0; beacon = null; }
  const L = (P, lx, lz) => { const ca = Math.cos(P.a), sa = Math.sin(P.a); return [P.x + lx * ca + lz * sa, P.z - lx * sa + lz * ca]; };
  const Li = (P, lx, lz) => L(P, lx, lz).map(Math.round);
  const fwd = (P, lx, lz) => { const ca = Math.cos(P.a), sa = Math.sin(P.a); return [lx * ca + lz * sa, -lx * sa + lz * ca]; };

  /* where: well out from Maren's village, on level dry ground, away from every town. Picked from the land's shape, so no chunks are needed to choose it */
  function site() { const s = S(); if (s.at) return s.at; const h0 = (typeof Home !== 'undefined' && Home.site && Home.site()) || null; if (!h0) return null;
    const w = W(), h = (x, z) => w.colInfo(Math.floor(x), Math.floor(z)).h; let towns = []; try { towns = Village.townList(); } catch (e) {}
    const a0 = (h0.a || 0) + Math.PI * 0.6; let best = null, bs = 1e9;
    for (let i = 0; i < 40; i++) for (const d of [100, 125, 150, 175, 200, 230]) { const a = a0 + (i % 2 ? 1 : -1) * Math.floor((i + 1) / 2) * 0.16, x = h0.x + Math.sin(a) * d, z = h0.z + Math.cos(a) * d;
      if (towns.some(v => Math.hypot(v.x - x, v.z - z) < 70)) continue; let lo = 1e9, hi = -1e9, sum = 0, n = 0; for (let dx = -24; dx <= 24; dx += 6) for (let dz = -24; dz <= 24; dz += 6) { const ci = w.colInfo(Math.floor(x + dx), Math.floor(z + dz)), v = ci.h; lo = Math.min(lo, v); hi = Math.max(hi, v); sum += v; n++; if (ci.river) lo = -1e9; }
      if (lo < SEA + 2) continue; /* dry land only. Then the lowest, levellest meadow wins: no mountain tops, no cliffs cut round it */ const sc = (hi - lo) * 3 + Math.max(0, hi - SEA - 16) * 4 + Math.abs(sum / n - SEA - 8) * 0.3 + Math.abs(i) * 0.05 + d * 0.01; if (sc < bs) { bs = sc; best = { x: Math.round(x), z: Math.round(z), a: Math.atan2(x - h0.x, z - h0.z) }; } }
    if (!best) return null; s.at = best; return best; }

  // ---------- building ----------
  function build() { const s = S(), P = site(); if (!P) return false; if (s.built) return true; const w = W();
    const [cx, cz] = Li(P, 0, 0); w.ensureAround(Math.floor(cx / CH), Math.floor(cz / CH), 2, 99);
    const hs = []; for (let dx = -12; dx <= 12; dx += 4) for (let dz = -12; dz <= 12; dz += 4) { const g = w.groundY(cx + dx, cz + dz); if (g != null) hs.push(g); } hs.sort((a, b) => a - b); const y = (hs[hs.length >> 1] || SEA + 4) + 1; P.y = y;
    const set = (x, yy, z, b) => w.setBlock(x, yy, z, b);
    for (let lx = -20; lx <= 20; lx++) for (let lz = -22; lz <= 20; lz++) { const [x, z] = Li(P, lx, lz); for (let k = y - 5; k < y - 1; k++) { const b = w.getBlock(x, k, z); if (b === B.AIR || b === B.WATER || b === B.LEAVES) set(x, k, z, B.DIRT); }
      const inside = Math.abs(lx) <= 16 && lz >= -16 && lz <= 16; set(x, y - 1, z, inside ? B.GRAVEL : B.GRASS); for (let k = y; k < y + 12; k++) set(x, k, z, B.AIR); }
    for (let lx = -16; lx <= 16; lx++) for (let lz = -16; lz <= 16; lz++) { const edge = Math.abs(lx) === 16 || Math.abs(lz) === 16; if (!edge) continue; const gate = Math.abs(lx) <= 1 && (lz === -16 || lz === 16); const [x, z] = Li(P, lx, lz);
      for (let k = 0; k < 4; k++) set(x, y + k, z, gate ? (lz === 16 ? B.PLANKS : B.AIR) : B.PALISADE); }
    /* the shed, the lamps, the cage floor, the tower */ for (let lx = -14; lx <= -9; lx++) for (let lz = -6; lz <= 2; lz++) { const [x, z] = Li(P, lx, lz), edge = lx === -14 || lx === -9 || lz === -6 || lz === 2; for (let k = 0; k < 3; k++) set(x, y + k, z, edge && !(lx === -9 && lz === -2 && k < 2) ? B.PLANKS : B.AIR); set(x, y + 3, z, B.SLATE); }
    for (const [lx, lz] of [[-4, -1], [4, -1], [-4, 5], [4, 5], [-6, 12], [6, 12], [0, -13]]) { const [x, z] = Li(P, lx, lz); set(x, y, z, B.LAMP); }
    for (let lx = -11; lx <= 11; lx++) for (let lz = 10; lz <= 15; lz++) { const [x, z] = Li(P, lx, lz); set(x, y - 1, z, B.COBBLE); }
    { const [x, z] = Li(P, 12, -12); for (let k = 0; k < 9; k++) for (const [ox, oz] of [[0, 0]]) set(x + ox, y + k, z + oz, B.LOG); for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) set(x + ox, y + 9, z + oz, B.PLANKS); }
    s.built = true; try { G.meshPass(99); } catch (e) {} return true; }
  function openGate() { const P = S().at; if (!P) return; for (let lx = -1; lx <= 1; lx++) { const [x, z] = Li(P, lx, 16); for (let k = 0; k < 4; k++) W().setBlock(x, P.y + k, z, B.AIR); } try { G.meshPass(99); } catch (e) {} }

  // ---------- the men ----------
  /* four routes, in yard coordinates; each man walks his loop and looks where he walks. One stands at the gate and looks out */
  const ROUTES = [[[-12, -12], [12, -12], [12, -3], [-12, -3]], [[12, 8], [-12, 8], [-12, 3], [12, 3]], [[-10, 9], [10, 9]], [[0, -18]]];
  function spawnMen() { const P = S().at; if (!P || men.length || S().done) return;
    ROUTES.forEach((r, i) => { const [x, z] = L(P, r[0][0], r[0][1]); const n = Village.makeNpc(960 + i, 'explorer', Math.floor(x), Math.floor(z), ['Rennick', 'Moss', 'Tull', 'Varga'][i] + ' of the Rustcoats', null, P.y, 'bandit', 'land', false);
      n.wander = false; n.tag = 'Rustcoat'; n.route = r; n.leg = 0; n.onTalk = () => { caught(n); }; try { Rust.coat(n, i % 2); } catch (e) {} Village.addLoose(n); men.push(n); });
    { const [x, z] = L(P, 0, 4.2); grist = Village.makeNpc(964, 'keeper', Math.floor(x), Math.floor(z), 'Grist', null, P.y, 'bandit', 'land', false); grist.wander = false; grist.tag = 'runs the yard'; grist.x = x; grist.z = z;
      const f = fwd(P, 0, -1); grist.yaw = Math.atan2(f[0], f[1]); grist.onTalk = () => caught(grist); try { Rust.coat(grist, 0); grist.scale = 1.25; } catch (e) {} Village.addLoose(grist); } }
  function clearMen() { for (const n of men) Village.dropLoose(n); men = []; if (grist) Village.dropLoose(grist); grist = null; }
  function walk(dt) { const P = S().at; for (const n of men) { const r = n.route; if (r.length < 2) { const f = fwd(P, 0, -1); n.yaw = Math.atan2(f[0], f[1]); continue; }
      const [tx, tz] = L(P, r[(n.leg + 1) % r.length][0], r[(n.leg + 1) % r.length][1]); const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if (d < 0.3) { n.leg = (n.leg + 1) % r.length; continue; }
      const v = Math.min(d, 1.5 * dt); n.x += dx / d * v; n.z += dz / d * v; n.tx = n.x; n.tz = n.z; n.yaw = Math.atan2(dx, dz); n.moving = true; } }

  /* seen: they do not fight you one at a time. They all come, and you are out of the gate */
  function sees(n, p, range, cone) { const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(p.y - n.y) > 4) return false; if (d < 1.6) return true; return (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / d > cone; }
  const LINES = [
    ['Rennick: Oi! Grist! Got one!', 'Grist: Course you have. Out with it.', 'Grist: Count us, stranger. Then count your Kin. Then go home.'],
    ['Grist: Back again. You are like a fox at a henhouse.', 'Grist: The keys are right here. Every man in this yard is looking at them. I am looking at them.', 'Grist: Out.'],
    ['Grist: Third time. I like you. I still throw you out.', 'Grist: Nobody has walked past me in eleven years. Not one I could see.', 'Grist: Out.'],
    ['Grist: Again?', 'Grist: Bring an army. Bring a ghost. Out.']];
  function caught(by) { const s = S(), P = s.at, p = G.player; if (performance.now() < caughtUntil || s.done || !P) return; caughtUntil = performance.now() + 3000; s.tries = (s.tries || 0) + 1; const had = s.keys; s.keys = 0;
    UI.sfx && UI.sfx('bad'); p.frozen = true;
    Dialogue.show('Grist', LINES[Math.min(s.tries, LINES.length) - 1].concat(had ? ['Grist: And I will have those back. Thank you.'] : []), () => { const [x, z] = L(P, 0, -26), f = fwd(P, 0, -1); p.x = x; p.z = z; const g = W().groundY(Math.floor(x), Math.floor(z)); p.y = (g == null ? P.y : g) + 1.2; p.vx = p.vz = 0; p.yaw = Math.atan2(f[0], f[1]) + Math.PI; p.frozen = false; }); }

  // ---------- the caged Kin ----------
  function kinEnt(sp, x, y, z) { try { const m = KIN.model(sp, 1); return { kin: null, model: m, mesh: R.entityMesh('kin:' + KIN.meshKey(sp, 1), (mb) => KIN.buildMesh(mb, m)), scale: 0.9, hover: m.hover || 0, skyMul: 1, x, y, z, yaw: 0, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 7, air: 0 } }; } catch (e) { return null; } }
  function fillCages() { const P = S().at; if (cageKin.length || !P) return; const pool = KIN.dex('earth').filter(q => !q.noWild && !q.legend && !q.mythic && !q.dino && !q.boss && (q.rarity || 0) <= 1);
    for (let i = 0; i < 4; i++) { const sp = pool[(i * 7 + 3) % pool.length]; const [x, z] = L(P, -7.5 + i * 5, 12.6); const e = kinEnt(sp, x, P.y, z); if (e) { const f = fwd(P, 0, -1); e.yaw = Math.atan2(f[0], f[1]); e.cage = i; cageKin.push(e); } } }

  // ---------- update ----------
  function update(dt) { if (!on()) { if (men.length || grist) clearMen(); return; } const s = S(), p = G.player; tick -= dt;
    const P = site(); if (!P) return; const [cx, cz] = L(P, 0, 0), d = Math.hypot(p.x - cx, p.z - cz);
    if (!s.built) { if (d < 110 && tick <= 0) { tick = 1; build(); } return; }
    if (P.y == null) return;
    if (d > 120) { if (men.length || grist) clearMen(); cageKin = []; return; }
    if (!s.done) { spawnMen(); fillCages(); walk(dt);
      const hidden = typeof Veil !== 'undefined' && Veil.hidden(), busy = (typeof Battle !== 'undefined' && Battle.active) || Dialogue.active() || performance.now() < caughtUntil;
      if (!hidden && !busy && d < 26) { const sneak = !!p.sneak, night = R.nightOf ? R.nightOf() : 0, r = (sneak ? 5.5 : 8.5) * (1 - 0.25 * night);
        for (const n of men) if (sees(n, p, r, 0.5)) { caught(n); break; }
        if (grist && performance.now() >= caughtUntil && Math.hypot(p.x - grist.x, p.z - grist.z) < 7) caught(grist); } }
    if (openT > 0) { openT += dt; const [gx, gz] = L(P, 0, 24); for (const e of cageKin) { const k = Math.min(1, Math.max(0, (openT - e.cage * 0.35) / 4)); if (!e.x0) { e.x0 = e.x; e.z0 = e.z; } e.x = e.x0 + (gx - e.x0) * k; e.z = e.z0 + (gz - e.z0) * k; e.yaw = Math.atan2(gx - e.x0, gz - e.z0); }
      if (openT > 6) { cageKin = []; openT = 0; } } }

  // ---------- the keys and the lock ----------
  function keysAt() { const P = S().at; return L(P, 0, 2); }
  function lockAt() { const P = S().at; return L(P, 0, 14.6); }
  function tap(p) { if (!on()) return false; const s = S(); if (!s.built || s.done || !s.at) return false;
    const [kx, kz] = keysAt(); if (!s.keys && Math.hypot(p.x - kx, p.z - kz) < 2.4) { if (typeof Veil !== 'undefined' && Veil.hidden()) { s.keys = 1; UI.sfx && UI.sfx('gift'); UI.toast('The keys come off the hook without a sound. Grist does not even blink.', 'good'); } else caught(grist || men[0]); return true; }
    const [lx, lz] = lockAt(); if (Math.hypot(p.x - lx, p.z - lz) < 2.6) { if (!s.keys) { UI.toast('A Black Link lock. It wants a key.'); return true; } free(); return true; }
    return false; }
  function free() { const s = S(); s.done = 1; s.keys = 0; openGate(); openT = 0.01; UI.sfx && UI.sfx('quest'); G.shards += 150; if (typeof Veil !== 'undefined') Veil.breakOff();
    Dialogue.show('Grist', ['...', 'Grist: The gate. Who opened the — RENNICK!', 'Every cage in the yard is open, and every Kin in it is already through the back gate and gone, the way they came.', 'Grist: Find them! All of you! Find them!'], () => { clearMen(); UI.toast('They are going home. 150 Shards from the strongbox under the lock.', 'good'); }); }

  // ---------- what you see ----------
  function entities() { if (!on()) return []; const s = S(), P = s.at; if (!P || !s.built || P.y == null) return []; const out = cageKin.slice(), y = P.y;
    const st = (key, lx, lz, fn, extra) => { const [x, z] = L(P, lx, lz); return Object.assign({ x, y, z, yaw: P.a, scale: 1, hover: 0, skyMul: 1, mesh: R.entityMesh('yard:' + key, fn) }, extra || {}); };
    const iron = [0.22, 0.22, 0.25], wood = [0.42, 0.3, 0.18], gold = [1, 0.8, 0.3], rust = [0.62, 0.26, 0.12];
    if (!s.done) for (let i = 0; i < 4; i++) out.push(st('cage', -7.5 + i * 5, 12.6, (mb) => { mb.blob(-1.6, 0, -1.4, 1.6, 0.15, 1.4, 0.1, iron, { n: 2 }); mb.blob(-1.6, 2.2, -1.4, 1.6, 2.35, 1.4, 0.1, iron, { n: 2 }); for (let k = 0; k <= 8; k++) { const x = -1.5 + k * 0.375; mb.tube([[x, 0.1, -1.35], [x, 2.25, -1.35]], [0.04, 0.04], iron, { segs: 4 }); mb.tube([[x, 0.1, 1.35], [x, 2.25, 1.35]], [0.04, 0.04], iron, { segs: 4 }); } for (const x of [-1.55, 1.55]) for (let k = 0; k <= 6; k++) { const z = -1.35 + k * 0.45; mb.tube([[x, 0.1, z], [x, 2.25, z]], [0.04, 0.04], iron, { segs: 4 }); } }));
    out.push(st('lock' + (s.done ? 'o' : ''), 0, 14.6, (mb) => { mb.blob(-0.3, 0.6, -0.2, 0.3, 1.2, 0.2, 0.2, [0.12, 0.1, 0.12], { n: 2 }); mb.ball(0, 0.95, -0.22, 0.07, s.done ? [0.3, 0.3, 0.3] : [0.7, 0.3, 1], { emis: !s.done, n: 2 }); }));
    if (!s.keys && !s.done) out.push(st('keys', 0, 2, (mb) => { mb.tube([[0, 0, 0], [0, 1.6, 0]], [0.07, 0.06], wood, { segs: 5 }); mb.tube([[0, 1.5, 0], [0, 1.5, -0.3]], [0.03, 0.03], iron, { segs: 4 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; mb.ball(Math.cos(a) * 0.12, 1.32 + Math.sin(a) * 0.12, -0.3, 0.035, gold, { n: 1 }); } mb.tube([[-0.04, 1.2, -0.3], [-0.04, 1.0, -0.3]], [0.02, 0.02], gold, { segs: 3 }); mb.tube([[0.06, 1.22, -0.3], [0.08, 0.98, -0.3]], [0.02, 0.02], gold, { segs: 3 }); }));
    if (!s.done) out.push(st('stool', 0, 4.2, (mb) => { mb.blob(-0.3, 0, -0.3, 0.3, 0.45, 0.3, 0.2, wood, { n: 2 }); }));
    /* the tower fire: seen from a long way off at night, so you can find the yard */ out.push(st('beacon' + (s.done ? 'x' : ''), 12, -12, (mb) => { if (s.done) return mb.ball(0, 10.2, 0, 0.3, [0.2, 0.2, 0.2], { n: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; mb.ball(Math.cos(a) * 0.5, 10.15, Math.sin(a) * 0.5, 0.16, [0.4, 0.4, 0.42], { n: 2 }); } mb.cone(0, 10.15, 0, [0, 1, 0], 1.2, 0.45, [1, 0.6, 0.15], { emis: true }); mb.cone(0.05, 10.15, 0.04, [0, 1, 0], 0.8, 0.25, [1, 0.9, 0.5], { emis: true }); mb.blob(-1.2, 9.9, -1.2, 1.2, 10.1, 1.2, 0.1, rust, { n: 1 }); }, { wide: 240, farFog: 140 }));
    return out; }

  function target() { const s = S(); if (!on() || s.done || !s.told || !s.at) return null; return { x: s.at.x, z: s.at.z, note: 'the yard' }; }
  return { init, update, tap, entities, target, site, done: () => !!S().done, _caught: caught,  get men() { return men; }, get grist() { return grist; } };
})();
