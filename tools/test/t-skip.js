const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  const r = await ev(() => { const out = [Quests.current().id]; G.stats.reachedMines = true; for (let i = 0; i < 20; i++) Quests.update(); out.push(Quests.current().id, G.player.count('hatchet'), G.player.count('shovel'), JSON.stringify(G.questState.arcs), Quests.arcList('main').map(q => q.id).slice(0, 12).join(','), Quests.gated(Quests.current())); return out; });
  console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
