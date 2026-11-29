const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gal-1'); await h.calm();
  console.log(JSON.stringify(await ev(() => { const p = G.player, kinds = Object.keys(Combat.KINDS); const out = { kinds };
    const res = {};
    for (const ammo of ['arrow_spark', 'arrow_frost', 'arrow_tide', 'arrow']) { const f = Combat.spawn(kinds[0], p.x + 4, p.y, p.z, null, 0); const before = { reach: f.reach, inv: Object.assign({}, p.inv) };
      Combat.hitFoe(ammo, f); const gained = Object.keys(p.inv).filter(k => (p.inv[k] || 0) > (before.inv[k] || 0));
      res[ammo] = { hp: f.hp + '/' + f.max, looted: !!f.looted, reach: before.reach + '>' + f.reach, slowMul: f.slowMul, slowT: f.slowT, stun: f.stun, gained }; }
    out.res = res; out.toasts = [...document.querySelectorAll('.toast')].map(t => t.textContent).slice(-4); return out; })));
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
