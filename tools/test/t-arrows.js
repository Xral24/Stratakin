const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gal-1'); await h.calm();
  console.log(JSON.stringify(await ev(async () => { UI.openPanel('menu'); await new Promise(r => setTimeout(r, 300)); document.getElementById('m-arrows').click(); const p = G.player;
    const flame = KIN.dex('earth').find(s => KIN.dominant(s.elem, 1)[0] === 'Flame'); return { bow: p.has('bow'), tide: p.count('arrow_tide'), gale: p.count('arrow_gale'), bloom: p.count('arrow_bloom'), names: ['arrow_tide', 'arrow_gale', 'arrow_bloom'].map(k => ITEMS[k].name), effTideOnFlame: KIN.effectiveness('Tide', KIN.create(flame, 5)), recipes: ['arrow_tide'].map(k => !!Quests.RECIPES && Quests.RECIPES.some(r => r.id === k)) }; })));
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
