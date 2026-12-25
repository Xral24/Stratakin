// Air patrols (v132, the last of the road challengers in SUNDAY.md job 5). The skies are not clear either. Stay in the air a few seconds, on a glider or on the back of something that flies,
// and now and then a rider comes round to fly level with you and dips a wing. Up there that is the bow, and it has to be answered. One Kin, the rider's own mount; shards on it either way; never a Kin of yours,
// and theirs cannot be linked. Win and they toss you a couple of Sky Cartridges as well. State: G.stats.air = { n, wins, losses, next }.
const Patrol = (() => {
  let G = null, cur = null, air = 0, tick = 0, riderE = null;
  function init(g) { G = g; cur = null; air = 0; tick = 0; riderE = null; }
  const S = () => G.stats.air || (G.stats.air = { n: 0, wins: 0, losses: 0, next: 0 });
  const day = () => (G.dayCount || 0) + (G.world.time || 0);
  const up = (p) => !p.onGround && !p.inWater && (p.gliding || (!!p.mount && p.mountMode === 'air'));
  const WHO = ['Wing-warden Asha', 'Kestrel Jon', 'Post-flier Meren', 'Old Gull', 'Skyreeve Tamsin', 'Lark of the Ridge'];
  function spawn(force) { if (cur) return false; const p = G.player, s = S(); if (!force && (day() < (s.next || 0) || (G.trainerLevel || 1) < 8 || !G.kin.some(k => k.hp > 0) || Battle.active)) return false;
    const body = G.worldId === 'moon' || G.worldId === 'halo' ? G.worldId : 'earth', all = KIN.dex(body).filter(q => !q.legend && !q.mythic && !q.dino && !q.fusion && !q.noWild && (q.rarity || 0) <= 2); let pool = all.filter(q => { try { return !!KIN.model(q, 1).flyer; } catch (err) { return false; } }); if (!pool.length) pool = all.filter(q => q.shape === 'bird' || q.shape === 'floater'); if (!pool.length) return false;
    const sp = pool[Math.floor(Math.random() * pool.length)], best = Math.max(1, ...G.kin.map(k => k.level || 1)), lv = Math.max(4, Math.min(KIN.capOf(sp), typeof Challenge !== 'undefined' ? Challenge.roadLevel() : best)), f = U.forwardVec(p.yaw, 0), x = p.x + f[0] * 30 + (Math.random() - 0.5) * 16, z = p.z + f[2] * 30 + (Math.random() - 0.5) * 16;
    let gy = 0; try { gy = G.world.groundY(Math.floor(x), Math.floor(z), 200) || 0; } catch (err) {} const alt = Math.max(8, p.y + 2 - gy), e = Wild.makeEntity(sp, lv, x, gy + alt, z, { wild: true }); e.high = true; e.airPatrol = true; e.duel = true; e.fought = true; e.elite = true;
    e.orbit = { cx: x, cz: z, r: 7, w: 0.55 * (Math.random() < 0.5 ? -1 : 1), ph: Math.random() * 6.28, alt, gy, gyT: 0 }; Wild.list.push(e);
    cur = { e, who: WHO[s.n % WHO.length], lv, stake: Math.min(G.shards, 15 + lv * 2), said: false, t: 0 }; s.n++; s.next = day() + 0.4; UI.sfx('alert'); UI.toast(`${cur.who} comes round out of the sun to fly level with you, and dips a wing. Up here that is a bow.`); return true; }
  function update(dt) { if (!G || !G.player) return; const p = G.player; air = up(p) ? air + dt : 0;
    if (cur) { const e = cur.e; if (!Wild.list.includes(e) && !Battle.active) { cur = null; return; } const o = e.orbit; cur.t += dt;
      if (!cur.said && o) { const k = Math.min(1, dt * 1.1); o.cx += (p.x - o.cx) * k; o.cz += (p.z - o.cz) * k; o.r = Math.max(3.5, o.r - dt * 0.8); o.alt += (Math.max(6, p.y + 1 - o.gy) - o.alt) * Math.min(1, dt * 1.5);
        const d = Math.hypot(e.x - p.x, e.z - p.z, e.y - p.y); /* v355b: a ball, not a squashed one */ if (d < 9 && !Battle.active && G.kin.some(q => q.hp > 0)) { cur.said = true; UI.toast(`${cur.who}: "${cur.stake} Shards says mine out-flies yours. Bow back!"`); Battle.start(e, false); }
        else if ((!up(p) && cur.t > 6) || cur.t > 40) { try { Wild.remove(e); } catch (err) {} UI.toast(`${cur.who} peels away. No sport in somebody on the ground.`); cur = null; } }
      return; }
    tick -= dt; if (tick > 0) return; tick = 1; if (air > 4 && Math.random() < 0.2) spawn(false); }
  /* main.js calls this when the fight with a patrol's mount ends */
  function fightEnd(result, e) { const o = cur; if (!o || o.e !== e) return; const s = S(); cur = null; try { if (Wild.list.includes(e)) Wild.remove(e); } catch (err) {}
    if (result === 'won') { s.wins++; G.shards += o.stake + 30; G.player.add('snare_sky', 2); if (G.addTrainerXp) G.addTrainerXp(60 + o.lv * 6); UI.sfx('quest'); UI.toast(`${o.who} laughs and throws you a purse on the way past: ${o.stake + 30} Shards, and two Sky Cartridges with it.`, 'good'); }
    else if (result === 'lost') { s.losses++; G.shards = Math.max(0, G.shards - o.stake); UI.toast(`${o.who} circles once, catches the ${o.stake} Shards you owe, and is gone.`, 'bad'); }
    else UI.toast(`${o.who} lets you go. "Another day, when you have the nerve."`); if (G.save) G.save(); }
  /* the rider, sat on its back */
  function entities() { if (!cur || !cur.e || !Wild.list.includes(cur.e)) return []; const e = cur.e;
    if (!riderE) { try { const sp = { shape: 'human', feat: { crest: false, ears: false, horns: false, spikes: false, tail: false, wings: false, bigEyes: false }, colors: { body: '#3f5f8a', belly: '#d8c4a0', accent: '#e8e2d0', dark: '#22324a', eye: '#2a1a10' }, size: 1, gen: 0, names: ['person'] }, m = KIN.model(sp, 2); riderE = { model: m, mesh: R.entityMesh('patrol:rider', (mb) => KIN.buildMesh(mb, m)), scale: 0.9, hover: 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 3, air: 0, sit: 1, cross: 1 } }; } catch (err) { return []; } }
    const h = ((e.model && e.model.height) || 1) * (e.scale || 1); riderE.x = e.x; riderE.z = e.z; riderE.y = e.y + h * 0.55; riderE.yaw = e.yaw || 0; return [riderE]; }
  return { init, update, entities, fightEnd, _spawn: spawn, get cur() { return cur; } };
})();
