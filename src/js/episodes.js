/* Episodes. The journey is told in episodes, the way the old cartoons were: you come to a place, something is wrong there, a Kin is behind it or caught up
   in it, you put it right, and the big story moves a step. A Kin line that belongs to an episode stays out of the wild until its episode is done
   (Alexander, 27 Nov 2026). The story follows what you actually do: meet or catch an episode's Kin some other way and the episode counts as done.

   Season one, Earth. Built so far:
   1. The Dry Spell (Drizzlet). The rain-dance flocks have stopped coming to the first village and the fields are going brown. Somebody has dammed the brook
      upstream of the camp where you woke: two of Keychain's Kin guard the dam. Send them off, break it, and the flocks come back with the rain behind them. */
const Episodes = (() => {
  let G = null, farmer = null, guards = [], flock = [], flockT = 0, tick = 0;
  const LIST = [{ id: 'dry', n: 1, title: 'The Dry Spell', kin: 'Drizzlet' }];
  const S = () => { const s = G.stats.ep || (G.stats.ep = {}); s.done = s.done || {}; s.st = s.st || {}; return s; };
  const done = (id) => !!S().done[id];
  /* is this kind out in the wild yet? Anything with no episode of its own always is */
  function open(sp) { return !sp || !sp.episode || !LIST.some(e => e.id === sp.episode) || done(sp.episode); } /* a line whose episode is not written yet is not held back */
  function init(game) { G = game; farmer = null; guards = []; flock = []; }
  const earth = () => G && G.worldId === 'earth';
  const freed = () => { const v = G.village, st = v && G.villageState && G.villageState[v.id || 'start']; return !!(st && st.freed); };
  const gy = (x, z, y0) => G.world.groundY(Math.floor(x), Math.floor(z), Math.floor(y0) + 10) + 1;
  /* the dam: across the brook at its upstream end. Worked out from the brook the opening cut, so it is in the same place for every player of a world */
  function dam() { const s = S(); if (s.dam) return s.dam; const bk = G.stats.first && G.stats.first.brook, c = G.camp; if (!c) return null;
    const a = bk ? bk.a : 0, ox = bk ? bk.x : c.x + 9, oz = bk ? bk.z : c.z, px = Math.cos(a), pz = -Math.sin(a), m = Math.sin(12 * 0.42) * 1.6; /* one step past the brook's last column */
    return (s.dam = { x: Math.floor(ox + px * 12 + Math.sin(a) * m), z: Math.floor(oz + pz * 12 + Math.cos(a) * m), a }); }
  function stampDam(up) { const d = dam(); if (!d) return; const w = G.world, nx = Math.sin(d.a), nz = Math.cos(d.a); w.ensureAround(Math.floor(d.x / CH), Math.floor(d.z / CH), 1, 99);
    if (up) { const px = Math.cos(d.a), pz = -Math.sin(d.a), L = w.groundY(d.x, d.z, (G.camp ? G.camp.y : 60) + 8) - (w.getBlock(d.x, w.groundY(d.x, d.z, (G.camp ? G.camp.y : 60) + 8) + 1, d.z) === B.WATER ? 0 : 0); /* the pond that has backed up behind it */
      for (let u = 1; u <= 6; u++) for (let k = -3; k <= 3; k++) { if (Math.abs(k) === 3 && (u === 1 || u === 6)) continue; const x = Math.floor(d.x + px * u + nx * k), z = Math.floor(d.z + pz * u + nz * k), g = w.groundY(x, z, L + 8); if (Math.abs(g - L) > 3) continue; for (let y = L + 1; y <= g + 2; y++) if (w.getBlock(x, y, z) !== B.AIR && w.getBlock(x, y, z) !== B.WATER) w.setBlock(x, y, z, B.AIR); w.setBlock(x, L, z, B.WATER); w.setBlock(x, L - 1, z, B.GRAVEL); } }
    for (let k = -3; k <= 3; k++) { const x = Math.floor(d.x + nx * k), z = Math.floor(d.z + nz * k), g = w.groundY(x, z, (G.camp ? G.camp.y : 60) + 8); let base = g; while (base > 2 && (w.getBlock(x, base, z) === B.WATER || w.getBlock(x, base, z) === B.LOG || w.getBlock(x, base, z) === B.PLANKS)) base--;
      for (let y = base + 1; y <= base + 3; y++) { const cur = w.getBlock(x, y, z); if (up) { if (cur === B.AIR || cur === B.WATER) w.setBlock(x, y, z, (k + y) % 3 ? B.LOG : B.PLANKS); } else if (cur === B.LOG || cur === B.PLANKS) w.setBlock(x, y, z, y === base + 1 ? B.WATER : B.AIR); } } }
  function drizzlet() { return KIN.dex('earth').find(sp => sp.names[0] === 'Drizzlet'); }
  function finish(how) { const s = S(); if (s.done.dry) return; s.done.dry = true; s.st.dry = 9; if (G.pin && s.dam && Math.abs(G.pin.x - s.dam.x) < 3) G.pin = null;
    UI.sfx('quest'); UI.toast(how === 'early' ? 'Episode 1, The Dry Spell: you found a Drizzlet your own way. They are out in the wild round here now.' : 'Episode 1, The Dry Spell: done. The flocks are back, and Drizzlets are out in the wild round here now.', 'good'); G.addTrainerXp && G.addTrainerXp(60); G.shards += 40;
    if (farmer) farmer.said = 0; }
  function farmerTalk(n) { const s = S(), st = s.st.dry || 0, d = dam(); G.talkNpc = n;
    if (done('dry')) return Dialogue.show(n.name, st === 9 && !n.thanked ? (n.thanked = true, ['You hear that? Rain on the barn roof. I had forgotten the sound.', 'The flocks came in over the hill the minute the brook ran. Little round things, dancing. That is how they call it down.', 'Forty shards is what I have. Take it. And if one of them takes to you, let it: they are good to have about a field.']) : ['They dance at dusk, over the low field. Go and watch if you have never seen it.']);
    if (!d) return Dialogue.show(n.name, ['Dry. Three weeks of it. I have never known the like.']);
    if (st === 0) { s.st.dry = 1; G.pin = { x: d.x, z: d.z }; UI.sfx('quest'); return Dialogue.show(n.name, ['You are the one who sent Keychain packing? Then maybe you can tell me where the rain went.', 'Every year the flocks come over at dusk. Little round blue things. They dance over the fields and the rain comes after them. Drizzlets, my mother called them.', 'This year, nothing. Not one. And the brook by the old camp has gone to a trickle, which it never does.', 'Somebody has stopped it up. Follow the brook upstream from the camp and you will see. I have marked it for you. I would go myself but I saw what is sitting on it.'], () => UI.toast('Episode 1: The Dry Spell. Follow the brook upstream from the camp to the dam.', 'good')); }
    return Dialogue.show(n.name, [guards.some(g => g.kin.hp > 0) || st < 2 ? 'Upstream of the camp, where the brook comes out of the trees. Two of his are sat on it. Mind yourself.' : 'They are gone? Then pull it down. Just walk up and tap the logs.']); }
  function placeFarmer() { if (farmer || !G.village) return; const v = G.village, x = v.x + 6, z = v.z - 13, y = gy(x, z, v.y); if (Math.abs(y - v.y) > 6) return;
    farmer = Village.makeNpc(77, 'villager', x, z, 'Farmer Odell', null, y, 'shore', 'land', false); farmer.wander = false; farmer.tag = 'looking at the sky'; farmer.onTalk = farmerTalk; farmer.said = 0; Village.addLoose(farmer); }
  function placeGuards() { const d = dam(); if (!d || guards.length) return; const pool = KIN.dex('earth').filter(sp => !sp.baseSet && !sp.dino && !sp.legend && !sp.mythic && (sp.rarity || 0) <= 1 && sp.shape !== 'fish' && sp.shape !== 'floater' && sp.shape !== 'bird'); if (!pool.length) return;
    const nx = Math.sin(d.a), nz = Math.cos(d.a), lv = Math.max(4, Math.min(9, (G.trainerLevel || 1) + 1));
    for (const k of [-1, 1]) { if (S()['g' + k]) continue; const x = d.x + nx * k * 3.2 + Math.cos(d.a) * -2.5, z = d.z + nz * k * 3.2 - Math.sin(d.a) * -2.5, sp = pool[(U.strHash('dry' + k) + (G.world.seed | 0 & 1023)) % pool.length];
      const e = Wild.makeEntity(sp, lv + (k > 0 ? 1 : 0), x + 0.5, gy(x, z, G.camp.y), z + 0.5, { elite: true, senseR: 5, wear: { item: 'bossband' } }); e.epGuard = k; e.speed = 0; e.home = { x: e.x, z: e.z }; Wild.list.push(e); guards.push(e); } }
  function onBattle(e, result) { if (!e || !e.epGuard) return; if (result !== 'won' && result !== 'caught') return; S()['g' + e.epGuard] = true; guards = guards.filter(g => g !== e);
    if (S()['g-1'] && S().g1) { S().st.dry = 2; UI.toast('That is both of them. The dam is yours: walk up to the logs and tap them.', 'good'); } else UI.toast('One down. The other is still on the dam.'); }
  /* tapping the logs once the guards are gone */
  function tap(p) { const s = S(), d = dam(); if (!earth() || done('dry') || !d || (s.st.dry || 0) < 2) return false; if (Math.hypot(p.x - d.x, p.z - d.z) > 6.5) return false;
    stampDam(false); UI.sfx('creak'); try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) { /* no buzz */ }
    try { const W = Weather.state; W.kind = 'rain'; W.target = 1; W.next = 240; } catch (e) { /* the rain can wait */ }
    startFlock(d.x, d.z); finish('dam'); return true; }
  function label(p) { const s = S(), d = dam(); if (!earth() || done('dry') || !d || (s.st.dry || 0) < 2) return null; return Math.hypot(p.x - d.x, p.z - d.z) <= 6.5 ? 'The dam · tap to pull it down' : null; }
  /* the flock: a dozen Drizzlets come in over the water and dance in a ring, bobbing in turn, for a couple of minutes. For show: the ones to catch are in the wild now */
  function startFlock(x, z) { const sp = drizzlet(); if (!sp) return; const m = KIN.model(sp, 1), mesh = R.entityMesh(KIN.meshKey(sp, 1), (mb) => KIN.buildMesh(mb, m)); flock = []; flockT = 150;
    for (let i = 0; i < 12; i++) flock.push({ cx: x, cz: z, i, r: 3.2 + (i % 3) * 1.3, x, z, y: 0, yaw: 0, model: m, mesh, scale: 0.9 + (i % 4) * 0.06, hover: m.hover || 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: x, lz: z, ly: 0, lt: performance.now(), vy: 0, seed: i, air: 1 } }); }
  function update(dt, p) { if (!G || !earth()) return;
    if (flock.length) { flockT -= dt; const t = performance.now() / 1000, far = Math.hypot(p.x - flock[0].cx, p.z - flock[0].cz) > 90; if (flockT <= 0 || far) flock = []; else { const base = gy(flock[0].cx, flock[0].cz, p.y) + 1.6, inK = Math.min(1, (150 - flockT) / 6); for (const f of flock) { const a = t * 0.5 * (f.i % 2 ? 1 : -1) + f.i * 0.5236, rr = f.r + (1 - inK) * 26; f.x = f.cx + Math.cos(a) * rr; f.z = f.cz + Math.sin(a) * rr; f.y = base + (1 - inK) * 9 + Math.max(0, Math.sin(t * 2.2 + f.i * 0.9)) * 0.9; f.yaw = Math.atan2(-Math.sin(a) * (f.i % 2 ? 1 : -1), Math.cos(a) * (f.i % 2 ? 1 : -1)); } } }
    tick -= dt; if (tick > 0) return; tick = 1.2; const s = S();
    if (!done('dry')) { const sp = drizzlet(); if (sp && (G.kin.some(k => k.sp.seed === sp.seed) || (G.stats.dex && G.stats.dex[sp.seed] === 'caught'))) { finish('early'); return; } } /* the story follows what you do */
    if (!freed()) return; placeFarmer(); if (farmer && Math.hypot(farmer.x - p.x, farmer.z - p.z) < 7) farmer.yaw = Math.atan2(p.x - farmer.x, p.z - farmer.z);
    if (farmer && !done('dry') && !(s.st.dry) && Math.hypot(farmer.x - p.x, farmer.z - p.z) < 16 && performance.now() - (farmer.said || 0) > 45000) { farmer.said = performance.now(); try { Village.say(farmer.x, farmer.y + 2.5, farmer.z, 'Three weeks and not a drop. Where have they gone?', 6); } catch (e) { /* nothing to say it with */ } }
    if (done('dry')) return; const d = dam(); if (!d || Math.hypot(p.x - d.x, p.z - d.z) > 70) return;
    if (!s.damUp) { s.damUp = true; stampDam(true); } if ((s.st.dry || 0) < 2) { placeGuards(); if (!guards.length && S()['g-1'] && S().g1) s.st.dry = 2; }
    for (const g of guards) if (g.home && !g.chase && !g.hunt) { g.x = g.home.x; g.z = g.home.z; } }
  function entities() { return flock; }
  /* the line under the quest while an episode is on */
  function hint() { if (!G || !earth()) return null; const s = S(), st = s.st.dry || 0, d = dam(); if (done('dry') || !st || !d) return null; const p = G.player, m = Math.round(Math.hypot(d.x - p.x, d.z - p.z));
    return 'Episode 1, The Dry Spell: ' + (st >= 2 ? 'tap the logs to pull the dam down' : m > 30 ? 'follow the brook upstream from the camp to the dam' : 'send off the two Kin guarding the dam') + ' · ' + m + 'm'; }
  return { init, update, entities, open, done, onBattle, tap, label, hint, farmerTalk, dam, LIST, _finish: finish };
})();
