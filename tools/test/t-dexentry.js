const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('look-3'); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {} await h.calm();
  await ev(() => { const sp = KIN.dex('earth').find(q => KIN.nativeId(q) === 'k_cindrel'); const k = KIN.create(sp, 25); k.stage = 2; G.kin.push(k); G.stats.dex = G.stats.dex || {}; G.stats.dex[sp.seed] = 'caught'; UI.openPanel('kindex'); });
  await page.waitForTimeout(800); await page.click(`[data-dexsp]`); await page.waitForTimeout(1500);
  console.log(await ev(() => JSON.stringify(G.kin.map(k => [k.sp.names[0], k.stage, k.sp.seed]))), await ev(() => KIN.dex('earth').find(q => KIN.nativeId(q) === 'k_cindrel').seed));
  console.log(await ev(() => document.getElementById('panel-body').innerText.slice(0, 400).replace(/\n+/g, ' | ')));
  await page.screenshot({ path: '/home/claude/scratch/dexentry.png' });
  console.log('ERRORS:', h.errors.slice(0, 2).join(' | ') || 'none'); await h.close(); })();
