const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  await ev(() => { G.player.add('bandana', 1); G.useItem('bandana'); }); await page.waitForTimeout(1500);
  const a = await ev(() => { const b = document.getElementById('maskbadge'); return [b.textContent, b.className]; });
  await page.waitForTimeout(6000);
  const b = await ev(() => { const b = document.getElementById('maskbadge'); return [b.textContent, b.className]; });
  console.log(JSON.stringify({ a, b })); console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
