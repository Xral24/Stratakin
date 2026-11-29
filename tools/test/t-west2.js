const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame(process.argv[2] || 'alex'); await h.calm();
  await page.setViewportSize({ width: 412, height: 860 });
  await ev(() => { G.designerJump('west'); });
  await page.waitForTimeout(15000);
  // test only: free it without the fight, then walk into the square
  const r = await ev(() => { const v = Village.townList().find(v => v.style === 'frontier' && Math.hypot(v.x - G.player.x, v.z - G.player.z) < 120); if (!v) return 'no town in list';
    if (v.boss) { Wild.remove(v.boss); v.boss = null; } for (const e of Wild.list.slice()) if (e.lieutenant || e.isBoss) Wild.remove(e); Village.freed(v.id, 'Outlaw');
    const p = G.player; p.x = v.x + 0.5; p.z = v.z + 9.5; p.y = v.y + 1.2; p.yaw = 0; if (G.orbit) { G.orbit.yaw = 0; G.orbit.pitch = -0.1; } return { name: v.name, size: v.size, R: v.R, npcs: v.npcs.length, shops: (Village.layout(v).shops || []).map(s => s.kind || s.type || s.id).slice(0, 15) }; });
  console.log(JSON.stringify(r));
  await page.waitForTimeout(30000); await page.screenshot({ path: '/home/claude/scratch/west2.png', timeout: 120000 });
  await ev(() => { const p = G.player; p.yaw = Math.PI; if (G.orbit) G.orbit.yaw = Math.PI; });
  await page.waitForTimeout(12000); await page.screenshot({ path: '/home/claude/scratch/west3.png', timeout: 120000 });
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
