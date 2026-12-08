// The Lost World, reworked (v113, job 3 in SUNDAY.md). Dinosaurs were never woven, so none of them goes on a cartridge: the snare rule in battle.js refuses any species marked dino.
// The Tyrannorex is no longer a thing you beat and link. In the clearing at the middle there is a nest and one egg, and no mother: nobody knows where she went. Taking it feels wrong and
// the game says so before it lets you. The moment you lift it, four raptors that were waiting on the same egg come out of the fern. You carry it, or leave it in an incubator, it hatches,
// and it grows by the day: a hatchling for two days, a young one till the fifth, then full grown. Only the full-grown one will carry you or stand in the ring on Halo.
// It is kept in the party like a Kin, because the fights need it there, but it is marked unwoven and came from no cartridge.
// G.stats.apex.rex === true still means "the Tyrannorex is yours", so everything that waited on that (the arena, Pip, the tooth relic) goes on working.
const Lost = (() => {
  let G = null, tick = 0, eggE = null;
  const S = () => G.stats.lostW || (G.stats.lostW = {});
  const here = () => !!G && G.worldId === 'earth' && !!G.world.lost && !!G.stats.lostMap;
  const wd = (d) => (typeof WORLD_W === 'number' && WORLD_W > 0) ? U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2 : d;
  const AGES = [{ name: 'Tyrannorex hatchling', size: 0.8, lv: 8 }, { name: 'Young Tyrannorex', size: 1.9, lv: 80 }, { name: 'Tyrannorex', size: 3.5, lv: 170 }];
  const isRex = (k) => !!k && !!k.sp && k.sp.apex === 'rex';
  const grown = (k) => isRex(k) && (!k.unwoven || k.rexStage >= 2); /* one linked in an old save is full grown already */
  const have = () => (G.stats.apex || {}).rex === true || G.kin.some(isRex) || G.eggs.some(e => e.rex);
  function init(game) { G = game; tick = 0; eggE = null; voss = null; chicks = []; penE = null; }
  /* its body at an age: the same animal, smaller. The name is part of the mesh key, so each age has its own mesh */
  function dress(k, st) { const a = AGES[st]; k.rexStage = st; k.sp.names = [a.name, a.name, a.name]; k.sp.size = a.size; k.sp.noRide = st < 2; if (k.level < a.lv) k.level = a.lv; k.hp = KIN.stats(k).hp; }
  function nestAt(p) { if (!here() || have()) return false; const L = G.world.lost; return Math.hypot(wd(L.x - p.x), wd(L.z - p.z)) <= 5.5; }
  function label(p) { const rl = rapLabel(p); if (rl) return rl; if (!nestAt(p)) return null; return S().looked ? 'The egg · tap again to take it' : 'A nest of trampled fern, and one egg · tap'; }
  function tap(p) { if (rapTap(p)) return true; if (!nestAt(p)) return false; const s = S();
    if (!s.looked) { s.looked = true; Dialogue.show('The nest', ['One egg, the size of a barrel, still warm on the side that faces the sun.', 'The fern is flattened in a ring as wide as a house. Something very large lay here for a long time. It is not here now. The tracks go north and do not come back.', 'Nobody knows where she went. It may be that she is coming back.', 'This is not yours. You know that. If you take it, take it knowing that.']); return true; }
    if (G.partyFull()) { UI.toast('No room to carry it: your party is full. Put a Kin in storage at a Fusion Table and come back.', 'bad'); return true; }
    const sp = KIN.apexSpecies('rex'); G.eggs.push({ id: Date.now() + Math.random(), seed: sp.seed, rex: true, from: 'The nest in the Lost World', walked: 0, need: 5000, rarity: 4, label: 'Tyrannorex egg' }); s.took = G.dayCount || 0; UI.sfx('quest');
    UI.toast('You have the egg. It is heavier than it looks, and it is not yours. Carry it till it hatches, or leave it in an incubator.', 'good'); ambush(p); return true; }
  /* the raptors were waiting on the same egg */
  function ambush(p) { try { const sp = KIN.dex('earth').find(x => x.dino && x.shape === 'raptor') || KIN.dex('earth').find(x => x.dino); if (!sp) return; const lv = 110;
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + 0.6, x = p.x + Math.cos(a) * 10, z = p.z + Math.sin(a) * 10, y = G.world.groundY(Math.floor(x), Math.floor(z), Math.floor(p.y) + 12) + 1, e = Wild.makeEntity(sp, lv, x, y, z, { senseR: 14 }); e.nestRaptor = true; Wild.list.push(e); Wild.engage(e, i === 0); }
      setTimeout(() => { try { UI.toast('Raptors. Four. They were waiting on the same egg.', 'bad'); } catch (err) { /* gone */ } }, 900); } catch (err) { console.warn('lost: ' + err.message); } }
  /* called by G.hatchEgg for the one egg that is not a Kin's */
  function hatch(e, how) { const sp = JSON.parse(JSON.stringify(KIN.apexSpecies('rex'))), k = KIN.create(sp, AGES[0].lv); k.unwoven = true; k.born = G.dayCount || 0; dress(k, 0);
    if (G.kin.length + G.eggs.length < G.MAX_KIN) G.kin.push(k); else G.box.push(KIN.serialize(k)); G.stats.apex = G.stats.apex || {}; G.stats.apex.rex = true; UI.sfx('caught');
    UI.openPanel('reveal', { kind: 'kin', kin: k, parents: [], n: 0, caught: how || 'Hatched from the egg you took.' });
    setTimeout(() => { try { UI.toast('It looked at you first. That is that, then. It was never woven and it will never go on a cartridge: it stays because it chooses to. It will be full grown in five days.', 'good'); } catch (err) { /* gone */ } }, 3500); return k; }
  function update(dt) { if (!G) return; tick -= dt; if (tick > 0) return; tick = 1.5; const day = G.dayCount || 0; try { rapUpdate(G.player); } catch (err) { if (!rapUpdate.w) { rapUpdate.w = 1; console.warn('lost: ' + err.message); } }
    for (const k of G.kin) { if (!isRex(k) || !k.unwoven) continue; const age = day - (k.born || 0), st = age >= 5 ? 2 : age >= 2 ? 1 : 0; if (k.rexStage === st) continue; const was = k.rexStage; dress(k, st); if (was != null && st > was) { UI.sfx('quest'); UI.toast(st === 2 ? 'Your Tyrannorex is full grown. It will carry you now, and it will stand in the ring on Halo.' : 'The hatchling has shot up. It is taller than you already.', 'good'); } } }
  /* ---- stage two (v114): the raptors. Nothing here is linked. A tracker camps on the tunnel side of the clearing and sells meat; on the far side there is a hollow with chicks in it.
     One chick will take a strip from you once a day. The third day it follows you. It lives in the tracker's pen and comes to a bone whistle, and goes home to the same whistle;
     three days after it took to you it is big enough to ride. Like the Tyrannorex it sits in the party when it is with you and is marked unwoven. ---- */
  const RS = () => { const s = S(); return s.rap || (s.rap = { fed: 0, day: -9 }); };
  let voss = null, chicks = [], penE = null;
  const gyAt = (x, z) => G.world.groundY(Math.floor(x), Math.floor(z), Math.floor(G.player.y) + 14) + 1;
  /* the two places, worked out once from where the tunnel comes in: the camp toward it, the hollow away from it */
  function spots() { const L = G.world.lost, T = G.world.lostTunnel && G.world.lostTunnel(); let dx = 1, dz = 0; if (T && T.ax != null) { dx = wd(T.ax - L.x); dz = wd(T.az - L.z); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; } return { camp: { x: L.x + dx * 30, z: L.z + dz * 30 }, hollow: { x: L.x - dx * 34 + dz * 8, z: L.z - dz * 34 - dx * 8 } }; }
  const rapSp = () => KIN.dex('earth').find(x => x.dino && x.shape === 'raptor') || KIN.dex('earth').find(x => x.dino);
  const mineK = () => G.kin.find(k => k.unwoven && k.rapPet) || null;
  function dressRap(k) { const age = (G.dayCount || 0) - (k.born || 0), big = age >= 3; if (k.rapBase == null) k.rapBase = k.sp.size || 1; k.sp.size = k.rapBase * (big ? 1 : 0.55); k.sp.noRide = !big; const nm = big ? 'Raptor' : 'Raptor chick'; if (k.sp.names[0] !== nm) { k.sp.names = [nm, nm, nm]; return true; } return false; }
  function vossTalk(n) { const r = RS(), p = G.player; G.talkNpc = n;
    if (r.mine && !p.has('raptorwhistle')) { p.add('raptorwhistle', 1); UI.sfx('quest'); return Dialogue.show(n.name, ['It took to you. I saw it trailing you across the clearing like a dog.', 'You cannot put one of these on a cartridge, so it wants somewhere to sleep. It can have my pen. I have had worse lodgers.', 'Take this. Hollow bone. Blow it and it comes, wherever you are. Blow it again and it goes home. Give it three days before you try sitting on it.']); }
    if (r.mine) return Dialogue.show(n.name, [(r.pen ? 'It is in the pen, asleep with one eye open. Whistle when you want it.' : 'Out with you, is it? Mind your fingers at feeding time.')]);
    if (p.count && p.count('raptormeat') >= 3 || (p.has('raptormeat') && G.shards < 30)) return Dialogue.show(n.name, ['One strip a day, to the same chick. Do not rush it. On the third day it will not let you leave without it.']);
    if (G.shards < 30) return Dialogue.show(n.name, ['Meat is thirty shards for three strips. Come back when you have it.']);
    G.shards -= 30; p.add('raptormeat', 3); UI.sfx('util');
    return Dialogue.show(n.name, ['Voss. I track. Nothing in this valley goes on a cartridge, you will have found that out. They were never woven. You cannot own one.', 'You can be liked by one, though. There is a hollow on the far side of the clearing with this year\'s chicks in it. Pick one. Throw it a strip. Go away. Come back tomorrow.', 'Three strips, thirty shards. I have taken it out of your purse already, you looked the sort.']); }
  function rapLabel(p) { if (!here()) return null; const r = RS(); if (r.mine) return null; const h = spots().hollow; if (Math.hypot(wd(h.x - p.x), wd(h.z - p.z)) > 6) return null;
    if (r.day === (G.dayCount || 0)) return 'A raptor chick, asleep on a full stomach · come back tomorrow'; if (!p.has('raptormeat')) return 'A raptor chick, watching your hands · the tracker by the tunnel sells meat'; return 'A raptor chick, watching your hands · tap to throw it meat'; }
  function rapTap(p) { const l = rapLabel(p); if (!l) return false; const r = RS(); if (!/tap to/.test(l)) return true; p.take('raptormeat', 1); r.fed++; r.day = G.dayCount || 0; UI.sfx('util');
    if (r.fed < 3) { UI.toast(r.fed === 1 ? 'It snatches the strip and backs off to eat it, never taking its eyes off you.' : 'It took that one from your hand. One more day.', 'good'); return true; }
    const sp = JSON.parse(JSON.stringify(rapSp())); sp.tame = true; const k = KIN.create(sp, 70); k.unwoven = true; k.rapPet = true; k.tamed = true; k.born = G.dayCount || 0; dressRap(k); r.mine = true; r.pen = KIN.serialize(k); UI.sfx('quest');
    UI.toast('It follows you to the edge of the hollow and will not go back. It has chosen. The tracker has a pen: go and see him.', 'good'); if (G.addTrainerXp) G.addTrainerXp(600); return true; }
  function whistle() { const r = RS(); if (!r.mine) { UI.toast('Nothing answers.'); return; } const k = mineK();
    if (k) { r.pen = KIN.serialize(k); G.kin.splice(G.kin.indexOf(k), 1); if (G.activeIdx >= G.kin.length) G.activeIdx = Math.max(0, G.kin.length - 1); UI.sfx('util'); UI.toast('It looks at you, sneezes, and trots off home to the pen.'); return; }
    if (!r.pen) return; if (G.partyFull()) { UI.toast('It would come, but your party is full.', 'bad'); return; } const q = KIN.deserialize ? KIN.deserialize(r.pen) : Object.assign({ status: null }, r.pen); dressRap(q); q.hp = KIN.stats(q).hp; G.kin.push(q); r.pen = null; UI.sfx('caught'); UI.toast(KIN.name(q) + ' comes out of the fern at a run.' + (q.sp.noRide ? ' Too small to ride yet.' : ''), 'good'); }
  function rapUpdate(p) { if (!here()) { if (voss) { Village.dropLoose(voss); voss = null; } chicks = []; penE = null; return; } const sp = spots(), r = RS(), cx = p.x + wd(sp.camp.x - p.x), cz = p.z + wd(sp.camp.z - p.z), dc = Math.hypot(cx - p.x, cz - p.z);
    if (dc < 90 && !voss) { voss = Village.makeNpc(77, 'villager', cx, cz, 'Tracker Voss', null, gyAt(cx, cz), 'ep', 'land', false); voss.wander = false; voss.tag = 'drying meat on a rack'; voss.onTalk = vossTalk; Village.addLoose(voss); } else if (dc > 140 && voss) { Village.dropLoose(voss); voss = null; }
    if (voss && dc < 7) voss.yaw = Math.atan2(p.x - voss.x, p.z - voss.z);
    const k = mineK(); if (k && dressRap(k)) { UI.sfx('quest'); UI.toast('Your raptor has grown. It will carry you now.', 'good'); } if (r.pen && !k) { const q = r.pen, age = (G.dayCount || 0) - (q.born || 0); if (age >= 3 && q.sp.noRide) { q.sp.size = q.rapBase || q.sp.size / 0.55; q.sp.noRide = false; q.sp.names = ['Raptor', 'Raptor', 'Raptor']; penE = null; } } }
  function rapEntities() { if (!here()) return []; const out = [], p = G.player, sp = spots(), r = RS(), t = performance.now() / 1000, rs = rapSp(); if (!rs) return out;
    const hx = p.x + wd(sp.hollow.x - p.x), hz = p.z + wd(sp.hollow.z - p.z); if (Math.hypot(hx - p.x, hz - p.z) < 70) { if (!chicks.length) { const m = KIN.model(rs, 1), mesh = R.entityMesh(KIN.meshKey(rs, 1), (mb) => KIN.buildMesh(mb, m)); for (let i = 0; i < 3; i++) chicks.push({ i, model: m, mesh, scale: 0.34, hover: 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: hx, lz: hz, ly: 0, lt: performance.now(), vy: 0, seed: i, air: 0 } }); }
      for (const c of chicks) { if (r.mine && c.i === 0) continue; const a = c.i * 2.1 + Math.sin(t * 0.3 + c.i) * 0.8, rr = 1.4 + c.i * 0.9; c.x = hx + Math.cos(a) * rr; c.z = hz + Math.sin(a) * rr; c.y = gyAt(c.x, c.z); c.yaw = c.i === 0 && !r.mine ? Math.atan2(p.x - c.x, p.z - c.z) : a + 1.6; out.push(c); } }
    if (r.pen && voss) { if (!penE) { const m = KIN.model(r.pen.sp, 1); penE = { model: m, mesh: R.entityMesh('pen:' + r.pen.sp.names[0], (mb) => KIN.buildMesh(mb, m)), scale: 1, hover: 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 7, air: 0 } }; } penE.x = voss.x + 3; penE.z = voss.z + 2; penE.y = gyAt(penE.x, penE.z); penE.yaw = Math.sin(t * 0.4) * 0.6; out.push(penE); }
    return out; }
  /* the egg in its nest, to be seen from across the clearing: the ordinary egg drawn three times the size */
  function entities() { let rp = []; try { rp = rapEntities(); } catch (err) { rp = []; } return rp.concat(eggEnts()); }
  function eggEnts() { if (!here() || have()) return []; const L = G.world.lost, p = G.player, x = p.x + wd(L.x - p.x), z = p.z + wd(L.z - p.z); if (Math.hypot(x - p.x, z - p.z) > 70) return [];
    if (!eggE) { const sp = KIN.apexSpecies('rex'), m = KIN.eggModel(sp); eggE = { model: m, mesh: R.entityMesh('lostegg', (mb) => KIN.buildMesh(mb, m)), scale: 3, hover: 0, skyMul: 1, yaw: 0.6, _an: { ph: 0, mv: 0, lx: x, lz: z, ly: 0, lt: performance.now(), vy: 0, seed: 1, air: 0 } }; }
    eggE.x = x + 0.5; eggE.z = z + 0.5; eggE.y = G.world.groundY(Math.floor(x), Math.floor(z), Math.floor(p.y) + 14) + 1; return [eggE]; }
  return { init, update, label, tap, hatch, grown, isRex, entities, whistle, AGES, _ambush: ambush, _spots: spots, _voss: () => voss, _vossTalk: vossTalk };
})();
