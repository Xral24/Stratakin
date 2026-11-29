const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  const r = await ev(() => { const p = G.player; const out = {}; const inv = (k) => p.count ? p.count(k) : 0;
    for (const ammo of ['arrow_spark', 'arrow_frost', 'arrow_tide', 'arrow_gale', 'arrow_bloom', 'arrow_ember', 'arrow']) {
      const e = Wild.list.filter(e => e.kin && !e.high && !(e.dazed > 0) && e.kin.hp > 2)[0]; if (!e) { out[ammo] = 'no kin'; continue; }
      e.kin.hp = KIN.stats(e.kin).hp; const b = { snow: inv('snow'), frond: inv('frond'), sh: G.shards, ember: inv('ember') };
      G.arrowLand(ammo, { kin: e, power: 1 }); const a1 = { snow: inv('snow') - b.snow, frond: inv('frond') - b.frond, sh: G.shards - b.sh, ember: inv('ember') - b.ember, stun: +(e.stunT || 0).toFixed(1), hp: e.kin.hp, focus: G.kinFocusT };
      G.arrowLand(ammo, { kin: e, power: 1 }); const a2 = { snow: inv('snow') - b.snow, frond: inv('frond') - b.frond, sh: G.shards - b.sh };
      out[ammo] = { a1, a2 }; }
    // finishing: keep hitting one kin until dazed
    const e = Wild.list.filter(e => e.kin && !e.high && !(e.dazed > 0))[1]; let n = 0; while (e && !(e.dazed > 0) && n < 20) { G.arrowLand('arrow', { kin: e, power: 1 }); n++; }
    out.finish = { n, dazed: e && e.dazed, hp: e && e.kin.hp, bar: Combat.focus() };
    return out; });
  console.log(JSON.stringify(r, null, 0));
  await page.waitForTimeout(3000); console.log('toasts', JSON.stringify(await ev(() => [...document.querySelectorAll('.toast')].map(t => t.textContent))));
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
