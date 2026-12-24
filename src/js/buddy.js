'use strict';
// Your lead Kin walks with you, a step behind at your shoulder. Fliers keep up in the air, swimmers in the water.
// Now and then, as you walk, it noses out something that suits its element and brings it to you.
const Buddy = (() => {
  let G = null, e = null, key = null, wearSeen = '', walked = 0, nextFind = 160, hopT = 0, gyT = 0, gy = 0, lastX = 0, lastZ = 0, dash = null;
  const FINDS = {
    Stone: [['copper', 1], ['iron', 1], ['stone', 3]], Bloom: [['berry', 3], ['frond', 2]], Flame: [['ember', 1]], Tide: [['pearl', 1], ['bait_berry', 1]],
    Gale: [['feather', 1]], Frost: [['snow', 3], ['broth', 1]], Spark: [['copper', 2]], Void: [['void', 1]], Light: [['glowworm', 2]],
  };
  const SAY = {
    Stone: 'scrapes at the ground and turns up', Bloom: 'roots under a bush and comes back with', Flame: 'sniffs out something warm:', Tide: 'paddles back with',
    Gale: 'snatches something out of the air:', Frost: 'digs in the cold and finds', Spark: 'crackles at a rock and knocks loose', Void: 'stares into a crack in the ground and pulls out', Light: 'glows brighter and leads you to',
  };
  function init(game) { G = game; e = null; key = null; walked = 0; dash = null; pending = null; lastFoe = null; noRoom = false; tightT = 0; roomyT = 0; setDowns = []; cameOut = false; outToFight = false; roomChk = 0; lastRoom = 11; softT = 0; lastSky = 9; }
  // ---- the fight: your Kin fights beside you. Whatever turns on you, it squares up to with its own moves and its battle strength,
  // far more than any blade of yours. It takes the lunges too, and goes down if they are too much. ----
  let foe = null, atkCd = 1.2, pending = null, flinchT = 0, lastFoe = null;
  function foeNear(p) {
    let best = null, bd = 12;
    const h = Wild.engagedNear(p, 12); if (h && !(h.dazed > 0) && h.chase) { best = h; bd = Math.hypot(h.x - p.x, h.z - p.z); }
    const f = typeof Combat !== 'undefined' && Combat.nearestFoe ? Combat.nearestFoe(p, Math.min(bd, 9)) : null; if (f) best = f;
    return best;
  }
  function gone(T) { return !T || (T.isFoe ? T.state === 'down' : (T.dazed > 0 || !T.chase || !Wild.list.includes(T))); }
  function elemCol(elem) { const c = (typeof ELEM_COLOR !== 'undefined' && ELEM_COLOR[elem]) || '#ffffff'; return U.hexToRgb(c); }
  function land(k, T, move) {
    if (gone(T)) return;
    const hx = T.x - (T.x - e.x) * 0.3, hz = T.z - (T.z - e.z) * 0.3, hy = T.y + (T.isFoe ? 1.0 : (T.model ? T.model.height * T.scale * 0.55 : 0.8));
    if (T.isFoe) { const st = KIN.stats(k); const dmg = Math.max(2, Math.round(st.atk * 0.35 + k.level * 0.25)); Combat.hurtFoe(T, dmg, e.x, e.z); UI.floater(T.x, hy + 0.9, T.z, String(dmg)); Hazards.sparks(hx, hy, hz, 8, elemCol(move.elem)); UI.sfx('hit'); return; }
    if (Battle.dodges(k, T.kin)) { UI.sfx('miss'); return; }
    const r = Battle.calcDamage(k, T.kin, move); const tq = temper(k), bq = k.bond || 0; r.dmg = Math.max(1, Math.round(r.dmg * (tq === 'drowsy' ? 1.18 : tq === 'cross' ? 1.1 : tq === 'shy' && bq >= 0.5 ? 1.15 : 1))); /* what each temper gives back: the dozy ones hit heavy, the cross ones hard, a shy one that trusts you fights for you */
    const dealt = Wild.hitByKin(T, r.dmg, k);
    UI.floater(T.x, hy + 0.5, T.z, String(dealt), r.crit ? 'crit' : r.eff > 1.25 ? 'eff' : r.eff < 0.8 ? 'weak' : '');
    Hazards.sparks(hx, hy, hz, r.crit ? 16 : 10, elemCol(move.elem), r.eff > 1.25 ? 4.5 : 3.2); UI.sfx(r.eff > 1.25 ? 'hit2' : 'hit');
    if (r.crit && dealt > 0) UI.toast(`${KIN.name(k)}: critical!`);
    if (move.drain) { const st = KIN.stats(k); k.hp = Math.min(st.hp, k.hp + Math.round(dealt / 3)); }
  }
  /* v346: in a fight over a drop (a rope bridge, a ledge) its lunge can carry it out over the air. It is held at the level of the fight there, as a leap, instead of sinking to the ground far below and out of the fight */
  const fightY = (p, T) => { const g = ground(e.x, e.z, Math.max(p.y, e.y)), lvl = Math.min(p.y, T && T.y != null ? T.y : p.y); return g < lvl - 3 ? lvl : g; };
  function fight(dt, p, k) {
    if (flinchT > 0) flinchT -= dt; if (e && e.hitT > 0) e.hitT -= dt; /* the white of a hit fades: it used to stay, and washed the Kin's colours out for good */
    if (pending) { pending.t -= dt; if (pending.t <= 0) { land(k, pending.T, pending.move); pending = null; } }
    const T = foeNear(p);
    if (!T || gone(T)) { if (dash) dash = null; if (lastFoe && !T) { atkCd = 1.0; } lastFoe = null; return false; }
    if (lastFoe !== T) { lastFoe = T; atkCd = Math.min(atkCd, 0.6); if (G.stats && !G.stats.buddyFightTold) { G.stats.buddyFightTold = true; G.explain(`${KIN.name(k)} fights beside you`, 'Your lead Kin takes on whatever turns on you, with its own moves and the strength it has in a battle: far more than any blade of yours. It takes the lunges too, and goes down if they are too much. Press Deploy Kin for a proper battle, Kin against Kin, where you choose every move.'); } }
    const r0 = (T.isFoe ? 0.5 : (T.model.radius || 0.6) * T.scale) + (e.model.radius || 0.6) * e.scale + 0.35;
    const dx = T.x - e.x, dz = T.z - e.z, d = Math.hypot(dx, dz); atkCd -= dt;
    const pd = Math.hypot(p.x - e.x, p.z - e.z);
    if (dash) { dash.t += dt; const u = Math.min(1, dash.t / 0.26);
      if (!dash.hit) { e.x = dash.x0 + (T.x - dash.x0) * u * 0.78; e.z = dash.z0 + (T.z - dash.z0) * u * 0.78; e.hover = (e.model.hover || 0) + Math.sin(u * Math.PI) * 0.4 * Math.min(1.5, e.model.height); if (u >= 1) { dash.hit = true; land(k, T, dash.move); } }
      else { const back = Math.min(1, (dash.t - 0.26) / 0.3); e.x = T.x - (dx / (d || 1)) * (r0 * (0.6 + back * 0.6)); e.z = T.z - (dz / (d || 1)) * (r0 * (0.6 + back * 0.6)); if (dash.t > 0.56) dash = null; }
      e.yaw = Math.atan2(T.x - e.x, T.z - e.z); e.y += ((e.flying ? p.y + 1.0 : fightY(p, T)) - e.y) * Math.min(1, dt * 12); return true; }
    e.yaw = Math.atan2(dx, dz);
    if (d > r0 + 0.25 && pd < 16) { const sp = Math.max(3.2, (e.speed || 0) * 1.2); const step = Math.min(d - r0, sp * dt); const nx = e.x + dx / d * step, nz = e.z + dz / d * step;
      const gy = e.flying ? p.y + 1.0 : ground(nx, nz, Math.max(p.y, e.y)); if (e.flying || Math.abs(gy - e.y) < 1.6) { e.x = nx; e.z = nz; if (gy > e.y) e.y = gy; else e.y += (gy - e.y) * Math.min(1, dt * 10); }
      e.hover = (e.model.hover || 0) + (e.flying ? Math.sin(e.bob * 2) * 0.08 : 0); return true; }
    e.hover = (e.model.hover || 0) + (flinchT > 0 ? Math.sin(flinchT * 40) * 0.06 : 0) + (e.flying ? Math.sin(e.bob * 2) * 0.08 : 0);
    if (atkCd <= 0 && !pending && temper(k) === 'shy' && Math.random() < ((k.bond || 0) < 0.15 ? 0.5 : (k.bond || 0) < 0.5 ? 0.25 : 0)) { atkCd = 1.3; emote('…', '#d8c8ff'); flinchT = 0.4; } /* a shy one loses its nerve now and then, until it trusts you */
    if (atkCd <= 0 && !pending) { const st = KIN.stats(k); const mv = KIN.moves(k).filter(m => m.kind !== 'util'); const move = mv[Math.random() < 0.65 ? 0 : Math.min(1, mv.length - 1)];
      if (k.hp < st.hp * 0.4 && Math.random() < 0.2) { const heal = Math.round(st.hp * 0.22); k.hp = Math.min(st.hp, k.hp + heal); UI.floater(e.x, e.y + e.model.height * e.scale + 0.2, e.z, '+' + heal, 'heal'); Hazards.sparks(e.x, e.y + e.model.height * e.scale * 0.7, e.z, 10, [0.6, 1.0, 0.6], 1.5); UI.sfx('util'); atkCd = 1.4; }
      else if (move.kind === 'phys') { dash = { t: 0, x0: e.x, z0: e.z, hit: false, move }; atkCd = U.clamp(2.3 - st.agi / 90, 1.1, 2.3); }
      else { Battle.spawnFx(e, T, move.elem); pending = { t: 0.34, T, move }; atkCd = U.clamp(2.5 - st.agi / 90, 1.2, 2.5); } }
    return true;
  }
  function hurt(dmg, from, eff) {
    const k = e && e.kin; if (!k) return; k.hp = Math.max(0, k.hp - dmg); e.hitT = 0.35; flinchT = 0.35; hopT = 0.25;
    UI.floater(e.x, e.y + e.model.height * e.scale + 0.2, e.z, String(dmg), 'hurt');
    if (from) { const ddx = e.x - from.x, ddz = e.z - from.z, dl = Math.hypot(ddx, ddz) || 1; const nx = e.x + ddx / dl * 0.35, nz = e.z + ddz / dl * 0.35; const gy = ground(nx, nz, e.y); if (Math.abs(gy - e.y) < 1.5) { e.x = nx; e.z = nz; } }
    Hazards.sparks(e.x, e.y + e.model.height * e.scale * 0.6, e.z, 6, [1.0, 0.6, 0.5]); UI.sfx(eff > 1.25 ? 'hit2' : 'hurt');
    if (k.hp <= 0) down();
  }
  function down() { const k = e.kin; UI.sfx('down'); UI.toast(`${KIN.name(k)} is down. Deploy another, or it is just you.`, 'bad'); Hazards.puff(e.x, e.y + 0.3, e.z, 10, [0.9, 0.9, 0.95]); pending = null; dash = null; e = null; }
  function current() { return e && !e.away && !hidden(G.player) ? e : null; }
  // sent in by hand: at your side at once, and straight at whatever is on you
  function rally(T) { if (e && noRoom && (!T || gone(T))) return false; /* v346: not where there is no room for it (see ROOM), unless there is something to fight */ atkCd = 0; lastFoe = null; pending = null; dash = null; hopT = 0.5; if (e) { e.away = false; place(G.player, true); } if (T && T.chase) T.chase.foe = 'buddy', T.chase.foeT = 4; return true; }
  function lead() { const k = G.activeKin ? G.activeKin() : (G.kin && G.kin[G.activeIdx]); return k && k.hp > 0 ? k : null; } // the same Kin the rest of the game calls the lead (the next healthy one when the chosen one is down)
  function hidden(p) {
    if (Battle.active || p.flying || p.mount || (G.stats && G.stats.buddyOff)) return true;
    if (typeof Masts !== 'undefined' && Masts.dead()) return true; /* v307 dead ground: back on its cartridge */
    return false;
  }
  function make(k, p) {
    const m = KIN.dress(KIN.model(k.sp, k.stage), k.wear);
    const fly = k.sp.shape === 'bird' || k.sp.shape === 'floater';
    const big = Math.max(m.height, m.radius * 1.6);
    e = { kin: k, x: p.x, y: p.y, z: p.z, yaw: p.yaw, model: m, scale: big > 2.6 ? 2.6 / big : 1, hover: m.hover, bob: Math.random() * 6, flying: fly, aquatic: k.sp.shape === 'serpent' && KIN.dominant(k.sp.elem, 1)[0] === 'Tide', skyMul: 1, isBuddy: true,
      mesh: R.entityMesh(KIN.meshKey(k.sp, k.stage) + KIN.wearKey(k.wear), (mb) => KIN.buildMesh(mb, m)) };
    key = k.id || k; wearSeen = KIN.wearKey(k.wear); place(p, true);
  }
  /* ---- v347 A KIN THAT FLIES NEEDS AIR. Dude, 24 Dec 2026, 23:38: "they can't walk with you if it's a small area. Only the flying ones can, but in that case put a rule in as well for the height ... for height and depth
     basically. So from where your feet are to maybe 8 blocks above, your flying one can fly. Because if you go in the tunnel to Jurassic World, or if you're in the forest, it's just going to be annoying. It's going to keep
     bumping into things."
     A flier goes where a walker cannot (over a rope bridge, along a ledge, across a scrap of cloud: it needs no ground), but it needs a box of open air round you, and it does not fly through things:
       ACROSS  the same four lines as a walker's room, measured through the AIR at the height it flies, five blocks each way: a wall ends a line, a lone trunk or post it flies round, leaves are left to UP;
       UP      the air over you, from your feet to EIGHT blocks above them, asked in nine places (over you, two blocks out each way and cornerwise): in a tunnel, a cave, a house or under thick trees it is not there.
     When it goes and when it comes back: see roomRule (shut in, under the trees, open).
     In water it does not fly at all. The fight is not asked, as for a walker, and the same net is under it.
     AND IT FLIES ROUND THINGS: its place at your side is asked for in the air (your right hand, your left, behind you), and every beat of its wings asks before it goes. It used to go straight for its place
     through whatever stood there: in the tunnel into the Lost World it was inside the wall for every frame it was out (t-fly, v346) ---- */
  const AIR_UP = 8, clearB = (b) => b === B.AIR || (!isSolid(b) && !isLeaf(b) && b !== B.WATER && b !== B.BRINE && b !== B.LAVA);
  const flyR = () => Math.min(0.6, Math.max(0.25, (e.model.radius || 0.5) * e.scale * 0.6)), flyH = () => Math.min(1.6, Math.max(0.6, (e.model.height || 1) * e.scale));
  function airAt(x, y, z, hh, leavesPass) { const w = G.world, r = flyR(), h = hh || flyH(), y0 = Math.floor(y + 0.1), y1 = Math.floor(y + h - 0.05);
    for (const [ax, az] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const bx = Math.floor(x + ax), bz = Math.floor(z + az); for (let yy = y0; yy <= y1; yy++) { const b = w.getBlock(bx, yy, bz); if (!clearB(b) && !(leavesPass && isLeaf(b))) return false; } }
    return !(typeof Solids !== 'undefined' && Solids.at(w, x, y, z, r, h, 0)); }
  /* WHERE IT CAN FLY over (x, z): at your side's height if that is clear, and if not then up to three blocks higher, over whatever is in the way: a bank, a hedge, a fence, a low branch, rising ground.
     ("From where your feet are to maybe 8 blocks above, your flying one can fly": it has that air to use, and its body at the top of this reach ends six and a quarter over your feet.)
     The whole of its wingbeat is asked for, low to high (it bobs a quarter of a block either way). null: nothing free there within reach */
  function flyBase(x, z, p) { const h = 0.65 + flyH(); for (let up = 0; up <= 3; up++) { const yb = p.y + 1.0 + up; if (airAt(x, yb, z, h)) return yb; } return null; }
  /* how far the air runs along one line at the height it flies. WALLS end it (blocks and models). Leaves do not: foliage is the sky's business (skyOver), which is slower to send it away, so a low branch on the way
     is something it flies round and not a reason to vanish */
  function airReach(p, ux, uz) { const y = p.y + 1.0, h = flyH(); let n = 0; for (let i = 1; i <= 5; i++) { const x = p.x + ux * i, z = p.z + uz * i; if (airAt(x, y, z, h, true)) { n = i; continue; } if (!airAt(x - uz, y, z + ux, h, true) && !airAt(x + uz, y, z - ux, h, true)) break; /* a wall */ } return n; }
  function airAcross(p) { let least = 11; for (const [ux, uz] of [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]]) { const w = airReach(p, ux, uz) + airReach(p, -ux, -uz) + 1; if (w < least) { least = w; if (least < 5) break; } } return least; }
  /* in how many of nine places (over you, and two blocks out each way and cornerwise) is the air clear from your feet to eight blocks above them. Out to the side the ground may be a step or two higher: the air is asked for from there up.
     Over you, a roof that is a model and not blocks counts too */
  const SKY9 = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]];
  /* returns [clear of everything, clear of everything but leaves, how many of the nine are places at all]: the first is "open sky", the second tells a ROOF (rock, planks, a model) from a tree, and the third
     leaves the house beside you out of it: a wall next to him is not sky he is missing (v348: counted as missing, a flier went six times in two minutes round a hamlet's houses) */
  function skyOver(p) { const w = G.world, f = Math.floor(p.y + 0.1); let n = 0, nRoof = 0, places = 0; const pass = (b) => clearB(b) || isLeaf(b);
    for (const [dx, dz] of SKY9) { const bx = Math.floor(p.x + dx), bz = Math.floor(p.z + dz); let y = f; if (dx || dz) { let up = 0; while (up < 3 && !pass(w.getBlock(bx, y, bz))) { y++; up++; } if (up >= 3) continue; /* a wall there: not a place to have sky over */ } places++;
      let ok = true, okRoof = true; for (; y < f + AIR_UP; y++) { const b = w.getBlock(bx, y, bz); if (!clearB(b)) { ok = false; if (!isLeaf(b)) { okRoof = false; break; } } }
      if (okRoof && !dx && !dz && typeof Solids !== 'undefined' && (Solids.at(w, p.x, p.y + 2.6, p.z, 0.3, 1.2, 0) || Solids.at(w, p.x, p.y + 5, p.z, 0.3, 1.2, 0))) ok = okRoof = false; if (ok) n++; if (okRoof) nRoof++; }
    return [n, nRoof, places]; }
  function spot(p) { const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); const back = -0.3, side = 1.6 + (e.model.radius || 0.6) * e.scale, first = { x: p.x + sy * back + cy * side, z: p.z + cy * back - sy * side };
    if (e.flying) { /* v347: in the air too, a place with nothing in it: at your right hand, your left, behind you; at your own height for choice, over something low if it must */ const cands = [[back, side], [-0.3, -side], [-side, 0], [-0.3, side * 0.6], [-0.3, -side * 0.6], [-1.3, 0], [-2.1, 0]].map(([b, sd]) => ({ x: p.x + sy * b + cy * sd, z: p.z + cy * b - sy * sd }));
      for (const c of cands) { const fb = flyBase(c.x, c.z, p); if (fb != null && fb <= p.y + 1.05) return c; } for (const c of cands) if (flyBase(c.x, c.z, p) != null) return c; return first; }
    if (!p.onGround || landing(first.x, first.z, p.y + 0.05, true) != null) return first; /* v343: its place is at your right hand; with a wall there (v346: or a drop), at your left, or behind you */
    for (const [b, sd] of [[-0.3, -side], [-side, 0], [-0.3, side * 0.6], [-0.3, -side * 0.6], [-1.3, 0], [-2.1, 0]]) { const x = p.x + sy * b + cy * sd, z = p.z + cy * b - sy * sd; if (landing(x, z, p.y + 0.05, true) != null) return { x, z }; } return first; }
  function ground(x, z, fromY) { const w = G.world; const y = w.groundY(Math.floor(x), Math.floor(z), Math.floor(fromY) + 3); if (y == null) return fromY; return R.standY(w, x, z, y + 1, e ? Math.min(0.5, (e.model.radius || 0.5) * e.scale * 0.6) : 0.3); } // on the drawn slope, not the block grid, so it never sinks into a rise
  /* ---- v343: it goes round things, as you do. It used to make straight for its place at your side through whatever stood between: a wall, a hut, a mast, the corner of a house. Now every step asks first.
     footing: where it would stand at (x, z) coming from height y0. No more than a step up and any way down; a wall of blocks, no room for its head, or a model in the way (unless it is in one already, and must be let out) is null ---- */
  const bodyR = () => Math.min(0.45, Math.max(0.22, (e.model.radius || 0.5) * e.scale * 0.5)), bodyH = () => Math.min(1.7, Math.max(0.5, (e.model.height || 1) * e.scale));
  /* v348: where the ground is looked for from. With something AT ITS FEET in that column (a step, a kerb, a wall) it is looked for from a step up, as before. With NOTHING at its feet there the ground is under it, and whatever
     hangs overhead is not ground: a Kin that had hopped onto a flower box under a stall's awning found every column round it "blocked" by the awning at its own head height, could not get down, and was set down beside
     him again a second later (t-setdown: both of the set-downs in a 39 second walk round the first village were that) */
  function column(x, z, y0) { const w = G.world, bx = Math.floor(x), bz = Math.floor(z), f = Math.floor(y0 + 0.05), g = w.groundY(bx, bz, isSolid(w.getBlock(bx, f, bz)) ? Math.floor(y0 + 1.15) : f) + 1; if (g - y0 > 1.15 || g < 2) return null; if (typeof Solids !== 'undefined' && Solids.isGhost && Solids.isGhost(w, bx, g - 1, bz)) return null; /* the hidden shell of a hut is nothing to stand on */ if (isSolid(w.getBlock(bx, g, bz)) || (bodyH() > 1.3 && isSolid(w.getBlock(bx, g + 1, bz)))) return null; return g; }
  function footing(x, z, y0, strict) { const w = G.world, g = column(x, z, y0); if (g == null) return null; for (const [ax, az] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) if (column(x + ax, z + az, y0) == null) return null; /* its middle a hand clear of any wall */
    const r = bodyR(), h = bodyH(), lo = Math.min(0.35, h * 0.3), y = R.standY(w, x, z, g, Math.min(0.5, (e.model.radius || 0.5) * e.scale * 0.6));
    if (typeof Solids !== 'undefined' && Solids.at(w, x, y, z, r, h, lo) && (strict || !Solids.at(w, e.x, e.y, e.z, r, h, lo))) return null; return y; } /* strict: for somewhere to be set down, where being in a model already is no excuse */
  /* v346: AND IT DOES NOT WALK OFF A DROP. footing() allows "any way down", which is right for hopping down a bank after you and wrong on a rope bridge: its place at your right hand was then the open air beside the bridge,
     it walked off to get there, fell out of reach and was set down beside you again, over and over (the "boom, boom, boom" Dude saw in the Tangle). A step it takes, or a place for it at your side, now has to be
     no more than seven below where it is coming from; with nowhere at your side it walks behind you, in single file */
  const DROP = 7, landing = (x, z, y0, strict) => { const g = footing(x, z, y0, strict); return g != null && y0 - g > DROP ? null : g; };
  let stuckT = 0;
  /* set down beside you: at your side if there is room there, otherwise wherever round you there is, on your own level. Never on the roof over your head or inside the wall beside you */
  function place(p, snap) { if (e.flying) { const s = spot(p), fb = flyBase(s.x, s.z, p); e.x = s.x; e.z = s.z; e.y = (fb != null ? fb : p.y + 0.9) + 0.3; gy = e.y; stuckT = 0; return; } stuckT = 0;
    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), side = 1.6 + (e.model.radius || 0.6) * e.scale;
    for (const [b, sd] of [[-0.3, side], [-0.3, -side], [-side, 0], [-0.3, side * 0.6], [-0.3, -side * 0.6], [-side * 0.6, 0], [side, 0], [0, 0]]) { const x = p.x + sy * b + cy * sd, z = p.z + cy * b - sy * sd, g = footing(x, z, p.y + 0.05, true); if (g == null || Math.abs(g - p.y) > 1.6) continue; e.x = x; e.z = z; e.y = g; gy = g; return; }
    const s = spot(p); e.x = s.x; e.z = s.z; e.y = ground(s.x, s.z, p.y); gy = e.y; }
  // ---- its heart. The Kin at your shoulder is somebody: it has a temper it was born with and a bond with you that grows from walking together, winning together, being looked after and being made a fuss of.
  // What it feels shows in its face and in a small mark over its head, and how it shows it depends on the temper
  const TEMPERS = ['steady', 'shy', 'cross', 'bright', 'drowsy'];
  const MOOD = { sneak: { b: -0.45, t: 0.35, lid: 0.38, one: 0.25 }, joy: { b: 0.85, t: -0.2, lid: 0.72 }, worry: { b: 0.55, t: -0.85, lid: 0.15 }, alert: { b: 0.95, t: -0.1, lid: 0 }, sleepy: { b: -0.15, t: -0.1, lid: 0.82 }, wonder: { b: 0.7, t: -0.3, lid: 0, one: 0.6 } };
  let lagTold = 0; let sneakK = 0, mood = null, moodT = 0, stillT = 0, wasFight = false, petT = 0, greetT = 0, worryT = 0;
  const temper = (k) => TEMPERS[((k && k.temper != null ? k.temper : (e && e.model && e.model.temper)) || 0) % 5];
  function bond(k, d) { k.bond = Math.min(1, Math.max(0, (k.bond || 0) + d)); }
  function emote(ch, col) { if (!e || typeof R === 'undefined' || !R.project) return; const q = R.project(e.x, e.y + (e.model.height || 1) * e.scale + 0.45, e.z); if (!q || !q.on) return; const el = document.createElement('div'); el.textContent = ch;
    el.style.cssText = `position:fixed;z-index:7;left:${q.x}px;top:${q.y}px;transform:translate(-50%,-100%);font:900 26px/1 system-ui,sans-serif;color:${col || '#fff'};text-shadow:0 0 3px #1a1420,0 2px 0 #1a1420,2px 0 0 #1a1420,-2px 0 0 #1a1420,0 -2px 0 #1a1420;pointer-events:none;transition:transform 1.3s ease-out,opacity 1.3s ease-in;opacity:1;`; document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.transform = 'translate(-50%,-260%)'; el.style.opacity = '0'; }); setTimeout(() => el.remove(), 1400); }
  function feel(name, secs, ch, col) { mood = name; moodT = secs; if (ch) emote(ch, col); }
  function heart(dt, p, k, fighting) { const f = e._face || (e._face = { bl: 0, br: 0, tl: 0, tr: 0, lid: 0.1 }), tp = temper(k), night = G.world && Math.cos(G.world.time * Math.PI * 2) > 0.17, pv = Math.hypot(p.vx, p.vz);
    petT -= dt; greetT -= dt; worryT -= dt; moodT -= dt; if (moodT <= 0) mood = null;
    if (wasFight && !fighting && k.hp > 0) { bond(k, 0.012); hopT = 0.9; feel('joy', 3.5, tp === 'cross' ? '!' : '♪', '#ffe27a'); } wasFight = fighting; // it won, and it knows it
    if (!fighting) { const hpP = p.hp != null && p.maxHp ? p.hp / p.maxHp : 1; if (hpP < 0.35 && worryT <= 0) { worryT = 14; feel('worry', 5, '!', '#ff8a70'); } // you are hurt and it has noticed
      stillT = pv < 0.2 ? stillT + dt : 0; if (stillT > 9 && !mood) { if (night || tp === 'drowsy') feel('sleepy', 6, stillT > 16 ? 'z' : null, '#bcd0ff'); else if (stillT > 14 && Math.random() < dt * 0.12) { feel('wonder', 3, '?', '#fff'); stillT = 9; } }
      if (!mood && Wild.list && Wild.list.some(w => w.alert > 0.4 && !w.isBoss && Math.hypot(w.x - e.x, w.z - e.z) < 9)) feel('alert', 1.2, greetT <= 0 ? '!' : null, '#fff'), greetT = 8; }
    // when you go down on your haunches so does it: low to the ground, leaning forward, head down, eyes narrowed and fixed on whatever you are after
    sneakK += ((p.sneak && !fighting ? 1 : 0) - sneakK) * Math.min(1, dt * 7); if (e._an) { e._an.crouch = sneakK * 0.4; e._an.lean = sneakK * 0.28; e._an.nod = sneakK * 0.22; }
    const M = mood ? MOOD[mood] : sneakK > 0.5 ? MOOD.sneak : null; if (!M) { e.face = null; e._face = null; return; } const q = Math.min(1, dt * 9); f.bl += (M.b - f.bl) * q; f.br += (M.b + (M.one || 0) - f.br) * q; f.tl += (M.t - f.tl) * q; f.tr += (M.t - f.tr) * q; f.lid += (M.lid - f.lid) * q; e.face = f; }
  const PET = { steady: ['stands a little closer', 'leans its whole weight on your leg', 'will not leave your side now'], shy: ['flinches, then lets you', 'hides behind your leg and peeks out', 'climbs half into your coat and stays there'], cross: ['puts up with it', 'pretends not to like it', 'pushes its head under your hand and glares at anyone looking'],
    bright: ['bounces at your feet', 'spins on the spot', 'cannot keep still for joy'], drowsy: ['yawns at you', 'yawns and leans on you', 'falls asleep against your boot, trusting you to stand still'] };
  /* the bond shine. Keep one Kin out with you long enough, doing things together, and its coat turns: gold running to rose and sea-green, for good. Only time spent moving or fighting side by side counts, and only once it trusts you; idling counts for nothing. The game never says how long: about ten hours of it. A Kin left in the bag cools, slowly, and never all the way back */
  const SHINE_T = 36000; let shineCd = 1, glintT = 60;
  function shine(dt, p, k, fighting) { if (k.bonded) return; const moving = Math.hypot(p.vx, p.vz) > 0.6;
    if ((fighting || moving) && (k.bond || 0) >= 0.5) k.bondT = (k.bondT || 0) + dt * (fighting ? 1.5 : 1);
    if ((shineCd -= dt) <= 0) { shineCd = 5; for (const o of G.kin) if (o !== k && o.bondT > 0 && !o.bonded) o.bondT = Math.max(0, o.bondT - 5 * 0.15); }
    const f = (k.bondT || 0) / SHINE_T;
    if (f > 0.75 && (glintT -= dt) <= 0) { glintT = 70 + Math.random() * 80; emote('✦', '#ffe08a'); } // nearly there: now and then it catches the light
    if (f >= 1 && (k.bond || 0) >= 0.9 && !fighting) { k.bonded = true; hopT = 1.4; feel('joy', 6, '✦', '#ffe08a'); UI.sfx('gift'); UI.toast(`${KIN.name(k)} shakes itself, and its coat catches fire with light. It is bonded to you, for good.`, 'good');
      G.explain && G.explain('Bonded', `You and ${KIN.name(k)} have been through enough together that it has changed. Its coat shines, and its cartridge has turned with it. Nothing undoes this: not time apart, not fusion, not a trade, because a bonded Kin cannot be traded.`); } }
  /* ---- v346 ROOM. Dude, 24 Dec 2026, from a rope bridge in the Tangle: "my buddy does not like not having room. Basically, he doesn't know where to go. He just keeps like walking, then just regenerates back where he started ...
     boom, boom, boom ... there should be a rule where when there's less than, let's say, 5 blocks or 6 blocks or 10 blocks in diameter, your buddy can't walk with you ... a general rule, just so we're always sure that there's room
     and this thing won't happen again."
     THE RULE: a Kin that walks keeps you company only where there is room for it, and room is measured as he said it, in blocks across. From where you stand it is asked how far a Kin could walk each way along four lines
     (north-south, east-west and the two diagonals), a block at a time and never more than a step up or down, five blocks at most each way. The shortest of the four lines is HOW MUCH ROOM THERE IS.
       NO ROOM  fewer than FIVE blocks across (a rope bridge, a ledge, a passage, a stair, a scrap of cloud, the inside of a hut): after six tenths of a second of that it goes back on its cartridge, with a puff;
       ROOM     SIX blocks across or more: after a second and a half of that it comes out again beside you, with a puff and a hop;
       five across changes nothing either way, so it does not pop in and out at the edge of the rule. Six tenths of a second is longer than walking through a doorway takes, so a door on the way does not send it back.
     A wall, a cliff edge or the shore beside you is not "no room": the line runs on the other way. It is the narrow place that counts, not the thing next to you. And a tree is not a wall: a line runs on past
     a trunk or a post standing by itself (see reach), so woods and jungle have room in them.
     WHAT IS NOT ASKED of a walker: you in the water or in the air (nothing changes until your feet are on the ground again); and A FIGHT. (A Kin that flies has its own rule since v347: A KIN THAT FLIES NEEDS AIR, above.) When something turns on you the Kin comes out
     and fights whatever the room, as it always has, and goes back afterwards if there is still none: the rule is about walking with you, not about standing up for you.
     AND THE NET UNDER IT: whatever the ground measures, a Kin that has had to be set down beside you again twice within six seconds has shown it cannot keep up here. It goes back quietly and comes out when there is ROOM.
     That is the "boom, boom, boom" itself, stopped wherever it starts, including in places nobody has thought of yet ---- */
  const ROOM_OUT = 5, ROOM_IN = 6;
  let roomChk = 0, tightT = 0, roomyT = 0, noRoom = false, setDowns = [], roomSaid = -1e9, cameOut = false, outToFight = false, lastRoom = 11, lastSky = 9, softT = 0, clock = 0;
  /* one line out from where you stand. A DROP ends it (the edge of a bridge, a ledge, a cloud). Something IN THE WAY ends it only if it is a wall, that is, if it goes on to both sides; a tree trunk, a post or a lamp
     standing by itself does not, the line runs on past it: a forest has room in it however many trunks there are */
  function reach(p, ux, uz) { let y = p.y, n = 0; const ok = (g) => g != null && Math.abs(g - y) <= 1.3;
    for (let i = 1; i <= 5; i++) { const x = p.x + ux * i, z = p.z + uz * i, g = footing(x, z, y + 0.05, true); if (ok(g)) { y = g; n = i; continue; } if (g != null) break; /* a drop */
      if (!ok(footing(x - uz, z + ux, y + 0.05, true)) && !ok(footing(x + uz, z - ux, y + 0.05, true))) break; /* a wall, or a post on a ledge: nothing to either side of it to walk on */ }
    return n; }
  function roomAcross(p) { let least = 11; for (const [ux, uz] of [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]]) { const w = reach(p, ux, uz) + reach(p, -ux, -uz) + 1; if (w < least) { least = w; if (least < ROOM_OUT) break; } } return least; }
  const puff = (k) => { try { Hazards.puff(e.x, e.y + (e.model.height || 1) * e.scale * 0.5, e.z, 9, elemCol(KIN.dominant(k.sp.elem, 1)[0])); } catch (er) { /* no puff */ } };
  function sendBack(k, why) { if (noRoom) return; noRoom = true; roomyT = 0; pending = null; dash = null; if (e && !e.away) { puff(k); UI.sfx && UI.sfx('click'); }
    if (e) e.away = true; if (why !== 'tight' && why !== 'air') return; /* the net says nothing: there may be room enough, it just could not keep up */ const now = clock;
    if (why === 'air') { if (G.stats && !G.stats.buddyAirTold) { G.stats.buddyAirTold = true; roomSaid = now; G.explain && G.explain('No air for ' + KIN.name(k), 'A Kin that flies goes where a walking one cannot, over a rope bridge or along a ledge, but it needs open air: five blocks clear round you and eight over your head. In a tunnel, under the trees or indoors it goes back on its cartridge, and it comes out again by itself when you are back in the open. If something turns on you it comes out and fights wherever you are.'); }
      else if (now - roomSaid > 45 && G.stats && (G.stats.buddyRoomSaid || 0) < 3) { roomSaid = now; G.stats.buddyRoomSaid = (G.stats.buddyRoomSaid || 0) + 1; UI.toast(`No air for ${KIN.name(k)} to fly here. It is back on its cartridge until there is.`); } return; }
    if (G.stats && !G.stats.buddyRoomTold) { G.stats.buddyRoomTold = true; roomSaid = now; G.explain && G.explain('No room for ' + KIN.name(k), 'A Kin walks with you only where there is room for it. On a rope bridge, a ledge, a stair or anywhere else less than five blocks across it goes back on its cartridge, and it comes out again by itself once you are standing on open ground six blocks across. If something turns on you it comes out and fights wherever you are. A Kin that flies can follow you there, but it needs open air: eight blocks clear over your head.'); }
    else if (now - roomSaid > 45 && G.stats && (G.stats.buddyRoomSaid || 0) < 3) { roomSaid = now; G.stats.buddyRoomSaid = (G.stats.buddyRoomSaid || 0) + 1; UI.toast(`No room for ${KIN.name(k)} here. It is back on its cartridge until there is.`); } } /* said three times in a game and then left to the puff: a line every time you step into a hut would be nagging */
  let ruleOn = true; /* tests switch the rule off to see what is left without it */
  function roomRule(dt, p, k) { if (!ruleOn) { noRoom = false; return true; } roomChk -= dt;
    if (e.flying) { /* v347: the air it needs (see A KIN THAT FLIES NEEDS AIR). Asked whether your feet are on the ground or not: it is in the air either way */
      if (roomChk <= 0) { roomChk = 0.2; const a = airAcross(p), sky = skyOver(p), sk = sky[0]; lastRoom = a; lastSky = sk;
        /* Of the nine places, those that are not walls. SHUT IN (walls under five across, or a ROOF, rock or planks or a model, over more than seven in ten of them): a tunnel, a room, a doorway. Gone in six tenths of a second.
           UNDER THE TREES (the sky clear over half of them or fewer, leaves counted) is slower: two seconds of it without a break, so it does not come and go under every other tree in open woodland;
           in thick forest it goes and stays gone. OPEN is six across and the sky clear over three quarters of them, for two seconds */
        const pl = Math.max(1, sky[2]), shut = a < ROOM_OUT || sky[1] <= pl * 0.3, under = shut || sk <= pl * 0.5, open = a >= ROOM_IN && pl >= 3 && sk >= pl * 0.75; tightT = shut ? tightT + 0.2 : 0; softT = under ? softT + 0.2 : 0; roomyT = open ? roomyT + 0.2 : 0;
        if (!noRoom && (tightT >= 0.55 || softT >= 1.95)) sendBack(k, 'air'); else if (noRoom && roomyT >= 1.95) { noRoom = false; setDowns.length = 0; tightT = 0; softT = 0; cameOut = true; } }
      return !noRoom; }
    if (roomChk <= 0 && p.onGround && !p.inWater) { roomChk = 0.2; const w = lastRoom = roomAcross(p); tightT = w < ROOM_OUT ? tightT + 0.2 : 0; roomyT = w >= ROOM_IN ? roomyT + 0.2 : 0;
      if (!noRoom && tightT >= 0.55) sendBack(k, 'tight'); else if (noRoom && roomyT >= 1.45) { noRoom = false; setDowns.length = 0; tightT = 0; cameOut = true; } }
    return !noRoom; }
  const setDownAgain = (k) => { setDowns = setDowns.filter(t => clock - t < 6); setDowns.push(clock); if (setDowns.length >= 2) { sendBack(k, 'lost'); return true; } return false; }; /* by the game's own clock */
  const BONDS = ['It hardly knows you yet', 'It is getting used to you', 'It trusts you', 'It would follow you anywhere'];
  function update(dt, p) {
    const k = lead(); clock += dt;
    if (!k) { e = null; return; }
    if (!e || e.kin !== k || KIN.wearKey(k.wear) !== wearSeen) make(k, p); // a change of outfit rebuilds it
    if (hidden(p)) { e.away = true; return; }
    if (!roomRule(dt, p, k)) { const T = foeNear(p); /* v346: no room for it here (see ROOM), unless something is on you: then it comes out and fights, room or no room */
      if (!T || gone(T)) { if (outToFight && !e.away) puff(k); outToFight = false; e.away = true; return; } if (e.away) cameOut = true; outToFight = true; } else outToFight = false;
    if (e.away) { e.away = false; place(p, true); if (cameOut) { cameOut = false; hopT = 0.7; puff(k); } }
    e.bob += dt;
    const inFight = fight(dt, p, k); heart(dt, p, k, inFight);
    shine(dt, p, k, inFight);
    if (inFight) { e.y += ((e.flying ? p.y + 1.0 : fightY(p, lastFoe)) - e.y) * Math.min(1, dt * 10); return; }
    const s = spot(p); const dx = s.x - e.x, dz = s.z - e.z, d = Math.hypot(dx, dz);
    const gliding = p.gliding;
    if (d > 18 || Math.abs(p.y - e.y) > 8 || (gliding && !e.flying)) { if (gliding && !e.flying) { e.away = true; return; } if (!e.flying && setDownAgain(k)) return; /* v346: left out of reach twice in six seconds (up a ladder, down a shaft, over an edge): back on its cartridge, see ROOM */ place(p, true); return; }
    const pv = Math.hypot(p.vx, p.vz);
    if (d > 0.4) {
      /* a drowsy one dawdles until it knows you: it falls behind and you wait for it. A bright one is always at your heel */
      const tq = temper(k), bq = k.bond || 0, lag = tq === 'drowsy' ? (bq < 0.15 ? 0.5 : bq < 0.5 ? 0.72 : 1) : tq === 'bright' ? 1.15 : 1;
      if (lag < 1 && d > 7 && !lagTold) { lagTold = 40; emote('z', '#bcd0ff'); } if (lagTold > 0) lagTold -= dt;
      const sp = Math.min(d, Math.max(3.2 * lag, pv * 1.15 * lag) * (d > 4 && lag >= 1 ? 1.6 : 1) * dt);
      if (e.flying) { let went = false; for (const da of [0, 0.7, -0.7, 1.35, -1.35]) { const c = Math.cos(da), sn = Math.sin(da), vx = (dx * c - dz * sn) / d, vz = (dx * sn + dz * c) / d; const nb = flyBase(e.x + vx * (sp + 0.15), e.z + vz * (sp + 0.15), p); if (nb == null || nb - e.y > 2.4) continue; e.x += vx * sp; e.z += vz * sp; went = true; break; } /* v347: it flies round things or over them, not through them */
        stuckT = went ? Math.max(0, stuckT - dt * 0.5) : stuckT + dt; if (stuckT > 1.0 && d > 3.2) { if (setDownAgain(k)) return; place(p, true); return; } }
      else { let went = false; for (const da of [0, 0.7, -0.7, 1.35, -1.35]) { const c = Math.cos(da), sn = Math.sin(da), vx = (dx * c - dz * sn) / d, vz = (dx * sn + dz * c) / d; const g2 = landing(e.x + vx * (sp + 0.12), e.z + vz * (sp + 0.12), e.y); if (g2 == null || (g2 > e.y + 0.3 && g2 > p.y + 1.6)) continue; /* v348: nor does it climb up onto what is higher than you are (a stall, a well's roof, a wall top): it was seen three blocks over his head in two towns */ e.x += vx * sp; e.z += vz * sp; went = true; break; }
        stuckT = went ? Math.max(0, stuckT - dt * 0.5) : stuckT + dt; if (stuckT > 1.0 && (d > 3.2 || Math.abs(p.y - e.y) > 1.5)) { if (setDownAgain(k)) return; place(p, true); return; } /* no way round that it can find: it turns up at your side again, as it does when you have left it far behind */ }
      const ty = Math.atan2(dx, dz); let dy = ty - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; e.yaw += dy * Math.min(1, dt * 8);
    } else { const ty = Math.atan2(p.x - e.x, p.z - e.z); let dy = ty - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; e.yaw += dy * Math.min(1, dt * 3); }
    gyT -= dt; if (gyT <= 0 || !e.flying) { gyT = 0.15; gy = e.flying ? (() => { const fb = flyBase(e.x, e.z, p); return (fb != null ? fb : p.y + 1.0) + 0.3 + Math.sin(e.bob * 1.4) * 0.25; })() : (() => { const f = footing(e.x, e.z, e.y); return f != null ? f : ground(e.x, e.z, Math.max(p.y, e.y)); })(); } /* (v343: from where it is, so a ceiling three blocks over it is not ground to stand on) */
    if (!e.flying && gy > e.y) e.y = gy; // a step up is taken at once: on bare rock there is no grass to hide a foot sunk in the ground
    else e.y += (gy - e.y) * Math.min(1, dt * (e.flying ? (gy - e.y > 0.5 ? 10 : 3) : 10)); /* v347: a flier rises over what is in its way briskly, and settles gently */
    if (hopT > 0) { hopT -= dt; e.hover = (e.model.hover || 0) + Math.abs(Math.sin(hopT * 9)) * 0.5; } else e.hover = (e.model.hover || 0) * (1 - sneakK * 0.6) + (e.flying ? Math.sin(e.bob * 2) * 0.08 * (1 - sneakK) : 0) - sneakK * 0.16 * (e.model.height || 1) * e.scale * (e.flying ? 0 : 1);
    // finds: walking together turns things up
    const step = Math.hypot(p.x - lastX, p.z - lastZ); lastX = p.x; lastZ = p.z;
    if (step < 3 && p.onGround) walked += step;
    if (walked > nextFind) { walked = 0; nextFind = 170 + Math.random() * 140; find(k); bond(k, 0.01); if (!mood) feel('joy', 2.5, '♪', '#ffe27a'); }
  }
  function find(k) {
    const el = KIN.dominant(k.sp.elem, 1)[0]; const pool = FINDS[el] || FINDS.Stone;
    const lvl = k.level || 1; let item, n;
    if (Math.random() < 0.35) { item = 'ess_' + el; n = 1; } // an essence of its own kind: the stuff fusion stones are made of
    else { const pick = pool[Math.floor(Math.random() * pool.length)]; item = pick[0]; n = pick[1] + (lvl >= 30 && Math.random() < 0.4 ? 1 : 0); }
    if (!ITEMS[item]) return;
    G.player.add(item, n); hopT = 0.7; UI.sfx('caught'); UI.renderHotbar && UI.renderHotbar();
    UI.toast(`${KIN.name(k)} ${SAY[el] || 'finds'} ${n > 1 ? n + ' ' : ''}${ITEMS[item].name}.`, 'good');
    if (!G.stats.buddyTold) { G.stats.buddyTold = true; G.explain('Your Kin walks with you', `Your lead Kin follows you around the world. Walk together and it finds things that suit its element: a Stone Kin turns up ore, a Bloom Kin berries, a Gale Kin feathers, and any of them now and then an essence of their own kind for fusion stones. Change your lead Kin in the Kin panel to change what it finds. Tap it to see how it is doing.`); }
  }
  function entities() { if (!e || e.away || hidden(G.player)) return []; return [e]; }
  function pick(p) {
    if (!e || e.away) return null;
    const eye = p.eye(); const f = U.forwardVec(p.yaw, p.pitch); const h = e.model.height * e.scale;
    const ox = eye.x - e.x, oy = eye.y - (e.y + h / 2), oz = eye.z - e.z; const r = Math.max(0.7, e.model.radius * e.scale);
    const b = ox * f[0] + oy * f[1] + oz * f[2], c = ox * ox + oy * oy + oz * oz - r * r; const disc = b * b - c;
    if (disc < 0) return null; const t = -b - Math.sqrt(disc); return t > 0 && t < 6 ? e : null;
  }
  function tap() {
    if (!e) return; const k = e.kin; hopT = 0.7; UI.sfx('click'); if (k.sp.veil && typeof Veil !== 'undefined') { Veil.vanish(k); return; }
    const trust = k.trust || 0; const hp = Math.round(k.hp / KIN.stats(k).hp * 100);
    const tp = temper(k), bd = k.bond || 0, lv = bd < 0.15 ? 0 : bd < 0.5 ? 1 : 2; if (petT <= 0) { petT = 25; bond(k, 0.008); } // making a fuss of it counts, though not if you do nothing else
    if (hp < 35) { feel('worry', 4, null); UI.toast(`${KIN.name(k)}, Lv ${KIN.lv(k)} · ${hp}% health. It is hurt and leans on you.`); return; }
    feel('joy', 3.5, lv === 2 ? '♥' : lv === 1 ? '♪' : null, lv === 2 ? '#ff7a9a' : '#ffe27a');
    UI.toast(`${KIN.name(k)}, Lv ${KIN.lv(k)} · ${hp}% health. A ${tp} one: it ${PET[tp][lv]}. ${k.bonded ? 'Bonded to you, for good' : BONDS[bd < 0.15 ? 0 : bd < 0.5 ? 1 : bd < 0.9 ? 2 : 3]}.`);
  }
  return { init, update, entities, pick, tap, current, hurt, rally, get entity() { return e; }, get noRoom() { return noRoom; }, _air: (p) => (e ? [airAcross(p || G.player)].concat(skyOver(p || G.player)) : null), _rule: (on) => { ruleOn = !!on; }, _room: (p) => (e ? roomAcross(p || G.player) : null), _lines: (p) => (e ? [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, -0.7071], [0.7071, -0.7071], [-0.7071, 0.7071]].map(([ux, uz]) => reach(p || G.player, ux, uz)) : null) };
})();
