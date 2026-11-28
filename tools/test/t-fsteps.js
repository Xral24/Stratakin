const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gal-1'); await h.calm();
  console.log(JSON.stringify(await ev(() => { const body = G.world.preset.id; const rs = KIN.recipes(body).filter(r => r.stone && r.parts.every(sp => !sp.fusion)); const rc = rs[0]; G.stats.recipes = { [body]: [rc.i] };
    const q = Quests.QUESTS.find(q => q.id === 'fuse'); G.questState.arcs.main = Quests.arcList('main').indexOf(q); const out = []; const snap = () => { out.push(Quests.hintText() + ' | target ' + JSON.stringify(Quests.target && (window.__tc = Quests.target()))); };
    snap(); G.addKin(KIN.create(rc.parts[0], 5)); snap(); G.addKin(KIN.create(rc.parts[1], 5)); snap(); G.player.add('ess_' + rc.stone, 3); snap(); G.player.add('iron', 1); snap(); G.player.add('stone_' + rc.stone, 1); snap(); return out; })), null, 1);
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
