const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame('look-3', -1);
  try { await page.click('text=Skip', { timeout: 1500 }); } catch (e) {}
  await ev(() => { Dialogue.show = () => {}; G.explain = () => {}; G.repelUntil = performance.now() + 600000; });
  await page.waitForTimeout(2500);
  const face = () => ev(() => { const e = First.entities()[0], p = G.player; if (!e) return 'none'; p.x = e.x - 2.4; p.z = e.z - 1.8; p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); G.orbit.yaw = p.yaw; G.orbit.pitch = -0.55; return First.entities().length; });
  console.log(await face()); await page.waitForTimeout(3500); await page.screenshot({ path: '/home/claude/scratch/egg1.png', timeout: 150000 });
  await ev(() => { const s = G.stats.first; const e0 = First.entities()[0]; s.eggAt = { x: e0.x, z: e0.z }; s.hatched = true; s.stage = 1; }); await page.waitForTimeout(600); console.log(await face()); await page.waitForTimeout(2500); await page.screenshot({ path: '/home/claude/scratch/egg2.png', timeout: 150000 });
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
