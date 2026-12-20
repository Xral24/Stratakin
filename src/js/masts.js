'use strict';
// The Kinmaster's masts (v307, Dude 20 Dec 2026: "antennas that the Kinmaster's building, like all across Earth ... they create distortion. So the kin can't really
// work or operate within there, apart from ... his ones, the genetic modified ones ... you can't capture his kin ... you've got to use your bow and arrow, your sword
// ... you should have warning when you're going in there ... kill the antennas, and the switch is at the end of it ... then the kin start to come back, and that's
// where like a new kin or whatever is kind of there ... quite a big radius ... your buddy ... he's in your thing, but you can't summon him").
// A mast stands beside every one of his keeps (v307b). Round it, a wide ring of dead ground (216 blocks, less where a town is near): the Link only gives static there, your Kin stays on its
// cartridge, nothing can be deployed, ridden or caught, and no wild Kin lives in it. Three relay masts out in the ring feed a violet field over the switch at the
// foot of the big one, and the Kinmaster's collared Kin guard all four: they are the only Kin that can stand the noise, and a collared Kin cannot be linked.
// Break the relays with your sword or your arrows, beat the guards, and throw the switch. The haze lifts, the Kin come back, and one of them is waiting.
const Masts = (() => {
  let G = null, sites = [], sitesW = null, mustered = null, inDead = null, warnedId = null, wildT = 0, lockT = 0, fx = null, switching = false;
  const DEAD = 216, RR = 110, MH = 30;
  const S = () => (G.stats.masts = G.stats.masts || {});
  const off = (s) => !!(S()[s.id] && S()[s.id].off) || !!(s.keep && typeof Keeps !== 'undefined' && Keeps.isTaken(s.keep));
  const onEarth = () => G && G.world && G.world.preset && G.world.preset.id === 'earth';
  /* v307b (Dude, 20 Dec: "the antenna should be like in his castles ... 3 times the radius"): one mast beside every one of his keeps, on the side you come from,
     and the dead ground round it three times as wide as first built (216 blocks), drawn in where a village would fall inside it: towns keep their Kin */
  function find() {
    if (!G || !G.world) return []; if (sitesW === G.world && sites.length) return sites; sitesW = G.world; sites = []; if (!onEarth() || typeof Keeps === 'undefined') return sites;
    const w = G.world, vs = Village.planned ? Village.planned().filter(v => v.type === 'land') : [], sp0 = w.spawn || { x: 0, z: 0 }, dry = (x, z) => { const ci = w.colInfo(x, z); return ci && !ci.lost && !ci.lostRim && ci.h > SEA + 1 && ci.h <= 76 ? ci : null; };
    for (const k of Keeps.sites()) { const toS = Math.atan2(sp0.x - k.x, sp0.z - k.z); let m = null;
      for (let t = 0; t < 12 && !m; t++) { const a = toS + ((t % 2) ? 1 : -1) * Math.ceil(t / 2) * 0.35, x = Math.round(k.x + Math.sin(a) * 22), z = Math.round(k.z + Math.cos(a) * 22), ci = dry(x, z); if (ci) m = { x, z, y: ci.h + 1 }; }
      if (!m) continue; let dead = DEAD; for (const v of vs) dead = Math.min(dead, Math.hypot(v.x - m.x, v.z - m.z) - (v.R || 40) - 25); dead = Math.max(90, Math.round(dead));
      const relays = [], h = U.strHash('relay:' + k.id) >>> 0, rr = Math.min(RR, dead * 0.55);
      for (let r = 0; r < 3; r++) { let got = null; for (let t = 0; t < 10 && !got; t++) { const b = (h % 628) / 100 + r * 2.094 + (t - 4.5) * 0.12, rx = Math.round(m.x + Math.sin(b) * rr), rz = Math.round(m.z + Math.cos(b) * rr), rc = dry(rx, rz); if (rc && Math.hypot(rx - k.x, rz - k.z) > 20) got = { x: rx, z: rz, y: rc.h + 1 }; } if (got) relays.push(got); }
      if (relays.length < 3) continue; sites.push({ id: 'mast_' + k.id, keep: k.id, name: k.name, x: m.x, z: m.z, y: m.y, relays, dead, warn: dead + 30 }); }
    return sites; }
  function nearest(p) { let best = null, bd = 1e9; for (const s of find()) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = s; } } return best ? { s: best, d: bd } : null; }
  /* is this spot dead ground right now? */
  function deadAt(x, z) { for (const s of find()) if (!off(s) && Math.hypot(x - s.x, z - s.z) < s.dead) return s; return null; }
  function dead() { return !!(G && G.player && inDead); }
  // ---- what it looks like: a lattice tower of dark iron, dishes, violet coils and a red light on top; the relays are smaller ones with a violet crystal
  const IRON = [0.2, 0.2, 0.26], IRON2 = [0.32, 0.31, 0.38], VIO = [0.72, 0.3, 1.0], RED = [1.0, 0.25, 0.2], DEADC = [0.16, 0.15, 0.18];
  function tower(mb, K, H, base, top, lit, broken) { const sides = [[-1, -1], [1, -1], [1, 1], [-1, 1]], h = broken ? H * 0.45 : H, legs = 10;
    for (let i = 0; i < legs; i++) { const t0 = i / legs, t1 = (i + 1) / legs, y0 = t0 * H, y1 = t1 * H; if (y0 >= h) break; const r0 = base + (top - base) * t0, r1 = base + (top - base) * t1;
      for (const [sx, sz] of sides) K.drum(sx * r0, sz * r0, y0, Math.min(y1, h) + 0.02, 0.14, 0.12, IRON, { N: 5, course: 3 });
      const rm = (r0 + r1) / 2, ym = (y0 + y1) / 2; if (ym < h) { mb.box(-rm, ym - 0.06, -rm - 0.06, rm, ym + 0.06, -rm + 0.06, IRON2); mb.box(-rm, ym - 0.06, rm - 0.06, rm, ym + 0.06, rm + 0.06, IRON2); mb.box(-rm - 0.06, ym - 0.06, -rm, -rm + 0.06, ym + 0.06, rm, IRON2); mb.box(rm - 0.06, ym - 0.06, -rm, rm + 0.06, ym + 0.06, rm, IRON2); }
      if (i % 3 === 1 && ym < h) K.drum(0, 0, ym - 0.15, ym + 0.15, rm * 0.55, rm * 0.55, lit ? VIO : DEADC, { N: 12, course: 9, flat: true, em: lit }); } /* a violet coil every few storeys, humming */
    if (broken) { for (let k = 0; k < 6; k++) { const a = k * 1.05; mb.box(Math.cos(a) * 1.4 - 0.12, 0, Math.sin(a) * 1.4 - 0.5, Math.cos(a) * 1.4 + 0.12, 0.22, Math.sin(a) * 1.4 + 0.5, IRON); } return; }
    mb.box(-0.06, H, -0.06, 0.06, H + 2.4, 0.06, IRON2); K.gem(0, H + 2.6, 0, 0.3, 0.4, lit ? RED : DEADC); }
  function mastMesh(s) { const lit = !off(s); return R.entityMesh('mast1:' + (lit ? 1 : 0) + (lit && relaysUp(s) === 0 ? 'o' : ''), (mb) => { const K = Sky.kit(mb);
    K.drum(0, 0, -0.3, 0.4, 4.4, 4.2, [0.3, 0.29, 0.34], { N: 16, course: 0.7, flat: true });
    tower(mb, K, MH, 2.4, 0.5, lit, false);
    for (const [a, y, r] of [[0.6, MH * 0.72, 1.4], [2.6, MH * 0.55, 1.1], [4.4, MH * 0.85, 0.9]]) { const x = Math.cos(a) * 1.2, z = Math.sin(a) * 1.2; mb.blob(x - 0.15, y - r, z - r, x + 0.15, y + r, z + r, 0.95, [0.7, 0.7, 0.76], { n: 3 }); mb.box(x - 0.05, y - 0.05, z - 0.05, x + 0.05 + Math.cos(a) * 0.4, y + 0.05, z + 0.05 + Math.sin(a) * 0.4, IRON); } /* dishes */
    const cx = 0, cz = 4.2; mb.box(cx - 0.6, 0.3, cz - 0.4, cx + 0.6, 1.4, cz + 0.4, IRON2); mb.box(cx - 0.45, 1.0, cz + 0.41, cx + 0.45, 1.3, cz + 0.43, lit ? [0.9, 0.5, 1.0] : [0.4, 0.9, 0.5], { emis: true }); mb.box(cx - 0.05, 1.4, cz - 0.05, cx + 0.05, 2.0, cz + 0.05, [0.7, 0.7, 0.76]); mb.blob(cx - 0.14, 1.9, cz - 0.14, cx + 0.14, 2.18, cz + 0.14, 1, lit ? RED : [0.4, 0.9, 0.5], { emis: true, n: 2 }); /* the switch, a lever on a console */
    if (lit && relaysUp(s) > 0) { const N = 20; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832; for (const [y0, y1] of [[0.4, 1.4], [1.4, 2.4]]) K.q([[cx + Math.cos(a0) * 1.6, y0, cz + Math.sin(a0) * 1.6], [cx + Math.cos(a1) * 1.6, y0, cz + Math.sin(a1) * 1.6], [cx + Math.cos(a1) * 1.6, y1, cz + Math.sin(a1) * 1.6], [cx + Math.cos(a0) * 1.6, y1, cz + Math.sin(a0) * 1.6]], [0.55, 0.2, 0.85], true); } } /* the violet field over it while a relay still stands */
  }); }
  function relayMesh(broken) { return R.entityMesh('mastrelay1:' + (broken ? 1 : 0), (mb) => { const K = Sky.kit(mb); K.drum(0, 0, -0.2, 0.25, 1.5, 1.4, [0.3, 0.29, 0.34], { N: 10, course: 0.7, flat: true }); tower(mb, K, 9, 1.0, 0.3, !broken, broken); if (!broken) { K.gem(0, 10.4, 0, 0.5, 1.2, VIO); mb.blob(-0.25, 10.2, -0.25, 0.25, 10.7, 0.25, 1, [1, 0.8, 1], { emis: true, n: 2 }); } }); }
  function relaysUp(s) { const st = S()[s.id] || {}; return 3 - (st.relays || []).filter(Boolean).length; }
  // ---- the Kinmaster's collared Kin: a Kin of this world, a ring of violet light round its neck
  function collared(sp, lv, big) { const k = KIN.create(sp, lv), stage = big ? 2 : 1; let m; try { m = KIN.model(sp, stage); } catch (e) { return null; }
    const y = m.height * 0.62, r = Math.max(0.25, (m.radius || 0.5) * 0.7);
    const mesh = R.entityMesh('mastkin:' + KIN.meshKey(sp, stage), (mb) => { KIN.buildMesh(mb, m); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; mb.blob(x - 0.07, y - 0.06, z - 0.07, x + 0.07, y + 0.06, z + 0.07, 1, i % 2 ? [0.75, 0.3, 1] : [0.3, 0.3, 0.36], { emis: i % 2 === 1, n: 2 }); } });
    return { model: m, mesh, name: KIN.name(k), hpMul: Math.max(0.7, (m.height || 1) / 1.4) }; }
  function guardPool() { const d = KIN.dex('earth').filter(sp => sp.shape !== 'fish' && sp.shape !== 'serpent' && !sp.legend && !sp.mythic && !sp.dino && !sp.boss && !sp.wish && !sp.fusion && (sp.rarity || 0) <= 2); return d.length ? d : KIN.dex('earth'); }
  function muster(s) { mustered = s.id; const st = S()[s.id] = S()[s.id] || {}; st.relays = st.relays || [false, false, false];
    const best = Math.max(1, ...G.kin.map(k => k.level || 1)), lv = Math.min(7, 1 + Math.floor(best / 20)), pool = guardPool(), h = U.strHash(s.id) >>> 0;
    const kinFoe = (x, z, n, big) => { const sp = pool[(h + n * 37) % pool.length], c = collared(sp, Math.max(3, best), big); if (!c) return; const gy = (G.world.groundY(Math.floor(x), Math.floor(z), 120) || s.y) + 1; const f = Combat.spawn(big ? 'mkinbig' : 'mkin', x + 0.5, gy, z + 0.5, s.id, lv, { model: c.model, mesh: c.mesh, name: 'Collared ' + c.name }); f.hp = f.max = Math.round(f.max * c.hpMul); f.mastKin = true; };
    s.relays.forEach((r, i) => { if (st.relays[i]) return; const f = Combat.spawn('relay', r.x + 0.5, r.y, r.z + 0.5, s.id, lv, { mesh: relayMesh(false), name: 'Relay mast' }); f.relay = i; f.isStatue = true; f.noOutline = false;
      for (let n = 0; n < 2; n++) { const a = n * 3.1 + i, x = r.x + Math.round(Math.sin(a) * 5), z = r.z + Math.round(Math.cos(a) * 5); kinFoe(x, z, i * 3 + n, false); } });
    if (!st.guards) { for (let n = 0; n < 3; n++) { const a = n * 2.094 + 0.5, x = s.x + Math.round(Math.sin(a) * 8), z = s.z + Math.round(Math.cos(a) * 8); kinFoe(x, z, 20 + n, n === 0); } } }
  function relayDown(f) { const s = find().find(q => q.id === f.holdId); if (!s) return; const st = S()[s.id] = S()[s.id] || {}; st.relays = st.relays || [false, false, false]; st.relays[f.relay] = true; f.mesh = relayMesh(true); f.hover = 0; UI.sfx('hurt'); try { Hazards.sparks(f.x, f.y + 8, f.z, 24, [0.8, 0.4, 1.0]); } catch (e) {}
    const left = relaysUp(s); UI.toast(left ? `The relay mast buckles and goes dark. ${left} still feeding the switch.` : 'The last relay falls. Down at the big mast, the violet field over the switch flickers out.', 'good'); }
  function guardDown(f) { UI.sfx('win'); try { Hazards.puff(f.x, f.y + 0.5, f.z, 10, [0.8, 0.6, 1.0]); } catch (e) {} const sh = 10 + f.lv * 5; G.shards += sh; UI.toast(`The collar on ${f.name.replace(/^Collared /, 'the ')} cracks and it bolts out of the haze. +${sh} shards.`, 'good'); f.gone = true; const L = Combat.foeList(), i = L.indexOf(f); if (i >= 0) L.splice(i, 1); }
  function throwSwitch(s) { if (switching) return; switching = true; const st = S()[s.id] = S()[s.id] || {};
    Dialogue.show('The switch', ['A lever on an iron console, warm to the touch. The whole mast hums through the soles of your boots.', 'You pull it down.'], () => { switching = false; st.off = true; Combat.clearHold(s.id); mustered = null; inDead = null; G.shards += 300; UI.sfx('quest');
      try { Hazards.sparks(s.x, s.y + MH, s.z, 40, [1, 0.5, 0.4]); } catch (e) {}
      const pool = KIN.dex('earth').filter(sp => !sp.legend && !sp.mythic && !sp.dino && !sp.boss && (sp.rarity || 0) >= 2 && (sp.rarity || 0) <= 3), sp = pool.length ? pool[(U.strHash(s.id + ':born') >>> 0) % pool.length] : null;
      if (sp) try { const best = Math.max(1, ...G.kin.map(k => k.level || 1)), a = U.strHash(s.id) % 6, x = s.x + 0.5 + Math.sin(a) * 7, z = s.z + 0.5 + Math.cos(a) * 7, gy = (G.world.groundY(Math.floor(x), Math.floor(z), 120) || s.y) + 1; const e = Wild.makeEntity(sp, Math.max(3, best), x, gy, z, { plain: true }); e.mastBorn = true; Wild.list.push(e); } catch (e) {}
      UI.toast('The red light on top dies. The hum stops, the violet haze thins out over the grass, and your Link clears. Your Kin can come out again. +300 shards.', 'good');
      setTimeout(() => { if (sp) UI.toast('Something that had been waiting out the noise steps out of the long grass by the mast.', 'good'); }, 3500); }); }
  // ---- the haze: static over the screen, thicker the deeper you go
  function ensureFx() { if (fx || typeof document === 'undefined') return fx; fx = document.createElement('div'); fx.id = 'mastfx'; fx.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .6s;mix-blend-mode:screen;background:repeating-linear-gradient(0deg,rgba(176,38,255,.10) 0 2px,rgba(0,0,0,0) 2px 5px),radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(120,30,180,.45) 100%);animation:mastjit .18s steps(2) infinite';
    const css = document.createElement('style'); css.textContent = '@keyframes mastjit{0%{background-position:0 0,0 0}50%{background-position:0 3px,0 0}100%{background-position:0 1px,0 0}}'; document.head.appendChild(css); document.body.appendChild(fx); return fx; }
  function update(dt, p) {
    if (!onEarth()) { if (mustered) { Combat.clearHold(mustered); mustered = null; } inDead = null; if (fx) fx.style.opacity = 0; return; }
    const n = nearest(p); const s = n && n.s, d = n ? n.d : 1e9;
    if (!s || off(s)) { if (inDead) { inDead = null; UI.toast('The static drops away. Your Link is clear.', 'good'); } if (fx) fx.style.opacity = 0; if (mustered && (!s || s.id !== mustered || off(s))) { Combat.clearHold(mustered); mustered = null; } return; }
    if (mustered && mustered !== s.id) { Combat.clearHold(mustered); mustered = null; }
    if (d < s.warn + 20 && !mustered) muster(s); if (d > s.warn + 160 && mustered) { Combat.clearHold(mustered); mustered = null; }
    if (d < s.warn && d >= s.dead && warnedId !== s.id) { warnedId = s.id; UI.sfx('zap'); UI.toast(`Your Link crackles. Over the trees, a mast by ${s.name || 'his keep'} hums: past this, your Kin cannot reach you.`, 'bad');
      if (!S().told) { S().told = true; G.explain && G.explain('Dead ground', 'The Kinmaster\'s masts jam the Link. Inside the ring your Kin stays on its cartridge: no deploying, no riding, no catching, and no wild Kin. Only his collared Kin can stand it, and a collared Kin cannot be linked. It is your sword and your bow in there. Break the three relay masts, then throw the switch at the foot of the big one.'); } }
    if (d > s.warn + 30 && warnedId === s.id) warnedId = null;
    const was = inDead; inDead = d < s.dead ? s : null;
    if (inDead && !was) { UI.sfx('zap'); UI.toast(relaysUp(s) ? `Dead ground. Your Kin goes quiet on its cartridge. ${relaysUp(s)} relay mast${relaysUp(s) > 1 ? 's' : ''} out in the haze.` : 'Dead ground. The relays are down: the switch is at the foot of the mast.', 'bad');
      if (p.mount && !p.mount.borrowed) { p.mount = null; UI.toast('Your Kin flickers out from under you and back on to its cartridge.', 'bad'); } }
    if (!inDead && was) UI.toast('Out of the haze. Your Link comes back.', 'good');
    const el = ensureFx(); if (el) el.style.opacity = inDead ? String(Math.min(0.9, 0.35 + (1 - d / s.dead) * 0.6)) : d < s.warn ? String((1 - (d - s.dead) / (s.warn - s.dead)) * 0.25) : '0';
    if (inDead) { if (p.mount && !p.mount.borrowed) p.mount = null; Wild.noSpawn = { x: s.x, z: s.z, r: s.dead + 10 }; wildT -= dt; if (wildT <= 0) { wildT = 1; for (const e of Wild.list.slice()) if (!e.isBoss && !e.mastBorn && !(e.kin && (e.kin.sp.legend || e.kin.sp.mythic)) && Math.hypot(e.x - s.x, e.z - s.z) < s.dead) Wild.remove(e); } }
    else if (Wild.noSpawn && Wild.noSpawn.x === s.x && Wild.noSpawn.z === s.z) Wild.noSpawn = null;
    if (mustered === s.id) for (const f of Combat.forHold(s.id)) { if (f.state === 'down' && f.relay != null && !f.broke) { f.broke = true; relayDown(f); } if (f.state === 'down' && f.mastKin && !f.gone) guardDown(f); }
    if (mustered === s.id) { const st = S()[s.id] || {}; if (!st.guards && Combat.forHold(s.id).filter(f => f.mastKin && f.state !== 'down' && Math.hypot(f.hx - s.x, f.hz - s.z) < 12).length === 0 && relaysUp(s) === 0) st.guards = true; }
    const cd = Math.hypot(p.x - s.x - 0.5, p.z - s.z - 4.7); if (cd < 2.6 && !Battle.active && !Dialogue.active()) { if (relaysUp(s) > 0) { if (performance.now() > lockT) { lockT = performance.now() + 6000; UI.toast(`The switch sits under a violet field. ${relaysUp(s)} relay mast${relaysUp(s) > 1 ? 's are' : ' is'} still feeding it.`, 'bad'); } }
      else if (Combat.forHold(s.id).some(f => f.mastKin && f.state !== 'down' && Math.hypot(f.x - s.x, f.z - s.z) < 14)) { if (performance.now() > lockT) { lockT = performance.now() + 6000; UI.toast('Not with his Kin on your back. Put them down first.', 'bad'); } }
      else throwSwitch(s); }
  }
  function entities() { if (!onEarth() || !G) return []; const p = G.player, out = []; for (const s of find()) if (Math.hypot(p.x - s.x, p.z - s.z) < 320) { out.push({ x: s.x + 0.5, y: s.y, z: s.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: mastMesh(s) });
    if (mustered !== s.id) { const st = S()[s.id] || {}; s.relays.forEach((r, i) => { const b = off(s) || (st.relays && st.relays[i]); out.push({ x: r.x + 0.5, y: r.y, z: r.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: relayMesh(b) }); }); } }
    return out; }
  function mapMarks() { return find().map(s => ({ x: s.x, z: s.z, icon: off(s) ? '📡' : '⚠️', off: off(s) })); }
  function init(g) { G = g; sites = []; sitesW = null; mustered = null; inDead = null; warnedId = null; switching = false; }
  return { init, update, entities, dead, deadAt, find, mapMarks, DEAD };
})();
