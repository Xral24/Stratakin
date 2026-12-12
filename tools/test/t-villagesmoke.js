const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev((pp) => { window.__pitch = pp; Dialogue.show = () => {}; G.explain = () => {}; UI.toast = () => {}; }, +(process.env.PITCH || 0.15));
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.chim))) break; }
  console.log(await ev(() => JSON.stringify({ built: G.stats.home.built, chim: G.stats.home.chim, stage: G.stats.first.stage })));
  await ev((K) => { const a = G.stats.home.at, c = G.camp, p = G.player; const k = K; p.x = c.x + 1.5 + (a.x - c.x) * k; p.z = c.z + 1 + (a.z - c.z) * k; p.y = (G.world.groundY(Math.floor(p.x), Math.floor(p.z), 200) || c.y) + 1.5; p.yaw = Math.atan2(-(a.x - p.x), -(a.z - p.z)); G.orbit.yaw = p.yaw; G.orbit.pitch = +(window.__pitch || 0.15); G.world.time = 0.3; }, +(process.env.K || 0));
  await page.waitForTimeout(4500); await page.screenshot({ path: '/home/claude/scratch/smoke.png', timeout: 150000 }); console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
