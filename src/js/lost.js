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
  function init(game) { G = game; tick = 0; eggE = null; }
  /* its body at an age: the same animal, smaller. The name is part of the mesh key, so each age has its own mesh */
  function dress(k, st) { const a = AGES[st]; k.rexStage = st; k.sp.names = [a.name, a.name, a.name]; k.sp.size = a.size; k.sp.noRide = st < 2; if (k.level < a.lv) k.level = a.lv; k.hp = KIN.stats(k).hp; }
  function nestAt(p) { if (!here() || have()) return false; const L = G.world.lost; return Math.hypot(wd(L.x - p.x), wd(L.z - p.z)) <= 5.5; }
  function label(p) { if (!nestAt(p)) return null; return S().looked ? 'The egg · tap again to take it' : 'A nest of trampled fern, and one egg · tap'; }
  function tap(p) { if (!nestAt(p)) return false; const s = S();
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
  function update(dt) { if (!G) return; tick -= dt; if (tick > 0) return; tick = 3; const day = G.dayCount || 0;
    for (const k of G.kin) { if (!isRex(k) || !k.unwoven) continue; const age = day - (k.born || 0), st = age >= 5 ? 2 : age >= 2 ? 1 : 0; if (k.rexStage === st) continue; const was = k.rexStage; dress(k, st); if (was != null && st > was) { UI.sfx('quest'); UI.toast(st === 2 ? 'Your Tyrannorex is full grown. It will carry you now, and it will stand in the ring on Halo.' : 'The hatchling has shot up. It is taller than you already.', 'good'); } } }
  /* the egg in its nest, to be seen from across the clearing: the ordinary egg drawn three times the size */
  function entities() { if (!here() || have()) return []; const L = G.world.lost, p = G.player, x = p.x + wd(L.x - p.x), z = p.z + wd(L.z - p.z); if (Math.hypot(x - p.x, z - p.z) > 70) return [];
    if (!eggE) { const sp = KIN.apexSpecies('rex'), m = KIN.eggModel(sp); eggE = { model: m, mesh: R.entityMesh('lostegg', (mb) => KIN.buildMesh(mb, m)), scale: 3, hover: 0, skyMul: 1, yaw: 0.6, _an: { ph: 0, mv: 0, lx: x, lz: z, ly: 0, lt: performance.now(), vy: 0, seed: 1, air: 0 } }; }
    eggE.x = x + 0.5; eggE.z = z + 0.5; eggE.y = G.world.groundY(Math.floor(x), Math.floor(z), Math.floor(p.y) + 14) + 1; return [eggE]; }
  return { init, update, label, tap, hatch, grown, isRex, entities, AGES, _ambush: ambush };
})();
