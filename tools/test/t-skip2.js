const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gal-1'); await h.calm();
  const r = await ev(() => { const out = []; const up = () => { for (let i = 0; i < 20; i++) Quests.update(); return Quests.current().id; };
    G.stats.reachedMines = true; out.push('fresh: ' + up());
    G.stats.camp = G.stats.camp || {}; G.stats.camp.pick = 1; out.push('got pick: ' + up());
    // old save: pointer already past foreman, no pick
    G.stats.camp.pick = 0; G.questState.arcs.main = Quests.arcList('main').findIndex(q => q.id === 'ironpick'); G.questState.resume = {}; out.push('old save: ' + up());
    G.stats.camp.pick = 1; out.push('then pick: ' + up() + ' items snare=' + G.player.count('snare')); return out; });
  console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
