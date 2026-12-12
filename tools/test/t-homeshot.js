const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev(() => { Dialogue.show = () => {}; G.explain = () => {}; UI.toast = () => {}; G.repelUntil = performance.now() + 900000; Object.assign(G.stats.first, { stage: 3, bag: 2, link: 2, rook: 4 }); });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.built))) break; }
  await ev(() => { const a = G.stats.home.at, p = G.player, ca = Math.cos(a.a), sa = Math.sin(a.a); const lx = -2, lz = -24; p.x = a.x + lx * ca + lz * sa; p.z = a.z - lx * sa + lz * ca; p.y = a.y + 9; p.yaw = Math.atan2(-(a.x - p.x), -(a.z - p.z)); G.orbit.yaw = p.yaw; G.orbit.pitch = -0.32; world = G.world; G.world.time = 0.3; });
  await page.waitForTimeout(5000); await page.screenshot({ path: '/home/claude/scratch/home.png', timeout: 150000 }); console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
