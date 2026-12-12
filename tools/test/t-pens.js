const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1);
  try { await page.click('text=Skip', { timeout: 1500 }); } catch (e) {}
  await ev(() => { G.explain = () => {}; G.repelUntil = performance.now() + 600000; window.__said = []; const ds = Dialogue.show; Dialogue.show = (a, l, cb) => { window.__said.push(a + ': ' + l[0].slice(0, 50) + ' (' + l.length + ')'); cb && cb(); }; window.__t = []; UI.toast = (m) => window.__t.push(m.slice(0, 70)); });
  await page.waitForTimeout(2500);
  await ev(() => { const s = G.stats.first; Object.assign(s, { stage: 3, step: 2, hatched: true, temper: 3, rook: 4, rookIdx: 1, held: [0, 2], back: 2, bag: 2 }); G.kin.push(KIN.create(KIN.starters(G.baseSeed)[0], 6)); const v = G.village, p = G.player; p.x = v.x + 20; p.z = v.z; p.y = (v.y || p.y) + 3; });
  await page.waitForTimeout(5000);
  const st = () => ev(() => { const s = G.stats.first, P = s.pen, w = G.world; if (!P) return 'no pen'; let fence = 0, air = 0; for (let dx = -5; dx <= 5; dx++) for (let dz = -4; dz <= 4; dz++) { const e = Math.abs(dx) === 5 || Math.abs(dz) === 4; const b = w.getBlock(P.x + dx, P.y, P.z + dz); if (e && b === B.FENCE) fence++; if (e && b === B.AIR) air++; } const pals = First.entities().filter(e => e.pal); return JSON.stringify({ built: s.penBuilt, open: s.penOpen, fence, gap: air, dVillage: Math.round(Math.hypot(P.x - G.village.x, P.z - G.village.z)), pals: pals.length, inside: pals.every(e => Math.abs(e.x - P.x) < 4.5 && Math.abs(e.z - P.z) < 3.5), joined: s.joined, kin: G.kin.length + G.box.length }); });
  console.log('before free', await st());
  console.log('tap chained', await ev(() => { const s = G.stats.first, P = s.pen, p = G.player, e = First.entities().find(e => e.pal); p.x = e.x + 1; p.z = e.z; p.y = P.y + 0.1; p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); First.tap(p); return window.__t.slice(-1)[0]; }));
  await ev(() => { G.stats.villageFreed = true; const s = G.stats.first, g = s.penGate, p = G.player; p.x = g.ox + 3; p.z = g.oz + 3; p.y = s.pen.y + 1; });
  await page.waitForTimeout(3000); console.log('hob', await ev(() => JSON.stringify(window.__said.slice(-3))));
  console.log('after hob', await st());
  console.log('join', await ev(() => { const s = G.stats.first, P = s.pen, p = G.player, e = First.entities().find(e => e.pal); p.x = e.x + 1; p.z = e.z; p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); First.tap(p); return window.__t.slice(-1)[0]; }));
  await page.waitForTimeout(1500); console.log('after join', await st());
  await ev(() => { const s = G.stats.first, P = s.pen, p = G.player; const ox = P.x - G.village.x, oz = P.z - G.village.z, l = Math.hypot(ox, oz); p.x = P.x + ox / l * 10; p.z = P.z + oz / l * 10; p.y = P.y + 2; p.yaw = Math.atan2(-(P.x - p.x), -(P.z - p.z)); G.orbit.yaw = p.yaw; G.orbit.pitch = -0.6; R.render = R.render; });
  await page.waitForTimeout(3500); await page.screenshot({ path: '/home/claude/scratch/pens.png', timeout: 150000 });
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
