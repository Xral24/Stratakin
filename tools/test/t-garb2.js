const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev(() => { Dialogue.show = () => {}; G.explain = () => {}; UI.toast = () => {}; Object.assign(G.stats.first, { stage: 3, bag: 2, link: 2, rook: 4 }); });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.built))) break; }
  await ev(() => { const a = G.stats.home.at, p = G.player; p.x = a.x; p.z = a.z; p.y = a.y + 1; }); await page.waitForTimeout(2500);
  console.log(await ev(() => { const wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#445;display:flex;flex-wrap:wrap;align-content:flex-start'; document.body.appendChild(wrap);
    const ns = Home._npcs().slice(); const extra = Village.makeNpc(899, 'villager', 0, 0, 'Maren', null, 70, 'home', 'land', false); ns.push(extra); const r = Village.makeNpc(95, 'traveller', 0, 0, 'Rook', null, 70, 'shore'); ns.push(r);
    for (const n of ns) { const c = document.createElement('canvas'); R.renderPortrait(c, n.mesh, n.model, 128, { yaw: -0.4, pitch: -0.05, anim: { ph: 0, mv: 0, air: 0, seed: 0, lt: 0 } }); c.style.cssText = 'width:128px;height:128px'; wrap.appendChild(c); } return ns.map(n => n.name).join(', '); }));
  await page.waitForTimeout(800); await page.screenshot({ path: '/home/claude/scratch/garb.png', timeout: 150000 }); console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
