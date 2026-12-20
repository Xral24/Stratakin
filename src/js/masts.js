'use strict';
// The Kinmaster's masts (v307, Dude 20 Dec 2026: "antennas that the Kinmaster's building, like all across Earth ... they create distortion. So the kin can't really
// work or operate within there, apart from ... his ones, the genetic modified ones ... you can't capture his kin ... you've got to use your bow and arrow, your sword
// ... you should have warning when you're going in there ... kill the antennas, and the switch is at the end of it ... then the kin start to come back, and that's
// where like a new kin or whatever is kind of there ... quite a big radius ... your buddy ... he's in your thing, but you can't summon him").
// A mast stands beside every one of his keeps (v307b). Round it, a wide ring of dead ground (216 blocks, less where a town is near): the Link only gives static there, your Kin stays on its
// cartridge, nothing can be deployed, ridden or caught, and no wild Kin lives in it. Three relay masts out in the ring feed a violet field over the switch at the
// foot of the big one, and the Kinmaster's collared Kin guard all four: they are the only Kin that can stand the noise, and a collared Kin cannot be linked.
// Break the relays to drop the dome (once Stormspire's lightning is cut), smash the battery bank at the foot of the mast, and the haze lifts for good.
// v308: the power network (Stormspire's storm cells, the domes, the flicker, the couriers and the rebuild clock) is below.
const Masts = (() => {
  let G = null, sites = [], sitesW = null, mustered = null, inDead = null, warnedId = null, wildT = 0, lockT = 0, fx = null, switching = false;
  const DEAD = 216, RR = 110, MH = 30;
  const S = () => (G.stats.masts = G.stats.masts || {});
  /* v308 the power behind them (Dude, 20 Dec): every mast is fed two ways, live lightning from Stormspire and a hidden lava plant. While both run the domes are
     solid. Wreck Stormspire's cells: the lightning stops, the rings halve, the domes run on the lava alone and flicker. His couriers fly cells back up; left alone,
     about 3.5 hours of play and Stormspire is patched and it all goes solid again (a repair raid, not the Warden twice). Shoot a courier down: a day back on the clock. */
  const PW = () => (G.stats.power = G.stats.power || { storm: 1, lava: 1, rebuild: 0 }), REB = 12600, DR = 38;
  const phase = () => { const w = PW(); return w.lava && w.storm ? 'sealed' : (w.lava || w.storm) ? 'flicker' : 'open'; }; /* both feeds: solid. One: flicker. Neither: gone */
  const ring = (s) => phase() === 'sealed' ? s.dead : Math.max(60, Math.round(s.dead / 2));
  const domeDown = (s) => phase() === 'open' || !!(S()[s.id] && S()[s.id].domeDown);
  /* the flicker: on most of the time, a gap now and then that narrows as the rebuild nears done */
  function domeOn(s) { if (domeDown(s)) return false; if (phase() === 'sealed') return true; const k = PW().rebuild / REB, per = 2.4 - k * 0.9, gap = Math.max(0.1, 0.55 - k * 0.42) + (tipped(s) ? 0.3 : 0), t = (performance.now() / 1000 + (U.strHash(s.id) % 97) * 0.13) % per; return t > gap; }
  const off = (s) => !!(S()[s.id] && S()[s.id].off) || !!(s.keep && typeof Keeps !== 'undefined' && Keeps.isTaken(s.keep));
  const onEarth = () => G && G.world && G.world.preset && G.world.preset.id === 'earth';
  /* v307b (Dude, 20 Dec: "the antenna should be like in his castles ... 3 times the radius"): one mast beside every one of his keeps, on the side you come from,
     and the dead ground round it three times as wide as first built (216 blocks), drawn in where a village would fall inside it: towns keep their Kin */
  function find() {
    if (!G || !G.world) return []; if (sitesW === G.world && sites.length) return sites; sitesW = G.world; sites = []; if (!onEarth() || typeof Keeps === 'undefined') return sites;
    const w = G.world, vs = Village.planned ? Village.planned().filter(v => v.type === 'land') : [], sp0 = w.spawn || { x: 0, z: 0 }, dry = (x, z) => { const ci = w.colInfo(x, z); return ci && !ci.lost && !ci.lostRim && ci.h > SEA + 1 && ci.h <= 76 ? ci : null; };
    for (const k of Keeps.sites()) { if (k.core) continue; /* v310 the mast stands in the keep's own yard, the battery heart up in the hall, the dome over the lot */
      const m = { x: k.x - 11, z: k.z - 10, y: k.y + 1, seated: true }; let dead = DEAD; for (const v of vs) dead = Math.min(dead, Math.hypot(v.x - k.x, v.z - k.z) - (v.R || 40) - 25); dead = Math.max(90, Math.round(dead));
      const relays = [], h = U.strHash('relay:' + k.id) >>> 0, rr = Math.max(34, Math.min(RR, dead * 0.55));
      for (let r = 0; r < 3; r++) { let got = null; for (let t = 0; t < 12 && !got; t++) { const b = (h % 628) / 100 + r * 2.094 + (t - 5.5) * 0.12, rx = Math.round(k.x + Math.sin(b) * rr), rz = Math.round(k.z + Math.cos(b) * rr), rc = dry(rx, rz); if (rc) got = { x: rx, z: rz, y: rc.h + 1 }; } if (got) relays.push(got); }
      if (relays.length < 3) continue; sites.push({ id: 'mast_' + k.id, keep: k.id, name: k.name, x: m.x, z: m.z, y: m.y, seated: true, cx: k.x, cz: k.z, ky: k.y, relays, dead, warn: dead + 30, cells: [[4, 8], [8, 8], [6, 12]].map(([a, b]) => ({ x: k.x + a * ((Keeps.variant && Keeps.variant(k).mx) || 1), z: k.z + b, y: k.y + 7 })) }); }
    return sites; }
  const IRON = [0.2, 0.2, 0.26], IRON2 = [0.32, 0.31, 0.38], VIO = [0.72, 0.3, 1.0], RED = [1.0, 0.25, 0.2], DEADC = [0.16, 0.15, 0.18];
  function tower(mb, K, H, base, top, lit, broken) { const sides = [[-1, -1], [1, -1], [1, 1], [-1, 1]], h = broken ? H * 0.45 : H, legs = 10;
    for (let i = 0; i < legs; i++) { const t0 = i / legs, t1 = (i + 1) / legs, y0 = t0 * H, y1 = t1 * H; if (y0 >= h) break; const r0 = base + (top - base) * t0, r1 = base + (top - base) * t1;
      for (const [sx, sz] of sides) K.drum(sx * r0, sz * r0, y0, Math.min(y1, h) + 0.02, 0.14 + base * 0.08, 0.12 + base * 0.07, IRON, { N: 5, course: 3 }); if (base > 2) K.drum(0, 0, y0, Math.min(y1, h) + 0.02, 0.55, 0.5, IRON2, { N: 8, course: 2 }); /* the big mast has a solid core up the middle */
      const rm = (r0 + r1) / 2, ym = (y0 + y1) / 2; if (ym < h) { mb.box(-rm, ym - 0.06, -rm - 0.06, rm, ym + 0.06, -rm + 0.06, IRON2); mb.box(-rm, ym - 0.06, rm - 0.06, rm, ym + 0.06, rm + 0.06, IRON2); mb.box(-rm - 0.06, ym - 0.06, -rm, -rm + 0.06, ym + 0.06, rm, IRON2); mb.box(rm - 0.06, ym - 0.06, -rm, rm + 0.06, ym + 0.06, rm, IRON2); }
      if (i % (base > 2 ? 2 : 3) === 1 && ym < h) K.drum(0, 0, ym - 0.3, ym + 0.3, Math.max(0.75, rm * 0.75), Math.max(0.75, rm * 0.75), lit ? VIO : DEADC, { N: 12, course: 9, flat: true, em: lit }); } /* a violet coil every few storeys, humming */
    if (broken) { for (let k = 0; k < 6; k++) { const a = k * 1.05; mb.box(Math.cos(a) * 1.4 - 0.12, 0, Math.sin(a) * 1.4 - 0.5, Math.cos(a) * 1.4 + 0.12, 0.22, Math.sin(a) * 1.4 + 0.5, IRON); } return; }
    mb.box(-0.1, H, -0.1, 0.1, H + 2.4, 0.1, IRON2); K.gem(0, H + 2.6, 0, base > 2 ? 0.7 : 0.3, base > 2 ? 0.9 : 0.4, lit ? RED : DEADC); }
  function relayMesh(broken) { return R.entityMesh('mastrelay2:' + (broken ? 1 : 0), (mb) => { const K = Sky.kit(mb); K.drum(0, 0, -0.2, 0.25, 1.5, 1.4, [0.3, 0.29, 0.34], { N: 10, course: 0.7, flat: true }); tower(mb, K, 9, 1.0, 0.3, !broken, broken); if (!broken) { K.gem(0, 10.4, 0, 0.5, 1.2, VIO); mb.blob(-0.25, 10.2, -0.25, 0.25, 10.7, 0.25, 1, [1, 0.8, 1], { emis: true, n: 2 }); } }); }
  // ---- the Kinmaster's collared Kin: a Kin of this world, a ring of violet light round its neck
  function collared(sp, lv, big) { const k = KIN.create(sp, lv), stage = big ? 2 : 1; let m; try { m = KIN.model(sp, stage); } catch (e) { return null; }
    const y = m.height * 0.62, r = Math.max(0.25, (m.radius || 0.5) * 0.7);
    const mesh = R.entityMesh('mastkin:' + KIN.meshKey(sp, stage), (mb) => { KIN.buildMesh(mb, m); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; mb.blob(x - 0.07, y - 0.06, z - 0.07, x + 0.07, y + 0.06, z + 0.07, 1, i % 2 ? [0.75, 0.3, 1] : [0.3, 0.3, 0.36], { emis: i % 2 === 1, n: 2 }); } });
    return { model: m, mesh, name: KIN.name(k), hpMul: Math.max(0.7, (m.height || 1) / 1.4) }; }
  function guardPool() { const d = KIN.dex('earth').filter(sp => sp.shape !== 'fish' && sp.shape !== 'serpent' && !sp.legend && !sp.mythic && !sp.dino && !sp.boss && !sp.wish && !sp.fusion && (sp.rarity || 0) <= 2); return d.length ? d : KIN.dex('earth'); }
  // ---- the haze: static over the screen, thicker the deeper you go
  function ensureFx() { if (fx || typeof document === 'undefined') return fx; fx = document.createElement('div'); fx.id = 'mastfx'; fx.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .6s;mix-blend-mode:screen;background:repeating-linear-gradient(0deg,rgba(176,38,255,.10) 0 2px,rgba(0,0,0,0) 2px 5px),radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(120,30,180,.45) 100%);animation:mastjit .18s steps(2) infinite';
    const css = document.createElement('style'); css.textContent = '@keyframes mastjit{0%{background-position:0 0,0 0}50%{background-position:0 3px,0 0}100%{background-position:0 1px,0 0}}'; document.head.appendChild(css); document.body.appendChild(fx); return fx; }
  function relaysUp(s) { const st = S()[s.id] || {}; return 3 - (st.relays || []).filter(Boolean).length; }
  /* seat a thing on the real ground once its blocks are loaded: the height map under it can be buried under rocks and drifts */
  function seat(o) { if (o.seated || !G.world) return o; const g = G.world.groundY(Math.floor(o.x), Math.floor(o.z), Math.round(o.y) + 8); if (g != null && g > 0) { o.y = g + 1; o.seated = true; } return o; }
  const gy0 = (x, z, y) => { const g = G.world.groundY(Math.floor(x), Math.floor(z), Math.round(y) + 8); return g != null && g > 0 ? g + 1 : y; };
  const tipped = (s) => !!(s.keep && G.stats.rust && G.stats.rust['tip_' + s.keep]); /* v315 the Rustcoats told you about this one */
  function nearest(p) { let best = null, bd = 1e9; for (const s of find()) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = s; } } return best ? { s: best, d: bd } : null; }
  const citJam = () => { try { return typeof Citadel !== 'undefined' && Citadel.jammed && Citadel.jammed(); } catch (e) { return false; } };
  function dead() { return !!(G && G.player && (inDead || citJam())); }
  function deadAt(x, z) { for (const s of find()) if (!off(s) && Math.hypot(x - s.x, z - s.z) < ring(s)) return s; return null; }
  function mastMesh(s) { const lit = !off(s); return R.entityMesh('mast3:' + (lit ? 1 : 0), (mb) => { const K = Sky.kit(mb);
    K.drum(0, 0, -0.3, 0.4, 4.4, 4.2, [0.3, 0.29, 0.34], { N: 16, course: 0.7, flat: true });
    tower(mb, K, MH, 2.4, 0.5, lit, false);
    for (const [a, y, r] of [[0.6, MH * 0.72, 1.4], [2.6, MH * 0.55, 1.1], [4.4, MH * 0.85, 0.9]]) { const x = Math.cos(a) * 1.2, z = Math.sin(a) * 1.2; mb.blob(x - 0.15, y - r, z - r, x + 0.15, y + r, z + r, 0.95, [0.7, 0.7, 0.76], { n: 3 }); mb.box(x - 0.05, y - 0.05, z - 0.05, x + 0.05 + Math.cos(a) * 0.4, y + 0.05, z + 0.05 + Math.sin(a) * 0.4, IRON); } /* dishes */
    mb.box(-3.2, 0.4, -0.6, -2.6, 2.2, 0.6, IRON2); mb.box(2.6, 0.4, -0.6, 3.2, 2.2, 0.6, IRON2); mb.box(-0.6, 0.4, 2.6, 0.6, 2.2, 3.2, IRON2); /* the cradles the battery cells sit in */ }); }
  /* a battery cell: a glass drum of violet charge in an iron cage; smashed, a cracked dark shell */
  function cellMesh(broken, storm) { return R.entityMesh('mastcell1:' + (broken ? 1 : 0) + (storm ? 's' : ''), (mb) => { const K = Sky.kit(mb), glow = storm ? [0.7, 0.85, 1.0] : VIO;
    K.drum(0, 0, 0, 0.35, 0.9, 0.9, IRON, { N: 10, course: 0.7, flat: true }); if (broken) { for (let k = 0; k < 5; k++) { const a = k * 1.26; mb.box(Math.cos(a) * 0.5 - 0.1, 0.35, Math.sin(a) * 0.5 - 0.1, Math.cos(a) * 0.5 + 0.1, 0.35 + 0.3 + (k % 3) * 0.25, Math.sin(a) * 0.5 + 0.1, [0.2, 0.18, 0.24]); } return; }
    K.drum(0, 0, 0.35, 2.4, 0.62, 0.62, glow, { N: 12, course: 9, flat: true, em: true }); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; mb.box(Math.cos(a) * 0.7 - 0.06, 0.35, Math.sin(a) * 0.7 - 0.06, Math.cos(a) * 0.7 + 0.06, 2.5, Math.sin(a) * 0.7 + 0.06, IRON); } K.drum(0, 0, 2.4, 2.7, 0.85, 0.75, IRON, { N: 10, course: 0.7, flat: true });
    if (storm) { mb.box(-0.06, 2.7, -0.06, 0.06, 7.5, 0.06, [0.7, 0.7, 0.76]); K.gem(0, 7.8, 0, 0.22, 0.4, [0.8, 0.9, 1.0]); } }); } /* at Stormspire each cell has its own lightning rod */
  /* the dome: a shell of violet light round the mast and the keep */
  function domeMesh() { return R.entityMesh('mastdome4', (mb) => { const K = Sky.kit(mb), N = 36, M = 9, c = [0.62, 0.3, 0.95], c2 = [0.85, 0.6, 1.0]; for (let i = 0; i < 72; i++) { const a0 = i / 72 * 6.2832, a1 = (i + 1) / 72 * 6.2832; for (const up of [true, false]) { const q = [[Math.cos(a0) * DR, 0, Math.sin(a0) * DR], [Math.cos(a1) * DR, 0, Math.sin(a1) * DR], [Math.cos(a1) * DR, 1.6, Math.sin(a1) * DR], [Math.cos(a0) * DR, 1.6, Math.sin(a0) * DR]]; K.q(up ? q : q.slice().reverse(), c2, true); } } /* a band of light where it meets the ground, seen from either side */
    for (let j = 0; j < M; j++) { const p0 = j / M * 1.5708, p1 = (j + 1) / M * 1.5708; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832, P = (a, p) => [Math.cos(a) * Math.cos(p) * DR, Math.sin(p) * DR * 0.8, Math.sin(a) * Math.cos(p) * DR];
      const col = j % 3 === 0 && i % 2 === 0 ? c2 : c; K.q([P(a0, p0), P(a1, p0), P(a1, p1), P(a0, p1)], col, true); } } }); }
  /* lightning: a jagged bolt from the clouds down on to a tip, a few shapes to pick from */
  function boltMesh(n, len) { return R.entityMesh('mastbolt2:' + n + ':' + len, (mb) => { let x = 0, z = 0, y = 0; const st = 9, h = len / st; for (let i = 0; i < st; i++) { const nx = (U.hash3(n, i, 1, 7) - 0.5) * 3.2, nz = (U.hash3(n, i, 2, 7) - 0.5) * 3.2, ny = y + h; const lo = [Math.min(x, nx), Math.min(z, nz)], hi = [Math.max(x, nx), Math.max(z, nz)]; mb.box(lo[0] - 0.14, y, lo[1] - 0.14, hi[0] + 0.14, ny, hi[1] + 0.14, [0.95, 0.9, 1.0], 1, true); if (i === 3 || i === 6) mb.box(nx - 0.08, ny - h * 0.7, nz - 0.08, nx + 1.6 * (U.hash3(n, i, 3, 7) - 0.5) * 2 + 0.08, ny, nz + 0.08, [0.85, 0.75, 1.0], 1, true); x = nx; z = nz; y = ny; } }); }
  // ---- the mast's own fight: relays out in the ring, the battery bank at its foot, collared Kin on guard
  function muster(s) { seat(s); s.relays.forEach(seat); mustered = s.id; const st = S()[s.id] = S()[s.id] || {}; st.relays = st.relays || [false, false, false]; st.cells = st.cells || [false, false, false];
    const best = Math.max(1, ...G.kin.map(k => k.level || 1)), lv = Math.min(7, 1 + Math.floor(best / 20)), pool = guardPool(), h = U.strHash(s.id) >>> 0;
    const kinFoe = (x, z, n, big) => { const sp = pool[(h + n * 37) % pool.length], c = collared(sp, Math.max(3, best), big); if (!c) return; const gy = gy0(x, z, s.y); const f = Combat.spawn(big ? 'mkinbig' : 'mkin', x + 0.5, gy, z + 0.5, s.id, lv, { model: c.model, mesh: c.mesh, name: 'Collared ' + c.name }); f.hp = f.max = Math.round(f.max * c.hpMul); f.mastKin = true; };
    s.relays.forEach((r, i) => { if (st.relays[i]) return; const f = Combat.spawn('relay', r.x + 0.5, r.y, r.z + 0.5, s.id, lv, { mesh: relayMesh(false), name: 'Relay mast' }); f.relay = i; f.isStatue = true; f.immune = phase() === 'sealed'; if (tipped(s)) f.hp = f.max = Math.round(f.max / 2);
      for (let n = 0; n < 2; n++) { const a = n * 3.1 + i, x = r.x + Math.round(Math.sin(a) * 5), z = r.z + Math.round(Math.cos(a) * 5); kinFoe(x, z, i * 3 + n, false); } });
    cellsAt(s).forEach((c, i) => { if (st.cells[i]) return; const f = Combat.spawn('relay', c.x + 0.5, c.y, c.z + 0.5, s.id, lv, { mesh: cellMesh(false), name: 'Battery cell' }); f.cell = i; f.isStatue = true; f.hp = f.max = Math.round(f.max * 0.7); });
    if (!st.guards) { for (let n = 0; n < 3; n++) { const a = n * 2.094 + 0.5, x = s.cx != null ? s.cx + [-8, 8, 0][n] : s.x + Math.round(Math.sin(a) * 8), z = s.cz != null ? s.cz + [-8, -8, -13][n] : s.z + Math.round(Math.cos(a) * 8); kinFoe(x, z, 20 + n, n === 0); } } }
  const CELLS = [[-2.9, 0], [2.9, 0], [0, 2.9]];
  const cellsAt = (s) => s.cells || CELLS.map(([dx, dz]) => ({ x: s.x + dx, z: s.z + dz, y: gy0(s.x + dx, s.z + dz, s.y) }));
  function relayDown(f) { const s = find().find(q => q.id === f.holdId); if (!s) return; const st = S()[s.id] = S()[s.id] || {}; st.relays = st.relays || [false, false, false]; st.relays[f.relay] = true; f.mesh = relayMesh(true); f.hover = 0; UI.sfx('hurt'); try { Hazards.sparks(f.x, f.y + 8, f.z, 24, [0.8, 0.4, 1.0]); } catch (e) {}
    const left = relaysUp(s); if (left) UI.toast(`The relay mast buckles and goes dark. ${left} still holding the dome up.`, 'good'); else { st.domeDown = true; UI.toast('The last relay falls. Over by the keep, the dome stutters and goes out.', 'good'); } }
  function cellDown(f) { const s = find().find(q => q.id === f.holdId); if (!s) return; const st = S()[s.id] = S()[s.id] || {}; st.cells = st.cells || [false, false, false]; st.cells[f.cell] = true; f.mesh = cellMesh(true); f.hover = 0; UI.sfx('hurt'); try { Hazards.sparks(f.x, f.y + 1.5, f.z, 30, [0.8, 0.4, 1.0]); } catch (e) {}
    if (st.cells.every(Boolean)) mastDies(s); else UI.toast(`The cell bursts in a flash of violet. ${st.cells.filter(c => !c).length} left on the bank.`, 'good'); }
  function guardDown(f) { UI.sfx('win'); try { Hazards.puff(f.x, f.y + 0.5, f.z, 10, [0.8, 0.6, 1.0]); } catch (e) {} const sh = 10 + f.lv * 5; G.shards += sh; UI.toast(`The collar on ${f.name.replace(/^Collared /, 'the ')} cracks and it bolts out of the haze. +${sh} shards.`, 'good'); f.gone = true; const L = Combat.foeList(), i = L.indexOf(f); if (i >= 0) L.splice(i, 1); }
  function mastDies(s) { const st = S()[s.id] = S()[s.id] || {}; st.off = true; Combat.clearHold(s.id); mustered = null; inDead = null; G.shards += 300; UI.sfx('quest');
    try { Hazards.sparks(s.x, s.y + MH, s.z, 40, [1, 0.5, 0.4]); } catch (e) {}
    const pool = KIN.dex('earth').filter(sp => !sp.legend && !sp.mythic && !sp.dino && !sp.boss && (sp.rarity || 0) >= 2 && (sp.rarity || 0) <= 3), sp = pool.length ? pool[(U.strHash(s.id + ':born') >>> 0) % pool.length] : null;
    if (sp) try { const best = Math.max(1, ...G.kin.map(k => k.level || 1)), a = U.strHash(s.id) % 6, x = s.x + 0.5 + Math.sin(a) * 7, z = s.z + 0.5 + Math.cos(a) * 7, gy = gy0(x, z, s.y); const e = Wild.makeEntity(sp, Math.max(3, best), x, gy, z, { plain: true }); e.mastBorn = true; Wild.list.push(e); } catch (e) {}
    UI.toast('The last cell goes. The red light on top dies, the hum stops and your Link clears. This one will not be lit again. +300 shards.', 'good');
    setTimeout(() => { if (sp) UI.toast('Something that had been waiting out the noise steps out of the long grass by the mast.', 'good'); }, 3500); }
  // ---- Stormspire's battery hall: four cells, each under its own lightning rod. No dome: he never thought anybody would get up there.
  const SCELLS = [[-17, -15], [17, -15], [-17, 12], [17, 12], [-17, -2], [17, -2]], SHOLD = 'stormcells';
  let stormAt = null, rodT = [0, 0, 0, 0, 0, 0], rodHot = [0, 0, 0, 0, 0, 0], boltFx = [];
  function fortSite() { try { return typeof Sky !== 'undefined' ? Sky.sites().find(k => k.kind === 'fort') : null; } catch (e) { return null; } }
  function stormTick(dt, p) { const k = fortSite(); if (!k) return; const w = PW(), d = Math.hypot(p.x - k.x, p.z - k.z), near = d < 80 && Math.abs(p.y - k.y) < 24, n = Combat.forHold(SHOLD).length;
    if (!w.storm) { if (n) Combat.clearHold(SHOLD); return; }
    if (near && !n) { stormAt = k; const rep = !!w.repairs; SCELLS.forEach(([dx, dz], i) => { if (rep && i % 2) return; const f = Combat.spawn('relay', k.x + dx + 0.5, k.y + 1, k.z + dz + 0.5, SHOLD, 7, { mesh: cellMesh(false, true), name: rep ? 'Patched storm cell' : 'Storm cell' }); f.scell = i; f.isStatue = true; });
      if (!S().stormTold) { S().stormTold = true; G.explain && G.explain('The battery hall', 'So this is what Stormspire is for. Every lightning rod on its towers feeds a cell, and the cells feed every mast on Earth. Smash them with your sword or your arrows. Watch the rods: one that starts to glow is about to be struck, and you do not want to be touching it when it is.'); } else if (rep) UI.toast('His crews have been up here. Three cells, bolted back on to the rods. Smash them again.', 'bad'); }
    if (!near && n && d > 160) Combat.clearHold(SHOLD);
    for (const f of Combat.forHold(SHOLD)) { const i = f.scell; if (f.state === 'down') { if (!f.broke) { f.broke = true; f.mesh = cellMesh(true, true); f.hover = 0; UI.sfx('hurt'); try { Hazards.sparks(f.x, f.y + 2, f.z, 30, [0.7, 0.85, 1.0]); } catch (e) {} const left = Combat.forHold(SHOLD).filter(q => q.state !== 'down').length; if (left) UI.toast(`A storm cell bursts. ${left} left.`, 'good'); else stormDown(); } continue; }
      rodT[i] -= dt; if (rodT[i] <= 0) { if (!rodHot[i]) { rodHot[i] = 1; rodT[i] = 1.2; f.hitT = 1.2; } else { rodHot[i] = 0; rodT[i] = 2 + U.hash3(i, Math.floor(performance.now() / 997), 1, 3) * 4; boltFx.push({ x: f.x, y: f.y + 7.8, z: f.z, t: 0.18, n: (i * 7 + Math.floor(performance.now())) % 6 }); UI.sfx('zap'); if (Math.hypot(p.x - f.x, p.z - f.z) < 3 && Math.abs(p.y - f.y) < 4) { Combat.takeBlow(3, f.x, f.z, 'lightning'); UI.toast('The rod takes the strike and so do you.', 'bad'); } } } } }
  function stormDown() { const w = PW(); if (!w.storm) return; w.storm = 0; w.rebuild = 0; w.repairs = false; Combat.clearHold(SHOLD); UI.sfx('quest'); G.shards += 800;
    G.explain && G.explain('The lightning stops', 'Every rod on Stormspire goes cold, and all over Earth the masts stop taking strikes. The dead ground round each one has halved, and the domes are flickering: something else is still feeding them, but not enough to hold them steady. His couriers will try to fly cells back up here. Shoot them down when you see them. +800 shards.'); }
  // ---- the lava plant (v312): the twelfth hold, down in the Core, out on the lava. He never thought anybody would find it, so there is no dome and no mast:
  // four heat cores drinking the lava, his men in the yard, collared Kin by the cores. A core vents before you can blink if you stand at it too long. Smash all four and nothing feeds the domes.
  const PHOLD = 'lavaplant', PCORES = [[-12, -12], [12, -12], [-12, 12], [12, 12]]; let ventT = [0, 0, 0, 0], ventHot = [0, 0, 0, 0];
  function coreMesh(broken) { return R.entityMesh('lavacore1:' + (broken ? 1 : 0), (mb) => { const K = Sky.kit(mb), hot = [1.0, 0.5, 0.15];
    K.drum(0, 0, 0, 0.5, 1.5, 1.4, IRON, { N: 12, course: 0.7, flat: true }); if (broken) { K.drum(0, 0, 0.5, 1.3, 1.1, 0.9, [0.14, 0.12, 0.12], { N: 10, course: 0.8 }); for (let k = 0; k < 5; k++) { const a = k * 1.26; mb.box(Math.cos(a) * 1.3 - 0.15, 0, Math.sin(a) * 1.3 - 0.4, Math.cos(a) * 1.3 + 0.15, 0.3, Math.sin(a) * 1.3 + 0.4, IRON); } return; }
    K.drum(0, 0, 0.5, 3.2, 1.15, 1.15, IRON2, { N: 12, course: 1.1 }); for (const y of [1.0, 1.9, 2.8]) K.drum(0, 0, y - 0.14, y + 0.14, 1.2, 1.2, hot, { N: 12, course: 9, flat: true, em: true });
    K.drum(0, 0, 3.2, 3.6, 1.35, 1.2, IRON, { N: 12, course: 0.7, flat: true }); K.drum(0, 0, 3.6, 5.2, 0.45, 0.4, IRON2, { N: 8, course: 2 }); for (let k = 0; k < 4; k++) { const a = k * 1.571; mb.box(Math.cos(a) * 1.25 - 0.12, 0.5, Math.sin(a) * 1.25 - 0.12, Math.cos(a) * 1.25 + 0.12, 3.2, Math.sin(a) * 1.25 + 0.12, IRON); } }); }
  function plantSite() { try { return Keeps.sites().find(k => k.core) || null; } catch (e) { return null; } }
  function plantTick(dt, p) { const k = plantSite(); if (!k) return; const w = PW(), d = Math.hypot(p.x - k.x, p.z - k.z), near = d < 70 && p.y < 16, n = Combat.forHold(PHOLD).length;
    if (!w.lava) { if (n) Combat.clearHold(PHOLD); return; }
    if (near && !n) { const best = Math.max(1, ...G.kin.map(q => q.level || 1)), lv = Math.min(8, 2 + Math.floor(best / 15)); PCORES.forEach(([dx, dz], i) => { const f = Combat.spawn('relay', k.x + dx + 0.5, k.y + 1, k.z + dz + 0.5, PHOLD, lv, { mesh: coreMesh(false), name: 'Heat core' }); f.pcore = i; f.isStatue = true; f.hp = f.max = Math.round(f.max * 1.3); collaredFoe(k.x + dx * 0.7 + 0.5, k.y + 1, k.z + dz * 0.7 + 0.5, PHOLD, lv, U.strHash('pc' + i), 0); });
      if (!S().plantTold) { S().plantTold = true; G.explain && G.explain('The lava plant', 'So this is the other feed. Four heat cores sunk in the lava, and nobody on the surface knows it is here. No dome: he never thought anybody would come. Smash the cores. One that starts to glow white is about to vent, so step back from it.'); } }
    if (!near && n && d > 160) Combat.clearHold(PHOLD);
    for (const f of Combat.forHold(PHOLD)) { if (f.mastKin) { if (f.state === 'down' && !f.gone) guardDown(f); continue; } const i = f.pcore; if (i == null) continue;
      if (f.state === 'down') { if (!f.broke) { f.broke = true; f.mesh = coreMesh(true); UI.sfx('hurt'); try { Hazards.sparks(f.x, f.y + 2, f.z, 34, [1, 0.6, 0.2]); } catch (e) {} const left = Combat.forHold(PHOLD).filter(q => q.pcore != null && q.state !== 'down').length; if (left) UI.toast(`The heat core splits and goes black. ${left} left.`, 'good'); else lavaDown(k); } continue; }
      ventT[i] -= dt; if (ventT[i] <= 0) { if (!ventHot[i]) { ventHot[i] = 1; ventT[i] = 1.3; f.hitT = 1.3; } else { ventHot[i] = 0; ventT[i] = 3 + U.hash3(i, Math.floor(performance.now() / 991), 2, 5) * 4; try { Hazards.sparks(f.x, f.y + 1.5, f.z, 26, [1, 0.7, 0.3]); } catch (e) {} UI.sfx('hurt'); if (Math.hypot(p.x - f.x, p.z - f.z) < 3.6 && Math.abs(p.y - f.y) < 4) { Combat.takeBlow(3, f.x, f.z, 'vent'); UI.toast('The core vents a sheet of white heat and you are standing in it.', 'bad'); } } } } }
  function lavaDown(k) { const w = PW(); if (!w.lava) return; w.lava = 0; Combat.clearHold(PHOLD); UI.sfx('quest'); G.shards += 1000;
    G.explain && G.explain(w.storm ? 'The plant goes cold' : 'The domes are gone', w.storm ? 'The last core splits and the lava under the floor stops humming. Up on the surface the domes are running on the storm alone now, and flickering. Stormspire is the other feed. +1000 shards.' : 'The last core splits and the lava under the floor stops humming. Nothing is feeding the masts now. Up on the surface every dome has gone out, and his couriers have nothing left to rebuild. The keeps are open: all that stands in them is his men. +1000 shards.');
    try { if (!Keeps.isTaken(k.id)) Keeps.onBattle(k.id, 'won'); } catch (e) {} }
  /* the miners' tip: once the lightning is cut and the domes still flicker */
  function minerTip() { const w = PW(); if (w.storm || !w.lava || S().tipTold) return null; S().tipTold = true; if (!G.player.has('deepchart')) G.player.add('deepchart', 1); return ['You are the one who put the lightning out. Then listen, because I have told nobody else.', 'The deep galleries have been warm for a year. Not lava-warm. Warm like a kettle somebody keeps on. And it hums, the same hum as those masts of his.', 'Something down there is drinking the lava. Bodie took a chart off a dead surveyor: it marks an island out on the lava sea with walls on it. Here. If his domes are still up with the storm gone, that is what is holding them.']; }
  // ---- couriers: a dark glider with a cell slung under it, crossing the sky towards Stormspire
  const CHOLD = 'couriers'; let courierT = 240;
  function courierMesh() { return R.entityMesh('mastcourier1', (mb) => { const K = Sky.kit(mb); mb.blob(-0.5, -0.3, -1.6, 0.5, 0.3, 1.6, 0.8, [0.18, 0.17, 0.22], { n: 3 }); for (const sd of [-1, 1]) K.q([[sd * 0.4, 0.05, -0.8], [sd * 3.6, 0.3, 0.4], [sd * 3.4, 0.25, 0.9], [sd * 0.4, 0.05, 0.9]], [0.26, 0.24, 0.32], false); mb.box(-0.06, -1.1, -0.06, 0.06, -0.3, 0.06, IRON); K.drum(0, 0, -2.2, -1.1, 0.4, 0.4, VIO, { N: 10, course: 9, flat: true, em: true }); mb.blob(-0.15, 0.1, 1.5, 0.15, 0.3, 1.8, 1, [1, 0.3, 0.2], { emis: true, n: 2 }); }); }
  function courierTick(dt, p) { const w = PW(), k = fortSite(); if (w.storm || !w.lava || !k) { if (Combat.forHold(CHOLD).length) Combat.clearHold(CHOLD); return; }
    courierT -= dt; if (courierT <= 0 && !Combat.forHold(CHOLD).length && onEarth() && !(Battle && Battle.active)) { courierT = 300 + Math.random() * 180; const to = Math.atan2(k.x - p.x, k.z - p.z), side = Math.random() < 0.5 ? -1 : 1, x0 = p.x - Math.sin(to) * 130 + Math.cos(to) * side * 30, z0 = p.z - Math.cos(to) * 130 - Math.sin(to) * side * 30, gy = (G.world.groundY(Math.floor(x0), Math.floor(z0), 140) || p.y) + 1;
      const f = Combat.spawn('relay', x0, Math.max(gy, p.y) + 22, z0, CHOLD, 3, { mesh: courierMesh(), name: 'Courier' }); f.hp = f.max = 30; f.courier = true; f.vx = Math.sin(to) * 11; f.vz = Math.cos(to) * 11; f.yaw = to; f.isStatue = true; UI.sfx('zap'); UI.toast('A courier crosses the sky with a battery cell slung under it, heading for Stormspire. Bring it down.', 'bad'); }
    for (const f of Combat.forHold(CHOLD)) { if (f.state === 'down') { if (!f.broke) { f.broke = true; w.rebuild = Math.max(0, w.rebuild - 1200); G.shards += 60; UI.sfx('win'); UI.toast('The courier spins down into the trees in a shower of violet sparks. That cell is not reaching Stormspire. +60 shards.', 'good'); f.fall = 0; }
        f.fall += dt; f.y -= dt * (6 + f.fall * 12); if (f.fall > 3) { const L = Combat.foeList(), i = L.indexOf(f); if (i >= 0) L.splice(i, 1); } continue; }
      f.x += f.vx * dt; f.z += f.vz * dt; f.hx = f.x; f.hz = f.z; if (Math.hypot(f.x - p.x, f.z - p.z) > 260) { w.rebuild += 600; const L = Combat.foeList(), i = L.indexOf(f); if (i >= 0) L.splice(i, 1); UI.toast('The courier is gone over the horizon. Another cell for Stormspire.', 'bad'); } } }
  function rebuildTick(dt) { const w = PW(); if (w.storm || !w.lava) return; w.rebuild += dt; if (w.rebuild >= REB) { w.storm = 1; w.repairs = true; w.rebuild = 0; UI.sfx('zap'); G.explain && G.explain('The lightning is back', 'His couriers got enough cells through. Stormspire is patched, the masts are taking strikes again, and the domes are solid. Go back up and smash the new cells.'); } }
  // ---- the dome: solid, or flickering on the lava alone. Walk into it while it is lit and it throws you back
  let domeHitT = 0;
  function domeTick(dt, p, s) { if (domeDown(s) || off(s)) return; const cx = s.cx != null ? s.cx : s.x, cz = s.cz != null ? s.cz : s.z, d = Math.hypot(p.x - cx, p.z - cz), inside = d < DR, was = s._inside; s._inside = inside; domeHitT -= dt;
    if (inside && was === false && domeOn(s)) { const a = Math.atan2(p.x - cx, p.z - cz); p.x = cx + Math.sin(a) * (DR + 1.2); p.z = cz + Math.cos(a) * (DR + 1.2); p.vx = (p.vx || 0) * -0.3; p.vz = (p.vz || 0) * -0.3; s._inside = false;
      if (domeHitT <= 0) { domeHitT = 1; UI.sfx('zap'); if (phase() === 'sealed') UI.toast('The dome throws you back. It hums in time with the storm over the horizon: something up there is feeding it.', 'bad'); else { G.player.damage(2, 'dome'); UI.toast('Too slow. The dome flicks back on and throws you out.', 'bad'); } } }
    else if (inside && was === false) UI.toast('Through the gap! The dome snaps shut behind you.', 'good'); }
  function update(dt, p) { update0(dt, p); if (citJam()) { const el = ensureFx(); if (el) el.style.opacity = '0.6'; Wild.noSpawn = { x: p.x, z: p.z, r: 120 }; } } /* the Citadel's master mast: the same haze */
  function update0(dt, p) {
    if (!onEarth()) { if (mustered) { Combat.clearHold(mustered); mustered = null; } inDead = null; if (fx) fx.style.opacity = 0; return; }
    rebuildTick(dt); stormTick(dt, p); plantTick(dt, p); courierTick(dt, p); for (const b of boltFx) b.t -= dt; boltFx = boltFx.filter(b => b.t > 0);
    const n = nearest(p); const s = n && n.s, d = n ? n.d : 1e9;
    if (!s || off(s)) { if (inDead) { inDead = null; UI.toast('The static drops away. Your Link is clear.', 'good'); } if (fx) fx.style.opacity = 0; if (mustered && (!s || s.id !== mustered || off(s))) { Combat.clearHold(mustered); mustered = null; } return; }
    const R = ring(s), Wn = R + 30, ph = phase();
    if (mustered && mustered !== s.id) { Combat.clearHold(mustered); mustered = null; }
    if (d < Wn + 20 && !mustered) muster(s); if (d > Wn + 160 && mustered) { Combat.clearHold(mustered); mustered = null; }
    if (d < Wn && d >= R && warnedId !== s.id) { warnedId = s.id; UI.sfx('zap'); UI.toast(`Your Link crackles. Over the trees, a mast by ${s.name || 'his keep'} hums: past this, your Kin cannot reach you.`, 'bad');
      if (!S().told) { S().told = true; G.explain && G.explain('Dead ground', 'The Kinmaster\'s masts jam the Link. Inside the ring your Kin stays on its cartridge: no deploying, no riding, no catching, and no wild Kin. Only his collared Kin can stand it, and a collared Kin cannot be linked. It is your sword and your bow in there. Over the mast and his keep there is a dome, and something is feeding it.'); } }
    if (d > Wn + 30 && warnedId === s.id) warnedId = null;
    const was = inDead; inDead = d < R ? s : null;
    if (inDead && !was) { UI.sfx('zap'); UI.toast(ph === 'sealed' ? 'Dead ground. Your Kin goes quiet on its cartridge. Lightning keeps hitting the mast, and the dome over the keep is solid.' : domeDown(s) ? 'Dead ground. The dome is down: the battery bank is at the foot of the mast.' : `Dead ground. The dome is flickering. ${relaysUp(s)} relay mast${relaysUp(s) === 1 ? ' is' : 's are'} still holding it up.`, 'bad');
      if (p.mount && !p.mount.borrowed) { p.mount = null; UI.toast('Your Kin flickers out from under you and back on to its cartridge.', 'bad'); } }
    if (!inDead && was) UI.toast('Out of the haze. Your Link comes back.', 'good');
    const el = ensureFx(); if (el) el.style.opacity = inDead ? String(Math.min(0.9, 0.35 + (1 - d / R) * 0.6)) : d < Wn ? String((1 - (d - R) / (Wn - R)) * 0.25) : '0';
    if (inDead) { if (p.mount && !p.mount.borrowed) p.mount = null; Wild.noSpawn = { x: s.x, z: s.z, r: R + 10 }; wildT -= dt; if (wildT <= 0) { wildT = 1; for (const e of Wild.list.slice()) if (!e.isBoss && !e.mastBorn && !(e.kin && (e.kin.sp.legend || e.kin.sp.mythic)) && Math.hypot(e.x - s.x, e.z - s.z) < R) Wild.remove(e); } }
    else if (Wild.noSpawn && Wild.noSpawn.x === s.x && Wild.noSpawn.z === s.z) Wild.noSpawn = null;
    domeTick(dt, p, s);
    if (mustered === s.id) for (const f of Combat.forHold(s.id)) {
      if (f.relay != null) { f.immune = ph === 'sealed'; if (!f.onImmune) f.onImmune = () => { if (performance.now() > lockT) { lockT = performance.now() + 5000; UI.sfx('zap'); UI.toast('A small dome of its own eats the blow. While the lightning feeds it, the relay cannot be touched.', 'bad'); } }; }
      if (f.state === 'down' && f.relay != null && !f.broke) { f.broke = true; relayDown(f); }
      if (f.state === 'down' && f.cell != null && !f.broke) { f.broke = true; cellDown(f); }
      if (f.state === 'down' && f.mastKin && !f.gone) guardDown(f); }
  }
  function entities() { if (!onEarth() || !G) return []; const p = G.player, out = [], now = performance.now() / 1000, w = PW();
    for (const s of find()) { const dd = Math.hypot(p.x - s.x, p.z - s.z); if (dd > 360) continue; if (dd < 200) { seat(s); s.relays.forEach(seat); } const dead = off(s), st = S()[s.id] || {};
      out.push({ x: s.x + 0.5, y: s.y, z: s.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, farFog: 140, wide: 160, mesh: mastMesh(s) }); /* seen from a long way off, like the village smoke */
      if (mustered !== s.id) { s.relays.forEach((r, i) => out.push({ x: r.x + 0.5, y: r.y, z: r.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: relayMesh(dead || (st.relays && st.relays[i])) }));
        cellsAt(s).forEach((c, i) => out.push({ x: c.x + 0.5, y: c.y, z: c.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isStatue: true, noOutline: true, mesh: cellMesh(dead || (st.cells && st.cells[i])) })); }
      if (!dead && !domeDown(s) && domeOn(s)) out.push({ x: (s.cx != null ? s.cx : s.x) + 0.5, y: (s.ky != null ? s.ky : s.y - 1), z: (s.cz != null ? s.cz : s.z) + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, alpha: phase() === 'sealed' ? 0.3 : 0.22, farFog: 60, wide: 60, mesh: domeMesh() });
      const live = !dead && (w.storm || (w.rebuild / REB > 0.8 && Math.sin(now * 0.7 + s.x) > 0.6)); /* live lightning on the tip; faint now and then as a rebuild nears done */
      if (live) { const per = 1.3, t = (now + (s.x % 7) * 0.31) % per; if (t < 0.16) out.push({ x: s.x + 0.5, y: s.y + MH + 2.8, z: s.z + 0.5, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, farFog: 160, wide: 180, mesh: boltMesh(Math.floor((now + s.x) / per) % 6, 70) }); } }
    for (const b of boltFx) out.push({ x: b.x, y: b.y, z: b.z, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: boltMesh(b.n, 50) });
    return out; }
  function mapMarks() { const out = find().map(s => ({ x: s.x, z: s.z, icon: off(s) ? '📡' : '⚠️', off: off(s) })); for (const s of find()) if (!off(s) && tipped(s)) { const st = S()[s.id] || {}; s.relays.forEach((r, i) => { if (!(st.relays && st.relays[i])) out.push({ x: r.x, z: r.z, icon: '🔧', label: 'Relay' }); }); } return out; }
  function init(g) { G = g; sites = []; sitesW = null; mustered = null; inDead = null; warnedId = null; switching = false; boltFx = []; courierT = 240; }
    function heartFor(keepId) { const s = find().find(q => q.keep === keepId); if (!s) return true; if (off(s)) return true; const c = (S()[s.id] || {}).cells; return !!(c && c.every(Boolean)); }
  function collaredFoe(x, y, z, holdId, lv, seed, floor) { const pool = guardPool(), sp = pool[(seed >>> 0) % pool.length], best = Math.max(1, ...G.kin.map(k => k.level || 1)), c = collared(sp, Math.max(3, best), false); if (!c) return null; const f = Combat.spawn('mkin', x, y, z, holdId, lv, { model: c.model, mesh: c.mesh, name: 'Collared ' + c.name }); f.hp = f.max = Math.round(f.max * c.hpMul); f.mastKin = true; f.floor = floor; return f; }
  return { minerTip, init, update, entities, dead, deadAt, find, mapMarks, phase, power: () => PW(), heartFor, collaredFoe, DEAD, REB, _courier: () => { courierT = 0; } };
})();
