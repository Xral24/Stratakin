const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gal-1'); await h.calm();
  console.log(JSON.stringify(await ev(() => { const body = G.world.preset.id; const rs = KIN.recipes(body); G.stats.recipes = G.stats.recipes || {}; G.stats.recipes[body] = [rs[0].i]; const e = Quests.stoneNeeded(); const q = Quests.QUESTS.find(q => q.id === 'fuse');
    G.questState.arcs.main = Quests.arcList('main').indexOf(q); return { e, how: Quests.stoneHow(e), hint: Quests.hintText ? Quests.hintText() : null }; })));
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
