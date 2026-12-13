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
  /* The yard, in its own coordinates (x across, z from the front gate at -20 to the back wall at +20):
       the front court:  the gate in the middle of the front wall, three cages along the left wall, their lock beside them, a side gate behind them
       the barracks:     a long low building right across the middle, z -1..1, with one way past it: a gap at the right-hand end (x 16..19)
       the back court:   open, lit, walked; and in its back-left corner a walled pen with one way in (x -11, z 17..19), the strongroom at its dead end
     From where you can still go unseen outside the gate to the keys is about eighty blocks: most of Veilwisp's twenty seconds */
  const H = 20;
  function build() { const s = S(), P = site(); if (!P) return false; if (s.built === 2) return true; const w = W();
    const [cx, cz] = Li(P, 0, 0); w.ensureAround(Math.floor(cx / CH), Math.floor(cz / CH), 3, 99);
    const hs = []; for (let dx = -12; dx <= 12; dx += 4) for (let dz = -12; dz <= 12; dz += 4) { const g = w.groundY(cx + dx, cz + dz); if (g != null) hs.push(g); } hs.sort((a, b) => a - b); const y = P.y || (hs[hs.length >> 1] || SEA + 4) + 1; P.y = y;
    const set = (x, yy, z, b) => w.setBlock(x, yy, z, b), put = (lx, lz, b, h0, h1) => { const [x, z] = Li(P, lx, lz); for (let k = h0; k <= h1; k++) set(x, y + k, z, b); };
    for (let lx = -H - 5; lx <= H + 5; lx++) for (let lz = -H - 9; lz <= H + 5; lz++) { const [x, z] = Li(P, lx, lz); for (let k = y - 5; k < y - 1; k++) { const b = w.getBlock(x, k, z); if (b === B.AIR || b === B.WATER || b === B.LEAVES) set(x, k, z, B.DIRT); }
      const inside = Math.abs(lx) <= H && Math.abs(lz) <= H; set(x, y - 1, z, inside ? B.GRAVEL : B.GRASS); for (let k = y; k < y + 12; k++) set(x, k, z, B.AIR); }
    for (let lx = -H; lx <= H; lx++) for (let lz = -H; lz <= H; lz++) { if (Math.abs(lx) !== H && Math.abs(lz) !== H) continue; const front = lz === -H && Math.abs(lx) <= 1, side = lx === -H && lz >= -12 && lz <= -10; put(lx, lz, front ? B.AIR : side ? B.PLANKS : B.PALISADE, 0, 3); }
    /* the barracks, with its one way past on the right */ for (let lx = -19; lx <= 15; lx++) for (let lz = -1; lz <= 1; lz++) { put(lx, lz, B.PLANKS, 0, 2); put(lx, lz, B.SLATE, 3, 3); }
    /* the pen in the back-left corner: a wall along z 6 and up x -11, open only at its top end */ for (let lx = -19; lx <= -11; lx++) put(lx, 6, B.PALISADE, 0, 3); for (let lz = 6; lz <= 16; lz++) put(-11, lz, B.PALISADE, 0, 3);
    /* the strongroom at the dead end: three walls and a roof, open to the pen */ for (let lx = -19; lx <= -15; lx++) for (let lz = 7; lz <= 10; lz++) { const edge = lx === -19 || lz === 7 || lx === -15; if (edge && !(lx === -15 && lz >= 8 && lz <= 9)) put(lx, lz, B.PLANKS, 0, 2); put(lx, lz, B.SLATE, 3, 3); }
    for (const [lx, lz] of [[-8, -12], [8, -12], [0, -6], [12, 6], [4, 13], [-4, 13], [17, -8], [0, -23]]) put(lx, lz, B.LAMP, 0, 0);
    for (let lz = -18; lz <= -4; lz++) for (let lx = -19; lx <= -15; lx++) { const [x, z] = Li(P, lx, lz); set(x, y - 1, z, B.COBBLE); }
    { for (let k = 0; k < 9; k++) put(16, -16, B.LOG, k, k); for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) put(16 + ox, -16 + oz, B.PLANKS, 9, 9); }
    s.built = 2; try { G.meshPass(99); } catch (e) {} return true; }
  function openGate() { const P = S().at; if (!P) return; for (let lz = -12; lz <= -10; lz++) { const [x, z] = Li(P, -H, lz); for (let k = 0; k < 4; k++) W().setBlock(x, P.y + k, z, B.AIR); } try { G.meshPass(99); } catch (e) {} }

  // ---------- the men ----------
  /* the front court walker, the man on the gap, the back court walker, and the gate man looking out. Grist sits at the mouth of the pen with his back to it */
  const ROUTES = [[[-13, -16], [13, -16], [13, -5], [-13, -5]], [[17.5, -7], [17.5, 7]], [[14, 10], [-7, 10], [-7, 16], [14, 16]], [[0, -23]]];
  const NAMES = ['Rennick', 'Moss', 'Tull', 'Varga'];
  function spawnMen() { const s = S(), P = s.at; if (!P || men.length || s.done) return; const down = s.down || [];
    ROUTES.forEach((r, i) => { if (down.includes(i)) return; const [x, z] = L(P, r[0][0], r[0][1]); const n = Village.makeNpc(960 + i, 'explorer', Math.floor(x), Math.floor(z), NAMES[i] + ' of the Rustcoats', null, P.y, 'bandit', 'land', false);
      n.wander = false; n.tag = 'Rustcoat'; n.route = r; n.leg = 0; n.idx = i; n.onTalk = () => spotted(n); try { Rust.coat(n, i % 2); } catch (e) {} Village.addLoose(n); men.push(n); });
    if (!down.includes(9)) { const [x, z] = L(P, -9, 18); grist = Village.makeNpc(964, 'keeper', Math.floor(x), Math.floor(z), 'Grist', null, P.y, 'bandit', 'land', false); grist.wander = false; grist.tag = 'runs the yard'; grist.x = x; grist.z = z; grist.idx = 9;
      const f = fwd(P, 1, 0); grist.yaw = Math.atan2(f[0], f[1]); grist.onTalk = () => spotted(grist); try { Rust.coat(grist, 0); } catch (e) {} Village.addLoose(grist); } }
  function clearMen() { for (const n of men) Village.dropLoose(n); men = []; if (grist) Village.dropLoose(grist); grist = null; }
  function walk(dt) { const P = S().at; for (const n of men) { if (n.hold) continue; const r = n.route; if (r.length < 2) { const f = fwd(P, 0, -1); n.yaw = Math.atan2(f[0], f[1]); continue; }
      const [tx, tz] = L(P, r[(n.leg + 1) % r.length][0], r[(n.leg + 1) % r.length][1]); const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if (d < 0.3) { n.leg = (n.leg + 1) % r.length; continue; }
      const v = Math.min(d, 1.5 * dt); n.x += dx / d * v; n.z += dz / d * v; n.tx = n.x; n.tz = n.z; n.yaw = Math.atan2(dx, dz); } }

  /* what a man can see: close enough, in front of him, and nothing solid in between (walls hide you; a lamp does not) */
  function clear(ax, az, bx, bz, y) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 2); for (let i = 1; i < n; i++) { const t = i / n, b = W().getBlock(Math.floor(ax + (bx - ax) * t), Math.floor(y + 1.5), Math.floor(az + (bz - az) * t)); if (b !== B.AIR && b !== B.LAMP && b !== B.TORCH) return false; } return true; }
  function sees(n, p, range, cone) { const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(p.y - n.y) > 4) return false; if (d >= 1.6 && (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / d <= cone) return false; return clear(n.x, n.z, p.x, p.z, S().at.y); }

  /* seen before you have the keys: there are too many of them, and you are out of the gate */
  const LINES = [
    ['Rennick: Oi! Grist! Got one!', 'Grist: Course you have. Out with it.', 'Grist: Count us, stranger. Then count your Kin. Then go home.'],
    ['Grist: Back again. You are like a fox at a henhouse.', 'Grist: The keys are where nobody walks past me to get them. Out.'],
    ['Grist: Third time. I like you. I still throw you out.', 'Grist: Nobody has walked past me in eleven years. Not one I could see.', 'Grist: Out.'],
    ['Grist: Again?', 'Grist: Bring an army. Bring a ghost. Out.']];
  function thrown(lines) { const s = S(), P = s.at, p = G.player; caughtUntil = performance.now() + 3000; UI.sfx && UI.sfx('bad'); p.frozen = true;
    Dialogue.show('Grist', lines, () => { const [x, z] = L(P, 0, -30), f = fwd(P, 0, -1); p.x = x; p.z = z; const g = W().groundY(Math.floor(x), Math.floor(z)); p.y = (g == null ? P.y : g) + 1.2; p.vx = p.vz = 0; p.yaw = Math.atan2(f[0], f[1]) + Math.PI; p.frozen = false; }); }
  function spotted(by) { const s = S(); if (performance.now() < caughtUntil || s.done || !s.at || s.alarm) return;
    if (!s.keys) { s.tries = (s.tries || 0) + 1; thrown(LINES[Math.min(s.tries, LINES.length) - 1]); return; }
    /* seen with the keys: you are already in. Nobody throws you out now; you have to get past them */
    s.alarm = 1; UI.sfx && UI.sfx('bad'); Dialogue.show(by === grist ? 'Grist' : (by && by.name || 'Rustcoat').split(' ')[0], [by === grist ? 'Grist: Those are MY keys.' : 'Oi! The keys! He has the keys!', 'Grist: Nobody leaves. One at a time, lads. Let us see what it has got.'], () => { UI.toast('You have the keys. Now get them out.', 'good'); nextAt = performance.now() + 1200; }); }
  let nextAt = 0, fighting = null;
  function nextMan() { const s = S(), p = G.player, left = men.filter(n => n.route.length > 1 || n.idx !== 3); if (!left.length && !grist) return null;
    const pool = left.length ? left : [grist]; pool.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); return pool[0]; }
  function challenge() { const s = S(), p = G.player, n = nextMan(); if (!n) { s.alarm = 2; UI.toast('Nobody left standing between you and the cages.', 'good'); return; }
    const f = U.forwardVec(p.yaw, 0); n.hold = true; n.x = p.x - f[0] * 2.2; n.z = p.z - f[2] * 2.2; n.yaw = Math.atan2(p.x - n.x, p.z - n.z);
    const pool = KIN.dex('earth').filter(q => !q.noWild && !q.legend && !q.mythic && !q.dino && !q.fusion && (q.rarity || 0) <= 2), sp = pool[Math.floor(Math.random() * pool.length)], best = Math.max(1, ...G.kin.map(k => k.level || 1));
    const e = Wild.makeEntity(sp, Math.max(3, Math.min(KIN.capOf ? KIN.capOf(sp) : 99, best + (n === grist ? 2 : -1))), n.x + 0.5, p.y, n.z + 0.5, { plain: true }); e.yardMan = n; e.fought = true; e.elite = true; Wild.list.push(e); fighting = n;
    Dialogue.show(n === grist ? 'Grist' : n.name.split(' ')[0], [n === grist ? 'Grist: Eleven years. Fine. Me, then.' : `${n.name.split(' ')[0]}: My turn.`], () => { try { Battle.start(e, false); } catch (err) { console.warn('yard fight', err.message); } }); }
  function fightEnd(result, e) { const s = S(), n = e.yardMan; fighting = null; try { Wild.remove(e); } catch (err) {}
    if (result === 'won' || result === 'caught') { s.down = (s.down || []).concat([n.idx]); if (n === grist) { Village.dropLoose(grist); grist = null; } else { Village.dropLoose(n); men = men.filter(m => m !== n); } UI.toast(`${n === grist ? 'Grist' : n.name.split(' ')[0]} is down.`, 'good'); nextAt = performance.now() + 1800; return; }
    /* beaten: they have their keys back, and you are out. They get up again */ s.keys = 0; s.alarm = 0; s.down = []; clearMen(); thrown(['Grist: Keys.', 'Grist: That was close. Do not tell anyone it was close.']); }

  // ---------- the caged Kin ----------
  function kinEnt(sp, x, y, z) { try { const m = KIN.model(sp, 1); return { kin: null, model: m, mesh: R.entityMesh('kin:' + KIN.meshKey(sp, 1), (mb) => KIN.buildMesh(mb, m)), scale: 0.9, hover: m.hover || 0, skyMul: 1, x, y, z, yaw: 0, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 7, air: 0 } }; } catch (e) { return null; } }
  const CAGES = [[-17, -16], [-17, -11], [-17, -6]];
  function fillCages() { const P = S().at; if (cageKin.length || !P) return; const pool = KIN.dex('earth').filter(q => !q.noWild && !q.legend && !q.mythic && !q.dino && !q.boss && (q.rarity || 0) <= 1);
    CAGES.forEach(([lx, lz], i) => { const sp = pool[(i * 7 + 3) % pool.length]; const [x, z] = L(P, lx, lz); const e = kinEnt(sp, x, P.y, z); if (e) { const f = fwd(P, 1, 0); e.yaw = Math.atan2(f[0], f[1]); e.cage = i; cageKin.push(e); } }); }

  // ---------- update ----------
  function update(dt) { if (!on()) { if (men.length || grist) clearMen(); return; } const s = S(), p = G.player; tick -= dt;
    const P = site(); if (!P) return; const [cx, cz] = L(P, 0, 0), d = Math.hypot(p.x - cx, p.z - cz);
    if (s.built !== 2) { if (d < 110 && tick <= 0) { tick = 1; build(); } return; }
    if (d > 120) { if (men.length || grist) clearMen(); cageKin = []; return; }
    if (!s.done) { spawnMen(); fillCages(); walk(dt);
      const hidden = typeof Veil !== 'undefined' && Veil.hidden(), busy = (typeof Battle !== 'undefined' && Battle.active) || Dialogue.active() || performance.now() < caughtUntil || fighting;
      if (s.alarm === 1 && !busy) { const [dx, dz] = [p.x - P.x, p.z - P.z], ca = Math.cos(P.a), sa = Math.sin(P.a), lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, inPen = lx < -11 && lz > 6 && lz < H + 1; /* safe in the pen; step out and they are on you */ if (!inPen && performance.now() >= nextAt) { nextAt = Infinity; challenge(); } }
      else if (!s.alarm && !hidden && !busy && d < 34) { const sneak = !!p.sneak, night = R.nightOf ? R.nightOf() : 0, r = (sneak ? 5.5 : 8.5) * (1 - 0.25 * night);
        for (const n of men) if (sees(n, p, r, 0.5)) { spotted(n); break; }
        if (!s.alarm && grist && performance.now() >= caughtUntil && (sees(grist, p, 7, 0.2) || sees(grist, p, 3.6, -2))) spotted(grist); } } /* Grist hears anyone who comes close behind him, which is the only way into the pen */
    if (openT > 0) { openT += dt; const [gx, gz] = L(P, -H - 8, -11); for (const e of cageKin) { const k = Math.min(1, Math.max(0, (openT - e.cage * 0.35) / 4)); if (!e.x0) { e.x0 = e.x; e.z0 = e.z; } e.x = e.x0 + (gx - e.x0) * k; e.z = e.z0 + (gz - e.z0) * k; e.yaw = Math.atan2(gx - e.x0, gz - e.z0); }
      if (openT > 6) { cageKin = []; openT = 0; } } }

  // ---------- the keys and the lock ----------
  function keysAt() { const P = S().at; return L(P, -17.5, 8.5); }
  function lockAt() { const P = S().at; return L(P, -14, -11); }
  function tap(p) { if (!on()) return false; const s = S(); if (s.built !== 2 || s.done || !s.at) return false;
    const [kx, kz] = keysAt(); if (!s.keys && Math.hypot(p.x - kx, p.z - kz) < 2.4) { s.keys = 1; s.alarm = 1; nextAt = performance.now() + 1500; UI.sfx && UI.sfx('bad'); Dialogue.show('Yard', ['The keys come off the hook, and a cord comes with them. Somewhere above the barracks a bell starts to swing.', 'Grist: The bell! Who is at my keys?', 'Grist: Nobody leaves. One at a time, lads. Let us see what it has got.'], () => UI.toast('You have the keys. Now get them out.', 'good')); return true; } /* the keys are on a bell: no way to walk them out quietly */
    const [lx, lz] = lockAt(); if (Math.hypot(p.x - lx, p.z - lz) < 2.6) { if (!s.keys) { UI.toast('A Black Link lock. It wants a key.'); return true; } if (s.alarm === 1 && (men.some(n => n.idx !== 3) || grist)) { UI.toast('Not with them on you.'); return true; } free(); return true; }
    return false; }
  function free() { const s = S(); s.done = 1; s.keys = 0; openGate(); openT = 0.01; UI.sfx && UI.sfx('quest'); G.shards += 150; if (typeof Veil !== 'undefined') Veil.breakOff();
    Dialogue.show('Yard', ['The lock turns. Every cage door swings at once, and the side gate with them.', 'Every Kin in the yard is through it before anyone can shout.'], () => { clearMen(); UI.toast('They are going home. 150 Shards in the strongbox by the lock.', 'good'); }); }

  // ---------- what you see ----------
  function entities() { if (!on()) return []; const s = S(), P = s.at; if (!P || s.built !== 2) return []; const out = cageKin.slice(), y = P.y;
    const st = (key, lx, lz, fn, extra) => { const [x, z] = L(P, lx, lz); return Object.assign({ x, y, z, yaw: P.a + Math.PI / 2, scale: 1, hover: 0, skyMul: 1, mesh: R.entityMesh('yard:' + key, fn) }, extra || {}); };
    const iron = [0.22, 0.22, 0.25], wood = [0.42, 0.3, 0.18], gold = [1, 0.8, 0.3], rust = [0.62, 0.26, 0.12];
    if (!s.done) for (const [lx, lz] of CAGES) out.push(st('cage', lx, lz, (mb) => { mb.blob(-1.6, 0, -1.4, 1.6, 0.15, 1.4, 0.1, iron, { n: 2 }); mb.blob(-1.6, 2.2, -1.4, 1.6, 2.35, 1.4, 0.1, iron, { n: 2 }); for (let k = 0; k <= 8; k++) { const x = -1.5 + k * 0.375; mb.tube([[x, 0.1, -1.35], [x, 2.25, -1.35]], [0.04, 0.04], iron, { segs: 4 }); mb.tube([[x, 0.1, 1.35], [x, 2.25, 1.35]], [0.04, 0.04], iron, { segs: 4 }); } for (const x of [-1.55, 1.55]) for (let k = 0; k <= 6; k++) { const z = -1.35 + k * 0.45; mb.tube([[x, 0.1, z], [x, 2.25, z]], [0.04, 0.04], iron, { segs: 4 }); } }));
    out.push(st('lock' + (s.done ? 'o' : ''), -14, -11, (mb) => { mb.tube([[0, 0, 0], [0, 1.1, 0]], [0.08, 0.07], wood, { segs: 5 }); mb.blob(-0.3, 0.9, -0.2, 0.3, 1.4, 0.2, 0.2, [0.12, 0.1, 0.12], { n: 2 }); mb.ball(0, 1.15, -0.22, 0.07, s.done ? [0.3, 0.3, 0.3] : [0.7, 0.3, 1], { emis: !s.done, n: 2 }); }));
    if (!s.keys && !s.done) out.push(st('keys', -17.5, 8.5, (mb) => { mb.tube([[0, 0, 0], [0, 1.6, 0]], [0.07, 0.06], wood, { segs: 5 }); mb.tube([[0, 1.5, 0], [0, 1.5, -0.3]], [0.03, 0.03], iron, { segs: 4 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; mb.ball(Math.cos(a) * 0.12, 1.32 + Math.sin(a) * 0.12, -0.3, 0.035, gold, { n: 1 }); } mb.tube([[-0.04, 1.2, -0.3], [-0.04, 1.0, -0.3]], [0.02, 0.02], gold, { segs: 3 }); mb.tube([[0.06, 1.22, -0.3], [0.08, 0.98, -0.3]], [0.02, 0.02], gold, { segs: 3 }); }));
    if (!s.done && grist) out.push(st('stool', -9, 18, (mb) => { mb.blob(-0.3, 0, -0.3, 0.3, 0.45, 0.3, 0.2, wood, { n: 2 }); }));
    out.push(st('beacon' + (s.done ? 'x' : ''), 16, -16, (mb) => { if (s.done) return mb.ball(0, 10.2, 0, 0.3, [0.2, 0.2, 0.2], { n: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; mb.ball(Math.cos(a) * 0.5, 10.15, Math.sin(a) * 0.5, 0.16, [0.4, 0.4, 0.42], { n: 2 }); } mb.cone(0, 10.15, 0, [0, 1, 0], 1.2, 0.45, [1, 0.6, 0.15], { emis: true }); mb.cone(0.05, 10.15, 0.04, [0, 1, 0], 0.8, 0.25, [1, 0.9, 0.5], { emis: true }); mb.blob(-1.2, 9.9, -1.2, 1.2, 10.1, 1.2, 0.1, rust, { n: 1 }); }, { wide: 240, farFog: 140 }));
    return out; }

  function target() { const s = S(); if (!on() || s.done || !s.told || !s.at) return null; return { x: s.at.x, z: s.at.z, note: 'the yard' }; }
  return { init, update, tap, entities, target, site, done: () => !!S().done, _spotted: spotted, fightEnd, keysAt, lockAt, get men() { return men; }, get grist() { return grist; } };
})();
