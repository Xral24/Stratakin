const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h;
  for (const seed of process.argv.slice(2)) { try {
    if (seed !== process.argv[2]) { await page.reload(); await page.waitForTimeout(4000); }
    await h.newGame(seed);
    const r = await ev(() => Village.planned().filter(v => v && v.type === 'land').map(v => v.name + ':' + v.size + ':' + v.style + ':' + G.world.colInfo(U.mod(v.x, WORLD_W), U.mod(v.z, WORLD_W)).biome + ':' + Math.round(v.dist || 0)));
    console.log(seed, JSON.stringify(r)); } catch (e) { console.log(seed, 'ERR', e.message); } }
  await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
