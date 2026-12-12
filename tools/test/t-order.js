const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('ord-1'); await h.calm();
  const r = await h.ev(() => { const ids = () => Quests.arcList('main').map(q => q.id); const neu = ids(); const keep = G.questState.ord; delete G.questState.ord; const old = ids(); G.questState.ord = keep; const cut = (a) => a.slice(a.indexOf('ranch'), a.indexOf('sky') + 1).join(' > '); return { ord: keep, new: cut(neu), old: cut(old), same: neu.length === old.length }; });
  console.log(JSON.stringify(r, null, 1)); console.log(JSON.stringify(h.errors.slice(0, 2))); await h.close(); })();
