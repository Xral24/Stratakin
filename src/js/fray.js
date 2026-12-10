// The hidden one (v119, job 7 in SUNDAY.md). Nothing in the game says this file's Kin exists: no line, no quest, no marker, no toast with its name. Do not add one.
// At night, at the brook by the camp where you first woke, stand still for a minute and it climbs out. From a distance, on some nights, you may see it there for a breath; go nearer and it is gone.
// It is not in the Kindex list or its count (kin.js keeps it apart). Caught, it shows as one cell past the end.
const Fray = (() => {
  let G = null, still = 0, lx = 0, lz = 0, lyaw = 0, ent = null, gE = null, flick = 0, next = 25;
  function init(g) { G = g; still = 0; ent = null; gE = null; flick = 0; next = 25; }
  const NEED = 60;
  const spot = () => { const bk = G.stats.first && G.stats.first.brook, c = G.camp; return bk ? { x: bk.x, z: bk.z } : c ? { x: c.x + 9, z: c.z } : null; };
  const done = () => G.stats.fray === 'caught';
  const wd = (d) => (typeof WORLD_W === 'number' && WORLD_W > 0) ? U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2 : d;
  function ground(x, z, y0) { const w = G.world; for (let y = Math.floor(y0) + 6; y > y0 - 8; y--) { const b = w.getBlock(Math.floor(x), y, Math.floor(z)); if (b !== B.AIR && b !== B.WATER) return y; } return Math.floor(y0); }
  function come(s) { const sp = KIN.fray(); if (!sp) return false; const p = G.player, best = Math.max(1, ...G.kin.map(k => k.level || 1)), y = ground(s.x, s.z, p.y);
    ent = Wild.makeEntity(sp, Math.min(KIN.capOf(sp), Math.max(12, best + 2)), s.x + 0.5, y + 1, s.z + 0.5, { plain: true, sleep: false }); ent.fray = true; ent.elite = true; ent.yaw = Math.atan2(p.x - ent.x, p.z - ent.z); Wild.list.push(ent); G.stats.frayDay = G.dayCount || 0; UI.sfx('util'); return true; }
  function update(dt) { if (!G || !G.player || G.worldId !== 'earth' || done()) return; const p = G.player, s = spot(); if (!s) return; const d = Math.hypot(wd(s.x - p.x), wd(s.z - p.z)), night = G.isNightNow();
    if (ent) { if (!Wild.list.includes(ent)) ent = null; else if (!Battle.active && (!night || d > 70)) { try { Wild.remove(ent); } catch (err) {} ent = null; } still = 0; return; }
    if (!night || Battle.active) { still = 0; flick = 0; return; }
    if (d > 24 && d < 90) { if (flick > 0) flick -= dt; else { next -= dt; if (next <= 0) { flick = 1.4; next = 35 + Math.random() * 50; } } } else flick = 0;
    const moved = Math.abs(p.x - lx) + Math.abs(p.z - lz) > 0.02 || Math.abs(p.yaw - lyaw) > 0.004; lx = p.x; lz = p.z; lyaw = p.yaw;
    /* and nobody with you: it will not come out for a Kin, only for a person on their own */ const alone = !!G.stats.buddyOff || !(typeof Buddy !== 'undefined' && Buddy.kin);
    if (moved || d > 12 || !alone || p.mount || p.flying || (G.stats.frayDay === (G.dayCount || 0))) { still = 0; return; } still += dt; if (still >= NEED) { still = 0; come(s); } }
  /* the glimpse: it stands at the water for a moment, seen from far off */
  function entities() { if (!G || flick <= 0 || ent || done() || G.worldId !== 'earth') return []; const s = spot(), sp = KIN.fray(); if (!s || !sp) return []; const p = G.player;
    if (!gE) { const m = KIN.model(sp, 1); gE = { model: m, mesh: R.entityMesh('fray', (mb) => KIN.buildMesh(mb, m)), scale: 1, hover: 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 9, air: 0 } }; }
    gE.x = p.x + wd(s.x - p.x) + 0.5; gE.z = p.z + wd(s.z - p.z) + 0.5; gE.y = ground(s.x, s.z, p.y) + 1; gE.yaw = Math.atan2(p.x - gE.x, p.z - gE.z); return [gE]; }
  function fightEnd(result, e) { if (e !== ent) return; if (result === 'caught') { G.stats.fray = 'caught'; ent = null; } else if (result === 'won') { ent = null; } }
  return { init, update, entities, fightEnd, NEED, _come: () => come(spot()), _spot: spot, get ent() { return ent; }, get glimpse() { return flick > 0; }, _flick: () => { flick = 1.4; } };
})();
