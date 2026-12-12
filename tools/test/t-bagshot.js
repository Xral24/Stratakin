const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame('look-3', -1);
  try { await page.click('text=Skip', { timeout: 1500 }); } catch (e) {}
  await ev(() => { Dialogue.show = (n, l, cb) => { cb && cb(); }; G.explain = () => {}; UI.toast = () => {}; G.repelUntil = performance.now() + 600000; });
  await page.waitForTimeout(3000);
  await ev(() => { const s = G.stats.first; s.stage = 3; s.bag = 1; s.rook = 4; G.kin.push(KIN.create(KIN.starters(G.baseSeed)[0], 5)); });
  await page.waitForTimeout(800);
  await ev(() => { const b = First.bagSpot(), p = G.player; for (const e of Wild.list.slice()) if (e.firstGuard) { e.x = b.x + 1.3; e.z = b.z - 0.8; } p.x = b.x - 2.6; p.z = b.z - 2.2; p.y = G.camp.y + 1; const dx = b.x - p.x, dz = b.z - p.z; p.yaw = Math.atan2(-dx, -dz); G.orbit.yaw = p.yaw; G.orbit.pitch = -0.75; G.orbit.dist = 4; });
  await page.waitForTimeout(1200); await ev(() => { const b = First.bagSpot(), p = G.player; G.orbit.yaw = p.yaw = Math.atan2(-(b.x - p.x), -(b.z - p.z)); G.orbit.pitch = -0.75; }); await page.waitForTimeout(4000); await page.screenshot({ path: '/home/claude/scratch/bag.png', timeout: 150000 });
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
